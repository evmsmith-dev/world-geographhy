// World Geography Quiz: Closest Guess: tap where you think a place is; the closer the tap, the more points.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 10f. Closest Guess ===================== */
// For places that are small on the map: landmarks, US cities, national parks and capital cities. The map shows the
// countries (or states) but not the places. The first half of this file only measures and draws, and knows nothing about
// who is playing, so a game for two can use it as it is: guessPick, guessMiles, guessPoints, and showGuesses with two pins.
const GUESS_ROUND = 5, GUESS_TOP = 100; // places in a game, and the most points for one
const GUESS_TOPIC_RE = /-(landmarks|cities|parks|capitals)$/;
const EARTH_KM = 6371, KM_PER_MILE = 1.609344;

// ---- from the map back to the real world ----
// The maps' projections, turned around: a spot on the map gives its longitude and latitude, so distances are real ones.
// The continents' numbers are the ones in tools/projections.mjs; the United States is d3's Albers USA, with Alaska and
// Hawaii in their own boxes (Alaska drawn at about a third of the size).
const RAD = Math.PI / 180;
const GUESS_PROJ = {
  europe:   {c:[12, 52.95],      s:1345.53, t:[434.24, 466.53]},
  africa:   {c:[16.99, 2.01],    s:690.51,  t:[505.13, 438.8]},
  asia:     {c:[86, 27.01],      s:562.64,  t:[451.74, 332.3]},
  oceania:  {c:[158, -18],       s:622.86,  t:[482.03, 358.5]},
  namerica: {c:[-96, 44],        s:794.25,  t:[484.85, 552.98]},
  samerica: {c:[-59.99, -20.05], s:1177.09, t:[462.78, 675.62]},
};
const GUESS_US = [ // box: the part of the map each one covers
  {box:[-65, 461, 209.3, 610], lon:-154, c:[-2, 58.5], p:[55, 65], s:455, t:[88.4, 566.3]},           // Alaska
  {box:[209.3, 520.8, 338, 610], lon:-157, c:[-3, 19.9], p:[8, 18], s:1300, t:[221, 580.6]},          // Hawaii
  {box:[-1e9, -1e9, 1e9, 1e9], lon:-96, c:[-.6, 38.7], p:[29.5, 45.5], s:1300, t:[487.5, 305]},       // the other 48
];
const GUESS_PROJ_BOXES = { // faraway islands in their own boxes, much closer up (INSETS in tools/projections.mjs)
  samerica: [
    {box:[14, 715, 224, 885],   c:[-90.5, -.45],     s:3900,  t:[119, 800]},   // the Galápagos Islands
    {box:[14, 1040, 164, 1160], c:[-109.337, -27.13], s:20000, t:[89, 1100]}, // Easter Island
  ],
};
const inBox = ([x, y], b) => x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3];
const usPiece = at => GUESS_US.find(p => inBox(at, p.box));
const guessMapName = t => t.map.replace(/^us.*/, 'us').replace(/-.*/, ''); // the map a topic is drawn on: 'us', or its continent's
// how many km one step on the map is, at this spot (faraway islands' boxes count as the map they're on, so a guess in the right box scores well)
const kmPerUnit = (map, at) => EARTH_KM / (map === 'us' ? usPiece(at) : GUESS_PROJ[map]).s;
function mapToLonLat(map, at){
  if(map === 'us'){ // Albers: a cone that keeps areas true
    const {lon, c, p, s, t} = usPiece(at), s0 = Math.sin(p[0] * RAD), n = (s0 + Math.sin(p[1] * RAD)) / 2, k = 1 + s0 * (2 * n - s0), r0 = Math.sqrt(k) / n;
    const rc = Math.sqrt(k - 2 * n * Math.sin(c[1] * RAD)) / n, a = c[0] * RAD * n; // where the middle of the piece lands
    const x = (at[0] - t[0]) / s + rc * Math.sin(a), y = r0 - ((t[1] - at[1]) / s + r0 - rc * Math.cos(a));
    return [lon + Math.atan2(x, y) / n / RAD, Math.asin((k - (x * x + y * y) * n * n) / (2 * n)) / RAD];
  }
  const {c, s, t} = (GUESS_PROJ_BOXES[map] || []).find(p => inBox(at, p.box)) || GUESS_PROJ[map], x = (at[0] - t[0]) / s, y = (t[1] - at[1]) / s, r = Math.hypot(x, y); // seen from straight above the middle
  if(r < 1e-9) return c;
  const d = 2 * Math.asin(Math.min(1, r / 2)), la = c[1] * RAD;
  return [c[0] + Math.atan2(x * Math.sin(d), r * Math.cos(la) * Math.cos(d) - y * Math.sin(la) * Math.sin(d)) / RAD,
    Math.asin(Math.cos(d) * Math.sin(la) + y * Math.sin(d) * Math.cos(la) / r) / RAD];
}
function kmBetween([lo1, la1], [lo2, la2]){
  const h = Math.sin((la2 - la1) * RAD / 2) ** 2 + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.sin((lo2 - lo1) * RAD / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// ---- how close, and what it's worth ----
const guessSpot = (t, it) => t.showsItem ? it.k : it.dot || it.c; // where a place is: a capital's star, or the middle of the place
// a tap anywhere inside a big park (Wrangell–St. Elias, Death Valley) is right on it, not only in its middle
function insidePlace(t, it, [x, y]){
  if(t.showsItem || it.d.includes('a')) return false; // a point on the map
  let inside = false;
  for(const ring of it.d.split(/[MZ]/).filter(Boolean)){
    const p = ring.split('L').map(q => q.split(',').map(Number));
    for(let i = 0, j = p.length - 1; i < p.length; j = i++) if((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  }
  return inside;
}
function guessMiles(t, it, at){
  if(insidePlace(t, it, at)) return 0;
  const map = guessMapName(t);
  return kmBetween(mapToLonLat(map, at), mapToLonLat(map, guessSpot(t, it))) / KM_PER_MILE;
}
// Points for a guess: all of them within about a fingertip on the whole map, then fewer the farther away. It goes by the
// size of the map being played (frame, from guessFrame), so 200 miles off costs more in the Caribbean than in all of Asia.
function guessPoints(t, it, miles, frame){
  const across = Math.sqrt(frame.w * frame.h) * kmPerUnit(guessMapName(t), guessSpot(t, it)) / KM_PER_MILE;
  return Math.round(GUESS_TOP * Math.exp(-Math.max(0, miles - across * .02) / (across * .15)));
}
// the part of the map a game is played on: all of it, or the part chosen (like the Caribbean), with room around its places
function guessFrame(t, m, part){
  if(!part) return {x:0, y:0, w:m.w, h:m.h};
  const at = m.items.filter(i => t.parts[part].includes(i.n)).map(i => guessSpot(t, i)), xs = at.map(p => p[0]), ys = at.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.min(m.w, Math.max(m.w / 4, (x1 - x0) * 1.4, (y1 - y0) * 1.4 * m.w / m.h)), h = w * m.h / m.w;
  return {x: Math.min(m.w - w, Math.max(0, (x0 + x1 - w) / 2)), y: Math.min(m.h - h, Math.max(0, (y0 + y1 - h) / 2)), w, h};
}
const frameView = f => viewOf(f.x, f.y, f.x + f.w, f.y + f.h); // the frame on this screen, with more beside it where the map's box is wider
const guessPick = (t, m, part) => shuffle(part ? [...t.parts[part]] : m.items.map(i => i.n)).slice(0, GUESS_ROUND);
const milesText = mi => mi < 10 ? 'less than 10 miles' : `${(Math.round(mi / 10) * 10).toLocaleString('en-US')} miles`;

// ---- the pins on the map ----
// guesses: [{at:[x, y], color}], one for each player. target {at, name}: where the place really is, once it's time to show it.
let GUESS = null;
const PIN_SHAPE = 'M0 0C-6.500-8.500-9.500-12.500-9.500-17a9.500 9.500 0 0 1 19 0C9.500-12.500 6.500-8.500 0 0z';
function showGuesses(guesses, target){
  if(GUESS) GUESS.el.remove();
  const el = document.createElementNS(SVGNS, 'g'); el.setAttribute('class', 'guesses'); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = (target ? guesses.map(() => '<line class="gline"/>').join('') + '<g class="gtarget"><circle r="11"/><path d="M0-7.500l2.200 4.600 5 .7-3.600 3.500.9 5L0 3.900l-4.500 2.400.9-5-3.600-3.500 5-.7z"/></g>' : '') +
    guesses.map(g => `<g class="gpin"><path d="${PIN_SHAPE}"${g.color ? ` style="fill:${g.color}"` : ''}/><circle cy="-17" r="3.500"/></g>`).join('') + (target ? '<text class="nametag"></text>' : '');
  if(target) el.querySelector('text').textContent = target.name;
  svg.appendChild(el); GUESS = {el, guesses, target}; placeGuesses();
}
function clearGuesses(){ if(GUESS) GUESS.el.remove(); GUESS = null; }
// pins, lines and the name keep their size on the screen; setVB (src/08-map.js) calls this as the map moves
function placeGuesses(){
  const {el, guesses, target} = GUESS, u = mapUnit(), put = (e, [x, y]) => e.setAttribute('transform', `translate(${x} ${y}) scale(${u * 1.2})`);
  if(!el.isConnected) return;
  el.querySelectorAll('.gpin').forEach((p, i) => put(p, guesses[i].at));
  if(!target) return;
  const [x, y] = target.at, text = el.querySelector('text');
  put(el.querySelector('.gtarget'), target.at);
  el.querySelectorAll('.gline').forEach((l, i) => [['x1', guesses[i].at[0]], ['y1', guesses[i].at[1]], ['x2', x], ['y2', y]].forEach(([a, v]) => l.setAttribute(a, v)));
  text.style.fontSize = 19 * u + 'px'; text.style.strokeWidth = 5 * u;
  const half = text.getComputedTextLength() / 2 + 6 * u, below = y + 34 * u < vb.y + vb.h && !guesses.some(g => g.at[1] > y + 6 * u && g.at[1] < y + 80 * u && Math.abs(g.at[0] - x) < half + 12 * u);
  text.setAttribute('x', Math.max(vb.x + half, Math.min(vb.x + vb.w - half, x)));
  const near = guesses.filter(g => Math.abs(g.at[0] - x) < half + 12 * u && Math.abs(g.at[1] - y) < 60 * u); // above the place, and above a pin that's close by
  text.setAttribute('y', below ? y + 31 * u : Math.max(vb.y + 20 * u, Math.min(y - 19 * u, ...near.map(g => g.at[1] - 38 * u))));
}
// move the map only if a guess or the place itself is out of sight
function frameGuesses(){
  const at = [...GUESS.guesses.map(g => g.at), GUESS.target.at], u = mapUnit(), m = 30 * u;
  if(at.every(([x, y]) => x >= vb.x + Math.min(m, x) && x <= vb.x + vb.w - Math.min(m, VW - x) && y >= vb.y + Math.min(m, y) && y <= vb.y + vb.h - Math.min(m, VH - y))) return;
  const xs = at.map(p => p[0]), ys = at.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const px = (x1 - x0) * .25, py = (y1 - y0) * .3;
  animateTo(viewOf(x0 - px, y0 - py, x1 + px, y1 + py, vb.w));
}

// the map with no places on it to tap: only the countries or states
function guessingMap(){ svg.classList.add('guessing'); svg.querySelectorAll('path.st').forEach(p => ['tabindex', 'role'].forEach(a => p.removeAttribute(a))); }
// what to look for: "Find the Eiffel Tower" with its drawing, or "Find Nairobi, the capital of Kenya"
function guessQuestion(n){
  const name = key(n);
  return (T.landmarks ? picImg(n, 'big', `A drawing of ${the(n)}`) : '') +
    `<span class="gask">${esc(T.showsItem ? `Find ${name}` : findAsk(n))} ${sayBtn(name, [name])}</span>${T.showsItem ? `<span class="gof">the capital of ${esc(n)}</span>` : ''}`;
}
// the player's pin, alone or online (src/28-closest-online.js). Both games keep it in the same way: at (where it is) and
// shown (true when it can't be moved anymore)
const closestOn = () => !!DAILY && !!DAILY.qs && !!DAILY.qs[DAILY.i] && DAILY.qs[DAILY.i].style === 'closest' && !!DAILY.frame;
const pinGame = () => duelOn() ? DUEL : closestOn() ? DAILY : null;
// a tap (or the arrow keys) puts the pin there; it can still be moved
function dropPin(at){
  const R = pinGame(); if(!R || R.shown) return;
  R.at = [Math.max(0, Math.min(VW, at[0])), Math.max(0, Math.min(VH, at[1]))];
  showGuesses([{at: R.at}]); $('lockGuess').disabled = false;
}
const pinTap = (cx, cy) => { if(!pinGame().shown) sound('tap'); dropPin(toSvg(cx, cy)); };
document.addEventListener('keydown', e => {
  const way = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key], R = way && pinGame();
  if(!R || R.shown || overlays.length) return;
  e.preventDefault();
  const step = vb.w * (e.shiftKey ? .005 : .02), [x, y] = R.at || [vb.x + vb.w / 2, vb.y + vb.h / 2];
  dropPin(R.at ? [x + way[0] * step, y + way[1] * step] : [x, y]);
});

// ---- the game for one player ----
const guessKey = (t, part) => part ? `${t.id}@${part}` : t.id;
const guessBest = (t, part) => (player.closest || {})[guessKey(t, part)] || 0;
const guessTile = (t, part) => GUESS_TOPIC_RE.test(t.id) ? modeTile({cls:'closestbtn', attrs:`data-closest="${t.id}"${partAttr(part)}`, icon:ICON.target, name:'Closest Guess',
  desc:`Tap where you think each ${t.showsItem ? 'capital' : t.itemWord} is. The closer you are, the more points!`, note: guessBest(t, part) ? `Best ${guessBest(t, part)}` : ''}) : '';

async function startClosest(tid, part){
  const t = TOPIC[tid];
  if(part && !(t.parts && t.parts[part])) part = null;
  return startRun({title:'Closest Guess', home:'scrRegion', topic: tid, part, points: 0, rows: [],
    pick: async () => (window.WGQ_TEST && WGQ_TEST.closestPlaces || guessPick(t, await loadMap(t.map), part)).map(n => ({t: tid, n, style:'closest'})), // tests can set them
    finish: closestFinish, again: () => startClosest(tid, part)});
}
function closestShow(q){
  const R = DAILY;
  R.at = null; R.shown = false; R.frame = guessFrame(T, M, R.part);
  guessingMap();
  $('chipText').innerHTML = `Closest Guess<small>Place ${R.i + 1} of ${R.qs.length} · ${esc(R.part ? `${partTitle(T.group, R.part)} ${T.tab}` : T.name)}</small>`;
  $('tally').innerHTML = `<b>${R.points}</b> points${runBar()}`;
  $('sub').textContent = 'Tap where you think it is.';
  $('selLabel').textContent = 'Where is it?';
  $('choices').hidden = true; $('choices').innerHTML = '';
  const fq = $('findQ'); fq.hidden = false;
  fq.innerHTML = `${guessQuestion(q.n)}<button class="primary" id="lockGuess" disabled>Lock it in</button>`;
  $('lockGuess').onclick = () => { if(DAILY !== R) return; if(R.shown) closestNext(); else closestLock(); };
  dailyPaint(); setVB(frameView(R.frame)); showWholeMap(true); moveQuestion();
}
function closestLock(){
  const R = DAILY, q = R.qs[R.i], it = ITEM[q.n]; if(!R.at || R.shown) return;
  const miles = guessMiles(T, it, R.at), got = guessPoints(T, it, miles, R.frame), good = got >= 50;
  R.shown = true; R.points += got; R.res[R.i] = good; if(good) R.right++;
  R.rows.push({n: q.n, miles, got});
  // right on it on a map with nothing marked is more than Find it asks, so it counts as learned. A guess that's off never
  // counts against a place, and a capital's spot isn't what the Capitals topic teaches
  if(got === GUESS_TOP && !T.showsItem) recordItem(player.id, q.t, q.n, true);
  els[q.n].classList.add('here'); const pic = $('findQ').querySelector('img'); if(pic) pic.classList.add('seen'); // on a short screen it makes room for the answer
  showGuesses([{at: R.at}], {at: guessSpot(T, it), name: key(q.n)}); frameGuesses();
  const word = got === GUESS_TOP ? 'Bullseye!' : got >= 80 ? 'So close!' : got >= 50 ? 'Good guess!' : got >= 20 ? 'Not bad!' : 'That was a tricky one!';
  const where = it.where ? ` It's in ${esc(it.where)}.` : '';
  feedback(`<b>${word}</b> ${miles ? `You were <b>${milesText(miles)}</b> away` : `You're right on it`}: <b>+${got} point${got === 1 ? '' : 's'}</b>.${where}`, good ? 'ok' : '');
  sound(got >= 80 ? 'right' : 'late', R.qs.length - 1 - R.i);
  $('sub').textContent = 'The green star is where it really is.';
  $('selLabel').textContent = 'Here it is';
  $('tally').innerHTML = `<b>${R.points}</b> points${runBar(true)}`;
  $('lockGuess').textContent = R.i + 1 < R.qs.length ? 'Next place' : 'See your score';
}
function closestNext(){
  const R = DAILY; if(R.busy) return;
  R.busy = true; R.i++; if(R.i < R.qs.length) dailyShow(); else closestFinish();
}
async function closestFinish(){
  const R = DAILY, t = TOPIC[R.topic], max = R.qs.length * GUESS_TOP, before = guessBest(t, R.part);
  R.busy = true;
  player.closest = {...(player.closest || {}), [guessKey(t, R.part)]: Math.max(before, R.points)};
  await DB.put('players', player);
  $('mapSheet').hidden = true; $('play').hidden = true; $('dailyDone').hidden = false; $('sub').textContent = '';
  $('dailyDoneH').textContent = `You scored ${R.points} points!`;
  $('dailyDoneP').innerHTML = `Out of ${max}.${before && R.points > before ? `<span class="bigstreak">${ICON.trophy} New best!</span>Your old best was ${before}.` : before ? ` Your best is ${before}.` : ''}
    <span class="grows">${R.rows.map(r => `<span><b>${esc(t.answer(r.n))}</b><i>${r.miles ? milesText(r.miles) + ' away' : 'right on it'}</i><b>${r.got}</b></span>`).join('')}</span>
    <button class="secondary" id="runAgain">Play again</button>`;
  $('chipText').innerHTML = `Closest Guess<small>${esc(t.name)} · All done</small>`;
  const share = R.points / max;
  showStars($('dailyStars'), share >= .8 ? 3 : share >= .5 ? 2 : R.points ? 1 : 0);
  if(share >= .8) confetti();
  sound(share >= .5 ? 'done' : 'end');
  checkBadges();
}
$('regionBody').addEventListener('click', e => { const b = e.target.closest('[data-closest]'); if(b) startClosest(b.dataset.closest, b.dataset.part || null); });
