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
// title: what the book is called; page: its button; card: its line on the Progress screen before the first stamp;
// seen: where a player's stamps are kept, so a game can tell which ones are new
const STAMP_BOOKS = {
  passport: {title:'Passport', one:'passport stamp', open:'See passport', what:'A landmark in', seen:'stamps', list: passportOf, pages: () => LANDMARK_TOPICS.map(t => t.group),
    empty:'Learn a landmark to get your first stamp!', how:'Get a landmark right to stamp it, in Find it, Practice, a Test, the Daily 10 or the World Tour, or with 100 points in Closest Guess.'},
  ranger: {title:'Park Ranger book', one:'park stamp', open:'See ranger book', what:'A national park in', seen:'parkStamps', list: parkStampsOf, pages: () => Object.keys(PARK_PARTS).map(parkPage),
    empty:'Learn a park to get your first stamp!', how:'Get a national park right to stamp it, in Find it, Practice, a Test or the Daily 10, or with 100 points in Closest Guess.'},
};
const PARK_INK = ['#1f6f8b', '#2e7d4f', '#b5651d', '#7b4fa0', '#c0392b', '#2c5aa0'];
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

let stampsToShow = []; // stamps earned since their book was last open: they thump down when it opens
async function openPassport(which = 'passport'){
  const book = STAMP_BOOKS[which], all = await book.list(player.id), got = all.filter(s => s.at).length, heritage = all.filter(s => s.wh);
  const panel = openPanel({kind:'full', title:`${player.name}'s ${book.title}`, html:`<div class="passport ${which}">
    <p class="muted">${got} of ${all.length} stamps. ${book.how}</p>
    <div class="meter" role="img" aria-label="${got} of ${all.length} stamps"><i style="width:${Math.round(100 * got / all.length)}%"></i></div>
    <p class="whline">${ICON.heritage} <span><b>World Heritage sites: ${heritage.filter(s => s.at).length} of ${heritage.length}</b>. Stamps with this medal are some of the world's special places, kept safe for everyone.</span></p>
    ${book.pages().map(g => ({g, list: all.filter(s => s.group === g)})).map(({g, list}) => `<section class="ppage"><h3>${esc(g)} <span class="muted">${list.filter(s => s.at).length} of ${list.length}</span></h3>
      <div class="stamps">${list.map(s => stampHtml(s)).join('')}</div></section>`).join('')}</div>`});
  const news = stampsToShow.map(n => panel.querySelector(`[data-stamp="${CSS.escape(n)}"]`)).filter(Boolean); stampsToShow = stampsToShow.filter(n => !all.some(s => s.n === n)); // the other book's wait for it
  if(news.length) news[0].scrollIntoView({block:'center'});
  news.forEach((b, i) => { b.classList.add('thump'); b.style.setProperty('--wait', `${.35 + Math.min(i, 8) * .18}s`); });
  panel.addEventListener('click', e => { const b = e.target.closest('[data-stamp]'); if(b) openStamp(all.find(s => s.n === b.dataset.stamp), book); });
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

// a book's card on the Progress screen, with its newest stamps
async function bookCard(which, id){
  const book = STAMP_BOOKS[which], all = await book.list(player.id), got = all.filter(s => s.at).sort((a, b) => b.at - a.at);
  return `<button class="pcard passcard${which === 'ranger' ? ' ranger' : ''}" id="${id}"><span class="pt">${book.title}</span><span class="pd">${got.length} of ${all.length} stamps</span>
    <span class="pi" aria-hidden="true">${got.slice(0, 3).map(s => stampHtml(s, true)).join('') || `<span class="muted">${book.empty}</span>`}</span></button>`;
}
$('scoresBody').addEventListener('click', e => { if(e.target.closest('#passBtn')) openPassport(); else if(e.target.closest('#rangerBtn')) openPassport('ranger'); }); // on the Progress screen
$('regionBody').addEventListener('click', e => { const b = e.target.closest('[data-passport]'); if(b) openPassport(b.dataset.passport || 'passport'); });
