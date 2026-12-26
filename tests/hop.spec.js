// Border Hop: two players race from one country to another, hopping across borders. Like the Race a friend tests, these
// use the game's local stand-in for Firebase (window.WGQ_RACE_BACKEND = 'local'), so two tabs play the way two phones would.
import { test, expect, newPlayer, goHome, openGame, openTopic, tapPlace, mapSettled } from './helpers.js';

// two short trips on the Europe map: Portugal → France is 2 hops (through Spain), United Kingdom → Belgium is 2 (a boat hop to France)
const TRIPS = [{s: 'Portugal', g: 'France', best: 2}, {s: 'United Kingdom', g: 'Belgium', best: 2}];
async function quick(p, extra = {}, trips = TRIPS){
  await p.evaluate(([times, trips]) => { window.WGQ_TEST.hopTimes = times; window.WGQ_TEST.hopTrips = trips; }, [{count: 400, reveal: 2500, lock: 300, ...extra}, trips]);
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
  await page.click('#barFriends');
  await page.click('#hopBtn');
  await page.click(`.panel [data-hop-topic="${topic}"]`);
  await expect(page.locator('#raceBox .racecode')).toBeVisible();
  return (await page.locator('#raceBox .racecode').textContent()).trim();
}
async function joinWith(p, typed){
  await p.click('#barFriends');
  await p.fill('#friendCodeIn', typed);
  await p.click('#friendJoinForm button[type=submit]');
}
const setup = async page => {
  await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'local'; });
  await newPlayer(page);
};
const classOf = (p, n) => p.locator(`#map path[data-n="${n}"]`).getAttribute('class');
const trailOf = p => p.evaluate(() => HOP.path.slice());
async function startGame(page, guest){
  await expect(page.locator('[data-hop="start"]')).toBeEnabled();
  await page.click('[data-hop="start"]');
  for(const p of [page, guest]) await expect(p.locator('#findQ .hoproute')).toBeVisible({timeout: 15_000});
  for(const p of [page, guest]) await expect(p.locator('#selLabel')).toContainText('Can you do it in', {timeout: 15_000});
  await mapSettled(page); await mapSettled(guest);
}

test('Border Hop only shows up once online play is set up', async ({page}) => {
  await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'off'; });
  await newPlayer(page);
  await openTopic(page, 'Europe', 'eu-countries');
  await expect(page.locator('#barFriends')).toBeHidden();
});

