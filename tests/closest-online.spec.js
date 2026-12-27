// Closest Guess with a friend: two players guess where the same place is, and the closer pin wins. Like the Race a friend
// tests, these use the game's local stand-in for Firebase, so two tabs in one browser play like two phones would.
import { test, expect, newPlayer, goHome, openGame, openTopic, mapSettled } from './helpers.js';

const TIMES = {round: 30000, catchup: 20000, reveal: 2500, count: 400, away: 1500, grace: 500};
async function quick(p, places = ['Eiffel Tower', 'Colosseum'], extra = {}){
  await p.evaluate(([times, places]) => { window.WGQ_TEST.duelTimes = times; window.WGQ_TEST.raceTimes = {count: times.count}; window.WGQ_TEST.closestPlaces = places; }, [{...TIMES, ...extra}, places]);
}
const setup = async page => { await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'local'; }); await newPlayer(page); };
// a second device: another tab in the same browser, with another player
async function secondTab(page, url){
  const p = await page.context().newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await goHome(p);
  await p.click('#homePlayer'); await p.click('#addPlayer');
  await p.fill('#pName', 'Kofi'); await p.click('#pForm button[type=submit]');
  if(await p.locator('#helpOk').isVisible()) await p.click('#helpOk');
  await expect(p.locator('#scrHome')).toBeVisible();
  if(url) await p.goto(url);
  return {p, errors};
}
async function host(page, topic = 'eu-landmarks'){
  await page.click('#barFriends');
  await page.click('#duelBtn');
  await page.click(`.panel [data-duel-topic="${topic}"]`);
  await expect(page.locator('#raceBox .racecode')).toBeVisible();
  return (await page.locator('#raceBox .racecode').textContent()).trim();
}
async function joinWith(p, code){
  await p.click('#barFriends');
  await p.fill('#friendCodeIn', code);
  await p.click('#friendJoinForm button[type=submit]');
}
async function pinNear(page, n, dx = 0, dy = 0){
  await page.bringToFront(); // a tab behind another one doesn't redraw, so its map would still be the size it was before the question came
  await mapSettled(page);
  const [x, y] = await page.evaluate(([n, dx, dy]) => { const s = window.WGQ_TEST.guessSpot(T, ITEM[n]), r = svg.getBoundingClientRect();
    return [r.left + (s[0] + dx - vb.x) / vb.w * r.width, r.top + (s[1] + dy - vb.y) / vb.h * r.height]; }, [n, dx, dy]);
  await page.touchscreen.tap(x, y);
}
const asks = async (tabs, text) => { for(const p of tabs) await expect(p.locator('#findQ')).toContainText(text, {timeout: 15_000}); };

