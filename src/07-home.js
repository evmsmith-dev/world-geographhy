// World Geography Quiz: The home screen and the place screen (tabs and ways to play).
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 7. home ===================== */
let THUMBS = null;
const loadThumbs = () => THUMBS ? Promise.resolve(THUMBS) : fetch('data/thumbs.json').then(r => r.ok ? r.json() : {}).then(t => (THUMBS = t)).catch(() => (THUMBS = {}));
const thumbSvg = map => { const t = THUMBS && THUMBS[map]; return t ? `<svg class="rthumb" viewBox="0 0 ${t.w} ${t.h}" aria-hidden="true">${t.o ? `<path class="o" d="${t.o}"/>` : ''}<path d="${t.d}"/></svg>` : '<span class="rthumb"></span>'; };
// a place's button, on the home screen and on Progress. On a phone it's small, with the counts for screen readers only (app.css)
const placeTile = (r, learned, total, attrs) => `
      <button class="rtile" data-place="${esc(r.name)}" ${attrs}>${thumbSvg(r.map)}
        <span class="rname">${esc(r.name)}</span>
        <span class="rsub">${[...r.topics, ...(r.name === 'World' ? TOURS : [])].map(t => esc(t.tab)).join(' · ')}</span>
        <span class="meter" aria-hidden="true"><i style="width:${Math.round(100*learned/total)}%"></i></span>
        <span class="rprog">${learned} of ${total} learned</span>
      </button>`;
// Up next: one suggestion for what to play, moving each part from Learn to Find it to Practice to Test.
async function upNext(){
  const items = (await DB.all('items')).filter(r => r.pid === player.id && TOPIC[r.topic]);
  const attempts = (await DB.all('attempts')).filter(a => a.pid === player.id && TOPIC[a.topic]);
  const right = {}, studied = {};
  items.forEach(r => { if(r.last === 'right') (right[r.topic] = right[r.topic] || new Set()).add(r.item); if(r.studied) (studied[r.topic] = studied[r.topic] || new Set()).add(r.item); });
  const latest = [...items.map(r => [Math.max(r.at||0, r.studiedAt||0), r.topic]), ...attempts.map(a => [a.at, a.topic])].sort((a,b) => b[0] - a[0])[0];
  const order = TOPICS.map(t => t.id), start = latest ? order.indexOf(latest[1]) : order.indexOf('world'); // newcomers start with continents and oceans
  for(let k = 0; k < order.length; k++){
    const t = TOPIC[order[(start + k) % order.length]], R = right[t.id] || new Set(), S = studied[t.id] || new Set();
    let scopes = t.parts ? Object.entries(t.parts).map(([part, names]) => ({part, names})) : [{part:null, names:null}];
    if(t.parts && k === 0){ const cur = getPart(withParts(REGIONS.find(r => r.name === t.group), t)), i = scopes.findIndex(x => x.part === cur); if(i > 0) scopes = [...scopes.slice(i), ...scopes.slice(0, i)]; }
    for(const {part, names} of scopes){
      const n = names ? names.length : t.count, L = names ? names.filter(x => R.has(x)).length : R.size, st = names ? names.filter(x => S.has(x)).length : S.size;
      const perfect = attempts.some(a => a.topic === t.id && a.mode === 'test' && a.total && a.correct === a.total && (a.part || null) === part);
      const mode = L === 0 && st < n / 2 ? 'flash' : L < n * 0.5 ? 'find' : L < n ? 'practice' : !perfect ? 'test' : null;
      if(mode) return {t, part, mode, L, n};
    }
  }
  return null;
}
async function upNextCard(){
  if(player.prefs.upnext === false) return '';
  const u = await upNext(); if(!u) return '';
  const title = u.part ? `${partTitle(u.t.group, u.part)} ${u.t.tab}` : u.t.name;
  const why = {flash:`Start with flashcards to meet all ${u.n}.`, find:`${u.L} of ${u.n} learned. Find them on the map.`, practice:`${u.L} of ${u.n} learned. Practice the rest.`, test:`All ${u.n} learned! Can you get a perfect Test?`}[u.mode];
  return `<section class="group upnextsec"><h2 class="sr">Up next</h2><button class="resumebtn upnext" data-topic="${u.t.id}" data-mode="${u.mode}"${u.part ? ` data-part="${esc(u.part)}"` : ''}>
    <span class="ri">${MODE_ICON[u.mode]}</span><span class="rk" aria-hidden="true">Up next</span><span class="rt">${MODES[u.mode]}: ${esc(title)}</span><span class="rm">${esc(why)}</span><span class="go">${ICON.go}</span></button></section>`;
}
async function renderHome(){
  if(!player) return;
  $('barFriends').hidden = !raceOnline();
  $('homePlayer').innerHTML = `${avatar(player)}<span>${esc(player.name)}</span>`;
  $('hello').textContent = `Hi, ${player.name}! Where do you want to explore today?`;
  await loadThumbs();
  const games = (await DB.all('games')).filter(g => g.pid === player.id && TOPIC[g.topic] && MODES[g.mode] && !g.reviewed)
    .sort((a,b) => (b.updated||0) - (a.updated||0)).slice(0, 3);
  const regions = await Promise.all(REGIONS.map(async r => {
    let learned = 0, total = 0;
    for(const t of r.topics){ learned += (await DB.byPT('items', player.id, t.id)).filter(i => i.last==='right').length; total += t.count; }
    return {r, learned, total};
  }));
  // a brand-new player starts with Up next ("Start here"), not a Daily 10 about things they haven't met yet
  const isNew = !regions.some(x => x.learned) && !games.length && !(player.daily || {}).last;
  const upnext = (await upNextCard()).replaceAll('>Up next<', isNew ? '>Start here<' : '>Up next<');
  $('homeGroups').innerHTML = (isNew ? upnext + dailyCard() : dailyCard() + upnext) +
    `<div class="quick${games.length % 2 ? ' odd' : ''}">${games.length ? `<section class="group"><h2 class="sr">Keep going</h2>${games.map(g => { const t = TOPIC[g.topic]; return `
      <button class="resumebtn" data-topic="${g.topic}" data-mode="${g.mode}"${g.part ? ` data-part="${esc(g.part)}"` : ''}><span class="rk" aria-hidden="true">Keep going</span><span class="rt">${esc(t.name)}${g.part ? ` · ${esc(g.part)}` : ''}</span><span class="rm">${MODES[g.mode]} · ${Object.keys(g.answers).length} of ${g.part && t.parts ? t.parts[g.part].length : t.count} done${g.round>1 ? ` · round ${g.round}` : ''}</span><span class="go">${ICON.go}</span></button>`; }).join('')}</section>` : ''}${mysteryCard()}${suitCard()}</div>` +
    `<section class="group"><h2>Pick a place</h2><div class="regions">${regions.map(({r, learned, total}) => placeTile(r, learned, total, `data-region="${esc(r.name)}"`)).join('')}</div></section>`;
  growBars($('homeGroups'), `home ${player.id}`); screenReady('scrHome');
  raceFromLink(); // a race link, or a race left open (src/20-race.js)
  coopFromLink(); // the same for Fill a map together (src/21-coop.js)
  hopFromLink(); // and for Border Hop (src/22-hop.js)
  duelFromLink(); // and for Closest Guess online (src/28-closest-online.js)
}
$('homeGroups').addEventListener('click', e => {
  if(e.target.closest('#dailyBtn')){ startDaily(); return; }
  const g = e.target.closest('[data-mode]'); if(g){ enterGame(g.dataset.topic, g.dataset.mode, false, null, g.dataset.part || null); return; }
  const r = e.target.closest('[data-region]'); if(r) openRegion(r.dataset.region);
});

