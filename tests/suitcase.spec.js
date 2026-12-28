// Lost Suitcase: read the clues, pick a flight, and catch the suitcase at the fifth stop
import {test, expect, newPlayer} from './helpers.js';

const WAY = ['Japan', 'Egypt', 'Peru', 'France', 'Kenya', 'Iceland']; // where it starts, then its five stops
async function chase(page, level = 'easy', way = WAY){
  await page.evaluate(w => { window.WGQ_TEST.suitRoute = w; }, way);
  await page.click('#suitcaseBtn');
  await page.click(`[data-level="${level}"]`);
  await expect(page.locator('#suitClues li')).toHaveCount(1);
}
async function fly(page, n){
  await page.click(`[data-fly="${n}"]`);
  await expect(page.locator(`[data-fly="${n}"]`)).toHaveAttribute('aria-pressed', 'true');
  await page.click('#suitGo');
  await expect(page.locator('#suitOn')).toBeVisible();
}

test('Lost Suitcase: a chase with a wrong flight, then a perfect one for the badge', async ({page}) => {
  await newPlayer(page);
  await chase(page);
  await expect(page.locator('#suitFlights button')).toHaveCount(3);
  await expect(page.locator('#suitClues b')).not.toBeEmpty();
  const wrong = await page.evaluate(() => CHASE.names.find(n => n !== 'Egypt'));
  await fly(page, wrong);
  await expect(page.locator('#suitSheet')).toContainText('No suitcase here');
  await page.click('#suitOn');
  await expect(page.locator('#suitClues li'), 'a wrong flight brings another clue').toHaveCount(2);
  await expect(page.locator('#suitClues')).toContainText('North Africa');
  await expect(page.locator(`[data-fly="${wrong}"]`)).toBeDisabled();
  await page.click('#suitMore');
  await expect(page.locator('#suitClues li')).toHaveCount(3);
  await expect(page.locator('#suitMore')).toHaveCount(0);
  for(const [i, n] of WAY.slice(1).entries()){
    await fly(page, n);
    await expect(page.locator('#suitSheet h2')).toHaveText(i < 4 ? 'It was here!' : 'You caught it!');
    await expect(page.locator('#suitFound .on')).toHaveCount(i + 1);
    await page.click('#suitOn');
  }
  await expect(page.locator('#suitEndP')).toHaveText('You caught it in 6 flights. Can you do it in 5?');
  await expect(page.locator('#suitStars')).toHaveAttribute('aria-label', '2 of 3 stars');
  await expect(page.locator('#suitWent li')).toHaveText(WAY.slice(1));
  expect(await page.evaluate(() => (player.badges || {}).suitcase), 'no badge with a wrong flight').toBeFalsy();
  await page.click('#suitAgain');
  await page.click('[data-level="easy"]');
  for(const n of WAY.slice(1)){ await fly(page, n); await page.click('#suitOn'); }
  await expect(page.locator('#suitStars')).toHaveAttribute('aria-label', '3 of 3 stars');
  await expect(page.locator('.toast')).toContainText('New badge: Case Closed!');
  await page.click('.toast .ghost');
  await page.click('#suitHome');
  await expect(page.locator('#scrHome')).toBeVisible();
  await expect(page.locator('#navBar')).toBeVisible();
  // saved on the device
  expect(await page.evaluate(async () => (await DB.get('players', player.id)).suitcase)).toEqual({easy: {n: 2, best: 0}});
  await page.click('#suitcaseBtn');
  await expect(page.locator('[data-level="easy"]')).toContainText('Caught 2 times');
});

test('Lost Suitcase: a flight can be picked on the map', async ({page}) => {
  await newPlayer(page);
  await chase(page, 'tricky');
  await expect(page.locator('#suitFlights button')).toHaveCount(4);
  await expect.poll(() => page.evaluate(() => !suitMove && suitPins.length), 'the map has stopped moving').toBe(4);
  const at = await page.evaluate(() => { const p = suitPins.find(p => p.n === 'Egypt'), r = suitCv.getBoundingClientRect(); return [r.left + p.box[0] + p.box[2] / 2, r.top + p.box[1] + p.box[3] / 2]; });
  await page.touchscreen.tap(...at);
  await expect(page.locator('#suitGo')).toHaveText('Fly to Egypt');
});

