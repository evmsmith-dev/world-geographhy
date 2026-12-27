// What a game shows as you play: the name on the map, the progress bar, the stars at the end, and the sound button.
import { test, expect, newPlayer, goHome, openTopic, startMode, tapPlace, findTarget, mapSettled } from './helpers.js';

const TOPIC = 'oc-landmarks'; // nine places
const otherThan = (page, t) => page.evaluate(t => [...document.querySelectorAll('#map path.st:not(.ok)')].map(p => p.dataset.n).find(n => n !== t), t);
async function findAll(page, missFirst){
  await newPlayer(page);
  await openTopic(page, 'Oceania', TOPIC);
  await startMode(page, 'find');
  await mapSettled(page);
  for(let i = 0; i < 9; i++){
    const before = await page.textContent('#findQ'), t = await findTarget(page, TOPIC);
    if(missFirst && i === 0){ await tapPlace(page, await otherThan(page, t)); await expect(page.locator('#feedback')).toHaveClass(/bad/); }
    await tapPlace(page, t);
    await expect(page.locator('#feedback')).toHaveClass(/ok/);
    if(i < 8){ await expect(page.locator('#map .nametag')).toHaveText(t); await expect(page.locator('#findQ')).not.toHaveText(before); }
    if(i === 2) expect(parseFloat(await page.$eval('.pbar .y', e => e.style.width)), 'a third of the way along the progress bar').toBeCloseTo(33.3, 1);
  }
  await expect(page.locator('#results')).toBeVisible();
}

test('every place found on the first try is Perfect!, with three stars', async ({page}) => {
  await findAll(page, false);
  await expect(page.locator('#scoreH')).toHaveText('Perfect!');
  await expect(page.locator('#stars')).toHaveAttribute('aria-label', '3 of 3 stars');
  await expect(page.locator('#map .spark')).toHaveCount(0); // the sparks clean up after themselves
});

test('a place found on the second try counts as found, but the game is not Perfect', async ({page}) => {
  await findAll(page, true);
  await expect(page.locator('#scoreH')).toHaveText('You found them all!');
  await expect(page.locator('#score')).toContainText('9 out of 9 found, 8 on the first try');
  await expect(page.locator('#stars')).toHaveAttribute('aria-label', '2 of 3 stars');
  await expect(page.locator('#goodList')).toContainText('took 2 tries');
});

test('a big place that was found goes back under the small ones on top of it', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'United States', 'us-geo');
  await startMode(page, 'find');
  await mapSettled(page);
  const order = () => page.$$eval('#map path.st', ps => ps.map(p => p.dataset.n));
  const before = await order();
  await page.evaluate(() => popPlace('Great Plains', true));
  expect((await order()).at(-1), 'on top while it pops').toBe('Great Plains');
  await expect.poll(order).toEqual(before);
});

test('the sound button next to the map turns sounds off, and it stays off', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Oceania', TOPIC);
  await startMode(page, 'find');
  const b = page.locator('#soundBtn');
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(async () => (await DB.get('players', player.id)).prefs.sound), 'the choice is saved').toBe(false);
  await page.reload();
  await page.waitForFunction(() => window.WGQ_TEST);
  if(await page.locator('.ptile').first().isVisible()) await page.locator('.ptile').first().click();
  await openTopic(page, 'Oceania', TOPIC);
  await startMode(page, 'find');
  await expect(b).toHaveAttribute('aria-pressed', 'false');
});

// Listens to the notes instead of playing them: each right answer is a list of notes (how high each one is)
const listen = page => page.evaluate(() => { window.heard = []; const was = sound; sound = (kind, left) => { window.heard.push({kind, notes: []}); was(kind, left); }; woodNote = f => window.heard.at(-1).notes.push(f); });

test('right answers climb in short runs, and the highest note is only for the last one', async ({page}) => {
  await newPlayer(page);
  await listen(page);
  for(const total of [1, 5, 6, 11, 16, 50, 62, 195]){
    const all = await page.evaluate(total => { window.heard = []; newClimb(); for(let left = total - 1; left >= 0; left--) sound('right', left); return window.heard.map(h => h.notes); }, total);
    expect(all).toHaveLength(total);
    const tops = all.map(n => Math.max(...n)), last = tops.pop();
    if(total > 1) expect(Math.max(...tops), `${total} places: the last is the highest`).toBeLessThan(last);
    for(let i = 1; i < all.length; i++) expect(all[i], `${total} places: never the same sound twice running`).not.toEqual(all[i - 1]);
    const runs = []; all.slice(0, -1).forEach((n, i) => { if(!i || n[0] < all[i - 1][0]) runs.push([]); runs.at(-1).push(n[0]); });
    for(const r of runs) expect(r.length, `${total} places: a short run`).toBeLessThanOrEqual(5);
    for(let i = 1; i < Math.min(3, runs.length); i++) expect(runs[i][0], `${total} places: each run starts higher`).toBeGreaterThan(runs[i - 1][0]);
  }
});

