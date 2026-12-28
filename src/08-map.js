// World Geography Quiz: Loading and drawing maps, zooming, dragging, tapping and search.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 8. map, zoom & search ===================== */
const MAPS = {};
const loadMap = name => MAPS[name] || (MAPS[name] = fetch('data/maps/' + name + '.json').then(r => { if(!r.ok) throw new Error('map ' + r.status); return r.json(); })
  .then(async m => {
    if(m.base){ // a Land & Water map: its continent's countries become a plain gray background
      const b = await loadMap(m.base);
      Object.assign(m, {w:b.w, h:b.h, seabg:b.seabg, other:b.other, sphere:b.sphere, bgland:[...b.items.filter(i => i.kind !== 'ocean'), ...(m.insets || [])].map(i => i.d).join('')}); // faraway islands are land too
    }
    m.by = Object.fromEntries(m.items.map(i => [i.n, i])); MAPDATA[name] = m; return m; })
  .catch(e => { delete MAPS[name]; throw e; }));
let DOTS = {}; // tap targets for countries too small to tap (Vatican City, Monaco…)

const svg = $('map'), inp = $('answer'), opts = $('opts'), submitBtn = $('submit');
let T = null, M = null;              // current topic, current map data
let ITEM = {}, NAMES = [], ORDER = [], els = {};
let VW = 975, VH = 610, anim = 0;      // the map's own size, in map units
// The part of the map on the screen (vb) has the shape of the map's box on the screen, not of the map: a tall map (South
// America) is zoomed in to the box's full width. BOXR is the box's height for each unit of width, and FULLW is how much is
// across the box when the whole map shows: the map's width, or more when the box is wider than the map (sea on both sides).
let BOXR = 610/975, FULLW = 975, MINW = 97, vb = {x:0,y:0,w:975,h:610};

// the boxes around faraway islands (the Galápagos and Easter Island), like Alaska's and Hawaii's on a US map
const insetBoxes = m => (m.insets || []).map(({box:[x, y, w, h]}) => `<rect class="inset" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>`).join('');
const landWater = () => /-geo$/.test(T.id);
function drawMap(){
  VW = M.w; VH = M.h; svg.style.aspectRatio = `${VW} / ${VH}`; // fitMap (09-game.js) makes the box shorter where the screen needs it
  ITEM = Object.fromEntries(M.items.map(i => [i.n, i]));
  NAMES = M.items.map(i => i.n).sort();
  ORDER = M.items.slice().sort((a,b) => a.c[0]-b.c[0]).map(i => i.n);
  const path = i => `<path class="st ${kindClass(i)}" d="${i.d}" data-n="${esc(i.n)}" tabindex="0" role="button"/>`;
  $('scrPlay').dataset.place = T.group; $('scrPlay').toggleAttribute('data-geo', landWater()); svg.classList.remove('finding', 'guessing'); GUESS = null; // the place's color, and Find it's colors (paint in 09-game.js)
  // the shallow water along every coast, drawn as a wide pale line behind the land
  const shore = (M.other || '') + (M.bgland || '') + M.items.filter(i => kindClass(i).startsWith('land ') && !i.dot).map(i => i.d).join('');
  // bottom to top: sea, oceans and seas, shallow water, other land, the countries' gray background (Land & Water), then places on land
  svg.innerHTML = (M.seabg ? `<rect class="seabg" width="${VW}" height="${VH}"/>` : '') + (M.sphere ? `<path class="globe" d="${M.sphere}"/>` : '') +
    M.items.filter(sinks).map(path).join('') +
    (shore ? (M.other ? `<clipPath id="mapEdge"><rect width="${VW}" height="${VH}"/></clipPath>` : '') + `<path class="shore" d="${shore}"${M.other ? ' clip-path="url(#mapEdge)"' : ''}/>` : '') + // no coast where land is cut off at the map's edge
    (M.other ? `<path class="other" d="${M.other}"/>` : '') +
    insetBoxes(M) + (M.bgland ? `<path class="bgland" d="${M.bgland}"/>` : '') +
    M.items.filter(i => !sinks(i)).map(path).join('');
  els = {}; svg.querySelectorAll('path.st').forEach(p => els[p.dataset.n] = p);
  DOTS = {};
  // a tap circle placed outside its own place (Rhode Island's sits just offshore, off Massachusetts) gets a thin line to it
  M.items.filter(i => i.dot && i.c && (i.dot[0] < i.b[0] || i.dot[0] > i.b[2] || i.dot[1] < i.b[1] || i.dot[1] > i.b[3])).forEach(i => {
    const l = document.createElementNS(SVGNS, 'line'); l.setAttribute('class', 'leader'); l.setAttribute('aria-hidden', 'true');
    [['x1', i.dot[0]], ['y1', i.dot[1]], ['x2', i.c[0]], ['y2', i.c[1]]].forEach(([a, v]) => l.setAttribute(a, v)); svg.appendChild(l); });
  M.items.filter(i => i.dot).forEach(i => { const c = document.createElementNS(SVGNS, 'circle'); c.setAttribute('cx', i.dot[0]); c.setAttribute('cy', i.dot[1]); c.setAttribute('class', `st ${kindClass(i)} dot`); c.dataset.n = i.n; c.setAttribute('aria-hidden','true'); svg.appendChild(c); DOTS[i.n] = c; });
  // tall maps (South America) shouldn't run off the bottom of the screen
  fitMap(); measureBox();
  setVB(wholeMap());
}
svg.addEventListener('keydown', e => { const p = e.target.closest('path.st'); if(p && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); select(p.dataset.n); } });