// ---- a place: tabs for what to learn, then how to play ----
let curRegion = null, curTab = null;
function openRegion(name){
  curRegion = REGIONS.find(r => r.name === name); curTab = lastTab(curRegion, true).id;
  showScreen('scrRegion'); pushLayer(() => { showScreen('scrHome'); renderHome(); });
  renderRegion();
}
$('regionBack').onclick = () => popLayer();
$('exploreBtn').onclick = () => enterExplore(curRegion.name, false, TOPIC[curTab] && TOPIC[curTab].geo ? curTab : null);
// Drawing a tab waits for saved progress (and sometimes a map). A newer drawing, after a quick tap on another tab,
// replaces an older one that is still waiting, so the screen always shows the tab that was tapped last.
let regionDraw = 0;
async function renderRegion(){
  if(!curRegion || !player) return;
  const draw = ++regionDraw;
  const tabs = tabsOf(curRegion);
  $('regionTitle').textContent = curRegion.name; $('regionHero').dataset.place = curRegion.name;
  if($('regionMap').dataset.place !== curRegion.name){ // a small map right away, until the real one is ready
    $('regionMap').dataset.place = curRegion.name; $('regionMap').innerHTML = ''; $('regionStats').textContent = '';
    loadThumbs().then(() => { if(draw === regionDraw && !$('regionMap').firstChild) $('regionMap').innerHTML = thumbSvg(curRegion.map); });
  }
  $('regionTabs').hidden = tabs.length < 2;
  $('regionTabs').dataset.count = tabs.length;
  $('regionTabs').innerHTML = tabs.map(x => `<button role="tab" data-tab="${x.id}" aria-selected="${x.id===curTab}">${esc(x.tab)}</button>`).join('');
  if(TOUR[curTab]) return renderTour(TOUR[curTab], draw); // the World Tour (src/16-world-tour.js)
  const t = TOPIC[curTab], r = withParts(curRegion, t); // the parts for this tab (Land & Water has none)
  const part = getPart(r), pp = part === 'All' ? null : part, n = pp ? r.parts[pp].length : t.count;
  const st = await topicStats(player.id, t, pp);
  const right = new Set((await DB.byPT('items', player.id, t.id)).filter(i => i.last === 'right').map(i => i.item));
  const kept = player.badges || {}; // a badge stays once earned, even after a later miss
  const done = Object.fromEntries(r.parts ? Object.entries(r.parts).map(([k, names]) => [k, names.every(n => right.has(n)) || !!kept[`part-${t.id}-${k}`]]) : []);
  done.All = right.size >= t.count || !!kept['master-' + t.id];
  const saved = await Promise.all(Object.keys(MODES).map(m => DB.get('games', gameKey(player.id, t.id, pp ? m + '@' + pp : m))));
  const m = await loadMap(t.map).catch(() => null); // no map (offline, the first time): the small one stays
  const blurb = t.blurb || (m ? geoBlurb(t, m) : ''); // Land & Water lines are worked out from the map
  if(draw !== regionDraw) return; // another tab was tapped meanwhile
  const extras = (done[part] ? `<span class="gotbadge">${ICON.medal} Badge earned<span class="sr">: ${esc(pp ? partTitle(r.name, pp) + ' ' + t.tab : t.name + ' Master')}</span></span>` : '') + (st.best != null ? `<span>Best test: <b>${st.best}/${n}</b></span>` : '');
  const book = t.landmarks ? `<button class="passlink" data-passport>${ICON.passport} Your passport</button>` : t.id === 'us-parks' ? `<button class="passlink" data-passport="ranger">${ICON.pine} Your Park Ranger book</button>` : '';
  const chips = partChips(r, part, done), inSlot = !chips && book; // under the tabs, always the same height: the parts, or the passport, or a line about the topic
  const was = $('regionBody').querySelector('.placeslot .chips'), at = was ? was.scrollLeft : 0;
  const tiles = [...modeTiles(t, saved, pp, stepNow(st, n)),
    modeTile({cls:'clockbtn', attrs:`data-clock="${t.id}"${partAttr(pp)}`, icon:ICON.clock, name:'<span class="sr">Beat the </span>Clock', desc:`How many can you get right in ${BEAT_SECONDS} seconds?`, note: beatBest(t) ? `Best ${beatBest(t)}` : ''}),
    guessTile(t, pp)].filter(Boolean);
  if(m) heroMap(m, right, pp && t.parts[pp], `${player.id} ${t.id}`);
  $('regionStats').innerHTML = `<b>${st.learned}</b> of ${n} learned${pp ? ` in ${esc(partPhrase(r.name, pp))}` : ''}`;
  $('regionBody').innerHTML = `
    <div class="placeslot"><p class="sub${chips || inSlot ? ' sr' : ''}">${esc(blurb)}</p>${chips || inSlot}</div>
    <div class="modelist tiles" data-count="${tiles.length}">${tiles.join('')}</div>
    ${book && !inSlot || extras ? `<div class="placenotes">${inSlot ? '' : book}${extras ? `<p class="stats extras">${extras}</p>` : ''}</div>` : ''}`;
  const row = $('regionBody').querySelector('.placeslot .chips'), on = row && row.querySelector('[aria-pressed="true"]');
  if(on){ row.scrollLeft = at; if(on.offsetLeft < at || on.offsetLeft + on.offsetWidth > at + row.clientWidth) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; } // a long row of parts stays where it was, with the picked one in view
  screenReady('scrRegion');
}
// The map at the top of a place, in the place's color wherever something is learned. fresh: what was learned since the
// map last showed, which colors in as it opens. only: the names in the chosen part (the rest of the map is faded).
// some: how much of a place is learned, in percent, for the World Tour. Going to another tab on the same map changes the
// colors on the map that's there, so they fade across; a different map fades in over the old one.
const heroWas = {};
let heroOn = null; // the map that's showing: {m, svg}
function heroMap(m, right, only, key, some = {}){
  const was = heroWas[key], inPart = only && new Set(only), box = $('regionMap'); heroWas[key] = right;
  if(!heroOn || heroOn.m !== m || heroOn.svg.parentNode !== box) heroOn = {m, svg: heroSwap(box, heroSvg(m))};
  heroOn.svg.querySelectorAll('.hp').forEach(g => { const n = g.dataset.n;
    g.classList.toggle('got', right.has(n)); g.classList.toggle('out', !!inPart && !inPart.has(n));
    g.classList.toggle('fresh', right.has(n) && !!was && !was.has(n));
    g.classList.toggle('some', !!some[n]); g.style.setProperty('--some', `${some[n] || 0}%`); });
}
function heroSvg(m){
  const R = m.w * .013; // cities, landmarks, parks and tiny countries get a circle, or their color wouldn't show
  const shape = i => {
    const small = i.dot || ['city', 'landmark', 'park'].includes(i.kind), [x, y] = i.dot || i.c || [];
    return `<g class="hp ${kindClass(i)}" data-n="${esc(i.n)}"><path d="${i.d}"/>${small ? `<circle cx="${x}" cy="${y}" r="${R.toFixed(1)}"/>` : ''}</g>`;
  };
  // (a wide map keeps to the right, clear of the back button)
  return `<svg viewBox="0 0 ${m.w} ${m.h}"${m.w > m.h * 1.4 ? ' preserveAspectRatio="xMaxYMid"' : ''}>${m.items.filter(sinks).map(shape).join('')}${m.other ? `<path class="hother" d="${m.other}"/>` : ''}${m.bgland ? `<path class="hland" d="${m.bgland}"/>` : ''}${m.items.filter(i => !sinks(i)).map(shape).join('')}</svg>`;
}
// Puts a new map in place of the one showing. The new one fades in on top before the old one fades out, so the land they share stays put
function heroSwap(box, html){
  const old = [...box.children];
  box.insertAdjacentHTML('beforeend', html);
  const svg = box.lastElementChild;
  if(reduceMotion || !old.length || !svg.animate){ old.forEach(x => x.remove()); return svg; }
  svg.animate([{opacity: 0}, {opacity: 1}], {duration: 350, easing: 'ease-out'});
  old.forEach(x => { x.animate([{opacity: 1}, {opacity: 0}], {duration: 250, delay: 200, easing: 'ease-in', fill: 'forwards'}).finished.then(() => x.remove(), () => x.remove()); });
  return svg;
}
const partAttr = part => part ? ` data-part="${esc(part)}"` : '';
// a small button for one way to play: a picture and a word (screen readers get desc too). note: a few words under the name
const modeTile = ({attrs, icon, name, desc, cls = '', note = '', done}) => `<button class="modebig tile ${cls}" ${attrs}><span class="mi">${icon}</span><span class="mn">${name}</span><span class="sr">. ${esc(desc)}${done ? ' (done)' : ''}</span>${note ? `<span class="mnote">${esc(note)}</span>` : ''}${done ? `<span class="mdone" aria-hidden="true">${ICON.check}</span>` : ''}</button>`;
// the four steps. step is the one to do now: it's yellow, and the ones before it have a check mark
const modeTiles = (t, saved, part, step) => Object.keys(MODES).map((m, i) => modeTile({cls: i === step ? 'now' : '', attrs:`data-topic="${t.id}" data-mode="${m}"${partAttr(part)}`,
  icon:MODE_ICON[m], name:MODES[m], desc:modeDesc(m, t), note: saved[i] && !saved[i].reviewed ? 'Keep going' : '', done: i < step}));
