// World Geography Quiz: The passport, with a stamp for each landmark learned, and the Park Ranger book, with one for each national park.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 10e. passport ===================== */
// A landmark gets its stamp the first time it's answered right in Find it, Practice, a Test, the Daily 10 or the World Tour
// (flashcards don't count, as with badges). A stamp is never taken away, even after a later miss.
const LANDMARK_TOPICS = TOPICS.filter(t => t.landmarks).sort((a, b) => (a.group === 'United States') - (b.group === 'United States')); // the continents, then US Landmarks
const STAMP_INK = ['#c0392b', '#2c5aa0', '#2e7d4f', '#7b4fa0', '#b5651d']; // each continent's postmark has its own ink
const stampDate = ms => new Date(ms).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});

// The Park Ranger book works the same way, with a stamp for each national park.
// title: what the book is called; page: its button; seen: where a player's stamps are kept, so a game can tell which ones are new
const STAMP_BOOKS = {
  passport: {title:'Passport', one:'passport stamp', open:'See passport', what:'A landmark in', seen:'stamps', list: passportOf, pages: () => LANDMARK_TOPICS.map(t => t.group), map: g => LANDMARK_TOPICS.find(t => t.group === g).map.split('-')[0], cover: () => thumbSvg('world'),
    how:'Get a landmark right to stamp it, in Find it, Practice, a Test, the Daily 10 or the World Tour, or with 100 points in Closest Guess.'},
  ranger: {title:'Park Ranger book', one:'park stamp', open:'See ranger book', what:'A national park in', seen:'parkStamps', list: parkStampsOf, pages: () => Object.keys(PARK_PARTS).map(parkPage), map: () => 'us', cover: () => ICON.pine,
    how:'Get a national park right to stamp it, in Find it, Practice, a Test or the Daily 10, or with 100 points in Closest Guess.'},
};
const PARK_INK = ['#1f6f8b', '#2e7d4f', '#b5651d', '#7b4fa0', '#c0392b', '#2c5aa0'];
// each part's page has one of the places' colors (the continents' pages have their own)
const PARK_PAGE = {Pacific:'--us', Rockies:'--europe', Southwest:'--africa', Midwest:'--samerica', East:'--namerica', 'Alaska & Hawaii':'--oceania'};
const parkPage = part => ({Pacific:'Pacific Coast', Rockies:'Rocky Mountains', East:'The East', Midwest:'The Midwest', Southwest:'The Southwest'})[part] || part;
const datesOf = async (pid, topic) => Object.fromEntries((await DB.byPT('items', pid, topic)).filter(r => r.right > 0).map(r => [r.item, r.firstRight || r.at || Date.now()]));

// every landmark with its continent and country, and the date of its stamp if it has one
async function passportOf(pid){
  return (await Promise.all(LANDMARK_TOPICS.map(async (t, ti) => {
    const m = await loadMap(t.map), got = await datesOf(pid, t.id);
    return m.items.map(i => ({n: i.n, label: i.n, where: i.where, mark: i.where.replace(/^the /, ''), group: t.group, ink: STAMP_INK[ti % STAMP_INK.length], wh: i.wh, at: got[i.n] || null}));
  }))).flat();
}
// every national park, part by part, the same way. Its postmark has its states' postal codes
async function parkStampsOf(pid){
  const m = await loadMap('usparks'), got = await datesOf(pid, 'us-parks');
  return Object.entries(PARK_PARTS).flatMap(([part, parks], k) => parks.map(n => { const where = m.by[n].where;
    return {n, label: n.replace(/ National Park$/, ''), where, mark: where.split(/, | and /).map(x => POSTAL[x]).join(' '), group: parkPage(part), ink: PARK_INK[k], wh: m.by[n].wh, at: got[n] || null}; }));
}
// how many stamps a player has, in both books
const stampCount = async pid => (await Promise.all(Object.values(STAMP_BOOKS).map(b => b.list(pid)))).flat().filter(s => s.at).length;