test('Lost Suitcase: Expert has 6 flights, and their names stay apart on the map', async ({page}) => {
  await newPlayer(page);
  await chase(page, 'expert');
  await expect(page.locator('#suitFlights button')).toHaveCount(6);
  await expect.poll(() => page.evaluate(() => !suitMove && suitPins.length)).toBe(6);
  while(await page.locator('#suitMore').isVisible()) await page.click('#suitMore'); // every clue open leaves the least room for the map
  const touching = await page.evaluate(() => {
    const real = CHASE.flights, hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3], out = [];
    for(let i = 0; i < 100; i++){ // other flights each time
      CHASE.flights = suitFlights('Egypt').map(n => ({n, at: suitSpot(n, CHASE.at.x)}));
      suitMove = null; suitView = suitWanted(); suitDraw();
      suitPins.forEach((p, i) => suitPins.slice(i + 1).forEach(q => { if(hit(p.box, q.box)) out.push(`${p.n} on ${q.n}`); }));
    }
    CHASE.flights = real; suitDraw();
    return out;
  });
  expect(touching).toEqual([]);
  for(const n of WAY.slice(1)){ await fly(page, n); await page.click('#suitOn'); }
  await expect(page.locator('#suitStars')).toHaveAttribute('aria-label', '3 of 3 stars');
  expect(await page.evaluate(async () => (await DB.get('players', player.id)).suitcase)).toEqual({expert: {n: 1, best: 0}});
});

