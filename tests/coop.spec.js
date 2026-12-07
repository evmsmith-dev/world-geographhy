// Fill a map together: two players team up to find every place on a map. Like the Race a friend tests, these use the
// game's local stand-in for Firebase (window.WGQ_RACE_BACKEND = 'local'), so two tabs play together the way two phones would.
import { test, expect, newPlayer, goHome, openGame, openTopic, tapPlace, mapSettled } from './helpers.js';

// quicker games for the tests: 4 places, short waits
const PLACES = ['France', 'Spain', 'Italy', 'Germany'];
async function quick(p, extra = {}, items = PLACES){
  await p.evaluate(([times, items]) => { window.WGQ_TEST.coopTimes = times; window.WGQ_TEST.coopItems = items; }, [{count: 400, lock: 300, show: 800, ...extra}, items]);
}
async function secondTab(page){
  const p = await page.context().newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|error occurred when fetching the script|Failed to update a ServiceWorker/.test(m.text())) errors.push(m.text()); });
  await goHome(p);
  await p.click('#homePlayer'); await p.click('#addPlayer');
  await p.fill('#pName', 'Kofi'); await p.click('#pForm button[type=submit]');
  if(await p.locator('#helpOk').isVisible()) await p.click('#helpOk');
  await expect(p.locator('#scrHome')).toBeVisible();
  return {p, errors};
}
async function startHosting(page, topic = 'eu-countries'){
  await page.click('#friendBtn');
  await page.click('#coopBtn');
  await page.click(`.panel [data-coop-topic="${topic}"]`);
  await expect(page.locator('#raceBox .racecode')).toBeVisible();
  return (await page.locator('#raceBox .racecode').textContent()).trim();
}
async function joinWith(p, typed){
  await p.click('#friendBtn');
  await p.fill('#friendCodeIn', typed);
  await p.click('#friendJoinForm button[type=submit]');
}
const setup = async page => {
  await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'local'; });
  await newPlayer(page);
};
// the place this player is asked to find now (null while there's none)
const aimOf = p => p.evaluate(() => COOP && COOP.rec && COOP.aim >= 0 && COOP.showing == null ? COOP.rec.items[COOP.aim] : null);
const classOf = (p, n) => p.locator(`#map path[data-n="${n}"]`).getAttribute('class');
async function startGame(page, guest){
  await expect(page.locator('[data-coop="start"]')).toBeEnabled();
  await page.click('[data-coop="start"]');
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('Find', {timeout: 15_000});
  await mapSettled(page); await mapSettled(guest);
}

test('Fill a map together only shows up once online play is set up', async ({page}) => {
  await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'off'; });
  await newPlayer(page);
  await expect(page.locator('#friendBtn')).toHaveCount(0);
  await openTopic(page, 'Europe', 'eu-countries');
  await expect(page.locator('.coopmode')).toHaveCount(0);
});