test('two players guess the same places: pins stay hidden until both have guessed, the closer one wins, and a next game needs no new code', async ({page}) => {
  await setup(page); await quick(page);
  const code = await host(page);
  const {p: guest, errors} = await secondTab(page); await quick(guest);
  await joinWith(guest, code.toLowerCase());
  await expect(guest.locator('#raceBox')).toContainText('to start');
  await expect(page.locator('[data-duel="start"]')).toBeEnabled();
  await page.click('[data-duel="start"]');

  // place 1: the host is close, and nothing about the pin shows on the guest's screen until the guest has guessed too
  await asks([page, guest], 'Find the Eiffel Tower');
  await expect(page.locator('#map .st:visible'), "the map doesn't show the landmarks").toHaveCount(0);
  await pinNear(page, 'Eiffel Tower', 10, 0);
  await page.click('#lockGuess');
  await expect(page.locator('#feedback')).toContainText('Your guess is in!');
  await expect(guest.locator('#sub')).toContainText('has locked in a guess');
  await expect(guest.locator('.gpin, .gtarget')).toHaveCount(0);
  await expect(page.locator('.gtarget')).toHaveCount(0);
  await pinNear(page, 'Eiffel Tower', 100, 0); // too late to move it
  await pinNear(guest, 'Eiffel Tower', 120, 40);
  await expect(guest.locator('.gpin')).toHaveCount(1);
  await guest.click('#lockGuess');
  for(const p of [page, guest]){ await expect(p.locator('.gpin')).toHaveCount(2); await expect(p.locator('.gtarget')).toHaveCount(1); }
  await expect(page.locator('#feedback')).toContainText(/You were closer! You: \d+ miles · .*\d+ miles\. It's in France\./);
  await expect(guest.locator('#feedback')).toContainText('was closer!');
  await expect(page.locator('#tally')).toContainText('You 1');

  // place 2: the guest wins
  await asks([page, guest], 'Find the Colosseum');
  for(const p of [page, guest]) await expect(p.locator('.gpin, .gtarget')).toHaveCount(0);
  await pinNear(guest, 'Colosseum'); await guest.click('#lockGuess');
  await pinNear(page, 'Colosseum', 0, -150); await page.click('#lockGuess');
  await expect(guest.locator('#feedback')).toContainText('You were closer!');
  for(const p of [page, guest]){
    await expect(p.locator('#raceBox h2')).toHaveText("It's a tie, 1 to 1!", {timeout: 15_000});
    await expect(p.locator('.duellist tbody tr')).toHaveCount(2);
  }
  await expect(guest.locator('#raceBox')).toContainText('Your closest: Colosseum');
  const learned = p => p.evaluate(async () => (await DB.all('items')).filter(r => r.pid === player.id && r.topic === 'eu-landmarks').map(r => `${r.item} ${r.last}`));
  expect(await learned(guest), 'right on it counts as learned; a miss counts for nothing').toEqual(['Colosseum right']);

  // the next game: the guest picks another topic, and the host joins from the end screen
  await guest.evaluate(() => { window.WGQ_TEST.closestPlaces = ['Miami']; });
  await guest.click('[data-duel="again"]');
  await guest.click('.panel [data-duel-topic="us-cities"]');
  await expect(guest.locator('#raceBox')).toContainText('No code needed.');
  await expect(page.locator('[data-duel="rematch"]')).toContainText('wants to play again: US Cities! Join');
  await page.click('[data-duel="rematch"]');
  await expect(guest.locator('[data-duel="start"]')).toBeEnabled();
  await guest.click('[data-duel="start"]');
  await asks([page, guest], 'Find Miami');
  // leaving in the middle asks first, and the friend is told
  await page.click('#backHome'); await page.click('#dlgYes');
  await expect(page.locator('#scrHome')).toBeVisible();
  await expect(guest.locator('#raceBox h2')).toContainText('had to go');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('when time runs out, a pin that was not locked in still counts, and no pin is no guess; joining by link; a chosen part', async ({page}) => {
  await setup(page); await quick(page, ['Jamaica'], {round: 6000});
  await openTopic(page, 'North America', 'na-capitals');
  await page.click('.partrow [data-part="Caribbean"]');
  await page.click('#barFriends');
  await page.click('#duelBtn');
  await expect(page.locator('.duelpick [data-part="Caribbean"]'), 'the part picked on the place screen comes along').toHaveAttribute('aria-pressed', 'true');
  await page.click('#duelStart');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page, `/?test&guess=${code}`);
  await quick(guest, ['Jamaica'], {round: 6000});
  await expect(guest.locator('#chipText')).toContainText('Caribbean Capitals');
  await expect(page.locator('[data-duel="start"]')).toBeEnabled();
  await page.click('[data-duel="start"]');
  await asks([page, guest], 'Find Kingston');
  expect(await page.evaluate(() => vb.w / FULLW), 'zoomed in to the Caribbean').toBeLessThan(.5);
  await pinNear(page, 'Jamaica', 5, 0);
  await expect(page.locator('#feedback')).toContainText(/You were closer! .*didn't guess/, {timeout: 12_000});
  await expect(guest.locator('#feedback')).toContainText("You didn't guess");
  await expect(page.locator('#raceBox h2')).toHaveText('You won, 1 to 0!', {timeout: 10_000});
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('a game that never starts can be canceled, and the friend is told', async ({page}) => {
  await setup(page); await quick(page);
  const code = await host(page);
  const {p: guest} = await secondTab(page); await quick(guest);
  await joinWith(guest, code);
  await expect(page.locator('[data-duel="start"]')).toBeEnabled();
  await guest.click('[data-duel="cancel"]');
  await expect(guest.locator('#scrHome')).toBeVisible();
  await expect(page.locator('#raceBox')).toContainText('canceled the game.');
  await page.click('[data-duel="home"]');
  await expect(page.locator('#scrHome')).toBeVisible();
});

test("the other games' codes still work while Firebase doesn't have the new rules yet", async ({page}) => {
  await setup(page);
  await page.click('#barFriends'); await page.click('#raceBtn'); await page.click('.panel [data-race-topic="eu-countries"]');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest} = await secondTab(page);
  await guest.evaluate(async () => { const b = await raceBackend(); b.guess.read = async () => { throw new Error('Permission denied'); }; });
  await joinWith(guest, code);
  await expect(guest.locator('#raceBox')).toContainText('Race a friend');
  await expect(guest.locator('#raceBox')).toContainText('to start the race');
});

test("the game's rules: one pin for each place, the closer one wins, and about as close is a tie", async ({page}) => {
  await openGame(page);
  const got = await page.evaluate(async () => {
    window.WGQ_TEST.duelTimes = {round: 45000, catchup: 20000, grace: 1500, reveal: 7000}; window.WGQ_TEST.raceTimes = {count: 3000};
    const m = await loadMap('europe-landmarks'), [x, y] = m.by['Eiffel Tower'].dot;
    const r = {status: 'playing', topic: 'eu-landmarks', items: ['Eiffel Tower', 'Colosseum'], seats: {a: 'A', b: 'B'}, rounds: {0: {at: 1000}}};
    const one = duelWithPin(r, 'A', 0, [x + 10, y], 5000), two = duelWithPin(one, 'B', 0, [x + 90, y], 6000), tie = duelWithPin(one, 'B', 0, [x + 10.5, y], 6000);
    const won = q => duelScore(duelWithEnd(q, 0, 7000)).total;
    return {early: duelWithPin(r, 'A', 0, [x, y], 500), again: duelWithPin(one, 'A', 0, [x, y], 5500), stranger: duelWithPin(r, 'C', 0, [x, y], 5000),
      waits: duelWithEnd(one, 0, 20000), deadline: [duelDeadline(r, 0), duelDeadline(one, 0)], late: !!duelWithEnd(one, 0, 26500), none: duelScore(duelWithEnd(r, 0, 47500)).total,
      won: won(two), tie: won(tie), soon: duelWithNext(duelWithEnd(two, 0, 7000), 0, 13000), next: duelWithNext(duelWithEnd(two, 0, 7000), 0, 14000).rounds[1].at};
  });
  expect(got).toEqual({early: null, again: null, stranger: null, waits: null, deadline: [46000, 25000], late: true, none: {a: 0, b: 0},
    won: {a: 1, b: 0}, tie: {a: 1, b: 1}, soon: null, next: 17000});
});
