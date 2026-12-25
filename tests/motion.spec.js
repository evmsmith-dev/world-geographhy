// How things move: pressed buttons, new screens, closing panels, the streak, new stamps, and the buzz.
import { test, expect, newPlayer, mapSettled } from './helpers.js';

const moving = (page, act) => page.evaluate(async act => { // what was animated in the half second after doing something
  const seen = new Set(); new Function(act)();
  for(const t0 = performance.now(); performance.now() - t0 < 500; await new Promise(requestAnimationFrame))
    document.getAnimations().forEach(a => { const e = a.effect.target; seen.add(e.id || e.classList[0]); });
  return [...seen];
}, act);

test('buttons sink when pressed, and come back', async ({page}) => {
  await newPlayer(page);
  for(const sel of ['.rtile', '#mysteryBtn', '#homeSettings', '#homeScores']){
    const b = page.locator(sel).first(), box = await b.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(b, sel).toHaveCSS('scale', '0.96');
    await page.mouse.move(1, 1); await page.mouse.up();
    await expect(b, sel).toHaveCSS('scale', 'none');
  }
});

test('screens slide in, the page never gets wider, and a closed panel leaves nothing behind', async ({page}) => {
  await newPlayer(page);
  expect(await moving(page, "openRegion('Europe')")).toContain('scrRegion');
  expect(await moving(page, 'popLayer()')).toContain('scrHome');
  expect(await moving(page, 'openSettings()')).toContain('panel');
  expect(await moving(page, 'popLayer()')).toContain('panelaway');
  await expect(page.locator('.panel, .panelaway')).toHaveCount(0);
  const widths = await page.evaluate(async () => { const w = [innerWidth]; openRegion('Asia'); for(let i = 0; i < 20; i++){ await new Promise(requestAnimationFrame); w.push(innerWidth); } return [...new Set(w)]; });
  expect(widths, 'a phone zooms out when the page gets wider than the screen').toHaveLength(1);
});

test('with reduced motion on, nothing moves but a pressed button still shows it', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await newPlayer(page);
  await expect(page.locator('#splash')).toHaveCount(0); // the opening screen has faded out
  expect(await moving(page, "openRegion('Europe')")).toEqual([]);
  expect(await moving(page, 'openSettings()')).toEqual([]);
  expect(await moving(page, 'popLayer()')).toEqual([]);
  const b = page.locator('#regionBack'), box = await b.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down();
  await expect(b).toHaveCSS('filter', 'brightness(0.92)');
  await expect(b).toHaveCSS('scale', 'none');
  await page.mouse.move(1, 1); await page.mouse.up();
});

test('a new stamp thumps down the first time the passport opens, not the next', async ({page}) => {
  await newPlayer(page);
  await page.evaluate(async () => { await recordItem(player.id, 'eu-landmarks', 'Eiffel Tower', true); await newStamps(true); });
  await expect(page.locator('.toast')).toContainText('New passport stamp: Eiffel Tower!');
  await page.click('.toast button:has-text("See passport")');
  await expect(page.locator('[data-stamp="Eiffel Tower"]')).toHaveClass(/thump/);
  await expect(page.locator('[data-stamp="Eiffel Tower"]')).toBeInViewport();
  await page.click('.panel .x');
  await expect(page.locator('.panelaway')).toHaveCount(0);
  await page.evaluate(() => openPassport());
  await expect(page.locator('[data-stamp="Eiffel Tower"]')).not.toHaveClass(/thump/);
});

test('the streak ticks up from the day before', async ({page}) => {
  await newPlayer(page);
  await page.evaluate(() => { player.daily = {last: yesterday(), streak: 4, best: 4}; window.WGQ_TEST.dailyQuestions = [['world', 'Africa', 'find']]; });
  await page.click('#dailyBtn');
  await mapSettled(page);
  await page.evaluate(() => select('Africa'));
  await expect(page.locator('.bigstreak')).toHaveText(/5 days in a row/);
  await expect(page.locator('.tick')).toHaveAttribute('data-was', '4');
});

test('right and wrong answers buzz, until Buzz is turned off in Settings', async ({page}) => {
  await page.addInitScript(() => { window.buzzes = []; Object.defineProperty(Navigator.prototype, 'vibrate', {configurable: true, value: x => { window.buzzes.push(x); return true; }}); });
  await newPlayer(page);
  await page.evaluate(() => { sound('right'); sound('wrong'); sound('tap'); });
  expect(await page.evaluate(() => window.buzzes)).toEqual([25, [45, 50, 45]]);
  await page.click('#homeSettings');
  await page.click('#swBuzz');
  await expect(page.locator('#swBuzz')).toHaveAttribute('aria-checked', 'false');
  expect(await page.evaluate(() => { window.buzzes = []; sound('right'); return window.buzzes; })).toEqual([]);
});

test('a screen slides in only once it is filled in, and always comes in', async ({page}) => {
  await newPlayer(page);
  for(const [act, sel] of [["openRegion('Europe')", '#scrRegion'], ["enterGame('eu-countries', 'find')", '#scrPlay'], ['popAll(openScores)', '#scrScores']]){
    const changed = await page.evaluate(async ([act, sel]) => { // was anything added to the screen while it was on the move?
      const el = document.querySelector(sel); let moving = false, late = 0, started = false;
      const mo = new MutationObserver(m => { if(moving) late += m.length; }); mo.observe(el, {childList: true, subtree: true});
      new Function(act)();
      for(const t0 = performance.now(); performance.now() - t0 < 1000; await new Promise(requestAnimationFrame)){
        const a = el.getAnimations()[0]; moving = !!a && a.playState === 'running' && a.currentTime > 20; started = started || moving;
      }
      mo.disconnect(); return {late, started, left: el.getAnimations().length};
    }, [act, sel]);
    expect(changed, act).toEqual({late: 0, started: true, left: 0});
  }
  // a screen that never says it's ready still comes in
  await page.evaluate(() => { showScreen('scrHome'); });
  await expect.poll(() => page.evaluate(() => document.getElementById('scrHome').getAnimations().length)).toBe(0);
});
