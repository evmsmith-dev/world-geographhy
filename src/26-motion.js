// World Geography Quiz: How things move: between screens, on to the next question, closing panels, filling progress bars, and the small buzz.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* Everything here is short, never holds up a tap, and stays off when the device is set to reduce motion.
   How buttons sink when pressed is in app.css. */

// iPhones and iPads only show a button as pressed when the page listens for touches
document.addEventListener('touchstart', () => {}, {passive:true});

const GENTLE = 'cubic-bezier(.33,.6,.4,1)'; // an even glide that slows down at the end, with no jump at the start
function slideIn(el, from, ms){
  if(!el || reduceMotion) return null;
  return el.animate([{transform:`translateX(${from}px)`, opacity:0}, {opacity:1, offset:.7}, {transform:'none', opacity:1}], {duration:ms, easing:GENTLE});
}

// A new screen: forward into a place or a game slides in from the right, going back from the left, and the bottom bar's screens fade in.
// It waits until the screen is filled in (screenReady), so nothing changes or stutters halfway, but never longer than SCREEN_WAIT.
const SCREEN_WAIT = 250;
let coming = null; // the screen that's waiting to slide in
function moveScreen(from, to){
  if(!from || from === to) return;
  if(coming){ coming.move.cancel(); coming = null; }
  const depth = {scrHome:0, scrRegion:1, scrPlay:2}, flat = from === 'scrPlayers' || to === 'scrPlayers' || (to !== 'scrPlay' && (from === 'scrScores' || to === 'scrScores') && from !== 'scrPlay');
  const move = slideIn($(to), flat ? 0 : (depth[to] ?? 1) > (depth[from] ?? 1) ? 44 : -44, 400);
  if(!move || to === 'scrPlayers') return; // Who's playing is filled in before it shows
  move.pause(); const mine = coming = {to, move};
  setTimeout(() => { if(coming === mine) screenReady(to); }, SCREEN_WAIT);
}
function screenReady(id){
  if(!coming || coming.to !== id) return;
  const {move} = coming; coming = null;
  requestAnimationFrame(() => { if(move.playState === 'paused') move.play(); }); // once the new screen is drawn
}
// the next question and its answers slide in, a little quicker when playing against the clock
function moveQuestion(){
  if(window.WGQ_TEST && WGQ_TEST.quickNext) return; // long runs in the automatic checks
  ['selLabel', 'findQ', 'choices'].forEach(id => { if(!$(id).hidden) slideIn($(id), 32, DAILY && DAILY.clock ? 220 : 340); });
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