// World Heritage: a medal on the places that are on UNESCO's World Heritage List (wh in the maps' data)
const heritageLine = () => `<p class="whline">${ICON.heritage} <span><b>World Heritage site</b>: one of the world's special places, kept safe for everyone</span></p>`;
// one stamp: the drawing with a postmark, or a blurred drawing to look forward to
const stampHtml = (s, small) => small ? `<span class="stamp on small" style="--tilt:${((s.n.length * 7) % 9) - 4}deg">${picImg(s.n, '', '')}</span>` // inside the home card's button
  : s.at
  ? `<button class="stamp on" data-stamp="${esc(s.n)}" aria-label="${esc(s.n)}, ${s.wh ? 'a World Heritage site, ' : ''}stamped ${esc(stampDate(s.at))}" style="--tilt:${((s.n.length * 7) % 9) - 4}deg;--ink:${s.ink}">
      ${picImg(s.n, '', '')}<span class="pmark" aria-hidden="true"><b>${esc(s.mark)}</b>${esc(dateFmt(s.at))}</span>${s.wh ? ICON.heritage : ''}<span class="sn">${esc(s.label)}</span></button>`
  : `<span class="stamp off" role="img" aria-label="A stamp not collected yet">${picImg(s.n, '', '')}<span class="sn">Not yet</span></span>`;

// A book has a cover, a first page with how many stamps there are in each part, then the parts, with up to 9 stamps to a page.
const PAGE_STAMPS = 9;
function stampPages(list){
  const out = [];
  for(let i = 0; i < list.length;){
    const left = list.length - i, n = left > PAGE_STAMPS && left < PAGE_STAMPS + 3 ? PAGE_STAMPS - 3 : PAGE_STAMPS; // no page with only 1 or 2 stamps: the one before gives it a row
    out.push(list.slice(i, i + n)); i += n;
  }
  return out;
}
let stampsToShow = []; // stamps earned since their book was last open: they thump down when their page shows
async function openPassport(which = 'passport'){
  const book = STAMP_BOOKS[which], [all] = await Promise.all([book.list(player.id), loadThumbs()]), have = l => l.filter(s => s.at).length, heritage = all.filter(s => s.wh);
  const color = g => which === 'ranger' ? `style="--place:var(${PARK_PAGE[Object.keys(PARK_PARTS).find(p => parkPage(p) === g)]})"` : `data-place="${esc(g)}"`;
  const parts = book.pages().map(g => ({g, list: all.filter(s => s.group === g)}));
  const pages = [
    {g:'Start', cls:'bcover', html:`<p>World Geography Quiz</p><div class="bpic">${book.cover()}</div><h3>${book.title}</h3><button class="primary" data-turn="1">Open</button>`},
    {g:'Start', cls:'bfirst', html:`<div><h3>${have(all)} of ${all.length} stamps</h3><div class="meter" role="img" aria-label="${have(all)} of ${all.length} stamps"><i style="width:${Math.round(100 * have(all) / all.length)}%"></i></div></div>
      <p class="muted">${book.how}</p>
      <div class="btoc">${parts.map(({g, list}) => `<button data-part="${esc(g)}" ${color(g)}>${which === 'ranger' ? ICON.pine : thumbSvg(book.map(g))}<span>${esc(g)}</span><span>${have(list)} of ${list.length}</span></button>`).join('')}</div>
      <p class="whline">${ICON.heritage} <span><b>World Heritage sites: ${have(heritage)} of ${heritage.length}</b><span class="more">. Stamps with this medal are some of the world's special places, kept safe for everyone.</span></span></p>`},
    ...parts.flatMap(({g, list}) => stampPages(list).map((stamps, k, {length}) => ({g, cls:'ppage', stamps, html:`<h3>${esc(g)} <span>${have(list)} of ${list.length}${length > 1 ? ` · Page ${k + 1} of ${length}` : ''}</span></h3>${thumbSvg(book.map(g))}
      <div class="stamps">${stamps.map(s => stampHtml(s)).join('')}</div>`}))),
  ];
  const panel = openPanel({kind:'full', title:`${player.name}'s ${book.title}`, html:`<div class="passport ${which}">
    <nav class="btabs" aria-label="Go to a page">${['Start', ...parts.map(p => p.g)].map(g => `<button data-part="${esc(g)}" ${g === 'Start' ? '' : color(g)}>${esc(g)}</button>`).join('')}</nav>
    <div class="book"><div class="bedges" aria-hidden="true"></div>${pages.map(p => `<article class="bpage ${p.cls}" ${p.stamps ? color(p.g) : ''}>${p.html}<div class="bshade"></div></article>`).join('')}</div>
    <button class="primary bprev" aria-label="Page before">${BOOK_ARROW('M15 5l-7 7 7 7')}<span>Back</span></button><p class="bcount" aria-live="polite"></p>
    <button class="primary bnext" aria-label="Next page"><span>Next</span>${BOOK_ARROW('M9 5l7 7-7 7')}</button></div>`});
  panel.classList.add('bookpanel');
  const news = stampsToShow.filter(n => all.some(s => s.n === n)); stampsToShow = stampsToShow.filter(n => !news.includes(n)); // the other book's wait for it
  flipBook(panel, pages, Math.max(0, pages.findIndex(p => p.stamps && p.stamps.some(s => news.includes(s.n)))), page => { // it opens at the first new stamp
    [...page.querySelectorAll('[data-stamp]')].filter(b => news.includes(b.dataset.stamp)).forEach((b, i) => {
      news.splice(news.indexOf(b.dataset.stamp), 1); b.classList.add('thump'); b.style.setProperty('--wait', `${.35 + i * .18}s`); });
  });
  panel.addEventListener('click', e => { const b = e.target.closest('[data-stamp]'); if(b) openStamp(all.find(s => s.n === b.dataset.stamp), book); });
}
const BOOK_ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