test('a miss drops the sounds back down, and a game with no last question keeps climbing in runs', async ({page}) => {
  await newPlayer(page);
  await listen(page);
  const first = await page.evaluate(() => { newClimb(); ['right', 'right', 'right', 'wrong', 'right'].forEach(k => sound(k)); return window.heard.map(h => h.notes[0]); });
  expect(first[4], 'lower than before the miss').toBeLessThan(first[2]);
  const long = await page.evaluate(() => { window.heard = []; newClimb(); for(let i = 0; i < 40; i++) sound('right'); return window.heard.map(h => h.notes.join()); });
  for(let i = 1; i < 40; i++) expect(long[i]).not.toBe(long[i - 1]);
});

test('the last place found in a real game gets the flourish', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Oceania', TOPIC);
  await startMode(page, 'find');
  await mapSettled(page);
  await listen(page);
  for(let i = 0; i < 9; i++){
    const t = await findTarget(page, TOPIC);
    await page.evaluate(t => select(t), t);
    if(i < 8) await expect.poll(() => findTarget(page, TOPIC)).not.toBe(t);
  }
  await expect(page.locator('#results')).toBeVisible();
  const heard = await page.evaluate(() => window.heard);
  expect(heard.map(h => h.kind)).toEqual([...Array(9).fill('right'), 'done']);
  expect(heard.slice(0, 9).map(h => h.notes.length), 'three notes for the last one').toEqual([...Array(8).fill(2), 3]);
});

test('emoji in messages show as our own drawings, and stay in the text for screen readers', async ({page}) => {
  await newPlayer(page);
  const seen = await page.evaluate(() => {
    const d = document.createElement('div'); d.innerHTML = pics('<b title="⭐ kept">🦊 won ⭐⭐</b>');
    return {text: d.textContent, title: d.firstChild.title, drawings: d.querySelectorAll('svg').length};
  });
  expect(seen).toEqual({text: '🦊 won ⭐⭐', title: '⭐ kept', drawings: 3});
});

test("a new player's first Daily 10 starts with continents, then well-known places", async ({page}) => {
  await newPlayer(page);
  const qs = await page.evaluate(() => pickDaily());
  expect(qs).toHaveLength(10);
  expect(new Set(qs.map(q => q.t + q.n)).size, 'no question twice').toBe(10);
  expect(qs.slice(0, 4).map(q => q.t)).toEqual(['world', 'world', 'world', 'world']);
  const known = await page.evaluate(() => Object.entries(DAILY_EASY).flatMap(([t, ns]) => ns.map(n => t + n)));
  for(const q of qs.slice(4)) expect(known).toContain(q.t + q.n);
  // and each of those places is really on its map
  expect(await page.evaluate(async () => { const gone = []; for(const [t, ns] of Object.entries(DAILY_EASY)){ const m = await loadMap(TOPIC[t].map); ns.forEach(n => m.items.some(i => i.n === n) || gone.push(n)); } return gone; })).toEqual([]);
});

test('About and privacy opens from the welcome screen and from Settings', async ({page}) => {
  await page.goto('/?test');
  await page.click('#aboutLink');
  await expect(page.locator('.about')).toContainText('Progress stays on this device');
  await page.click('.panel .x');
  await newPlayer(page);
  await page.click('#homeSettings');
  await page.click('#doAbout');
  await expect(page.locator('.about')).toContainText('Natural Earth');
});

test('the red message on the player sheet shows only when something is wrong', async ({page}) => {
  await newPlayer(page);
  await page.click('#homePlayer');
  await page.locator('[data-edit]').first().click();
  const err = page.locator('#pErr'), look = () => err.evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e, '::before').content]);
  await expect(err).toHaveText('');
  expect(await look(), 'no box and no X').toEqual(['rgba(0, 0, 0, 0)', 'none']);
  await page.fill('#pName', '');
  await page.click('#pForm button[type=submit]');
  await expect(err).toHaveText('Type a name first.');
  expect((await look())[0], 'red behind the message').not.toBe('rgba(0, 0, 0, 0)');
});

test('Land & Water: a found plain never hides the rivers, lakes and mountains found on it', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'United States', 'us-geo');
  for(const mode of ['find', 'practice', 'test']){
    await page.evaluate(m => enterGame('us-geo', m), mode);
    await mapSettled(page);
    const same = await page.evaluate(() => {
      const finds = ['Central Lowlands', 'Mississippi River', 'Ozark Plateau', 'Appalachian Mountains', 'Lake Michigan', 'Mojave Desert'];
      const order = () => [...document.querySelectorAll('#map path.st')].map(p => p.dataset.n).join();
      const before = order();
      finds.forEach(n => { G.answers[n] = n; if(G.mode !== 'test') G.solved[n] = G.round; }); paint();
      toFront('Central Lowlands'); // as when it's tapped in the review
      return order() === before;
    });
    expect(same, 'the plain stays under what is on it').toBe(true);
    await expect.poll(() => page.evaluate(() => new Set(['Central Lowlands', 'Mississippi River', 'Appalachian Mountains', 'Lake Michigan', 'Mojave Desert'].map(n => { const s = getComputedStyle(els[n]); return els[n].classList.contains('river') ? s.stroke : s.fill; })).size), `${mode}: a shade for each kind`).toBe(5);
    await page.evaluate(() => popLayer());
    await expect(page.locator('#scrRegion')).toBeVisible();
  }
});
