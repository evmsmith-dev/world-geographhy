// The passport and the Park Ranger book: pages that turn.
import { test, expect, newPlayer } from './helpers.js';

const count = page => page.locator('.bcount');
async function openBook(page, which = 'passport'){
  await page.evaluate(async which => { await recordItem(player.id, 'eu-landmarks', 'Eiffel Tower', true); await itemsSaved(); await openPassport(which); }, which);
  await expect(count(page)).toHaveText('Cover');
  await expect.poll(() => page.evaluate(() => document.querySelector('.bookpanel').getAnimations().length), 'the book has come up').toBe(0);
}
// drag across the page, from and to a part of its width
async function swipe(page, from, to){
  const b = await page.locator('.book').boundingBox(), y = b.y + b.height * .3;
  await page.mouse.move(b.x + b.width * from, y); await page.mouse.down();
  await page.mouse.move(b.x + b.width * to, y, {steps: 8});
  await page.mouse.up();
  await expect(page.locator('.bpage.turning')).toHaveCount(0);
}

// a swipe with exact times, however slow the computer is: moves are [part of the width, milliseconds after the finger lands]
async function timedSwipe(page, from, moves, up){
  await page.evaluate(([from, moves, up]) => {
    const book = document.querySelector('.book'), b = book.getBoundingClientRect(), at = performance.now();
    book.setPointerCapture = () => {}; // a made-up finger can't be captured
    const send = (type, part, ms) => { const e = new PointerEvent(type, {pointerId: 7, isPrimary: true, bubbles: true, buttons: type === 'pointerup' ? 0 : 1, clientX: b.x + b.width * part, clientY: b.y + b.height * .3}); Object.defineProperty(e, 'timeStamp', {value: at + ms}); book.dispatchEvent(e); };
    send('pointerdown', from, 0); for(const [part, ms] of moves) send('pointermove', part, ms); send('pointerup', moves.at(-1)[0], up);
    delete book.setPointerCapture;
  }, [from, moves, up]);
  await expect(page.locator('.bpage.turning')).toHaveCount(0);
}

test('the pages turn with Back and Next, the arrow keys, the tabs and the list on the first page', async ({page}) => {
  await newPlayer(page);
  await openBook(page);
  await expect(page.locator('.bprev')).toBeDisabled();
  await page.click('.bcover [data-turn]');
  await expect(count(page)).toHaveText('1 of 15');
  await page.click('.btoc [data-part="Asia"]');
  await expect(page.locator('.ppage.open h3')).toHaveText('Asia 0 of 16 · Page 1 of 2');
  await expect(page.locator('.btabs [aria-current]')).toHaveText('Asia');
  await expect(page.locator('.btabs [aria-current]')).toBeInViewport({ratio: 1});
  for(let i = 0; i < 3; i++) await page.locator('.bnext').evaluate(b => b.click()); // faster than the pages turn
  await expect(page.locator('.bpage.turning')).toHaveCount(0);
  await expect(count(page)).toHaveText('10 of 15');
  await page.keyboard.press('ArrowLeft');
  await expect(count(page)).toHaveText('9 of 15');
  await page.click('.btabs [data-part="United States"]');
  await page.click('.bnext');
  await expect(count(page)).toHaveText('15 of 15');
  await expect(page.locator('.bnext')).toBeDisabled();
  await page.keyboard.press('ArrowLeft'); // still works after the button it was on is off
  await expect(count(page)).toHaveText('14 of 15');
  await expect(page.locator('.bpage.open')).toHaveCount(1);
});

test('swiping turns a page, and a short, slow swipe lets it fall back', async ({page}) => {
  await newPlayer(page);
  await openBook(page);
  await swipe(page, .9, .1);
  await expect(count(page)).toHaveText('1 of 15');
  await swipe(page, .9, .1);
  await expect(count(page)).toHaveText('2 of 15');
  await timedSwipe(page, .8, [[.7, 30], [.6, 60]], 400);
  await expect(count(page), 'quick, but it stopped before letting go').toHaveText('2 of 15');
  await timedSwipe(page, .8, [[.7, 30], [.6, 60]], 70);
  await expect(count(page), 'a short, quick flick is enough').toHaveText('3 of 15');
  await timedSwipe(page, .8, [[.55, 120]], 125); // a slow phone reports few moves
  await expect(count(page), 'a flick with only one move').toHaveText('4 of 15');
  await swipe(page, .1, .9);
  await swipe(page, .1, .9); await swipe(page, .1, .9);
  await expect(count(page)).toHaveText('1 of 15');
  await expect(page.locator('.stampbig'), 'a swipe over a stamp does not open it').toHaveCount(0);
  await swipe(page, .1, .9); await swipe(page, .1, .9);
  await expect(count(page), 'nothing before the cover').toHaveText('Cover');
});

test('every stamp fits on its page, on small screens too', async ({page}) => {
  await newPlayer(page);
  const size = page.viewportSize();
  for(const [width, height] of [[size.width, size.height], [360, 640], [832, 384]]) for(const which of ['passport', 'ranger']){
    await page.setViewportSize({width, height});
    await openBook(page, which);
    const bad = await page.evaluate(() => [...document.querySelectorAll('.bpage')].flatMap(p => [...p.querySelectorAll('.stamp,.btoc button,button.primary')].filter(e => {
      let y = e.offsetHeight; for(let x = e; x && x !== p; x = x.offsetParent) y += x.offsetTop;
      return y > p.clientHeight || (e.matches('.stamp') && (e.scrollHeight > e.clientHeight + 2 || e.querySelector('img').clientHeight < 24));
    }).map(e => e.textContent.trim())));
    expect(bad, `${which} at ${width}x${height}`).toEqual([]);
    expect(await page.evaluate(() => [...document.querySelectorAll('.ppage')].filter(p => p.querySelectorAll('.stamp').length < 3).length), 'no nearly empty pages').toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.passport')).toHaveCount(0);
  }
});

test('with reduced motion the pages fade and do not swing', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await newPlayer(page);
  await openBook(page);
  await page.evaluate(() => { window.swung = false; new MutationObserver(l => { if(l.some(m => m.target.style.transform)) window.swung = true; }).observe(document.querySelector('.book'), {subtree: true, attributes: true, attributeFilter: ['style']}); });
  await page.click('.bnext');
  await expect(page.locator('.bpage.turning')).toHaveCount(0);
  await expect(count(page)).toHaveText('1 of 15');
  expect(await page.evaluate(() => window.swung)).toBe(false);
});