test('two players fill a map together: different places, 3 tries, Pass, both maps fill in, the end, and a next game with no new code', async ({page}) => {
  await setup(page); await quick(page);
  const code = await startHosting(page);
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  await expect(page.locator('#raceBox')).toContainText('Waiting for your friend to join');
  await expect(page.locator('#raceBox')).toContainText('4 places to fill in together');

  const {p: guest, errors} = await secondTab(page); await quick(guest);
  await joinWith(guest, code.toLowerCase());
  await expect(guest.locator('#raceBox')).toContainText('to start');
  // the host picks how much time, and both see it
  await page.click('[data-pace="8"]');
  await expect(guest.locator('#raceBox')).toContainText('Relaxed');
  await startGame(page, guest);

  // each player is looking for a different place
  let mine = await aimOf(page), theirs = await aimOf(guest);
  expect(mine && theirs).toBeTruthy();
  expect(mine).not.toBe(theirs);

  // Pass: another place, and the passed one goes back on the list
  await page.click('[data-coop="pass"]');
  await expect(page.locator('#feedback')).toContainText(`Passed ${mine}`);
  await expect.poll(() => aimOf(page)).not.toBe(mine);
  mine = await aimOf(page); theirs = await aimOf(guest);
  expect(mine).not.toBe(theirs);

  // the guest misses 3 times: the place is shown, then goes back on the list
  const wrong = PLACES.filter(x => x !== theirs && x !== mine);
  await tapPlace(guest, wrong[0]);
  await expect(guest.locator('#feedback')).toContainText('2 tries left');
  await guest.waitForTimeout(400);
  await tapPlace(guest, wrong[0]);
  await expect(guest.locator('#feedback')).toContainText('again');
  await tapPlace(guest, wrong[1]); await guest.waitForTimeout(400);
  await tapPlace(guest, mine);
  await expect(guest.locator('#feedback')).toContainText(`Here's ${theirs}! It goes back on the list.`);
  const missed = theirs;

  // the host finds theirs: green on the host's map, blue on the guest's, and the guest hears about it
  await tapPlace(page, mine);
  await expect(page.locator('#feedback')).toContainText(`Yes! That's ${mine}`);
  await expect.poll(() => classOf(page, mine)).toContain('ok');
  await expect.poll(() => classOf(guest, mine)).toContain('mate');
  await expect(guest.locator('#sub')).toContainText(`found ${mine}!`);
  await expect(guest.locator('#tally')).toContainText('1 of 4 filled in');

  // fill in the rest, whoever is asked
  for(let k = 0; k < 40; k++){
    if(await page.locator('#findQ [data-coop="score"]').isVisible()) break;
    for(const p of [page, guest]){ const n = await aimOf(p); if(n){ await tapPlace(p, n); await p.waitForTimeout(150); } }
    await page.waitForTimeout(200);
  }
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('You filled it all in!', {timeout: 10_000});
  await expect.poll(() => classOf(page, missed)).toMatch(/ok|mate/);

  await guest.click('[data-coop="score"]');
  await expect(guest.locator('#raceBox h2')).toHaveText('You filled the whole map!');
  await expect(guest.locator('#raceBox')).toContainText('to spare');
  await expect(guest.locator('[data-coop="practice"]')).toHaveText('Practice these (1)');
  // the map once more, and back
  await guest.click('[data-coop="map"]');
  await expect(guest.locator('#findQ')).toContainText('You filled it all in!');
  await guest.click('[data-coop="score"]');

  // filling a map counts as practice: the host's first-try finds are learned
  const learned = await page.evaluate(async () => (await DB.all('items')).filter(r => r.pid === player.id && r.topic === 'eu-countries' && r.last === 'right').length);
  expect(learned).toBeGreaterThan(0);

  // the next game, no new code: the guest picks another map, and the host joins it from the end screen
  await page.click('[data-coop="score"]');
  await guest.evaluate(() => { window.WGQ_TEST.coopItems = ['Texas', 'Ohio', 'Maine']; });
  await guest.click('[data-coop="again"]');
  await guest.click('.panel [data-coop-topic="us-states"]');
  await expect(guest.locator('#raceBox')).toContainText('can join from their screen. No code needed.');
  await expect(page.locator('[data-coop="rematch"]')).toHaveText('🐼 wants to fill another map: US States! Join');
  await page.click('[data-coop="rematch"]');
  await expect(guest.locator('[data-coop="start"]')).toBeEnabled();
  await expect(page.locator('#chipText')).toContainText('US States');
  // nobody starts it: the player who didn't make it cancels, and the other one is told
  await page.click('[data-coop="cancel"]');
  await expect(page.locator('#scrHome')).toBeVisible();
  await expect(guest.locator('#raceBox')).toContainText('canceled the game.');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('when the time runs out, the places left show in red, and can be practiced', async ({page}) => {
  await setup(page); await quick(page, {sec: 250}); // 4 places × 5 s × 250 ms = 5 seconds
  const code = await startHosting(page);
  const {p: guest, errors} = await secondTab(page); await quick(guest, {sec: 250});
  await joinWith(guest, code);
  await startGame(page, guest);
  const mine = await aimOf(page);
  await tapPlace(page, mine);
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('You found 1 of 4 together!', {timeout: 15_000});
  await expect(page.locator('#feedback')).toContainText('The 3 red ones were left.');
  const left = PLACES.filter(x => x !== mine);
  await expect.poll(() => classOf(page, left[0])).toContain('bad');
  await expect.poll(() => classOf(guest, mine)).toContain('mate');
  await page.click('[data-coop="score"]');
  await expect(page.locator('#raceBox h2')).toHaveText('You found 1 of 4 together!');
  await expect(page.locator('.coopleft')).toHaveText(left.join(', '));
  await expect(page.locator('#raceBox')).toContainText('You found 1');
  await page.click('[data-coop="practice"]');
  await expect(page.locator('#findQ')).toBeVisible();
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('a player who leaves partway lets the other keep going, and a join link joins the game', async ({page}) => {
  await setup(page); await quick(page, {}, ['France', 'Spain']);
  const code = await startHosting(page);
  const guest = await page.context().newPage(), errors = [];
  guest.on('pageerror', e => errors.push(e.message));
  await guest.goto(`/?test&coop=${code}`);
  await expect(guest.locator('#raceBox')).toContainText('to start', {timeout: 15_000});
  expect(new URL(guest.url()).search, 'the code leaves the address once used').toBe('?test');
  await quick(guest, {}, ['France', 'Spain']);
  await startGame(page, guest);
  // ← asks first
  await guest.click('#backHome');
  await expect(page.locator('#dlgYes')).toHaveCount(0);
  await expect(guest.locator('.panel').filter({has: guest.locator('#dlgYes')})).toContainText('Your friend can keep going');
  await guest.click('#dlgYes');
  await expect(guest.locator('#scrHome')).toBeVisible();
  await expect(page.locator('#sub')).toContainText('had to go. Keep going!');
  // alone, the host gets every place, the friend's too
  for(let k = 0; k < 2; k++){ const n = await aimOf(page); expect(n).toBeTruthy(); await tapPlace(page, n); await page.waitForTimeout(200); }
  await expect(page.locator('#findQ')).toContainText('You filled it all in!');
  await page.click('[data-coop="score"]');
  await expect(page.locator('#raceBox')).toContainText('had to go, and you kept going');
  await expect(page.locator('[data-coop="rematch"]')).toHaveCount(0);
  expect(errors, 'errors on the second tab').toEqual([]);
});

test("the game's rules: one find for each place, only while the time lasts, and both leaving ends it", async ({page}) => {
  await openGame(page);
  const got = await page.evaluate(() => {
    WGQ_TEST.coopTimes = {grace: 1500, sec: 1000};
    const r = {items: ['A', 'B'], seats: {a: 'u1', b: 'u2'}, status: 'playing', at: 0, end: 10000, pace: 5};
    const f = coopWithFound(r, 'u1', 0, 5000);
    return [
      f && f.found, coopWithFound(f, 'u2', 0, 5000), coopWithFound(r, 'u3', 0, 5000), coopWithFound(r, 'u1', 0, 11600), !!coopWithFound(r, 'u1', 1, 11400),
      coopOver(f, 9000), coopOver(f, 11500), coopOver(coopWithFound(f, 'u2', 1, 6000), 6000),
      coopWithLeave(r, 'u2', 5000).left, coopWithLeave(coopWithLeave(r, 'u2', 5000), 'u1', 6000).status,
      coopWithPace({...r, status: 'joined'}, 'u1', 8).pace, coopWithPace({...r, status: 'joined'}, 'u2', 8), coopWithPace({...r, status: 'joined'}, 'u1', 4),
    ];
  });
  expect(got).toEqual([{0: 'a'}, null, null, null, true, false, true, true, 'b', 'over', 8, null, null]);
});

test('clean-up: each device deletes the games it was in once they are past their time', async ({page}) => {
  await setup(page);
  const got = await page.evaluate(async () => {
    const b = await raceBackend(), now = Date.now();
    const old = await b.coop.create(() => ({v: 1, status: 'over', expires: now - 120000}));
    const race = await b.create(() => ({v: 1, status: 'over', expires: now - 120000}));
    const fresh = await b.coop.create(() => ({v: 1, status: 'over', expires: now + 60000}));
    LS.set('online-games', JSON.stringify([['coops', old, now - 120000], ['races', race, now - 120000], ['coops', fresh, now + 60000]]));
    raceTidy(b, 'races', 'NEW234');
    await new Promise(done => setTimeout(done, 300));
    return [await b.coop.read(old), await b.read(race), !!(await b.coop.read(fresh)), JSON.parse(LS.get('online-games')).map(x => x[1])];
  });
  expect(got[0]).toBeNull();
  expect(got[1]).toBeNull();
  expect(got[2]).toBe(true);
  expect(got[3]).toEqual([expect.any(String), 'NEW234']);
});

test('Play with a friend: one card on the home screen, one code box for both games, then Race or Team up', async ({page}) => {
  await setup(page);
  await expect(page.locator('#homeGroups #friendBtn')).toBeVisible();
  await expect(page.locator('#homeGroups #raceBtn, #homeGroups #coopBtn')).toHaveCount(0);
  await page.click('#friendBtn');
  await page.fill('#friendCodeIn', 'AB');
  await page.click('#friendJoinForm button[type=submit]');
  await expect(page.locator('#friendMsg')).toContainText('A game code has 6 letters and numbers');
  // Team up opens the maps over the panel, and closing them goes back to the choice
  await page.click('#coopBtn');
  await expect(page.locator('.panel [data-coop-topic="eu-countries"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.panel [data-coop-topic]')).toHaveCount(0);
  await expect(page.locator('#friendCodeIn')).toBeVisible();
  await page.click('#raceBtn');
  await expect(page.locator('.panel [data-race-topic="eu-countries"]')).toBeVisible();
});
