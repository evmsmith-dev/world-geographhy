// World Geography Quiz: What a game shows as you play: the pop and the name on the map, the progress bar, the stars at the end, and the sound button.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== on the map ===================== */
const mapUnit = () => vb.w / (svg.getBoundingClientRect().width || 1); // how much of the map one pixel of the screen covers, so everything here keeps its size at any zoom
const middleOf = n => ITEM[n].dot || ITEM[n].c;

// An answered place: its name shows on the map, and if it was found, it pops up and throws a few sparks.
function popPlace(n, found){
  const it = ITEM[n], el = els[n]; if(!el) return;
  if(!sinks(it)){ // over its neighbors while it pops, then back where it was: left on top, the Great Plains would cover the Black Hills
    let next = el.nextElementSibling; while(next && !next.matches('path.st')) next = next.nextElementSibling;
    svg.appendChild(el); raiseDots(n);
    if(next) setTimeout(() => { if(el.parentNode === svg && next.parentNode === svg) svg.insertBefore(el, next); }, 500);
  }
  showTag(n, found ? 1500 : 2300);
  if(!found || reduceMotion) return;
  const u = mapUnit(), px = Math.max(it.b[2] - it.b[0], it.b[3] - it.b[1]) / u;
  if(!sinks(it) && !el.classList.contains('river')){ // small places grow more, so the pop shows on every one
    const s = 1 + Math.min(.6, 14 / Math.max(px, 1));
    [el, DOTS[n]].forEach(e => e && e.animate([{transform:'none'}, {transform:`scale(${s})`}, {transform:'scale(.97)'}, {transform:'none'}], {duration:480, easing:'ease-out'}));
  }
  const [x, y] = middleOf(n);
  const spark = (r, css, frames, ms) => {
    const e = document.createElementNS(SVGNS, 'ellipse');
    [['class', 'spark'], ['cx', x], ['cy', y], ['rx', r * u], ['ry', r * u], ['aria-hidden', 'true']].forEach(([a, v]) => e.setAttribute(a, v));
    Object.assign(e.style, css); svg.appendChild(e); e.animate(frames, {duration:ms, easing:'cubic-bezier(.1,.7,.3,1)', fill:'forwards'}).onfinish = () => e.remove();
  };
  spark(26, {fill:'none', stroke:'#fff', strokeWidth:4 * u}, [{transform:'scale(.2)', opacity:1}, {transform:'scale(1.7)', opacity:0}], 600);
  for(let i = 0; i < 12; i++){
    const a = i / 12 * Math.PI * 2, d = (38 + i % 3 * 12) * u;
    spark(5 + i % 3 * 1.5, {fill:['var(--go)', 'var(--place)', '#fff', 'var(--goal)'][i % 4]}, [{transform:'none'}, {transform:`translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.2)`}], 620 + i % 3 * 100);
  }
}
// a wrong tap: the place shakes its head
function shakePlace(n){
  if(reduceMotion) return;
  const u = mapUnit(), to = d => ({transform:`translateX(${d * u}px)`});
  [els[n], DOTS[n]].forEach(e => e && e.animate([to(0), to(-5), to(5), to(-3), to(0)], {duration:420}));
}

// The name on the map, for a moment
let nameTag = null, tagTimer = 0;
function showTag(n, ms){
  if(nameTag) nameTag.el.remove();
  const el = document.createElementNS(SVGNS, 'text'); el.setAttribute('class', 'nametag'); el.setAttribute('aria-hidden', 'true');
  el.textContent = T.showsItem ? `${key(n)}, ${n}` : n;
  nameTag = {el, n}; svg.appendChild(el); placeTag();
  clearTimeout(tagTimer); tagTimer = setTimeout(() => { el.style.opacity = 0; setTimeout(() => { el.remove(); if(nameTag && nameTag.el === el) nameTag = null; }, 260); }, ms);
}
// above the place (below it at the top of the map), and never past the sides; setVB calls it again as the map moves
function placeTag(){
  if(!nameTag || !nameTag.el.isConnected || !ITEM[nameTag.n]) return;
  const u = mapUnit(), {el, n} = nameTag, it = ITEM[n], [x] = middleOf(n), h = vb.w * VH / VW;
  const top = it.dot ? it.dot[1] - 14 * u : it.b[1], bottom = it.dot ? it.dot[1] + 14 * u : it.b[3];
  el.style.fontSize = 19 * u + 'px'; el.style.strokeWidth = 5 * u;
  const half = el.getComputedTextLength() / 2 + 6 * u, big = bottom - top > 70 * u;
  const y = big ? it.c[1] - 16 * u : top - 9 * u > vb.y + 22 * u ? top - 9 * u : bottom + 22 * u;
  el.setAttribute('x', Math.max(vb.x + half, Math.min(vb.x + vb.w - half, x)));
  el.setAttribute('y', Math.max(vb.y + 22 * u, Math.min(vb.y + h - 8 * u, y)));
}

/* ===================== the progress bar ===================== */
// It sits inside #tally, so it goes away whenever the count does. The count next to it says the same thing in words.
const wholeBar = (y, n, total) => `<span class="pbar whole" aria-hidden="true"><i class="y" style="width:${y / total * 100}%"></i><i class="n" style="width:${n / total * 100}%"></i></span>`;
function gameBar(){
  const names = PN(), got = names.filter(isSolved).length, given = names.filter(n => !isSolved(n) && G.answers[n]).length;
  return G.mode === 'test' ? wholeBar(got + given, 0, names.length) : wholeBar(got, given, names.length); // a Test doesn't say what's right until the end
}
function runBar(fresh){ // fresh: the last one was just answered, so it pops
  if(DAILY.clock) return '';
  const {qs, res} = DAILY, right = res.filter(Boolean).length;
  return qs.length > 20 ? wholeBar(right, res.length - right, qs.length)
    : `<span class="pbar" aria-hidden="true">${qs.map((_, i) => `<i class="${i >= res.length ? '' : res[i] ? 'y' : 'n'}${fresh && i === res.length - 1 ? ' fresh' : ''}"></i>`).join('')}</span>`;
}

/* ===================== the stars at the end ===================== */
// 3 for all of them right the first time, 2 for more than half, 1 for any
const starsFor = (share, most = 3) => Math.min(most, share === 1 ? 3 : share >= .6 ? 2 : share > 0 ? 1 : 0);
const STAR = '<path d="M12 1.8l3.1 6.5 7.1 1-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-1z"/>';
function showStars(box, n, still){
  box.innerHTML = n ? [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}" aria-hidden="true">${STAR}</svg>`).join('') : '';
  box.classList.toggle('land', !still);
  if(n){ box.setAttribute('role', 'img'); box.setAttribute('aria-label', `${n} of 3 stars`); } else { box.removeAttribute('role'); box.removeAttribute('aria-label'); }
}

/* ===================== the sound button ===================== */
function showSound(){
  const on = !!(player && player.prefs.sound), b = $('soundBtn');
  b.setAttribute('aria-pressed', String(on)); b.innerHTML = on ? ICON.music : ICON.musicOff; b.title = on ? 'Sounds are on' : 'Sounds are off';
}
$('soundBtn').onclick = async () => { player.prefs.sound = !player.prefs.sound; showSound(); sound('tap'); await DB.put('players', player); };