/* Turning the pages: by swiping (the page follows the finger), with Back and Next or the arrow keys, or straight to a part with the tabs.
   A turn is between two pages: the earlier one swings on the fold at the left, and the later one lies under it.
   shown(page) runs each time a page lies open. */
const FLIP_MS = 420, FLIP_DEG = 112; // a page is off the screen soon after it stands up, so it doesn't go all the way over
function flipBook(panel, pages, start, shown){
  const q = s => panel.querySelector(s), book = q('.book'), tabs = q('.btabs'), prev = q('.bprev'), next = q('.bnext'), sheets = [...panel.querySelectorAll('.bpage')];
  let cur = start, turn = null, raf = 0; // turn: {to, top, under, t: 0 when the top page lies flat, 1 when it's gone, back: it's falling back}
  let drag = null, swiped = false;
  const shade = (i, dark) => { sheets[i].querySelector('.bshade').style.opacity = dark; };
  function begin(to){
    turn = {to, top: Math.min(cur, to), under: Math.max(cur, to), t: to > cur ? 0 : 1};
    sheets[turn.top].classList.add('open', 'turning'); sheets[turn.under].classList.add('open');
    pose(turn.t);
  }
  function pose(t){
    turn.t = t; const s = sheets[turn.top].style;
    if(reduceMotion){ s.opacity = 1 - t; return; } // it only fades
    s.transform = `rotateY(${-FLIP_DEG * t}deg)`; s.opacity = Math.min(1, (1 - t) * 8);
    shade(turn.top, Math.min(1, t * 1.1) * .55); shade(turn.under, (1 - t) * .5);
  }
  function run(goal, ms, then){
    const from = turn.t, t0 = performance.now(), moving = turn.swiped; // after a swipe it's moving already
    const step = now => {
      const x = Math.min(1, Math.max(0, now - t0) / ms);
      pose(from + (goal - from) * (moving || x >= .5 ? 1 - (moving ? 1 : 2) * (1 - x) ** 2 : 2 * x * x));
      if(x < 1) raf = requestAnimationFrame(step); else then();
    };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
  }
  function finish(){ const goal = turn.to > cur ? 1 : 0, to = turn.to; name(to); run(goal, Math.max(140, FLIP_MS * Math.abs(goal - turn.t)), () => settle(to)); }
  const landing = () => turn && !turn.back ? turn.to : cur; // where a turn that's under way ends
  function settle(at){
    cancelAnimationFrame(raf);
    if(turn) for(const i of [turn.top, turn.under]){ sheets[i].classList.remove('turning'); sheets[i].style.transform = sheets[i].style.opacity = ''; shade(i, 0); }
    turn = null; show(at);
  }
  function go(to){
    if(drag && drag.on) return;
    if(turn) settle(landing()); // tapping fast: this turn is done at once, and the next one starts
    if(to !== cur && pages[to]){ begin(to); finish(); }
  }
  function name(i){ // the count, the arrows and the tabs
    q('.bcount').textContent = i ? `${i} of ${pages.length - 1}` : 'Cover';
    const off = i === 0 ? prev : i === pages.length - 1 ? next : null;
    if(off && document.activeElement === off) panel.focus({preventScroll:true}); // so the arrow keys go on working
    prev.disabled = off === prev; next.disabled = off === next;
    tabs.querySelectorAll('button').forEach(b => {
      const on = b.dataset.part === pages[i].g;
      if(!on){ b.removeAttribute('aria-current'); return; }
      b.setAttribute('aria-current', 'page');
      tabs.scrollTo({left: b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth'});
    });
  }
  function show(i){
    cur = i; name(i);
    if(sheets.some((s, k) => k !== i && s.contains(document.activeElement))) panel.focus({preventScroll:true}); // a button on the page that's gone
    sheets.forEach((s, k) => { s.classList.toggle('open', k === i); s.inert = k !== i; });
    // the edges of the pages still to come, the next one's in its color
    const left = Math.min(3, pages.length - 1 - i);
    q('.bedges').innerHTML = Array.from({length:left}, (_, k) => `<i style="right:${-(left - k) * 4}px${k === left - 1 ? `;background:${getComputedStyle(sheets[i + 1]).getPropertyValue('--place') || 'var(--sheet)'}` : ''}"></i>`).join('');
    shown(sheets[i]);
  }

  book.addEventListener('pointerdown', e => {
    swiped = false;
    if(!e.isPrimary || e.button) return;
    if(turn) settle(landing());
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, trail:[{x:e.clientX, t:e.timeStamp}]}; // trail: where the finger was, and when
  });
  book.addEventListener('pointermove', e => {
    if(!drag || e.pointerId !== drag.id) return;
    if(!e.buttons){ drag = null; return; } // a mouse let go outside the book
    const dx = e.clientX - drag.x;
    if(!drag.on){
      if(Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.on = swiped = true; drag.way = dx < 0 ? 1 : -1; book.setPointerCapture(e.pointerId);
      if(press) pressUp(press); // the stamp under the finger isn't being pressed (src/26-motion.js)
      if(pages[cur + drag.way]){ begin(cur + drag.way); turn.swiped = true; }
    }
    drag.trail.push({x:e.clientX, t:e.timeStamp});
    if(!turn) return;
    const far = Math.min(1, Math.max(0, -dx * drag.way / (book.clientWidth * .85)));
    pose(drag.way > 0 ? far : 1 - far);
  });
  const drop = e => {
    if(!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if(!d.on || !turn) return;
    // how far, and how fast (pixels a millisecond) in the last moment before it let go, in the direction of the turn. A finger that stopped first isn't fast
    const last = d.trail.at(-1), was = d.trail.filter(p => e.timeStamp - p.t >= 100).pop() || d.trail[0]; // where it was a tenth of a second ago, also when a slow phone reports few moves
    const far = d.way > 0 ? turn.t : 1 - turn.t, v = -(last.x - was.x) * d.way / Math.max(16, e.timeStamp - was.t);
    if(e.type === 'pointerup' && v > -.3 && (far > .33 || v > .35)) finish();
    else { turn.back = true; run(d.way > 0 ? 0 : 1, 200, () => settle(cur)); }
  };
  book.addEventListener('pointerup', drop); book.addEventListener('pointercancel', drop);
  book.addEventListener('dragstart', e => e.preventDefault());
  book.addEventListener('click', e => { if(swiped){ swiped = false; e.stopPropagation(); } }, true); // the end of a swipe isn't a tap on a stamp
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b === prev) go(landing() - 1); else if(b === next) go(landing() + 1);
    else if(b.dataset.turn) go(+b.dataset.turn);
    else if(b.dataset.part) go(pages.findIndex(p => p.g === b.dataset.part));
  });
  panel.addEventListener('keydown', e => { if(e.key === 'ArrowLeft') go(landing() - 1); else if(e.key === 'ArrowRight') go(landing() + 1); });
  show(start);
}