// which of the four steps (Learn, Find it, Practice, Test) to do now; 4 means all of them are done
const stepNow = (st, n) => st.best === n ? 4 : st.learned >= n ? 3 : st.learned >= n / 2 ? 2 : st.learned || st.items.filter(i => i.studied).length >= n / 2 ? 1 : 0;
// the four ways to play, in the Change topic panel (src/12-flashcards.js)
const modeButtons = (t, saved, current, part) => Object.keys(MODES).map(m => `
  <button class="modebig" data-topic="${t.id}" data-mode="${m}"${partAttr(part)}${current===m ? ' aria-current="true"' : ''}>
    <span class="mi">${MODE_ICON[m]}</span><span class="mn">${MODES[m]}</span><span class="md">${esc(modeDesc(m, t))}</span><span class="mgo">${ICON.go}</span>
  </button>`).join('');
$('regionTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(!b) return; curTab = b.dataset.tab; rememberTab(curRegion, curTab); renderRegion(); });
$('regionBody').addEventListener('click', e => {
  const pc = e.target.closest('.partrow [data-part]'); if(pc){ setPart(curRegion, pc.dataset.part); renderRegion(); return; }
  const b = e.target.closest('[data-mode]'); if(b) enterGame(b.dataset.topic, b.dataset.mode, false, null, b.dataset.part || null);
});
$('homePlayer').onclick = openPlayers;
$('homeHelp').onclick = () => openHelp();
$('homeSettings').onclick = () => openSettings();
