// World Geography Quiz: How things move: between screens, on to the next question, closing panels, filling progress bars, and the small buzz.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* Everything here is short, never holds up a tap, and stays off when the device is set to reduce motion.
   How buttons sink when pressed is in app.css. */

// iPhones and iPads only show a button as pressed when the page listens for touches
document.addEventListener('touchstart', () => {}, {passive:true});

const slideIn = (el, from, ms) => { if(el && !reduceMotion) el.animate([{transform:`translateX(${from}px)`, opacity:0}, {transform:'none', opacity:1}], {duration:ms, easing:'cubic-bezier(.2,.8,.3,1)'}); };

// a new screen: forward into a place or a game slides in from the right, going back from the left, and the bottom bar's screens fade in
function moveScreen(from, to){
  if(!from || from === to) return;
  const depth = {scrHome:0, scrRegion:1, scrPlay:2}, flat = from === 'scrPlayers' || to === 'scrPlayers' || (to !== 'scrPlay' && (from === 'scrScores' || to === 'scrScores') && from !== 'scrPlay');
  slideIn($(to), flat ? 0 : (depth[to] ?? 1) > (depth[from] ?? 1) ? 36 : -36, 220);
}
// the next question and its answers slide in
function moveQuestion(){
  if(window.WGQ_TEST && WGQ_TEST.quickNext) return; // long runs in the automatic checks
  ['selLabel', 'findQ', 'choices'].forEach(id => { if(!$(id).hidden) slideIn($(id), 28, 200); });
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
  setTimeout(() => ghost.remove(), 170);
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
