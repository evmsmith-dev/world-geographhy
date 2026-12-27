// World Geography Quiz: How things move: between screens, on to the next question, closing panels, filling progress bars, and the small buzz.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* Everything here is short, and what moves stays off when the device is set to reduce motion. */

/* Pressed buttons. A quick tap of a finger is over before a phone shows the button as pressed, and by then the next screen is
   coming. So a button gets .pressed (its look is in app.css) as the finger lands, and what it does waits until that has shown
   for PRESS_SHOWN, and has really been drawn (a slow phone may not have got to it yet). A slower tap has nothing to wait for. A mouse shows it by itself.
   Buttons marked data-now, and Say it, don't wait: Safari only opens a file picker, and only starts to speak, during the tap itself. */
const PRESS_WAIT = 40, PRESS_SHOWN = 140; // in milliseconds: long enough to go down and stay there for a moment. The short wait first is so that nothing sinks when a finger only scrolls
let pressPassing = false; // while a tap that waited is passed on
let press = null; // {el, at: when it went down, shown: a promise for when it has been seen, seen, and the timers wait and up} for the last finger that landed on a button
function pressDown(p){
  clearTimeout(p.wait); if(p.at) return;
  p.at = performance.now(); p.el.classList.add('pressed');
  const drawn = new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); setTimeout(done, 400); });
  p.shown = Promise.all([drawn, new Promise(done => setTimeout(done, PRESS_SHOWN))]).then(() => { p.seen = true; });
}
function pressUp(p){ clearTimeout(p.wait); clearTimeout(p.up); p.el.classList.remove('pressed'); if(press === p) press = null; }
addEventListener('pointerdown', e => {
  if(e.pointerType === 'mouse') return; // some browsers send this too, right after a finger's tap
  if(press) pressUp(press);
  const el = e.target.closest && e.target.closest('button,.ptile,.card');
  if(!el || el.disabled) return;
  const p = press = {el, at:0}; p.wait = setTimeout(() => pressDown(p), PRESS_WAIT);
}, true);
addEventListener('pointercancel', () => { if(press) pressUp(press); }, true); // the finger is scrolling
addEventListener('pointerup', () => { const p = press; if(p){ pressDown(p); p.shown.then(() => { p.up = setTimeout(() => pressUp(p), 60); }); } }, true); // the tap itself comes right after this
addEventListener('click', e => {
  const p = press;
  if(pressPassing || !p || !p.at || !p.el.contains(e.target) || p.seen || p.el.matches('[data-now],.say')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  p.shown.then(() => { // the same tap again, unless the button has gone or another screen has come in the meantime
    if(p.el.isConnected && !p.el.disabled && p.el.getClientRects().length && !oldScreen){ pressPassing = true; try{ p.el.click(); }finally{ pressPassing = false; } }
  });
}, true);

const GENTLE = 'cubic-bezier(.33,.6,.4,1)'; // an even glide that slows down at the end, with no jump at the start
function slideIn(el, from, ms, faint = 0){
  if(!el || reduceMotion) return;
  el.animate([{transform:`translateX(${from}px)`, opacity:faint}, {opacity:1, offset:.7}, {transform:'none', opacity:1}], {duration:ms, easing:GENTLE});
}

/* A new screen. The old one must not go away before the new one is there, or the page flashes its plain background in between.
   So a picture of the old screen (a copy that can't be tapped) stays on top until the new one is filled in (screenReady),
   or for SCREEN_WAIT at most (a tap meanwhile does nothing: it would land on a screen nobody sees yet), and then dissolves straight into it. The copy sits in a closed shadow root: the rest of the
   game never finds its ids or buttons. Going forward both move a little to the left, going back to the right. */
const SCREEN_WAIT = 350;
let oldScreen = null; // {box, inner, from, to} while it waits on top
let copyLook = null; // the game's styles, for the copy
function lookForCopy(){
  if(copyLook) return copyLook;
  const css = [...document.styleSheets].flatMap(s => [...s.cssRules]).filter(r => !(r instanceof CSSFontFaceRule)).map(r => r.cssText).join('\n');
  copyLook = new CSSStyleSheet(); copyLook.replaceSync(css + '\n*{animation:none!important;transition:none!important}');
  return copyLook;
}
if(!reduceMotion) addEventListener('load', () => setTimeout(() => { try{ lookForCopy(); }catch(e){} }, 1500)); // ready before the first move
// Take the copy. A screen that tidies itself up before it goes calls this first, so the copy shows it as it was.
function holdScreen(){
  const from = SCREENS.find(s => !$(s).hidden);
  if(reduceMotion || !from || oldScreen) return;
  try{
    const el = $(from), r = el.getBoundingClientRect(), box = document.createElement('div'), root = box.attachShadow({mode:'closed'});
    root.adoptedStyleSheets = [lookForCopy()];
    box.className = 'oldscreen'; box.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('div'); inner.inert = true;
    const copy = el.cloneNode(true);
    inner.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px`;
    const was = el.querySelectorAll('canvas,input');
    copy.querySelectorAll('canvas,input').forEach((x, i) => { if(x.tagName === 'INPUT') x.value = was[i].value; else if(was[i].width) x.getContext('2d').drawImage(was[i], 0, 0); });
    inner.appendChild(copy); root.appendChild(inner);
    if(!$('navBar').hidden){ const bar = $('navBar').cloneNode(true); bar.inert = true; root.appendChild(bar); } // going into a game, the bar dissolves too
    document.body.appendChild(box);
    oldScreen = {box, inner, from, to:null};
    const mine = oldScreen; setTimeout(() => { if(oldScreen === mine) letGo(); }, SCREEN_WAIT);
  }catch(e){ oldScreen = null; } // an older browser: the new screen just shows
}
function moveScreen(to){ if(oldScreen) oldScreen.to = to; if(to === 'scrPlayers') screenReady(to); } // Who's playing is filled in before it shows
function screenReady(id){
  if(!oldScreen || oldScreen.to !== id) return;
  const mine = oldScreen; requestAnimationFrame(() => { if(oldScreen === mine && mine.to === id) letGo(); }); // once the new screen is drawn
}
function letGo(){
  const {box, inner, from, to} = oldScreen; oldScreen = null;
  if(!to || to === from){ box.remove(); return; }
  box.style.pointerEvents = 'none';
  const depth = {scrHome:0, scrRegion:1, scrPlay:2, scrSuitcase:2}, d = depth[to] - depth[from], way = d > 0 ? 1 : d < 0 ? -1 : 0; // the bottom bar's screens only dissolve
  if(way){
    $(to).animate([{transform:`translateX(${28 * way}px)`}, {transform:'none'}], {duration:380, easing:GENTLE});
    inner.animate([{transform:'none'}, {transform:`translateX(${-28 * way}px)`}], {duration:380, easing:GENTLE, fill:'forwards'});
  }
  box.animate([{opacity:1}, {opacity:0}], {duration:320, easing:'ease-in-out', fill:'forwards'}).onfinish = () => box.remove();
}
// the next question and its answers slide in, a little quicker when playing against the clock
function moveQuestion(){
  if(window.WGQ_TEST && WGQ_TEST.quickNext) return; // long runs in the automatic checks
  ['selLabel', 'findQ', 'choices'].forEach(id => { if(!$(id).hidden) slideIn($(id), 24, DAILY && DAILY.clock ? 220 : 340, .35); });
}

// A closed panel is gone at once, so the game never waits for it; a copy that can't be tapped or read out slides away in its place.
function panelAway(scrim){
  if(reduceMotion) return;
  const ghost = scrim.cloneNode(true), was = scrim.querySelectorAll('input'), top = scrim.firstElementChild.scrollTop;
  ghost.classList.replace('scrim', 'scrimaway'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
  ghost.firstElementChild.classList.replace('panel', 'panelaway'); ghost.firstElementChild.removeAttribute('role');
  ghost.querySelectorAll('input').forEach((x, i) => { x.value = was[i].value; });
  ghost.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  document.body.appendChild(ghost); ghost.firstElementChild.scrollTop = top;
  setTimeout(() => ghost.remove(), 260);
}

// Progress bars grow from where they were the last time they showed. key says which bars they are.
const barWas = {};
function growBars(root, key){
  root.querySelectorAll('.meter i, .pbar.whole i').forEach((el, i) => {
    const k = `${key}/${i}`, was = barWas[k], now = el.style.width; barWas[k] = now;
    if(was != null && parseFloat(now) > parseFloat(was) && !reduceMotion) el.animate([{width:was}, {width:now}], {duration:key === 'game' ? 250 : 900, easing:'cubic-bezier(.3,.7,.3,1)'});
  });
}

// A small buzz for right and wrong answers, on phones and tablets that can (not iPhones or iPads)
const CAN_BUZZ = 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches;
function buzz(kind){
  const ms = {right:25, late:25, wrong:[45, 50, 45]}[kind];
  if(ms && CAN_BUZZ && player && player.prefs.buzz !== false) try{ navigator.vibrate(ms); }catch(e){}
}
