// Kids' progress is never lost: it survives a reload, backups save and load, and backups made by older versions still work.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test, expect, newPlayer, openGame, goHome, openTopic, startMode, tapPlace, findTarget, savedAnswers } from './helpers.js';

// Made with the game as it was in November 2026: Ama has a perfect Test of Europe's Land & Water and some Africa
// practice (one wrong answer); Kofi has learned 5 US states. Never re-make this file: it stands for kids' real saved data.
const OLD_BACKUP = path.join(import.meta.dirname, 'fixtures', 'backup-2026-11.json');

async function loadBackup(page, file){
  await page.click('#homeSettings');
  await page.setInputFiles('#importFile', file);
  await page.click('#dlgYes');
  await expect(page.locator('.toast')).toContainText('Backup loaded');
}

test('progress is still there after closing and opening the game', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Oceania', 'oc-countries');
  await startMode(page, 'find');
  for(let i = 0; i < 3; i++){ const before = await page.textContent('#findQ'); await tapPlace(page, await findTarget(page, 'oc-countries')); await expect(page.locator('#findQ')).not.toHaveText(before); }
  await savedAnswers(page, 'oc-countries', 3);
  await goHome(page); // a fresh page load
  await expect(page.locator('#homePlayer')).toContainText('Ama');
  await openTopic(page, 'Oceania', 'oc-countries');
  await expect(page.locator('#regionStats')).toContainText('3 of 14 learned');
});

test('a backup from an older version loads with every player, score and badge', async ({page}) => {
  await newPlayer(page, 'Someone');
  await loadBackup(page, OLD_BACKUP);
  await expect(page.locator('#homePlayer')).toContainText('Ama');
  await openTopic(page, 'Europe', 'eu-geo');
  await expect(page.locator('#regionStats')).toContainText('14 of 20 learned');
  await expect(page.locator('#regionBody .extras')).toContainText('Badge earned');
  await goHome(page);
  await openTopic(page, 'Africa', 'af-countries');
  await expect(page.locator('#regionStats')).toContainText('5 of 54 learned');
  // the other player is there too, with their own progress
  await goHome(page);
  await page.click('#homePlayer');
  await expect(page.locator('#playerGrid')).toContainText('Kofi');
  await expect(page.locator('#playerGrid')).not.toContainText('Someone');
  await page.locator('#playerGrid').getByText('Kofi').click();
  await openTopic(page, 'United States', 'us-states');
  await expect(page.locator('#regionStats')).toContainText('5 of 50 learned');
});

test('a backup saved now loads back on another device', async ({page, browser}, info) => {
  // Phones and tablets share the file instead; that has its own test.
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', {value: undefined}); });
  await newPlayer(page, 'Lena');
  await openTopic(page, 'World', 'world');
  await startMode(page, 'find');
  for(let i = 0; i < 4; i++){ const before = await page.textContent('#findQ'); await tapPlace(page, await findTarget(page, 'world')); await expect(page.locator('#findQ')).not.toHaveText(before); }
  await savedAnswers(page, 'world', 4);
  await goHome(page);
  await page.click('#homeSettings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#doExport')]);
  expect(download.suggestedFilename()).toMatch(/^geography-quiz-backup-\d{4}-\d\d-\d\d\.txt$/);
  const file = info.outputPath('backup.txt');
  await download.saveAs(file);
  // "another device": a new browser with nothing saved
  const other = await browser.newContext({...info.project.use, baseURL: info.project.use.baseURL});
  const page2 = await other.newPage();
  await newPlayer(page2, 'Temp');
  await loadBackup(page2, file);
  await expect(page2.locator('#homePlayer')).toContainText('Lena');
  await openTopic(page2, 'World', 'world');
  await expect(page2.locator('#regionStats')).toContainText('4 of 12 learned');
  await other.close();
});

