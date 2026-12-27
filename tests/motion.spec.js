// How things move: pressed buttons, new screens, closing panels, the streak, new stamps, and the buzz.
import { test, expect, openGame, newPlayer, mapSettled } from './helpers.js';

// What was animated after doing something. It looks for half a second, and for want (if given) until that shows up:
// on a busy computer, going back a screen can take longer than that to begin.
const moving = (page, act, want) => page.evaluate(async ([act, want]) => {
  const seen = new Set(), note = e => seen.add(e.id || e.classList[0]), was = Element.prototype.animate, started = e => note(e.target);
  // noted as they start too: between two slow frames a whole animation can come and go
  Element.prototype.animate = function(...a){ note(this); return was.apply(this, a); };
  addEventListener('animationstart', started, true);
  new Function(act)();
  for(const t0 = performance.now(); performance.now() - t0 < (want && !seen.has(want) ? 8000 : 500); await new Promise(requestAnimationFrame))
    document.getAnimations().forEach(a => note(a.effect.target));
  Element.prototype.animate = was; removeEventListener('animationstart', started, true);
  return [...seen];
}, [act, want]);

test('buttons sink when pressed, and come back', async ({page}) => {
  await newPlayer(page);
  for(const [sel, down, dark] of [['.rtile', page.viewportSize().width < 600 ? '0px 5px' : '0px 7px', 'brightness(0.8)'], ...['#mysteryBtn', '#homeSettings', '#homeHelp'].map(b => [b, '0px 3px', 'brightness(0.8)'])]){ // a place is big, so it sinks deeper
    const b = page.locator(sel).first(), box = await b.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // noted at every frame: the iPad's browser lets go of a held mouse press by itself after a moment (a finger's press is the game's own)
    await b.evaluate(el => { const looks = window.looks = new Set(); requestAnimationFrame(function look(){ if(window.looks !== looks) return; const c = getComputedStyle(el); looks.add(`${c.translate} ${c.filter}`); requestAnimationFrame(look); }); });
    await page.mouse.down();
    await expect.poll(() => page.evaluate(() => [...window.looks]), sel).toContain(`${down} ${dark}`); // as far down as its edge is high, and darker
    await page.mouse.move(1, 1); await page.mouse.up();
    await expect(b, sel).toHaveCSS('translate', 'none');
  }
});

test('a quick finger tap shows the button pressed before anything happens, and counts once', async ({page, browserName}) => {
  await newPlayer(page);
  await expect(page.locator('.panelaway')).toHaveCount(0);
  const tap = async sel => { // what the button looked like at every frame until the tap did its work
    const b = page.locator(sel).first(); await b.evaluate(el => el.scrollIntoView({block: 'center'})); // not under the bottom bar
    const box = await b.boundingBox();
    await b.evaluate(el => {
      window.tapped = {low: 0, clicks: 0, got: []};
      for(const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) document.documentElement.addEventListener(type, e => window.tapped.got.push(`${type} ${e.pointerType || ''} ${e.isTrusted}`), {capture: true});
      el.addEventListener('click', () => window.tapped.clicks++);
      requestAnimationFrame(function look(){ if(window.tapped.clicks) return; if(el.matches('.pressed') && getComputedStyle(el).filter !== 'none') window.tapped.low++; requestAnimationFrame(look); });
    });
    if(browserName !== 'webkit') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    else await b.evaluate(el => { // in the iPad's browser the test tool's tap doesn't arrive as a finger, so send what a finger sends
      for(const type of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'touch', pointerId: 7}));
      el.click();
    });
    await expect.poll(() => page.evaluate(() => window.tapped.clicks), sel).toBe(1);
    await expect(page.locator('.pressed')).toHaveCount(0);
    const t = await page.evaluate(() => window.tapped);
    expect(t.low, `${sel} was seen pressed (the page got: ${t.got.join(', ')})`).toBeGreaterThan(0);
    expect(t.clicks, `${sel} worked once`).toBe(1);
  };
  await tap('.rtile[data-region="Europe"]');
  await expect(page.locator('#scrRegion')).toBeVisible(); await expect(page.locator('.oldscreen')).toHaveCount(0);
  await tap('#regionTabs [data-tab="eu-capitals"]');
  await expect(page.locator('#regionTabs [data-tab="eu-capitals"]')).toHaveAttribute('aria-selected', 'true');
  await tap('.modebig[data-mode="find"]');
  await expect(page.locator('#scrPlay')).toBeVisible(); await mapSettled(page);
  const asked = await page.textContent('#findQ');
  await tap('#skipBtn');
  await expect(page.locator('#findQ')).not.toHaveText(asked);
  const was = await page.getAttribute('#soundBtn', 'aria-pressed');
  await tap('#soundBtn');
  await expect(page.locator('#soundBtn')).toHaveAttribute('aria-pressed', was === 'true' ? 'false' : 'true');
});