test('two players hop from country to country: only neighbors, boat hops, going back, stars, the shortest way, and the end', async ({page}) => {
  await setup(page);
  await openTopic(page, 'Oceania', 'oc-countries');
  await page.click('#barFriends');
  await expect(page.locator('#friendPlace')).toContainText('Oceania');
  await expect(page.locator('#hopBtn'), 'no land borders in Oceania, so a map gets picked first').not.toContainText('Oceania');
  await goHome(page);
  await openTopic(page, 'Europe', 'eu-countries');
  await page.click('#barFriends');
  await expect(page.locator('#hopBtn')).toContainText('Countries of Europe');
  await goHome(page); await quick(page);
  const code = await startHosting(page);
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  await expect(page.locator('#raceBox')).toContainText('Europe · 2 trips');

  const {p: guest, errors} = await secondTab(page); await quick(guest);
  await joinWith(guest, code.toLowerCase());
  await expect(guest.locator('#raceBox')).toContainText('to start');
  // the host turns on the helper glow for the friend, and both see it
  await page.click('[data-glow="b"][data-on="true"]');
  await expect(guest.locator('#raceBox')).toContainText('Your map has the helper glow.');
  await startGame(page, guest);

  // the boat hops are drawn on the map, one dashed line with a 🚢 each, and named in the key
  const boats = await page.evaluate(() => [...document.querySelectorAll('#hopBoats line')].map(l => l.dataset.route));
  expect(boats).toContain('United Kingdom|France');
  expect(boats).toHaveLength(await page.evaluate(() => BORDERS.europe.sea.length));
  await expect(page.locator('#hopBoats .hopboat')).toHaveCount(boats.length);
  await expect(page.locator('#legend')).toContainText('Boat hop');
  // trip 1: Portugal → France
  await expect(page.locator('#findQ')).toContainText('Portugal → France');
  await expect(page.locator('#selLabel')).toContainText('Can you do it in 2?');
  await expect.poll(() => classOf(page, 'Portugal')).toContain('hophere');
  await expect.poll(() => classOf(page, 'France')).toContain('hopgoal');
  // the glow lights up the guest's neighbors (Spain), not the host's
  await expect.poll(() => classOf(guest, 'Spain')).toContain('hophint');
  expect(await classOf(page, 'Spain')).not.toContain('hophint');

  // a country that doesn't touch: no hop, and a moment's wait
  await tapPlace(page, 'Italy');
  await expect(page.locator('#feedback')).toContainText("Italy doesn't touch Portugal");
  expect(await trailOf(page)).toEqual(['Portugal']);
  await page.waitForTimeout(400);
  // the long way round, then back along the trail, then Undo
  await tapPlace(page, 'Spain');
  await expect(page.locator('#feedback')).toContainText('Hop to Spain! 1 hop.');
  await tapPlace(page, 'Andorra');
  await expect.poll(() => trailOf(page)).toEqual(['Portugal', 'Spain', 'Andorra']);
  await tapPlace(page, 'Spain');
  await expect(page.locator('#feedback')).toContainText('Back to Spain.');
  await expect.poll(() => trailOf(page)).toEqual(['Portugal', 'Spain']);
  await page.click('[data-hop="undo"]');
  await expect.poll(() => trailOf(page)).toEqual(['Portugal']);
  // the shortest way: 3 stars
  await tapPlace(page, 'Spain');
  await tapPlace(page, 'France');
  await expect(page.locator('#feedback')).toContainText('You made it to France in 2 hops! ⭐⭐⭐');
  await expect(guest.locator('#sub')).toContainText('got there! ✅');
  await expect(guest.locator('#selLabel')).toContainText('Hurry!');
  // the guest goes the long way: 3 hops, 2 stars
  for(const n of ['Spain', 'Andorra', 'France']) await tapPlace(guest, n);
  // both there: the trip is over, with the shortest way, and how both did
  await expect(page.locator('#feedback')).toContainText('You found the shortest way!');
  await expect(guest.locator('#feedback')).toContainText('Portugal → Spain → France, 2 hops');
  await expect(guest.locator('#feedback')).toContainText('You: 3 hops ⭐⭐');
  await expect.poll(() => classOf(guest, 'Spain')).toContain('ok');
  await expect(page.locator('#tally')).toContainText('You ⭐ 3');

  // trip 2: United Kingdom → Belgium, with a boat hop
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('United Kingdom → Belgium', {timeout: 15_000});
  for(const p of [page, guest]) await expect(p.locator('#selLabel')).toContainText('Trip 2 of 2', {timeout: 15_000});
  await tapPlace(guest, 'France');
  await expect(guest.locator('#feedback')).toContainText('🚢 Boat hop! Hop to France!');
  await tapPlace(guest, 'Belgium');
  await expect(guest.locator('#feedback')).toContainText('in 2 hops! ⭐⭐⭐');
  await tapPlace(page, 'Ireland');
  await tapPlace(page, 'France');
  await tapPlace(page, 'Belgium');
  await expect(page.locator('#feedback')).toContainText('You: 3 hops ⭐⭐ · ');

  // the end: 5 stars each, so the faster player wins
  for(const p of [page, guest]) await expect(p.locator('#raceBox h2')).toBeVisible({timeout: 15_000});
  const heads = [await page.locator('#raceBox h2').textContent(), await guest.locator('#raceBox h2').textContent()];
  expect(heads.filter(h => h.startsWith('You won! Same stars'))).toHaveLength(1);
  await expect(page.locator('.hoplist tbody tr')).toHaveCount(2);
  await expect(page.locator('.hoplist')).toContainText('Portugal → France');

  // the next game, no new code: the guest picks another map, and the host joins it from the end screen
  await guest.evaluate(() => { window.WGQ_TEST.hopTrips = [{s: 'Chile', g: 'Brazil', best: 2}]; });
  await guest.click('[data-hop="again"]');
  await guest.click('.panel [data-hop-topic="sa-countries"]');
  await expect(guest.locator('#raceBox')).toContainText('can join from their screen. No code needed.');
  await expect(page.locator('[data-hop="rematch"]')).toContainText('wants to hop across South America! Join');
  await page.click('[data-hop="rematch"]');
  await expect(guest.locator('[data-hop="start"]')).toBeEnabled();
  await page.click('[data-hop="cancel"]');
  await expect(page.locator('#scrHome')).toBeVisible();
  await expect(guest.locator('#raceBox')).toContainText('canceled the game.');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('a join link joins the game, running out of time saves the trail so far, and leaving ends it for both', async ({page}) => {
  await setup(page); await quick(page, {round: 4000}, TRIPS.slice(0, 1));
  const code = await startHosting(page);
  const guest = await page.context().newPage(), errors = [];
  guest.on('pageerror', e => errors.push(e.message));
  await guest.goto(`/?test&hop=${code}`);
  await expect(guest.locator('#raceBox')).toContainText('to start', {timeout: 15_000});
  expect(new URL(guest.url()).search, 'the code leaves the address once used').toBe('?test');
  await quick(guest, {round: 4000}, TRIPS.slice(0, 1));
  await startGame(page, guest);
  await tapPlace(page, 'Spain');
  // nobody gets there: the trip ends when the time is up, and the shortest way is shown
  for(const p of [page, guest]) await expect(p.locator('#feedback')).toContainText('A shortest way (in blue): Portugal → Spain → France', {timeout: 15_000});
  await expect(page.locator('#feedback')).toContainText("You: didn't get there");
  await expect.poll(() => classOf(page, 'France')).toContain('mate');
  for(const p of [page, guest]) await expect(p.locator('#raceBox h2')).toHaveText("It's a tie, 0 ⭐ each!", {timeout: 15_000});

  // another game, and the guest leaves partway
  await page.click('[data-hop="rematch"]');
  await expect(guest.locator('[data-hop="rematch"]')).toContainText('wants to play again! Join'); // whoever picks first gets the Start button
  await guest.click('[data-hop="rematch"]');
  await startGame(page, guest);
  await guest.click('#backHome');
  await expect(guest.locator('.panel').filter({has: guest.locator('#dlgYes')})).toContainText('The game ends for both of you.');
  await guest.click('#dlgYes');
  await expect(guest.locator('#scrHome')).toBeVisible();
  await expect(page.locator('#raceBox h2')).toContainText('had to go');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test("the game's rules: a trail starts at the start, is saved once, only while the time lasts, and stars count hops", async ({page}) => {
  await openGame(page);
  const got = await page.evaluate(() => {
    WGQ_TEST.hopTimes = {round: 90000, catchup: 30000, grace: 1500, longest: 40};
    const trip = {s: 'Portugal', g: 'France', best: 2};
    const r = {trips: [trip], seats: {a: 'u1', b: 'u2'}, status: 'playing', rounds: {0: {at: 1000}}};
    const a = hopWithResult(r, 'u1', 0, ['Portugal', 'Spain', 'France'], 5000, 6000);
    return [
      a && a.rounds[0].a.done, a && a.rounds[0].a.ms,
      hopWithResult(a, 'u1', 0, ['Portugal', 'Spain', 'France'], 4000, 7000), // only once
      hopWithResult(r, 'u3', 0, ['Portugal', 'France'], 4000, 7000), // not a player
      hopWithResult(r, 'u2', 0, ['Spain', 'France'], 4000, 7000), // doesn't start at the start
      hopWithResult(r, 'u2', 0, ['Portugal', 'Spain'], 0, 7000).rounds[0].b.done, // not there yet: saved, not done
      hopWithResult(r, 'u2', 0, ['Portugal', 'Spain', 'France'], 4000, 500), // before the start
      hopDeadline(a, 0), hopWithResult(a, 'u2', 0, ['Portugal', 'Spain', 'France'], 4000, 6000 + 30000 + 1600), // after the catch-up time
      hopRoundOver(a, 0, 20000), hopRoundOver(a, 0, 6000 + 31500),
      hopStars(trip, {done: true, path: ['Portugal', 'Spain', 'France']}), hopStars(trip, {done: true, path: ['Portugal', 'Spain', 'Andorra', 'France']}),
      hopStars(trip, {done: true, path: ['Portugal', 'Spain', 'Andorra', 'Spain', 'France'].slice(0, 5)}), hopStars(trip, {done: false, path: ['Portugal']}),
      hopWithGlow({...r, status: 'joined'}, 'u1', 'b', true).glow.b, hopWithGlow({...r, status: 'joined'}, 'u2', 'b', true),
    ];
  });
  expect(got).toEqual([true, 5000, null, null, null, false, null, 36000, null, false, true, 3, 2, 1, 0, true, null]);
});

test('the trips are picked from the borders: a start and a goal a few hops apart, no tiny places', async ({page}) => {
  await openGame(page);
  const trips = await page.evaluate(async () => {
    const out = {};
    for(const tid of ['eu-countries', 'sa-countries', 'na-countries']){
      const ts = await hopPickTrips(tid), g = hopGraph(TOPIC[tid].map);
      out[tid] = ts.map(t => ({...t, check: hopShortest(g, t.s, t.g).length - 1, tiny: !!(MAPDATA[TOPIC[tid].map].by[t.s].dot || MAPDATA[TOPIC[tid].map].by[t.g].dot)}));
    }
    return out;
  });
  for(const [tid, ts] of Object.entries(trips)){
    expect(ts, tid).toHaveLength(5);
    for(const t of ts){
      expect(t.best, `${tid}: ${t.s} → ${t.g}`).toBe(t.check);
      expect(t.best).toBeGreaterThanOrEqual(2);
      expect(t.best).toBeLessThanOrEqual(6);
      expect(t.tiny).toBe(false);
    }
  }
});

test('mixed trips: from one landmark to another, a mountain range to cross, and a landmark to visit on the way', async ({page}) => {
  const trips = [
    {s: 'United Kingdom', g: 'Italy', best: 2, sl: 'Stonehenge', gl: 'Colosseum'},
    {s: 'Belgium', g: 'Poland', best: 2, via: 'Alps', vk: 'feature', vc: ['Austria', 'France', 'Germany', 'Italy', 'Liechtenstein', 'Slovenia', 'Switzerland']},
    {s: 'Spain', g: 'Germany', best: 4, via: 'Colosseum', vk: 'landmark', vc: ['Italy']},
  ];
  await setup(page); await quick(page, {}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await expect(page.locator('#hopMix')).toBeChecked(); // Mix it up is on to begin with
  await page.click('.panel [data-hop-topic="eu-countries"]');
  await expect(page.locator('#raceBox')).toContainText('landmarks, ⛰️ stops and 🚧 closed places mixed in');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {}, trips);
  await joinWith(guest, code);
  await expect(page.locator('[data-hop="start"]')).toBeEnabled();
  await page.click('[data-hop="start"]');
  for(const p of [page, guest]) await expect(p.locator('#selLabel')).toContainText('First, tap the country Stonehenge is in', {timeout: 15_000});
  await mapSettled(page); await mapSettled(guest);

  // trip 1: Stonehenge → the Colosseum. The goal isn't shown until 💡 Where?
  await expect(page.locator('#findQ')).toContainText('Stonehenge → Colosseum');
  expect(await classOf(page, 'Italy')).not.toContain('hopgoal');
  await tapPlace(page, 'France');
  await expect(page.locator('#feedback')).toContainText("Stonehenge isn't there");
  await page.waitForTimeout(400);
  await tapPlace(page, 'United Kingdom');
  await expect(page.locator('#feedback')).toContainText('Yes! Stonehenge is in United Kingdom. Now hop to the Colosseum!');
  await page.click('[data-hop="hint"]');
  await expect(page.locator('#feedback')).toContainText('The Colosseum is in Italy');
  await expect.poll(() => classOf(page, 'Italy')).toContain('hopgoal');
  await tapPlace(page, 'France'); await tapPlace(page, 'Italy');
  await expect(page.locator('#feedback')).toContainText('in 2 hops! ⭐⭐'); // asked where: 2 stars at most
  await expect(page.locator('#feedback')).not.toContainText('⭐⭐⭐');
  // the guest misses the start 3 times: it's shown, then the shortest way gets 3 stars
  for(const n of ['Spain', 'Germany', 'Poland']){ await tapPlace(guest, n); await guest.waitForTimeout(400); }
  await expect(guest.locator('#feedback')).toContainText('Stonehenge is in United Kingdom. Start there');
  await tapPlace(guest, 'France'); await tapPlace(guest, 'Italy');
  for(const p of [page, guest]) await expect(p.locator('#feedback')).toContainText('the Colosseum is in Italy. A shortest way');
  await expect(guest.locator('#feedback')).toContainText('You: 2 hops ⭐⭐⭐');
  await expect(guest.locator('#feedback')).toContainText('2 hops ⭐⭐ (💡 asked where, so ⭐⭐ at most)');

  // trip 2: cross the Alps, drawn on the map
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('Cross the Alps on the way ☐', {timeout: 15_000});
  await expect(page.locator('#hopStop')).toHaveClass(/hopfeature mtn/);
  await tapPlace(page, 'Germany');
  await expect(page.locator('#feedback')).toContainText('You crossed the Alps! ✅');
  await expect(page.locator('#findQ')).toContainText('Cross the Alps on the way ✅');
  await tapPlace(page, 'Poland');
  await expect(page.locator('#feedback')).toContainText('in 2 hops! ⭐⭐⭐');
  for(const n of ['Netherlands', 'Germany', 'Poland']) await tapPlace(guest, n);
  await expect(guest.locator('#feedback')).toContainText('You: 3 hops ⭐⭐');

  // trip 3: visit the Colosseum on the way. Getting to the goal first doesn't count; coming back to it does.
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('Visit the Colosseum on the way ☐', {timeout: 15_000});
  await tapPlace(page, 'France'); await tapPlace(page, 'Germany');
  await expect(page.locator('#feedback')).toContainText("You're in Germany, but don't forget the Colosseum!");
  for(const n of ['Switzerland', 'Italy', 'Austria', 'Germany']) await tapPlace(page, n);
  await expect(page.locator('#feedback')).toContainText('You made it to Germany in 6 hops! ⭐');
  for(const n of ['France', 'Italy', 'Switzerland', 'Germany']) await tapPlace(guest, n);
  for(const p of [page, guest]) await expect(p.locator('#raceBox h2')).toBeVisible({timeout: 15_000});
  await expect(guest.locator('#raceBox h2')).toHaveText('You won, 8 ⭐ to 6 ⭐!');
  await expect(page.locator('.hoplist')).toContainText('Stonehenge → Colosseum');
  await expect(page.locator('.hoplist')).toContainText('🎒 Alps');
  // the host asked where on trip 1: 2 hops (the shortest) but ⭐⭐, and both end screens say why
  for(const p of [page, guest]){
    await expect(p.locator('.hoplist tbody tr').first()).toContainText('2 hops💡⭐⭐');
    await expect(p.locator('.hophintnote')).toContainText('asked Where? to find a landmark, so that trip could earn ⭐⭐ at most');
  }
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('a closed trip: the Alps are closed, their countries can\'t be hopped into, and the shortest way goes around', async ({page}) => {
  // Denmark → Poland is 2 hops through Germany. With the Alps closed, Germany is closed too: around by Norway and Russia.
  const trips = [{s: 'Denmark', g: 'Poland', best: 3, no: 'Alps', nc: ['Austria', 'France', 'Germany', 'Italy', 'Liechtenstein', 'Slovenia', 'Switzerland']}];
  await setup(page); await quick(page, {}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await page.click('.panel [data-hop-topic="eu-countries"]');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {}, trips);
  await joinWith(guest, code);
  await startGame(page, guest);
  await mapSettled(page); await mapSettled(guest);
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('🚧 The Alps are closed! Go around them.');
  await expect(page.locator('#hopStop')).toHaveClass(/hopfeature mtn closed/);
  expect(await classOf(page, 'Germany')).toContain('hopclosed');
  await expect(page.locator('#legend')).toContainText('Closed');
  await tapPlace(page, 'Germany');
  await expect(page.locator('#feedback')).toContainText('Germany is closed, because the Alps are. Find a way around!');
  expect(await trailOf(page)).toEqual(['Denmark']);
  await page.waitForTimeout(800);
  for(const n of ['Norway', 'Russia']) await tapPlace(page, n);
  // a country that touches one further back on the trail: it says how to get there
  await tapPlace(page, 'Sweden');
  await expect(page.locator('#feedback')).toContainText("Sweden doesn't touch Russia, where you are now. Tap Norway to go back there first, then hop to Sweden!");
  await page.waitForTimeout(800);
  await tapPlace(page, 'Poland');
  await expect(page.locator('#feedback')).toContainText('You made it to Poland in 3 hops! ⭐⭐⭐');
  for(const n of ['Sweden', 'Finland', 'Russia', 'Poland']) await tapPlace(guest, n);
  for(const p of [page, guest]) await expect(p.locator('#feedback')).toContainText(': Denmark → Norway → Russia → Poland, 3 hops', {timeout: 15_000});
  await expect(guest.locator('#feedback')).toContainText('You: 4 hops ⭐⭐');
  for(const p of [page, guest]) await expect(p.locator('#raceBox h2')).toBeVisible({timeout: 15_000});
  await expect(page.locator('.hoplist')).toContainText('🚧 Alps closed');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('mixed trips are picked fairly: the fewest hops through the stop, landmarks in their own countries', async ({page}) => {
  await openGame(page);
  const got = await page.evaluate(async () => {
    const out = [];
    for(const tid of ['eu-countries', 'af-countries', 'as-countries', 'na-countries', 'sa-countries']){
      const ts = await hopPickTrips(tid, [], true), map = TOPIC[tid].map, g = hopGraph(map), lm = MAPDATA[map + '-landmarks'];
      out.push({tid, n: ts.length, kinds: ts.map(hopKind), bad: ts.filter(t => hopShortestTrip(g, t).length - 1 !== t.best || (t.sl && (lm.by[t.sl].country[0] !== t.s || lm.by[t.gl].country[0] !== t.g)) || (t.vc && (t.vc.includes(t.s) || t.vc.includes(t.g) || !hopSimple(hopShortestTrip(g, t))))
        // closed: the start and the goal are open, and going around takes 1 to 3 more hops than the usual way
        || (t.nc && (t.nc.includes(t.s) || t.nc.includes(t.g) || !(t.best > hopShortest(g, t.s, t.g).length - 1 && t.best <= hopShortest(g, t.s, t.g).length + 2))))});
    }
    // a stop's shortest way never doubles back (a trail can't go through a country twice): North America's Sierra Nevada
    // used to be picked for trips like Belize → Mexico → the United States → Mexico → Guatemala
    const ng = hopGraph('namerica'), back = [];
    for(let k = 0; k < 40; k++) for(const t of await hopPickTrips('na-countries', [], true)) if(t.via && !hopSimple(hopShortestTrip(ng, t))) back.push(hopShortestTrip(ng, t).join(' → '));
    out.push({tid: 'na-countries, 40 games', n: 5, bad: back});
    // a trail that skips the stop doesn't count, and asking where a landmark is caps the stars at 2
    WGQ_TEST.hopTimes = {round: 90000, catchup: 30000, grace: 1500, longest: 40};
    const trip = {s: 'Spain', g: 'Germany', best: 4, via: 'Colosseum', vk: 'landmark', vc: ['Italy']};
    const r = {trips: [trip], seats: {a: 'u1', b: 'u2'}, status: 'playing', rounds: {0: {at: 1000}}};
    const skip = hopWithResult(r, 'u1', 0, ['Spain', 'France', 'Germany'], 4000, 5000).rounds[0].a;
    const visit = hopWithResult(r, 'u1', 0, ['Spain', 'France', 'Italy', 'Switzerland', 'Germany'], 4000, 5000, true).rounds[0].a;
    // a trail through a closed country doesn't count
    const shut = {s: 'Morocco', g: 'Egypt', best: 9, no: 'Sahara', nc: ['Algeria', 'Libya']};
    const r2 = {trips: [shut], seats: {a: 'u1', b: 'u2'}, status: 'playing', rounds: {0: {at: 1000}}};
    const through = hopWithResult(r2, 'u1', 0, ['Morocco', 'Algeria', 'Libya', 'Egypt'], 4000, 5000).rounds[0].a;
    const rec = hopNewRecord({uid: 'u1', avatar: 0, topic: 'af-countries', trips: [shut], now: 0, mix: true});
    return {out, skip: skip.done, visit: [visit.done, visit.hint, hopStars(trip, visit)], plain: hopStars({s: 'A', g: 'B', best: 1}, {done: true, path: ['A', 'B']}),
      through: [through.done, hopStars(shut, {done: true, path: ['Morocco', 'Algeria', 'Libya', 'Egypt']})], v: rec.v,
      kinds: await Promise.all(Array.from({length: 6}, () => hopPickTrips('af-countries', [], true).then(ts => ts.map(hopKind).join(','))))};
  });
  for(const t of got.out){
    expect(t.n, t.tid).toBe(5);
    expect(t.bad, t.tid).toEqual([]);
  }
  expect(got.out.find(t => t.tid === 'eu-countries').kinds).toEqual(['plain', 'closed', 'landmark', 'stop', 'closed']);
  for(const k of got.kinds) expect(k, 'Africa always has closed trips').toBe('plain,closed,landmark,stop,closed');
  expect(got.through, 'through a closed country').toEqual([false, 0]);
  expect(got.v, 'a game with closed trips needs this version of the game').toBe(4);
  expect(got.skip).toBe(false);
  expect(got.visit).toEqual([true, true, 2]);
  expect(got.plain).toBe(3);
});

test('World Trip: from one continent to another through a gateway, with the map changing on the way', async ({page}) => {
  // Portugal → Morocco: Spain, then a boat across the Strait of Gibraltar to Africa. Then France → the Pyramids of Giza.
  const trips = [{s: 'Portugal', g: 'Morocco', best: 2}, {s: 'Greece', g: 'Egypt', best: 4, gl: 'Pyramids of Giza'}];
  await setup(page); await quick(page, {}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await page.click(`.panel [data-hop-topic="world-trip"]`);
  await expect(page.locator('#raceBox')).toContainText('World Trip');
  await expect(page.locator('#raceBox')).toContainText('across the continents');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {}, trips);
  await joinWith(guest, code);
  await startGame(page, guest);

  // trip 1 starts on the Europe map, with signs on the gateway countries
  await expect(page.locator('#chipText')).toContainText('World Trip · Europe');
  await expect(page.locator('#hopGates text').filter({hasText: 'Africa'}).first()).toBeAttached();
  await tapPlace(page, 'Spain');
  await expect(page.locator('[data-hop-gate="Morocco"]')).toBeVisible();
  await page.click('[data-hop-gate="Morocco"]');
  await expect(page.locator('#feedback')).toContainText('🚢 Crossing to Africa!');
  await expect(page.locator('#feedback')).toContainText('You made it to Morocco in 2 hops! ⭐⭐⭐');
  await expect(page.locator('#chipText')).toContainText('World Trip · Africa');
  // Undo from the other side goes back to Europe's map (the guest hops into Africa, then back)
  await tapPlace(guest, 'Spain'); await guest.click('[data-hop-gate="Morocco"]');
  await expect(guest.locator('#chipText')).toContainText('World Trip · Africa');
  for(const p of [page, guest]) await expect(p.locator('#feedback')).toContainText('A shortest way', {timeout: 15_000});

  // trip 2: a landmark on another continent; across the land gateway from Turkey to Egypt… via Israel
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('Greece → Pyramids of Giza', {timeout: 15_000});
  await expect(page.locator('#chipText')).toContainText('World Trip · Europe');
  await page.click('[data-hop-gate="Turkey"]');
  await expect(page.locator('#chipText')).toContainText('World Trip · Asia');
  await page.click('[data-hop="undo"]');
  await expect(page.locator('#chipText')).toContainText('World Trip · Europe');
  await page.click('[data-hop-gate="Cyprus"]');
  await expect(page.locator('#feedback')).toContainText('Crossing to Asia!');
  await tapPlace(page, 'Lebanon'); await tapPlace(page, 'Israel');
  await page.click('[data-hop-gate="Egypt"]');
  await expect(page.locator('#feedback')).toContainText('where the Pyramids of Giza is');
  await expect(page.locator('#chipText')).toContainText('World Trip · Africa');
  expect(errors, 'errors on the second tab').toEqual([]);
});

test("World Trip: a tiny country's sign to another continent sits beside its tap circle, not over it", async ({page}) => {
  const trips = [{s: 'Ethiopia', g: 'Yemen', best: 2}];
  await setup(page); await quick(page, {}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await page.click(`.panel [data-hop-topic="world-trip"]`);
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {}, trips);
  await joinWith(guest, code); await startGame(page, guest);
  const at = await page.evaluate(() => {
    const t = [...document.querySelectorAll('#hopGates text')].find(t => Math.abs(+t.getAttribute('y') - ITEM.Djibouti.dot[1]) < 1);
    return t && {x: +t.getAttribute('x'), dot: ITEM.Djibouti.dot[0], side: t.classList.contains('side')};
  });
  expect(at, "Djibouti's sign").toBeTruthy();
  expect(at.side).toBe(true);
  expect(at.x).toBeGreaterThan(at.dot);
  // Djibouti, then Sudan (which touches Ethiopia, further back): it says where you are and how to get there
  await tapPlace(page, 'Djibouti');
  await expect(page.locator('#feedback')).toContainText('Hop to Djibouti!');
  await page.waitForTimeout(300);
  await tapPlace(page, 'Sudan');
  await expect(page.locator('#feedback')).toContainText("Sudan doesn't touch Djibouti, where you are now. Tap Ethiopia to go back there first");
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('World Trip picks 3 trips between continents, a country, a landmark and a country, a few hops long', async ({page}) => {
  await openGame(page);
  const got = await page.evaluate(async () => {
    const ts = await hopPickTrips(HOP_WORLD), {g, where} = hopWorldGraph();
    return ts.map(t => ({kind: hopKind(t), apart: where[t.s] !== where[t.g], ok: hopShortest(g, t.s, t.g).length - 1 === t.best, best: t.best}));
  });
  expect(got.map(t => t.kind)).toEqual(['plain', 'landmark', 'plain']);
  for(const t of got){ expect(t.apart).toBe(true); expect(t.ok).toBe(true); expect(t.best).toBeGreaterThanOrEqual(4); expect(t.best).toBeLessThanOrEqual(10); }
});

test('World Trip: a closed place shows on its own continent\'s map, and its countries can\'t be hopped into', async ({page}) => {
  const trips = [{s: 'Denmark', g: 'Morocco', best: 9, no: 'Alps', nc: ['Austria', 'France', 'Germany', 'Italy', 'Liechtenstein', 'Slovenia', 'Switzerland']},
    {s: 'Portugal', g: 'Kenya', best: 9, no: 'Sahara', nc: ['Algeria', 'Chad', 'Egypt', 'Libya', 'Mali', 'Mauritania', 'Niger', 'Sudan']}];
  await setup(page); await quick(page, {round: 4000, worldRound: 4000}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await page.click(`.panel [data-hop-topic="world-trip"]`);
  await expect(page.locator('#raceBox')).toContainText('across the continents, one with 🚧 a closed place');
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {round: 4000, worldRound: 4000}, trips);
  await joinWith(guest, code); await startGame(page, guest);
  // the Alps are on the Europe map, where the trip starts
  await expect(page.locator('#findQ')).toContainText('🚧 The Alps are closed! Go around them.');
  await expect(page.locator('#hopStop')).toHaveClass(/closed/);
  await expect(page.locator('#legend')).toContainText('Closed');
  await tapPlace(page, 'Germany');
  await expect(page.locator('#feedback')).toContainText('Germany is closed, because the Alps are.');
  expect(await trailOf(page)).toEqual(['Denmark']);
  // the Sahara is on the Africa map: starting in Europe, nothing is drawn over Europe
  for(const p of [page, guest]) await expect(p.locator('#findQ')).toContainText('🚧 The Sahara is closed! Go around it.', {timeout: 20_000});
  await expect(page.locator('#hopStop')).toHaveCount(0);
  expect(errors, 'errors on the second tab').toEqual([]);
});

test('World Trip with Mix it up: a stop on the way, a landmark, then a closed place, each one possible', async ({page}) => {
  test.setTimeout(120_000);
  await openGame(page);
  const got = await page.evaluate(async () => {
    await hopPickTrips(HOP_WORLD, [], true); // loads every continent's map
    const {g, where} = hopWorldGraph(), bad = [], kinds = new Set(), closed = new Set(), stops = new Set();
    for(let k = 0; k < 60; k++){
      const ts = await hopPickTrips(HOP_WORLD, [], true);
      kinds.add(ts.map(hopKind).join(','));
      for(const t of ts){
        const usual = hopShortest(g, t.s, t.g).length - 1, way = hopShortestTrip(g, t);
        if(where[t.s] === where[t.g] || !way.length || way.length - 1 !== t.best || !hopTrailOk(t, way)) bad.push(t);
        if(t.no){ // the closure is in the way, and not too far round
          closed.add(t.no);
          if(t.nc.includes(t.s) || t.nc.includes(t.g) || !(t.best > usual && t.best <= usual + 3 && t.best <= 12)) bad.push(t);
        }
        if(t.via){ // the stop is on the way, or close to it
          stops.add(t.vk);
          if(t.vc.includes(t.s) || t.vc.includes(t.g) || !hopSimple(way) || !(t.best >= usual && t.best <= usual + 3 && t.best <= 12)) bad.push(t);
        }
      }
    }
    const rec = hopNewRecord({uid: 'u1', avatar: 0, topic: HOP_WORLD, trips: (await hopPickTrips(HOP_WORLD, [], true)), now: 0, mix: true});
    return {bad, kinds: [...kinds], closed: closed.size, stops: [...stops].sort(), v: rec.v, plain: (await hopPickTrips(HOP_WORLD, [], false)).some(t => t.no || t.via)};
  });
  expect(got.bad).toEqual([]);
  expect(got.kinds).toEqual(['stop,landmark,closed']);
  expect(got.closed, 'different places get closed').toBeGreaterThan(3);
  expect(got.stops, 'mountains and deserts, and landmarks, to go through').toEqual(['feature', 'landmark']);
  expect(got.v).toBe(4);
  expect(got.plain, 'no stops or closed trips without Mix it up').toBe(false);
});

test('World Trip keeps Mix it up: a mountain range to cross on the way, drawn on its own continent', async ({page}) => {
  const alps = ['Austria', 'France', 'Germany', 'Italy', 'Liechtenstein', 'Slovenia', 'Switzerland'];
  const trips = [{s: 'Denmark', g: 'Morocco', best: 9, via: 'Alps', vk: 'feature', vc: alps}];
  await setup(page); await quick(page, {round: 4000, worldRound: 4000}, trips);
  await page.click('#barFriends'); await page.click('#hopBtn');
  await expect(page.locator('.panel #hopMix')).toBeChecked();
  await page.click(`.panel [data-hop-topic="world-trip"]`);
  await expect(page.locator('#raceBox')).toContainText('across the continents, one with 🎒 a stop on the way');
  await expect(page.locator('#raceBox')).toContainText('🎒 Stop: go through the mountains, desert or landmark on the way.');
  expect(await page.evaluate(() => HOP.rec.mix), 'the game is saved as mixed').toBe(true);
  const code = (await page.locator('#raceBox .racecode').textContent()).trim();
  const {p: guest, errors} = await secondTab(page); await quick(guest, {round: 4000, worldRound: 4000}, trips);
  await joinWith(guest, code); await startGame(page, guest);
  await expect(page.locator('#findQ')).toContainText('Cross the Alps on the way');
  await expect(page.locator('#hopStop')).toHaveClass(/mtn/);
  await tapPlace(page, 'Germany');
  await expect(page.locator('#feedback')).toContainText('You crossed the Alps!');
  expect(errors, 'errors on the second tab').toEqual([]);
});