const clampW = w => Math.min(FULLW, Math.max(MINW, w));
const wholeMap = () => ({x:(VW-FULLW)/2, y:(VH-FULLW*BOXR)/2, w:FULLW});
// the view with this area in the middle, as big as fits (least: show at least this much across)
function viewOf(x0, y0, x1, y1, least = 0){ const w = clampW(Math.max(x1-x0, (y1-y0)/BOXR, least)); return {x:(x0+x1-w)/2, y:(y0+y1-w*BOXR)/2, w}; }
// Read the box's shape again. The map keeps its middle and its zoom (its share of the whole map) when the box changes.
// Returns true if it changed.
function measureBox(){
  const b = svg.getBoundingClientRect(), r = b.width && b.height ? b.height / b.width : VH / VW, full = VH / r > VW * 1.003 ? VH / r : VW, min = full / ((T && T.maxZoom) || 10);
  if(Math.abs(r - BOXR) < 1e-4 && full === FULLW && min === MINW) return false;
  const cx = vb.x + vb.w/2, cy = vb.y + vb.h/2, w = vb.w / FULLW * full;
  BOXR = r; FULLW = full; MINW = min;
  vb = {x:cx - w/2, y:cy - w*r/2, w, h:w*r};
  return true;
}
// Countries and states come in four shades of sand, so neighbors are easy to tell apart. A place always gets the same one.
const sandOf = n => { let h = 7; for(const c of n) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 4; };
// drawn as a line: a river, or a line like the equator. (In app.css, lines get the river's colors too)
const isLine = i => i.kind === 'river' || i.kind === 'line';
// how a place is drawn: land, ocean, water (seas and lakes), mountain range or desert
const kindClass = i => i.kind === 'ocean' ? 'ocean' : i.kind === 'water' ? 'water' : i.kind === 'mountain' ? 'mtn' : i.kind === 'desert' ? 'desert' : i.kind === 'park' ? 'park' : i.kind === 'city' ? 'city' : i.kind === 'plain' ? 'plain' : i.kind === 'river' ? 'river' : i.kind === 'line' ? 'river geoline' : i.kind === 'landmark' ? 'landmark' : i.kind === 'usregion' ? `usregion tone${i.tone}` : `land sand${sandOf(i.n)}`;
// oceans and seas lie under the land, so they are never brought to the front over it
const sinks = i => i.kind === 'ocean' || i.layer === 'under';
// color a place and its tap dot; extra is the state ('sel', 'ok'…). The mixed-up place keeps its outline for a moment.
function setPlaceClass(n, extra){
  let cls = 'st ' + kindClass(ITEM[n]) + (extra ? ' ' + extra.trim() : '');
  if(MIX && MIX.n === n && Date.now() < MIX.until) cls += ' mixup';
  els[n].setAttribute('class', cls); if(DOTS[n]) DOTS[n].setAttribute('class', cls + ' dot');
}
// tap dots for tiny places always sit above the countries, or a big neighbor (Italy) could cover one (Vatican City)
// the map's size on screen changes (first layout, turning the iPad, Explore), so fit the map, its tap dots and its names to it
if('ResizeObserver' in window) new ResizeObserver(() => { if(M && svg.clientWidth){ measureBox(); setVB(vb); } }).observe(svg);
function raiseDots(last){ for(const k in DOTS) if(k !== last) svg.appendChild(DOTS[k]); if(last && DOTS[last]) svg.appendChild(DOTS[last]); const g = svg.querySelector('#exLabels'); if(g) svg.appendChild(g); }
// The place being looked at goes over its neighbors, so its whole outline shows. Not on Land & Water maps: the Central Lowlands
// would cover the rivers and lakes on them. Those maps are already drawn from the biggest places up to the rivers.
function toFront(n){ if(sinks(ITEM[n])) return; if(!landWater()) svg.appendChild(els[n]); raiseDots(n); }
// a finger is bigger than a dot: a tap near a dot picks it, so tiny places are easy to hit
// The tap circle a finger tap is meant for, if any. Fingers get some extra room around each circle. But a circle can sit
// on top of a bigger neighbor (Qatar's on the edge of the UAE, Liechtenstein's on Switzerland): a tap on that neighbor's
// land only goes to the circle when it's near the circle's middle, so the neighbor can still be tapped.
const DOT_ROOM = 8, DOT_CORE = 5;
function dotNear(cx, cy, under){
  let best = null, bd = 1e9;
  for(const k in DOTS){ const c = DOTS[k]; if(c.classList.contains('off') || c.style.display === 'none') continue;
    const r = c.getBoundingClientRect(); if(!r.width) continue;
    const d = Math.hypot(cx - (r.left + r.width/2), cy - (r.top + r.height/2));
    const reach = under && under !== k ? DOT_CORE : r.width/2 + DOT_ROOM;
    if(d <= reach && d < bd){ bd = d; best = k; } }
  return best;
}
// A river is a thin line, so a finger tap counts for it when it lands within a few pixels of the line
// Right on a lake or a small or thin place, only a tap nearly on the line does, so the river next to it doesn't take every tap
// (the St. Lawrence starts by Lake Ontario, and the Orange River in the Drakensberg)
// The equator and the other lines have only plain land and sea around them, so they get more room, for a mouse too
const RIVER_ROOM = 8, LINE_ROOM = 11, RIVER_ROOM_SMALL = 3, SMALL_PLACE = 40;
const smallPlace = (n, scale) => { const i = ITEM[n]; return i.sub === 'lake' || Math.min(i.b[2] - i.b[0], i.b[3] - i.b[1]) * scale < SMALL_PLACE; };
function riverNear(cx, cy, under){
  const rivers = M && M.items.filter(i => isLine(i) && els[i.n] && !els[i.n].classList.contains('off'));
  if(!rivers || !rivers.length) return null;
  const ctm = svg.getScreenCTM(); if(!ctm) return null;
  const pt = new DOMPoint(cx, cy).matrixTransform(ctm.inverse()), room = (under && smallPlace(under, ctm.a) ? RIVER_ROOM_SMALL : rivers[0].kind === 'line' ? LINE_ROOM : RIVER_ROOM) / ctm.a; // the finger, in map units
  let best = null, bd = room;
  for(const i of rivers){
    i.lines = i.lines || i.d.split('M').filter(Boolean).map(l => l.split('L').map(p => p.split(',').map(Number)));
    for(const l of i.lines) for(let k = 1; k < l.length; k++){
      const [ax, ay] = l[k-1], [bx, by] = l[k], dx = bx - ax, dy = by - ay, L = dx*dx + dy*dy;
      const t = L ? Math.max(0, Math.min(1, ((pt.x - ax)*dx + (pt.y - ay)*dy) / L)) : 0, d = Math.hypot(pt.x - ax - t*dx, pt.y - ay - t*dy);
      if(d < bd){ bd = d; best = i.n; }
    }
  }
  return best;
}
// the place drawn under the finger, looking through any tap circles
function placeUnder(cx, cy){
  for(const el of document.elementsFromPoint(cx, cy)){
    if(el.tagName === 'circle') continue;
    const p = el.closest && el.closest('.st');
    if(p && svg.contains(p)) return p.classList.contains('off') ? null : p.dataset.n;
    if(el === svg) return null;
  }
  return null;
}
function setVB(v){
  const w = clampW(v.w), h = w*BOXR;
  // never past the map's edges; where the box shows more than the whole map, the map stays in the middle
  const within = (at, size, all) => size >= all ? (all-size)/2 : Math.min(all-size, Math.max(0, at));
  const x = within(v.x, w, VW), y = within(v.y, h, VH);
  vb = {x,y,w,h}; svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  const r = 10 * w / (svg.clientWidth || 600); // tap dots stay about the same size on screen at any zoom
  for(const k in DOTS) DOTS[k].setAttribute('r', r.toFixed(2));
  if(EXPLORE) exploreScale();
  placeTag(); // the name on the map (src/25-play-feel.js)
  if(GUESS) placeGuesses(); // Closest Guess's pins (src/27-closest-guess.js)
  const full = w >= FULLW-0.5;
  $('zOut').disabled = full; $('zFit').disabled = full; $('zIn').disabled = w <= MINW+0.5;
  svg.classList.toggle('zoomed', !full);
}
function animateTo(t){
  cancelAnimationFrame(anim); anim = 0;
  if(reduceMotion){ setVB(t); return; }
  // from and to, as a middle and a zoom, so it still ends in the right place if the box changes on the way
  const spot = v => { const w = clampW(v.w); return [v.x + v.w/2, v.y + v.w*BOXR/2, w/FULLW]; }, from = spot(vb), to = spot(t), t0 = performance.now();
  const tick = now => { const k = Math.min(1,(now-t0)/280), e = 1-Math.pow(1-k,3);
    const [cx, cy, z] = from.map((a, i) => a + (to[i]-a)*e), w = z*FULLW;
    setVB({x:cx - w/2, y:cy - w*BOXR/2, w});
    anim = k < 1 ? requestAnimationFrame(tick) : 0; }; // 0: the map stands still
  anim = requestAnimationFrame(tick);
}
function zoomTarget(k, px=vb.x+vb.w/2, py=vb.y+vb.h/2){ const w = clampW(vb.w/k), f = w/vb.w; return {x:px-(px-vb.x)*f, y:py-(py-vb.y)*f, w}; }
$('zIn').onclick = () => animateTo(zoomTarget(1.8));
$('zOut').onclick = () => animateTo(zoomTarget(1/1.8));
$('zFit').onclick = () => animateTo(wholeMap());
// make sure a selected item is on screen and big enough to see
function focusItem(n, least = 0){ // least: show at least this share of the map's width
  const [x0,y0,x1,y1] = ITEM[n].b, rect = svg.getBoundingClientRect();
  if(!rect.width) return;
  const bw = x1-x0, bh = y1-y0, size = Math.max(bw,bh) * rect.width/vb.w;
  const inView = x0>=vb.x && y0>=vb.y && x1<=vb.x+vb.w && y1<=vb.y+vb.h;
  if(inView && size >= 34) return;
  const cx = (x0+x1)/2, cy = (y0+y1)/2;
  animateTo(size >= 34 ? {x:cx - vb.w/2, y:cy - vb.h/2, w:vb.w} : viewOf(cx - bw*2, cy - bh*2, cx + bw*2, cy + bh*2, VW*least));
}
const toSvg = (cx, cy, v=vb) => { const r = svg.getBoundingClientRect(); return [v.x+(cx-r.left)/r.width*v.w, v.y+(cy-r.top)/r.height*v.h]; };
const pts = new Map(); let drag = null, pinch0 = null, dragged = false;
svg.addEventListener('pointerdown', e => {
  if(e.button > 0) return;
  svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, {x:e.clientX, y:e.clientY}); cancelAnimationFrame(anim); anim = 0;
  if(pts.size === 1){ drag = {x:e.clientX, y:e.clientY, vb:{...vb}}; dragged = false; }
  if(pts.size === 2){ const [a,b] = [...pts.values()]; pinch0 = {d:Math.hypot(a.x-b.x,a.y-b.y)||1, m:[(a.x+b.x)/2,(a.y+b.y)/2], vb:{...vb}}; dragged = true; }
});
svg.addEventListener('pointermove', e => {
  if(!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, {x:e.clientX, y:e.clientY});
  const r = svg.getBoundingClientRect();
  if(pts.size === 1 && drag){
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if(Math.hypot(dx,dy) > 8) dragged = true;
    if(dragged){ const s = drag.vb.w/r.width; setVB({x:drag.vb.x-dx*s, y:drag.vb.y-dy*s, w:drag.vb.w}); }
  } else if(pts.size === 2 && pinch0){
    const [a,b] = [...pts.values()], d = Math.hypot(a.x-b.x,a.y-b.y), m = [(a.x+b.x)/2,(a.y+b.y)/2];
    const [px,py] = toSvg(pinch0.m[0], pinch0.m[1], pinch0.vb), w = clampW(pinch0.vb.w*pinch0.d/d), h = w*BOXR;
    setVB({x:px-(m[0]-r.left)/r.width*w, y:py-(m[1]-r.top)/r.height*h, w});
  }
});
function endPointer(e){
  if(!pts.has(e.pointerId)) return;
  const tap = e.type==='pointerup' && pts.size===1 && !dragged;
  pts.delete(e.pointerId);
  if(tap && pinGame()) pinTap(e.clientX, e.clientY); // Closest Guess: any spot on the map, not a place
  else if(tap){ let n;
    if(e.pointerType === 'mouse'){ const el = document.elementFromPoint(e.clientX, e.clientY), p = el && el.closest && el.closest('.st'); n = p ? p.dataset.n : T.lines && riverNear(e.clientX, e.clientY, null); } // a mouse is exact
    else { const under = placeUnder(e.clientX, e.clientY); n = dotNear(e.clientX, e.clientY, under) || riverNear(e.clientX, e.clientY, under) || under; }
    if(n) select(n); }
  if(pts.size === 1){ const [p] = [...pts.values()]; drag = {x:p.x, y:p.y, vb:{...vb}}; pinch0 = null; }
  if(!pts.size){ drag = null; pinch0 = null; }
}
svg.addEventListener('pointerup', endPointer);
svg.addEventListener('pointercancel', endPointer);
svg.addEventListener('wheel', e => { // trackpad pinch or ctrl+scroll; plain scrolling still moves the page
  if(!e.ctrlKey && !e.metaKey) return;
  e.preventDefault(); cancelAnimationFrame(anim); anim = 0;
  const [px,py] = toSvg(e.clientX, e.clientY); setVB(zoomTarget(Math.exp(-e.deltaY*0.01), px, py));
}, {passive:false});