test('the buttons a new player meets sink clearly, too', async ({page}) => {
  await openGame(page);
  const press = async sel => { // down like under a finger, until it has sunk
    const b = page.locator(sel).first(); await b.evaluate(el => el.classList.add('pressed'));
    await expect(b, sel).toHaveCSS('translate', '0px 5px'); await expect(b, sel).toHaveCSS('scale', '0.95'); await expect(b, sel).toHaveCSS('filter', 'brightness(0.8)');
    await b.evaluate(el => el.classList.remove('pressed')); await expect(b, sel).toHaveCSS('translate', 'none');
  };
  await press('#addPlayer'); await page.click('#addPlayer');
  await press('[data-av="3"]'); await press('#pForm button[type=submit]');
  await page.fill('#pName', 'Ama'); await page.click('#pForm button[type=submit]');
  await press('#helpOk');
});

test('a finger that starts to scroll on a button does not press it', async ({page}) => {
  await newPlayer(page);
  const seen = await page.locator('.rtile').first().evaluate(async el => {
    const send = type => el.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'touch', pointerId: 5}));
    send('pointerdown'); const first = el.matches('.pressed'); await new Promise(r => setTimeout(r, 15)); send('pointercancel');
    await new Promise(r => setTimeout(r, 120)); return [first, el.matches('.pressed')];
  });
  expect(seen).toEqual([false, false]);
  await expect(page.locator('#scrHome')).toBeVisible();
});

test('screens slide in, the page never gets wider, and a closed panel leaves nothing behind', async ({page}) => {
  await newPlayer(page);
  expect(await moving(page, "openRegion('Europe')", 'scrRegion')).toContain('scrRegion');
  expect(await moving(page, 'popLayer()', 'scrHome')).toContain('scrHome');
  await expect(page.locator('.oldscreen')).toHaveCount(0);
  expect(await moving(page, 'openSettings()', 'panel')).toContain('panel');
  expect(await moving(page, 'popLayer()', 'panelaway')).toContain('panelaway');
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
  await expect(b).toHaveCSS('filter', 'brightness(0.88)');
  await expect(b).toHaveCSS('scale', 'none');
  await expect(b).toHaveCSS('translate', 'none');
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

test('the old screen stays until the new one is filled in, then dissolves: never an empty page in between', async ({page}) => {
  await newPlayer(page);
  await expect(page.locator('.oldscreen')).toHaveCount(0); // the move to the home screen is over, or its copy would be the one measured
  for(const [act, sel] of [["openRegion('Europe')", '#scrRegion'], ["enterGame('eu-countries', 'find')", '#scrPlay'], ['popLayer()', '#scrRegion'], ['popAll(openScores)', '#scrScores'], ['popAll()', '#scrHome']]){
    const seen = await page.evaluate(async ([act, sel]) => {
      const el = document.querySelector(sel), old = () => document.querySelector('.oldscreen'), opacity = () => old() ? +getComputedStyle(old()).opacity : 0;
      let late = 0, uncovered = false, came = false, last = performance.now(); // things added to the new screen once the old one has started to go
      // (what comes after SCREEN_WAIT doesn't count: the game stops waiting then, on purpose, and a busy computer can take that long)
      const began = performance.now(), mo = new MutationObserver(m => { if(opacity() < .9 && performance.now() - began < SCREEN_WAIT) late += m.length; }); mo.observe(el, {childList: true, subtree: true});
      new Function(act)();
      // for a second, or longer if the new screen takes longer to come (up to 8 seconds, on a busy computer)
      for(const t0 = performance.now(); performance.now() - t0 < (el.hidden || old() ? 8000 : 1000); await new Promise(requestAnimationFrame)){
        const now = performance.now();
        if(!el.hidden && !came){ came = true; if(!old() && now - last < 200) uncovered = true; } // the moment it shows, the old one is still over it
        last = now;
      }
      mo.disconnect(); return {late, uncovered, left: !!old(), shown: !el.hidden};
    }, [act, sel]);
    expect(seen, act).toEqual({late: 0, uncovered: false, left: false, shown: true});
  }
  // a screen that never says it's ready still shows
  await page.evaluate(() => { showScreen('scrRegion'); });
  await expect(page.locator('.oldscreen')).toHaveCount(0);
});

test('a quick second tap does not land on the next screen before it shows', async ({page}) => {
  await newPlayer(page);
  const hit = await page.evaluate(() => { openRegion('Europe'); const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e.className; });
  expect(hit).toBe('oldscreen');
});