// one stamp up close, with its fun fact
async function openStamp(s, book){
  await loadFacts();
  const fact = FACTS && FACTS.geo && FACTS.geo[s.n];
  const panel = openPanel({kind:'center', label:s.n, html:`<div class="stampbig" style="--ink:${s.ink}">${picImg(s.n, 'big', `A drawing of ${s.n}`)}
    <h2>${esc(s.n)} ${sayBtn(s.n, [s.n])}</h2><p class="muted">${book.what} ${esc(s.where)} · Stamped ${esc(stampDate(s.at))}</p>
    ${s.wh ? heritageLine() : ''}
    ${fact ? `<p class="fact"><span class="fk">${ICON.bulb} Did you know?</span>${esc(fact)}</p>` : ''}
    <button class="primary" data-close>OK</button></div>`});
  panel.querySelector('[data-close]').onclick = () => popLayer();
  panel.querySelector('[data-close]').focus();
}

// after a game: say when there are new stamps (a new badge says so first)
async function newStamps(showToast){
  for(const [which, book] of Object.entries(STAMP_BOOKS)){
    const got = (await book.list(player.id)).filter(s => s.at), seen = new Set(player[book.seen] || []);
    const fresh = got.filter(s => !seen.has(s.n)).sort((a, b) => b.at - a.at);
    if(!fresh.length) continue;
    stampsToShow = [...new Set([...fresh.map(s => s.n), ...stampsToShow])];
    player[book.seen] = got.map(s => s.n); await DB.put('players', player);
    if(!showToast) continue;
    showToast = false; // one note at a time: a game with both (the Daily 10) tells about the passport
    toast(`${fresh.length === 1 ? `New ${book.one}: ${fresh[0].label}!` : `${fresh.length} new ${book.one}s!`}`,
      [{label: book.open, run: () => { if(!$('scrPlay').hidden) popLayer(() => openPassport(which)); else openPassport(which); }}, {label:'OK', ghost:true}], 7000, stampHtml(fresh[0], true).replace('stamp on', 'stamp on thump'));
  }
}

// a book's card on the Progress screen
async function bookCard(which, id){
  const book = STAMP_BOOKS[which], all = await book.list(player.id);
  return `<button class="pcard passcard${which === 'ranger' ? ' ranger' : ''}" id="${id}">${which === 'ranger' ? ICON.pine : ICON.passport}<span class="pt">${which === 'ranger' ? 'Ranger book' : book.title}</span><span class="pd">${all.filter(s => s.at).length} of ${all.length} stamps</span></button>`;
}
$('scoresBody').addEventListener('click', e => { if(e.target.closest('#passBtn')) openPassport(); else if(e.target.closest('#rangerBtn')) openPassport('ranger'); }); // on the Progress screen
$('regionBody').addEventListener('click', e => { const b = e.target.closest('[data-passport]'); if(b) openPassport(b.dataset.passport || 'passport'); });
