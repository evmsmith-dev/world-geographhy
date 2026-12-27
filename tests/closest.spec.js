// Closest Guess: tap where a place is on a map that doesn't show it; the closer the tap, the more points
import {test, expect, newPlayer, openTopic, mapSettled} from './helpers.js';

// tap the map this many map steps right of and below where the place really is
async function guessNear(page, n, dx = 0, dy = 0){
  await mapSettled(page);
  const [x, y] = await page.evaluate(([n, dx, dy]) => { const s = window.WGQ_TEST.guessSpot(T, ITEM[n]), r = svg.getBoundingClientRect();
    return [r.left + (s[0] + dx - vb.x) / vb.w * r.width, r.top + (s[1] + dy - vb.y) / vb.h * r.height]; }, [n, dx, dy]);
  await page.touchscreen.tap(x, y);
}
const playWith = (page, places) => page.evaluate(p => { window.WGQ_TEST.closestPlaces = p; }, places);

test('Closest Guess: a pin that can be moved, points for how close it is, and a best score', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Europe', 'eu-landmarks');
  await playWith(page, ['Eiffel Tower', 'Colosseum']);
  await page.click('.closestbtn');
  await expect(page.locator('#chipText')).toContainText('Place 1 of 2 · Landmarks of Europe');
  await expect(page.locator('#findQ')).toContainText('Find the Eiffel Tower');
  await expect(page.locator('#map .st:visible'), "the map doesn't show the landmarks").toHaveCount(0);
  await expect(page.locator('#lockGuess')).toBeDisabled();
  await guessNear(page, 'Eiffel Tower', 200, -100);
  await expect(page.locator('.gpin')).toHaveCount(1);
  await expect(page.locator('.gtarget'), 'nothing is given away before the guess is locked in').toHaveCount(0);
  await guessNear(page, 'Eiffel Tower'); // changed my mind
  await expect(page.locator('.gpin')).toHaveCount(1);
  await page.click('#lockGuess');
  await expect(page.locator('#feedback')).toContainText("Bullseye!");
  await expect(page.locator('#feedback')).toContainText("+100 points. It's in France.");
  await expect(page.locator('.gtarget')).toHaveCount(1);
  await expect(page.locator('#tally')).toHaveText('100 points');
  await guessNear(page, 'Eiffel Tower', 100, 0); // too late: the pin stays
  await expect(page.locator('#tally')).toHaveText('100 points');
  await page.click('#lockGuess');
  await expect(page.locator('#findQ')).toContainText('Find the Colosseum');
  await expect(page.locator('.gpin, .gtarget')).toHaveCount(0);
  await guessNear(page, 'Colosseum', 0, -150);
  await page.click('#lockGuess');
  await expect(page.locator('#feedback')).toContainText(/You were \d+ miles away: \+\d\d points/);
  await expect(page.locator('#lockGuess')).toHaveText('See your score');
  await page.click('#lockGuess');
  await expect(page.locator('#dailyDoneH')).toHaveText(/^You scored 1\d\d points!$/);
  await expect(page.locator('.grows > span')).toHaveCount(2);
  const score = (await page.textContent('#dailyDoneH')).match(/\d+/)[0];
  await page.click('#dailyHome');
  await expect(page.locator('.closestbtn')).toContainText(`Best ${score}`);
  await expect(page.locator('#regionStats'), 'a bullseye counts as learned, a miss counts for nothing').toContainText('1 of 20 learned');
  // the next game on the map is an ordinary one again
  await page.click('.modebig[data-mode="find"]');
  await expect(page.locator('#map .st.dot:visible')).toHaveCount(20);
});

test('Closest Guess: when zoomed in, the map moves to show the place; the arrow keys move the pin', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'United States', 'us-cities');
  await playWith(page, ['Miami']);
  await page.click('.closestbtn');
  await expect(page.locator('#findQ')).toContainText('Find Miami');
  await mapSettled(page);
  await page.evaluate(() => setVB({x: 0, y: 0, w: 250})); // the northwest corner
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.gpin')).toHaveCount(1);
  await page.click('#lockGuess');
  await expect(page.locator('#feedback')).toContainText('That was a tricky one!');
  await mapSettled(page);
  expect(await page.evaluate(() => { const m = svg.getBoundingClientRect(), r = document.querySelector('.gtarget').getBoundingClientRect(); return r.left >= m.left - 1 && r.right <= m.right + 1 && r.top >= m.top - 1 && r.bottom <= m.bottom + 1; }), 'Miami can be seen').toBe(true);
});

