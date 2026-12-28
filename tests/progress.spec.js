// The Progress screen: everything at a glance, on one phone screen
import {test, expect, newPlayer, goHome} from './helpers.js';

// a player who has played 8 topics in 4 places, a few games each, with some misses
async function busyPlayer(page){
  await newPlayer(page);
  await page.evaluate(async () => {
    const topics = ['eu-countries', 'eu-capitals', 'af-countries', 'as-countries', 'us-states', 'us-capitals', 'eu-landmarks', 'sa-countries'];
    for(const id of topics){
      const t = window.WGQ_TEST.TOPIC[id], m = await window.WGQ_TEST.loadMap(t.map);
      for(const [i, it] of m.items.slice(0, 15).entries()) await recordItem(player.id, id, it.n, i % 4 !== 0);
      for(let g = 0; g < 4; g++) await DB.put('attempts', {pid: player.id, topic: id, mode: ['find', 'practice', 'test', 'test'][g], part: null, at: Date.now() - g * 864e5, correct: 10 + g, total: t.count});
    }
    await itemsSaved(); await checkBadges(); hideToast();
  });
  await page.click('#homeScores');
  await expect(page.locator('.psum')).toBeVisible();
}
const height = page => page.evaluate(() => document.getElementById('scrScores').scrollHeight);

test('Progress fits on one phone screen, with a summary, the passport, badges and what needs practice', async ({page}) => {
  await busyPlayer(page);
  expect(await height(page), 'the Me tab, with 8 topics played').toBeLessThanOrEqual(page.viewportSize().height);
  await expect(page.locator('.psum div')).toHaveCount(2);
  await expect(page.locator('.psum')).toContainText('learned');
  await expect(page.locator('.pcards #passBtn')).toContainText('of 95 stamps');
  await expect(page.locator('.pcards #badgesBtn')).toContainText(/\d+ of \d+/);
  // needs practice: the top one, the rest behind See all
  await expect(page.locator('.prow:visible')).toHaveCount(1);
  await page.click('#practiceAll');
  await expect(page.locator('.prow:visible')).toHaveCount(8);
  await page.click('#practiceAll');
  await expect(page.locator('.prow:visible')).toHaveCount(1);
  // every place, and a tap shows its topics
  await expect(page.locator('[data-progress]')).toHaveCount(8);
  await page.click('[data-progress="Europe"]');
  const europe = page.locator('.panel');
  await expect(europe.locator('.trow')).toHaveCount(3);
  await expect(europe).toContainText('Not started yet: Flags · Land & Water');
  await europe.locator('.trow summary').first().click();
  await expect(europe.locator('.trow[open] .bars')).toBeVisible();
  await expect(europe.locator('.trow[open] .recent li')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(europe).toHaveCount(0);
  // the badges open in a screen of their own, and back
  await page.click('#badgesBtn');
  await expect(page.locator('.panel .bgroup').first()).toBeVisible();
  await expect(page.locator('.panel')).toContainText('Daily 10 streak');
  await page.keyboard.press('Escape');
  await expect(page.locator('.panel .bgroup')).toHaveCount(0);
  await expect(page.locator('#scrScores')).toBeVisible();
  // Practice these: straight into a game of those
  const first = page.locator('.prow:visible').first();
  const n = Number((await first.locator('button').textContent()).match(/\d+/)[0]);
  await first.locator('button').click();
  await expect(page.locator('#scrPlay')).toBeVisible();
  expect(await page.evaluate(() => G.mode + ' ' + G.only.length)).toBe(`practice ${n}`);
});

test('the Everyone tab: tables only for topics someone has played, the rest on one line', async ({page}) => {
  await busyPlayer(page);
  await page.click('#tabAll');
  await page.click('#scoresBody [data-place="United States"]');
  await expect(page.locator('.famsec .tcard h3')).toHaveText(['States', 'Capitals']);
  await expect(page.locator('.notyet')).toContainText('Not started yet: Flags · Regions · Small Regions');
  expect(await height(page)).toBeLessThan(page.viewportSize().height * 1.4);
  await page.click('#scoresBody [data-place="Oceania"]');
  await expect(page.locator('.famsec .tcard')).toHaveCount(0);
  await expect(page.locator('.notyet')).toContainText('Nobody has started these yet');
});

test('a new player: Progress is one screen with friendly first steps', async ({page}) => {
  await newPlayer(page);
  await page.click('#homeScores');
  await expect(page.locator('.psum')).toBeVisible();
  await expect(page.locator('#passBtn')).toContainText('0 of 95 stamps');
  await expect(page.locator('[data-progress]')).toHaveCount(8);
  expect(await height(page)).toBeLessThanOrEqual(page.viewportSize().height);
});