// ---- answer search: prefix, word, contains, abbreviations, and forgiving spelling ----
const ABBR = {st:'saint', ste:'sainte', mt:'mount', ft:'fort', n:'north', s:'south', w:'west', e:'east', no:'north', so:'south'};
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.,'&\-/]/g,' ').replace(/\s+/g,' ').trim(); // "Bogota" finds Bogotá
const expand = q => q.split(' ').map(w => ABBR[w] || w).join(' ');
// how many typing slips apart two words are: a letter added, missed, changed, or two letters swapped ("madird")
function lev(a, b, max){
  if(Math.abs(a.length-b.length) > max) return max+1;
  let prev2 = null, prev = Array.from({length:b.length+1}, (_,i) => i);
  for(let i=1; i<=a.length; i++){
    const cur = [i]; let best = i;
    for(let j=1; j<=b.length; j++){
      cur[j] = Math.min(prev[j]+1, cur[j-1]+1, prev[j-1] + (a[i-1]===b[j-1]?0:1));
      if(prev2 && i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) cur[j] = Math.min(cur[j], prev2[j-2] + 1); // swapped letters count once
      if(cur[j] < best) best = cur[j];
    }
    if(best > max) return max+1; prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
const aliasesOf = v => (T.alias[stateOf(v)] || T.alias[v] || []);
function rank(v, q){
  if(!q) return 0;
  const name = norm(v), qs = [...new Set([q, expand(q)])], words = name.split(' ');
  if(aliasesOf(v).includes(q)) return 0;
  for(const x of qs) if(name.startsWith(x)) return 1;
  for(const x of qs) if(words.some((_,i) => words.slice(i).join(' ').startsWith(x))) return 2;
  for(const x of qs) if(name.includes(x)) return 3;
  return -1;
}
// forgiving spelling, used only when nothing matches the normal way ("Pacfic" finds Pacific Ocean)
function fuzzy(v, q){
  const name = norm(v), words = name.split(' ');
  const tol = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
  if(tol){
    const starts = words.map((_,i) => words.slice(i).join(' '));
    for(const s of starts) for(let L=q.length-1; L<=q.length+1; L++) if(L>0 && lev(q, s.slice(0,L), tol) <= tol) return 4;
  }
  return -1;
}
const key = n => T.answer(n);
const stateOf = v => NAMES.find(n => key(n) === v);
const pool = () => NAMES.map(key).filter(v => !isSolved(stateOf(v))).sort();
const exact = () => { const q = norm(inp.value); if(!q) return undefined; return pool().find(v => { const n = norm(v); return n===q || n===expand(q) || aliasesOf(v).includes(q); }); };
let matches = [], active = -1;
function search(){
  const q = norm(inp.value), all = pool();
  matches = !q ? all : all.map(v => [v, rank(v,q)]).filter(([,r]) => r >= 0).sort((a,b) => a[1]-b[1] || a[0].localeCompare(b[0])).map(([v]) => v);
  if(q && !matches.length) matches = all.filter(v => fuzzy(v, q) > 0);
  active = matches.length ? 0 : -1;
  const raw = inp.value.trim().toLowerCase(), used = new Set(Object.values(G.answers));
  opts.innerHTML = matches.length ? matches.map((v,i) => {
    const at = raw ? v.toLowerCase().indexOf(raw) : -1;
    const label = at < 0 ? esc(v) : esc(v.slice(0,at)) + '<mark>' + esc(v.slice(at, at+raw.length)) + '</mark>' + esc(v.slice(at+raw.length));
    const tag = G.mode==='test' && used.has(v) && G.answers[current]!==v ? '<span class="tag">already used</span>' : '';
    return `<li role="option" id="o${i}" data-v="${esc(v)}" aria-selected="${i===active}"><span>${label}</span>${tag}</li>`;
  }).join('') : `<li class="none">No ${esc(T.listWord)} match that. Check the spelling?</li>`;
  openList(true);
}
function openList(on){ opts.hidden = !on; inp.setAttribute('aria-expanded', String(on)); inp.setAttribute('aria-activedescendant', on && active>=0 ? 'o'+active : ''); }
function moveActive(d){
  if(!matches.length) return;
  active = (active + d + matches.length) % matches.length;
  [...opts.children].forEach((li,i) => li.setAttribute('aria-selected', String(i===active)));
  opts.children[active] && opts.children[active].scrollIntoView({block:'nearest'});
  inp.setAttribute('aria-activedescendant', 'o'+active);
}
function choose(v){ inp.value = v; openList(false); syncSubmit(); submitBtn.focus({preventScroll:true}); }
function syncSubmit(){ const pick = exact(); submitBtn.disabled = !current || !isOpen(current) || !pick || (G.mode==='test' && G.answers[current]===pick); $('clearTxt').hidden = !inp.value; }
inp.addEventListener('input', () => { search(); syncSubmit(); });
// the whole list opens as soon as the box is ready, except over a landmark's picture: there it waits for typing (or the down arrow)
inp.addEventListener('focus', () => { if(!inp.disabled && (inp.value || !T.landmarks)) search(); });
inp.addEventListener('keydown', e => {
  if(e.key==='ArrowDown'){ e.preventDefault(); opts.hidden ? search() : moveActive(1); }
  else if(e.key==='ArrowUp'){ e.preventDefault(); moveActive(-1); }
  else if(e.key==='Enter'){ e.preventDefault(); if(!opts.hidden && active>=0) choose(matches[active]); else if(!submitBtn.disabled) submit(); }
  else if(e.key==='Escape' && !opts.hidden){ e.stopPropagation(); openList(false); }
});
inp.addEventListener('blur', () => setTimeout(() => openList(false), 150));
opts.addEventListener('mousedown', e => e.preventDefault());
opts.addEventListener('click', e => { const li = e.target.closest('li[data-v]'); if(li) choose(li.dataset.v); });
$('clearTxt').onclick = () => { inp.value = ''; syncSubmit(); inp.focus(); };
