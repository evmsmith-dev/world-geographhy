// The menus: short enough for a phone, a map that colors in, and Friends knowing which place you're on
import {test, expect, newPlayer, openTopic, goHome} from './helpers.js';

const TOUR = /^world-(?!lines)/; // the World Tour's tabs

// a player with games saved, a streak and some places learned, so every part of each screen is showing
async function busyPlayer(page){
  await newPlayer(page);
  await page.evaluate(async () => {
    for(const id of ['us-states', 'us-parks', 'eu-countries', 'af-countries', 'af-landmarks']){
      const t = window.WGQ_TEST.TOPIC[id], m = await window.WGQ_TEST.loadMap(t.map);
      for(const [i, it] of m.items.slice(0, 12).entries()) await recordItem(player.id, id, it.n, i % 4 !== 0);
      await DB.put('attempts', {pid: player.id, topic: id, mode: 'test', part: null, at: Date.now(), correct: 9, total: t.count});
    }
    await itemsSaved(); await checkBadges(); hideToast();
  });
}
const spare = page => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);

test('on a phone, no menu needs scrolling: home, every place and topic, Friends and Progress', async ({page}, info) => {
  test.skip(info.project.name !== 'phone', 'about phone sizes');
  await page.setViewportSize({width: 360, height: 724}); // a Galaxy S26, with the game on its home screen
  await busyPlayer(page);
  await goHome(page);
  const tall = {}, note = async name => { const over = await spare(page); if(over > 0) tall[name] = over; };
  await note('home');
  for(const region of await page.$$eval('#scrHome .rtile', ts => ts.map(t => t.dataset.region))){
    await page.click(`#scrHome .rtile[data-region="${region}"]`);
    await expect(page.locator('#scrRegion')).toBeVisible(); // a tap waits for its press to show: until then the tabs are still the last place's
    await expect(page.locator('#regionTitle')).toHaveText(region);
    for(const id of await page.$$eval('#regionTabs button', bs => bs.map(b => b.dataset.tab))){
      await page.click(`#regionTabs [data-tab="${id}"]`);
      await expect(page.locator('.modebig').first()).toHaveAttribute(TOUR.test(id) ? 'data-tour' : 'data-topic', id);
      await expect(page.locator('#regionMap .hp').first()).toBeAttached();
      await note(id);
    }
    await page.click('#barHome');
    await expect(page.locator('#scrHome')).toBeVisible();
  }
  await page.click('#barFriends');
  const panel = await page.locator('.panel').evaluate(p => p.scrollHeight - p.clientHeight);
  if(panel > 0) tall.friends = panel;
  await page.keyboard.press('Escape');
  await page.click('#homeScores');
  await expect(page.locator('.psum')).toBeVisible();
  await note('progress');
  expect(tall, 'screens taller than the phone, and by how much').toEqual({});
});

test('the map on a place screen colors in what has been learned', async ({page}) => {
  await busyPlayer(page);
  await goHome(page);
  await openTopic(page, 'Africa', 'af-countries');
  const learned = Number(await page.locator('#regionStats b').first().textContent());
  expect(learned).toBeGreaterThan(0);
  await expect(page.locator('#regionMap .hp.got')).toHaveCount(learned);
  await page.click('#regionTabs [data-tab="af-flags"]');
  await expect(page.locator('#regionStats')).toContainText('0 of 54 learned');
  await expect(page.locator('#regionMap .hp.got')).toHaveCount(0);
});

test('going from tab to tab, the map, the tabs and the ways to play stay put, and the map fades from one to the next', async ({page}, info) => {
  if(info.project.name === 'phone') await page.setViewportSize({width: 360, height: 724});
  await busyPlayer(page);
  await goHome(page);
  for(const region of await page.$$eval('#scrHome .rtile', ts => ts.map(t => t.dataset.region))){
    await page.click(`#scrHome .rtile[data-region="${region}"]`);
    let first;
    for(const id of await page.$$eval('#regionTabs button', bs => bs.map(b => b.dataset.tab))){
      await page.click(`#regionTabs [data-tab="${id}"]`);
      const play = page.locator('.modebig').first();
      await expect(play).toHaveAttribute(TOUR.test(id) ? 'data-tour' : 'data-topic', id);
      await expect(page.locator('#regionMap svg'), 'the old map is gone once the new one is in').toHaveCount(1);
      const at = await page.evaluate(() => { const y = scrollY + document.getElementById('regionHero').getBoundingClientRect().top;
        return ['#regionHero', '#regionTabs', '.modebig'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top + scrollY - y), s === '.modebig' ? 0 : Math.round(r.height)]; }); });
      first = first || at;
      expect(at, `${id}: where the map, the tabs and the first button are`).toEqual(first);
    }
    await page.click('#barHome');
    await expect(page.locator('#scrHome')).toBeVisible();
  }
  // the same map on two tabs: it stays, and only its colors change. A different map: both are there while one fades into the other
  await openTopic(page, 'Africa', 'af-countries');
  await expect(page.locator('#regionMap .hp').first()).toBeAttached();
  await expect(page.locator('#regionMap svg')).toHaveCount(1);
  await page.evaluate(() => { window.mapWas = document.querySelector('#regionMap svg'); });
  const kept = () => page.evaluate(() => window.mapWas === document.querySelector('#regionMap svg'));
  await page.click('#regionTabs [data-tab="af-flags"]');
  await expect(page.locator('#regionStats')).toContainText('0 of 54 learned');
  expect(await kept(), 'Flags uses the same map as Countries').toBe(true);
  await page.evaluate(() => { window.most = 0; new MutationObserver(() => { window.most = Math.max(window.most, document.querySelectorAll('#regionMap svg').length); }).observe(document.getElementById('regionMap'), {childList: true}); });
  await page.click('#regionTabs [data-tab="af-landmarks"]');
  await expect(page.locator('#regionStats')).toContainText('of 12 learned');
  await expect(page.locator('#regionMap svg')).toHaveCount(1);
  expect(await kept()).toBe(false);
  expect(await page.evaluate(() => window.most), 'maps showing during the change').toBe(2);
});

test('Friends starts with the place you are on, and can be changed', async ({page}) => {
  await newPlayer(page);
  await page.click('#barFriends');
  await expect(page.locator('#raceBtn')).toBeVisible();
  await expect(page.locator('.onplace'), 'no place picked on the home screen').toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.panel')).toHaveCount(0);
  await openTopic(page, 'Africa', 'af-flags');
  await page.click('#barFriends');
  await expect(page.locator('#friendPlace')).toContainText('Africa');
  await expect(page.locator('#raceBtn')).toContainText('Flags of Africa');
  await page.click('#friendChange');
  await page.locator('.panel').last().locator('[data-place="Asia"]').click();
  await expect(page.locator('#friendPlace')).toContainText('Asia');
  await expect(page.locator('#raceBtn')).toContainText('Asia');
});