test('on a phone or tablet, Save a backup opens the share sheet, and what was shared loads back', async ({page}, info) => {
  await page.addInitScript(() => {
    // like Android: .json files can't be shared
    Object.defineProperty(navigator, 'canShare', {value: ({files}) => files.every(f => f.name.endsWith('.txt') && f.type === 'text/plain')});
    Object.defineProperty(navigator, 'share', {value: async ({files}) => {
      window.__shares = (window.__shares || 0) + 1;
      if(window.__shareError) throw new DOMException('test', window.__shareError);
      window.__shared = {name: files[0].name, text: await files[0].text()};
    }});
  });
  await newPlayer(page, 'Lena');
  await page.click('#homeSettings');
  // closing the share sheet doesn't claim a backup was made
  await page.evaluate(() => { window.__shareError = 'AbortError'; });
  await page.click('#doExport');
  await expect.poll(() => page.evaluate(() => window.__shares)).toBe(1);
  await expect(page.locator('.toast').filter({hasText: 'Backup'})).toHaveCount(0);
  // if the share sheet can't open, the backup is downloaded, so it's never lost
  await page.evaluate(() => { window.__shareError = 'NotAllowedError'; });
  const [fallback] = await Promise.all([page.waitForEvent('download'), page.click('#doExport')]);
  expect(fallback.suggestedFilename()).toMatch(/\.txt$/);
  await page.evaluate(() => { window.__shareError = null; });
  await page.click('#doExport');
  await expect(page.locator('.toast').filter({hasText: 'Backup shared'})).toBeVisible();
  const shared = await page.evaluate(() => window.__shared);
  expect(shared.name).toMatch(/^geography-quiz-backup-\d{4}-\d\d-\d\d\.txt$/);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#doDownload')]);
  expect(download.suggestedFilename()).toBe(shared.name);
  const file = info.outputPath(shared.name);
  await writeFile(file, shared.text);
  await page.setInputFiles('#importFile', file);
  await page.click('#dlgYes');
  await expect(page.locator('.toast').filter({hasText: 'Backup loaded'})).toBeVisible();
  await expect(page.locator('#homePlayer')).toContainText('Lena');
});

test('a quick tap on Load a backup opens the file picker, and Say it speaks, during the tap itself', async ({page}) => {
  // Safari ignores both, with no error, if they come even a moment after the tap
  await page.addInitScript(() => { window.__said = 0; if('speechSynthesis' in window) speechSynthesis.speak = () => { window.__said++; }; });
  await newPlayer(page);
  await page.click('#homeSettings');
  await expect(page.locator('#doImport')).toBeVisible();
  const [opened, said, canSay] = await page.evaluate(() => {
    const quickTap = el => { for(const type of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'touch', pointerId: 7})); el.click(); };
    let opened = 0; document.getElementById('importFile').addEventListener('click', e => { e.preventDefault(); opened++; });
    quickTap(document.getElementById('doImport'));
    document.body.insertAdjacentHTML('beforeend', '<button class="say" data-say="[&quot;Peru&quot;]">Say</button>');
    quickTap(document.body.lastElementChild);
    return [opened, window.__said, 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window];
  });
  expect(opened, 'the file picker opened once, during the tap').toBe(1);
  if(canSay) expect(said, 'the name was said once, during the tap').toBe(1);
});

test.describe('on a computer', () => {
  test.use({hasTouch: false, isMobile: false, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'});
  test('Save a backup downloads it, with no share sheet', async ({page}) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'maxTouchPoints', {value: 0});
      Object.defineProperty(navigator, 'canShare', {value: () => true});
      Object.defineProperty(navigator, 'share', {value: async () => { throw new DOMException('should not share', 'AbortError'); }});
      const mm = window.matchMedia.bind(window); window.matchMedia = q => q === '(any-pointer: coarse)' ? {matches: false} : mm(q);
    });
    await newPlayer(page);
    await page.click('#homeSettings');
    await expect(page.locator('#doDownload')).toHaveCount(0);
    await Promise.all([page.waitForEvent('download'), page.click('#doExport')]);
  });
});

test('progress saved under the old Central America map moves to North America', async ({page}) => {
  await newPlayer(page);
  // records as the old version saved them, before North America replaced Central America
  await page.evaluate(async () => {
    const pid = localStorage.getItem('wgq-player');
    const db = await new Promise((res, rej) => { const r = indexedDB.open('world-geography-quiz', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const t = db.transaction('items', 'readwrite'), s = t.objectStore('items');
      for(const item of ['Panama', 'Belize', 'Cuba']) s.put({key: `${pid}|ca-countries|${item}`, pid, topic: 'ca-countries', item, seen: 1, right: 1, wrong: 0, last: 'right', at: Date.now() - 864e5});
      t.oncomplete = res; t.onerror = () => rej(t.error); });
    db.close();
    localStorage.removeItem('wgq-migrated-na');
  });
  await goHome(page); // the move happens when the game starts
  await openTopic(page, 'North America', 'na-countries');
  await expect(page.locator('#regionStats')).toContainText('3 of 23 learned');
});
