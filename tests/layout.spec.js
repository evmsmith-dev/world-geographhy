// Screen layout: nothing important is hidden, cut off or pushed off the screen, on phone and iPad.
import { test, expect, newPlayer, goHome, openTopic, startMode, mapSettled } from './helpers.js';

const box = (page, sel) => page.locator(sel).first().boundingBox();

test('home: the first card stays clear of the player\'s name, for a new player and a returning one, whichever way the screen is turned', async ({page}) => {
  const gap = () => page.evaluate(() => document.querySelector('#homeGroups button').getBoundingClientRect().top - document.getElementById('homePlayer').getBoundingClientRect().bottom);
  const {width, height} = page.viewportSize();
  await newPlayer(page);
  for(const first of ['.upnext', '#dailyBtn']){
    if(first === '#dailyBtn') await page.evaluate(async () => { player.daily = {last: '2026-01-01', streak: 1}; await DB.put('players', player); await renderHome(); });
    await expect(page.locator('#homeGroups button').first()).toHaveClass(first === '.upnext' ? /upnext/ : /dailybtn/);
    for(const size of [{width, height}, {width: height, height: width}]){
      await page.setViewportSize(size);
      expect(await gap(), `${first} at ${size.width} wide`).toBeGreaterThanOrEqual(8); // the button's raised edge needs room too
    }
  }
});

test('the place screen: tabs fit, and the column is centered', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Europe', 'eu-countries');
  const cut = await page.$$eval('#regionTabs button', bs => bs.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent));
  expect(cut, 'tab names that are cut off').toEqual([]);
  await expect.poll(() => page.evaluate(() => { const r = document.getElementById('regionTabs').getBoundingClientRect(); return Math.abs(r.left - (innerWidth - r.right)); }), 'space left and right of the tabs, once the screen has slid in').toBeLessThan(3);
});

for(const [region, topic] of [['Europe', 'eu-countries'], ['South America', 'sa-countries'], ['North America', 'na-geo'], ['Asia', 'as-flags']]){
  test(`${region}: during Find it the whole game fits on the screen and the zoom buttons don't cover the map`, async ({page}) => {
    await newPlayer(page);
    await openTopic(page, region, topic);
    await startMode(page, 'find');
    await page.waitForTimeout(500); // the map sizes itself to the screen
    const map = await box(page, '#map'), zoom = await box(page, '.zoom'), bar = await box(page, '#play');
    expect(zoom.y, 'zoom buttons start below the map').toBeGreaterThanOrEqual(map.y + map.height - 1);
    const vh = page.viewportSize().height;
    expect(map.y + map.height, 'the map ends on the screen').toBeLessThanOrEqual(vh);
    expect(bar.y, 'the question starts on the screen').toBeLessThan(vh);
    const extra = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(extra, 'pixels the page can scroll').toBeLessThanOrEqual(10);
  });
}

// what the map shows, in map units, and how far its box is from filling the space it has
const view = page => page.evaluate(() => { const r = svg.getBoundingClientRect(), p = svg.parentElement.getBoundingClientRect();
  return {vb: {...vb}, VW, VH, side: p.width - r.width, shape: Math.abs(vb.h / vb.w - r.height / r.width), box: {x: r.left, y: r.top, w: r.width, h: r.height}}; });
const inside = v => v.vb.x >= -.01 && v.vb.x + v.vb.w <= v.VW + .01;

test('South America: the map goes from side to side, all of it shows, and zoomed in there is no empty strip beside it', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'South America', 'sa-countries');
  await startMode(page, 'find');
  await mapSettled(page);
  let v = await view(page);
  const start = v.box;
  expect(v.side, 'space beside the map').toBeLessThan(1);
  expect(v.shape, 'the view has the shape of the box').toBeLessThan(.01);
  expect(v.vb.w, 'the whole map shows').toBeGreaterThanOrEqual(v.VW);
  expect(v.vb.h).toBeGreaterThanOrEqual(v.VH - .01);
  expect(v.vb.x + v.vb.w / 2, 'the map is in the middle').toBeCloseTo(v.VW / 2, 1);
  await expect(page.locator('#zOut')).toBeDisabled();
  for(let i = 0; i < 3; i++){ await page.click('#zIn'); await mapSettled(page); }
  v = await view(page);
  expect(v.side).toBeLessThan(1);
  expect(inside(v), 'only the map shows, from side to side').toBe(true);

  // the screen turns: the map still fills its box, around the same spot
  const {width, height} = page.viewportSize(), mid = v.vb.x + v.vb.w / 2;
  await page.setViewportSize({width: height, height: width});
  await expect.poll(async () => (await view(page)).shape, {message: 'the view has the shape of the turned box (the iPad\'s browser takes a moment to tell the page it turned)'}).toBeLessThan(.01);
  await mapSettled(page);
  v = await view(page);
  expect(v.side).toBeLessThan(1);
  expect(Math.abs(v.vb.x + v.vb.w / 2 - mid), 'the same spot in the middle').toBeLessThan(v.VW * .15);
  await page.setViewportSize({width, height});
  await expect.poll(async () => { const now = await view(page); return now.shape < .01 && Math.abs(now.box.w - start.w) < 1; }, {message: 'turned back'}).toBe(true);
  await mapSettled(page);
  await page.click('#zFit'); await mapSettled(page);
  await expect(page.locator('#zFit')).toBeDisabled();
  expect((await view(page)).vb.h).toBeGreaterThanOrEqual(v.VH - .01);
});

test('South America: the map follows the fingers when it is dragged and pinched', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'South America', 'sa-countries');
  await startMode(page, 'find');
  await mapSettled(page);
  for(let i = 0; i < 2; i++){ await page.click('#zIn'); await mapSettled(page); }
  const {box} = await view(page), cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const at = (x, y) => page.evaluate(([x, y]) => toSvg(x, y), [x, y]);
  const finger = (type, id, x, y) => page.evaluate(([type, id, x, y]) => {
    if(type === 'pointerdown') svg.setPointerCapture = () => {}; // made-up fingers can't be captured
    svg.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true})); }, [type, id, x, y]);
  const near = (a, b, what) => { expect(Math.abs(a[0] - b[0]), what).toBeLessThan(2); expect(Math.abs(a[1] - b[1]), what).toBeLessThan(2); };

  const held = await at(cx, cy);
  await finger('pointerdown', 1, cx, cy); await finger('pointermove', 1, cx + 30, cy + 20);
  near(await at(cx + 30, cy + 20), held, 'the spot under the finger moves with it');
  await finger('pointerup', 1, cx + 30, cy + 20);

  const spot = await at(cx, cy), before = (await view(page)).vb.w;
  await finger('pointerdown', 1, cx - 30, cy); await finger('pointerdown', 2, cx + 30, cy);
  await finger('pointermove', 1, cx - 45, cy); await finger('pointermove', 2, cx + 45, cy);
  near(await at(cx, cy), spot, 'the spot between the fingers stays there');
  expect((await view(page)).vb.w / before, 'fingers half again as far apart: half again as big').toBeCloseTo(1 / 1.5, 1);
  await finger('pointerup', 1, cx - 45, cy); await finger('pointerup', 2, cx + 45, cy);
});