test('Closest Guess: capitals, and only the part that was chosen', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'North America', 'na-capitals');
  await page.click('.partrow [data-part="Caribbean"]');
  await expect(page.locator('.closestbtn')).toHaveAttribute('data-part', 'Caribbean');
  await page.click('.closestbtn');
  await expect(page.locator('#findQ')).toContainText('the capital of');
  const {qs, off, w} = await page.evaluate(() => ({qs: DAILY.qs.length, off: DAILY.qs.filter(q => !T.parts.Caribbean.includes(q.n)).length, w: vb.w / FULLW}));
  expect(qs).toBe(5); expect(off).toBe(0); expect(w, 'zoomed in to the Caribbean').toBeLessThan(.5);
  // countries and flags aren't small places, so they don't have it
  await page.click('#backHome');
  await page.click('[data-tab="na-countries"]');
  await expect(page.locator('.clockbtn')).toHaveAttribute('data-clock', 'na-countries');
  await expect(page.locator('.closestbtn')).toHaveCount(0);
});

test('Closest Guess: the distances are the real ones, on every map', async ({page}) => {
  await newPlayer(page);
  // real distances in miles between city centers (great circle); the maps are drawn to within a few miles
  const REAL = [['eu-capitals', 'France', 'Italy', 687], ['af-capitals', 'Egypt', 'Kenya', 2190], ['as-capitals', 'Japan', 'India', 3630], ['oc-capitals', 'Australia', 'New Zealand', 1445],
    ['na-capitals', 'Canada', 'Mexico', 2240], ['sa-capitals', 'Peru', 'Argentina', 1950], ['us-cities', 'New York', 'Los Angeles', 2446], ['us-cities', 'Seattle', 'Anchorage', 1440], ['us-cities', 'San Francisco', 'Honolulu', 2395],
    ['sa-landmarks', 'Galápagos Islands', 'Mitad del Mundo', 823], ['sa-landmarks', 'Easter Island', 'Machu Picchu', 2561]]; // two islands in boxes of their own
  for(const [tid, a, b, want] of REAL){
    const got = await page.evaluate(async ([tid, a, b]) => { const W = window.WGQ_TEST, t = W.TOPIC[tid], m = await W.loadMap(t.map); return W.guessMiles(t, m.by[a], W.guessSpot(t, m.by[b])); }, [tid, a, b]);
    expect(Math.abs(got - want) / want, `${a} to ${b}: ${Math.round(got)} miles, really ${want}`).toBeLessThan(.02);
  }
  // for every place: right on it is 100, a fingertip off is still a good score, and the far corner of the map is nearly nothing
  const bad = await page.evaluate(async () => {
    const W = window.WGQ_TEST, out = [];
    for(const t of W.TOPICS.filter(t => W.GUESS_TOPIC_RE.test(t.id))){
      const m = await W.loadMap(t.map), f = W.guessFrame(t, m, null);
      for(const it of m.items){
        const s = W.guessSpot(t, it), pts = at => W.guessPoints(t, it, W.guessMiles(t, it, at), f);
        const corner = [s[0] < m.w / 2 ? m.w * .95 : m.w * .05, s[1] < m.h / 2 ? m.h * .95 : m.h * .05];
        if(pts(s) !== 100 || pts([s[0] + 14, s[1]]) < 85 || !(pts(corner) < 20)) out.push(`${t.id} ${it.n}: ${pts(s)}, ${pts([s[0] + 14, s[1]])}, ${pts(corner)}`);
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('Closest Guess: 100 points on a national park stamps it in the Park Ranger book', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'United States', 'us-parks');
  await playWith(page, ['Everglades National Park', 'Dry Tortugas National Park', 'Zion National Park']);
  await page.click('.closestbtn');
  for(const [n, dx] of [['Everglades', 0], ['Dry Tortugas', 0], ['Zion', 150]]){ // a park with an outline, a park that's a point, and a miss
    await expect(page.locator('#findQ')).toContainText(`Find ${n}`);
    await guessNear(page, `${n} National Park`, dx);
    await page.click('#lockGuess');
    if(!dx) await expect(page.locator('#feedback')).toContainText('+100 points');
    await page.click('#lockGuess');
  }
  await expect(page.locator('#dailyDoneH')).toContainText('You scored');
  await expect(page.locator('.toast')).toContainText('park stamp');
  await page.click('#dailyHome');
  await page.click('[data-passport="ranger"]');
  await expect(page.locator('.passport .stamp.on')).toHaveCount(2);
  await expect(page.locator('[data-stamp="Everglades National Park"], [data-stamp="Dry Tortugas National Park"]')).toHaveCount(2);
});