test('Lost Suitcase: every country has true clues that don\'t give its name away, and flights that can be told apart', async ({page}) => {
  await newPlayer(page);
  const bad = await page.evaluate(async () => {
    await suitLoad();
    const out = [], all = Object.keys(SUIT_PLACES), drawn = new Set(suitLand.map(l => l.n));
    if(all.length < 60) out.push(`only ${all.length} countries`);
    for(const n of all){
      const p = SUIT_PLACES[n];
      if(!drawn.has(n)) out.push(`${n} is not on the map`);
      if(!suitFlag(n) || !p.fact || !p.where) out.push(`${n} is missing its flag, fact or part of the world`);
      for(const pic of p.pics) if(!(await fetch(picSrc(pic))).ok) out.push(`${pic} has no drawing`);
      for(const level of ['easy', 'tricky', 'expert']) for(let i = 0; i < 12; i++) for(const c of suitClues(n, level)){ // some kinds are picked at random
        if(!c.text || /undefined|null|false|this country's? is the/.test(c.small + c.text)) out.push(`${n}: ${c.small} ${c.text}`);
        if(!/starts with/.test(c.small) && c.text !== 'Southern Africa' && givesAway(c.text, n)) out.push(`${n} is given away: ${c.text}`);
      }
    }
    for(const level of ['easy', 'tricky', 'expert']) for(let i = 0; i < 300; i++){
      const start = all[i % all.length], route = suitRoute(start, level), want = SUIT_LEVELS[level].flights;
      if(new Set([start, ...route]).size !== 6) out.push(`a country twice: ${start}, ${route}`);
      CHASE = {level, start, here: start, route};
      for(const n of route){
        const clues = suitClues(n, level, 'says'), f = suitFlights(n, clues);
        if(clues.length !== (level === 'easy' ? 3 : 4)) out.push(`${n} has ${clues.length} clues: ${clues.map(c => c.kind)}`);
        for(const c of clues) if(c.on) for(const x of f) if(x !== n && c.on.includes(x)) out.push(`${c.text} is true for ${x} too, not only ${n}`);
        if(f.length !== want || new Set(f).size !== want || !f.includes(n)) out.push(`${level} flights to ${n}: ${f}`);
        if(f.filter(x => x !== n && SUIT_PLACES[x].group === SUIT_PLACES[n].group).length > SUIT_LEVELS[level].alike) out.push(`${level}: too many on one continent: ${f}`);
        if(level === 'easy' && f.some(x => x !== n && (x[0] === n[0] || SUIT_PLACES[x].group === SUIT_PLACES[n].group))) out.push(`too alike: ${f}`);
        CHASE.here = n;
      }
    }
    CHASE = null;
    return [...new Set(out)];
  });
  expect(bad).toEqual([]);
});

test('Lost Suitcase: the clues about land, water and lines are true, and two stops in a row begin differently', async ({page}) => {
  await newPlayer(page);
  const bad = await page.evaluate(async () => {
    await suitLoad();
    const out = [], all = Object.keys(SUIT_PLACES), get = async f => (await fetch(`data/${f}.json`)).json(), known = new Set((await get('maps/world')).items.map(x => x.n));
    for(const m of ['africa', 'asia', 'europe', 'namerica', 'samerica', 'oceania']) for(const x of (await get(`maps/${m}-geo`)).items) known.add(x.n);
    for(const {all: list} of Object.values(SUIT_LAND)) for(const [x, on] of Object.entries(list)){
      if(!known.has(x)) out.push(`${x} is not in Land & Water`);
      for(const n of on.split(/ \| |, /)) if(!all.includes(n)) out.push(`${x}: ${n} is not in the game`);
    }
    const land = await get('suitcase-map'); // each line crosses exactly the countries it says, on the map the player sees
    for(const [name, {lat, lng, on, near}] of Object.entries(SUIT_LINES)){
      const at = 10 * (lat != null ? lat : lng), off = lat != null ? 1 : 0;
      const crossed = all.filter(n => land[n].some(ring => { const v = ring.filter((_, i) => i % 2 === off); return Math.min(...v) < at && Math.max(...v) > at; }));
      if(crossed.sort().join() !== [...on].sort().join()) out.push(`${name} crosses ${crossed}, not ${on}`);
      if(near.some(n => on.includes(n) || !all.includes(n))) out.push(`${name}: near ${near}`);
    }
    const kinds = new Set();
    for(const n of all) for(let i = 0; i < 20; i++){
      const first = suitClues(n, 'easy')[0].kind, next = suitClues(n, 'easy', first)[0].kind; kinds.add(first);
      if(first === next) out.push(`${n} can only begin with ${first}`);
    }
    if([...kinds].sort().join() !== 'land,line,pic,says') out.push(`kinds: ${[...kinds]}`);
    return [...new Set(out)];
  });
  expect(bad).toEqual([]);
});

test('Lost Suitcase: a clue about a line draws it on the map', async ({page}) => {
  await newPlayer(page);
  await chase(page);
  const drawn = await page.evaluate(() => {
    const red = () => { const d = suitC.getImageData(0, 0, suitCv.width, suitCv.height).data; let k = 0; for(let i = 0; i < d.length; i += 4) if(d[i] === 179 && d[i + 1] === 38 && d[i + 2] === 30) k++; return k; };
    const out = {};
    for(const [n, kind] of [['Kenya', 'line'], ['Ghana', 'line'], ['Kenya', 'says']]){
      CHASE.route[CHASE.stop] = n;
      do suitStop(); while(CHASE.clues[0].kind !== kind);
      suitMove = null; suitView = suitWanted(); suitDraw(); out[n + ' ' + kind] = red() > 100;
    }
    return out;
  });
  expect(drawn).toEqual({'Kenya line': true, 'Ghana line': true, 'Kenya says': false});
});

test('Lost Suitcase: the animal that lost it is the same from the start to the end, and a new chase says whose it is', async ({page}) => {
  await newPlayer(page);
  await page.evaluate(w => { window.WGQ_TEST.suitRoute = w; }, WAY);
  await page.click('#suitcaseBtn');
  const seen = [];
  for(let i = 0; i < 2; i++){
    const who = (await page.locator('#suitWho').textContent()).match(/^(\w+)'s suitcase got on the wrong plane!/)[1], face = await page.locator('#suitWho svg').innerHTML();
    seen.push(who);
    await page.click('[data-level="easy"]');
    await expect(page.locator('#suitTitle')).toHaveText(`${who}'s suitcase`);
    for(const n of WAY.slice(1)){ await fly(page, n); await page.click('#suitOn'); }
    await expect(page.locator('#suitEndH')).toHaveText(`${who} says thank you!`);
    expect(await page.locator('#suitEndH svg').innerHTML(), 'the same picture').toBe(face);
    if(await page.locator('.toast .ghost').isVisible()) await page.click('.toast .ghost');
    await page.click('#suitAgain');
    await expect(page.locator('#suitStart')).toBeVisible();
  }
  expect(seen[0], 'a different animal the next time').not.toBe(seen[1]);
});

test('Lost Suitcase: leaving in the middle of a flight goes home, and the next chase starts fresh', async ({page}) => {
  await newPlayer(page);
  await chase(page);
  await page.click('[data-fly="Egypt"]');
  await page.click('#suitGo');
  await page.goBack(); // Android's back button
  await expect(page.locator('#scrHome')).toBeVisible();
  await page.waitForTimeout(2500); // the plane would have landed by now
  await expect(page.locator('#scrSuitcase')).toBeHidden();
  await chase(page);
  await expect(page.locator('#suitFound .on')).toHaveCount(0);
  await page.click('#suitBack2');
  await expect(page.locator('#scrHome')).toBeVisible();
});

test('Lost Suitcase: there is always a way out in view: at the start, during a chase and after it', async ({page}) => {
  await newPlayer(page);
  const inView = async (sel, where) => {
    const b = await page.locator(sel).boundingBox(), size = page.viewportSize();
    expect(b.y, `${sel} ${where}`).toBeGreaterThanOrEqual(0); expect(b.y + b.height, `${sel} ${where}`).toBeLessThanOrEqual(size.height);
    expect(b.x, `${sel} ${where}`).toBeGreaterThanOrEqual(0); expect(b.x + b.width, `${sel} ${where}`).toBeLessThanOrEqual(size.width);
  };
  await page.click('#suitcaseBtn');
  await inView('#suitBack', 'at the start');
  await page.click('#suitBack');
  await expect(page.locator('#scrHome')).toBeVisible();
  await chase(page, 'easy');
  await inView('#suitBack2', 'while picking');
  await fly(page, 'Egypt');
  await inView('#suitBack2', 'after landing');
  await page.click('#suitBack2');
  await expect(page.locator('#scrHome')).toBeVisible();
  await chase(page, 'easy');
  for(const n of WAY.slice(1)){ await fly(page, n); await page.click('#suitOn'); }
  await expect(page.locator('#suitEnd')).toBeVisible();
  for(const size of [page.viewportSize(), {width: 384, height: 780}, {width: 360, height: 600}, {width: 320, height: 568}, {width: 844, height: 390}]){
    await page.setViewportSize(size);
    await page.evaluate(() => { document.querySelector('#suitEnd').scrollTop = 0; });
    for(const sel of ['#suitHome', '#suitAgain']) await inView(sel, `at the end, ${size.width} by ${size.height}, without scrolling`);
  }
  await page.click('#suitHome');
  await expect(page.locator('#scrHome')).toBeVisible();
});

test('Lost Suitcase: everything fits on the screen, on a small phone and turned sideways too', async ({page}) => {
  await newPlayer(page);
  await chase(page, 'expert');
  while(await page.locator('#suitMore').count()) await page.click('#suitMore');
  await page.click('[data-fly="Egypt"]');
  for(const size of [page.viewportSize(), {width: 360, height: 600}, {width: 844, height: 390}, {width: 1080, height: 810}]){
    await page.setViewportSize(size);
    const where = `at ${size.width} by ${size.height}`;
    await page.locator('#suitGo').scrollIntoViewIfNeeded();
    for(const sel of ['#suitGo', '#suitMap', '#suitBack2', '#suitClues']){
      const b = await page.locator(sel).boundingBox();
      expect(b.x, `${sel} ${where}`).toBeGreaterThanOrEqual(-1); expect(b.x + b.width, `${sel} ${where}`).toBeLessThanOrEqual(size.width + 1);
      expect(b.y, `${sel} ${where}`).toBeGreaterThanOrEqual(-1); expect(b.y + b.height, `${sel} ${where}`).toBeLessThanOrEqual(size.height + 1);
    }
    expect((await page.locator('#suitMap').boundingBox()).height, `the map ${where}`).toBeGreaterThan(110);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `sideways scrolling ${where}`).toBeLessThanOrEqual(0);
  }
});
