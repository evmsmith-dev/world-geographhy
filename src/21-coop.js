// World Geography Quiz: Fill a map together: two players on different devices team up to find every place on one map
// before the time runs out. Each player gets their own places to find; a place either one finds fills in on both maps.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
// It uses Race a friend's connection (src/20-race.js, src/race-online.js), its codes and its screen. In Firebase a game
// is kept under coops/{code}, next to the races; database.rules.json has its rules.
// There are no names and no chat: players show up only as their emoji avatar, and join only with a code or a link.
'use strict';

/* ===================== 14. Fill a map together ===================== */
// How a game goes. database.rules.json holds the same limits: change them together.
const COOP_TIMES = {
  count: 3000,       // the 3-2-1 before the start
  tries: 3,          // tries for each place; after that the game shows where it is, and it goes back on the list
  lock: 1000,        // a wrong tap waits this long before the next one counts (the map dims meanwhile)
  show: 2500,        // how long a place is shown after 3 misses
  news: 3000,        // how long "🐼 found Chad!" stays up
  grace: 1500,       // after the time is up, a find made just before still has this long to reach the other device
  sec: 1000,         // one second of the time for each place (the tests make it shorter)
  lobby: 30 * 60e3,  // a game that hasn't started is over after 30 minutes
  life: 24 * 3600e3, // a started game is deleted after a day
};
const coopTime = k => (window.WGQ_TEST && WGQ_TEST.coopTimes && WGQ_TEST.coopTimes[k] != null) ? WGQ_TEST.coopTimes[k] : COOP_TIMES[k];
// How much time a team gets: seconds for each place on the map, picked by the player who made the game
const COOP_PACES = [{s: 8, name: 'Relaxed'}, {s: 5, name: 'Normal'}, {s: 3, name: 'Speedy'}];
const COOP_PACE = 5;
// Maps to fill: every continent's countries (and flags), and the US states (and flags). Not the World: 195 is too many.
const COOP_TOPIC_RE = /^[a-z][a-z]-(countries|states|flags)$/;
const coopLink = code => location.origin + location.pathname + '?coop=' + code;
const COOP_TITLE = '🤝 Fill a map together';

/* ---- the game's record, as saved online ----
  coops/{code}: {
    v: 1, created, expires,     // ms; a game is deleted after expires (30 minutes before it starts, a day after)
    topic, items: [names],      // every place on the map, the same list on both devices
    seats: {a, b},              // anonymous player ids; a made the game (the host), b joined
    avatars: {a, b},            // numbers into AVATARS: no names
    pace,                       // seconds for each place (3, 5 or 8), set by the host before the start
    ready: {a, b},              // true once that device has its map loaded
    status,                     // waiting (for b) → joined → playing → over; waiting or joined → canceled
    canceledBy,                 // 'a' or 'b': who canceled before the start
    presence: {a, b},           // false while that player is away
    at, end,                    // when the game starts and when its time is up (server time)
    aim: {a, b},                // the number of the place each player is looking for now, so the other gets another one
    found: {i: 'a' or 'b'},     // who found each place (by its number in items)
    left,                       // 'a' or 'b': a player who had to go; the other one keeps going
    done,                       // when it was over (server time)
    rematch,                    // the code of the next game, once someone starts one
  }
  Each change below returns the new record, or null when it isn't allowed. database.rules.json makes the same checks.
  Joining, getting ready, canceling and the next game work like a race's (raceWithJoin and the others in src/20-race.js). */
const coopFoundOf = r => (r && r.found) || {};
const coopIsFound = (r, i) => !!coopFoundOf(r)[i];
const coopFilled = r => r && r.items ? r.items.filter((x, i) => coopIsFound(r, i)).length : 0;
const coopTotal = r => r.items.length * r.pace * coopTime('sec');
const coopSpot = (r, i) => Number.isInteger(i) && i >= 0 && r && r.items && i < r.items.length;
function coopNewRecord({uid, avatar, topic, items, now}){
  return {v: 1, created: Math.round(now), expires: Math.round(now + coopTime('lobby')), topic, items, seats: {a: uid}, avatars: {a: avatar}, pace: COOP_PACE, status: 'waiting'};
}
function coopWithPace(r, uid, secs){
  return raceSeat(r, uid) === 'a' && raceNotStarted(r) && COOP_PACES.some(p => p.s === secs) && r.pace !== secs ? {...r, pace: secs} : null;
}
function coopWithStart(r, uid, now){
  if(raceSeat(r, uid) !== 'a' || r.status !== 'joined' || !(r.ready && r.ready.a && r.ready.b)) return null;
  const at = Math.round(now + coopTime('count'));
  return {...r, status: 'playing', expires: Math.round(now + coopTime('life')), at, end: at + coopTotal(r)};
}
function coopWithAim(r, uid, i){
  const s = raceSeat(r, uid);
  if(!s || r.status !== 'playing' || !coopSpot(r, i) || (r.aim && r.aim[s] === i)) return null;
  return {...r, aim: {...r.aim, [s]: i}};
}
function coopWithFound(r, uid, i, now){
  const s = raceSeat(r, uid);
  if(!s || r.status !== 'playing' || !coopSpot(r, i) || coopIsFound(r, i) || now < r.at || now > r.end + coopTime('grace')) return null;
  return {...r, found: {...coopFoundOf(r), [i]: s}};
}
// Over when every place is found, or a little after the time is up (so a find made just in time still gets there)
const coopOver = (r, now) => r && r.status === 'playing' && (coopFilled(r) === r.items.length || now >= r.end + coopTime('grace'));
function coopWithOver(r, now){ return coopOver(r, now) ? {...r, status: 'over', done: Math.round(Math.min(Math.max(now, r.at), r.end))} : null; }
// A player who leaves: the other one keeps going. When both have gone, it's over.
function coopWithLeave(r, uid, now){
  const s = raceSeat(r, uid); if(!s || r.status !== 'playing') return null;
  return r.left && r.left !== s ? {...r, status: 'over', done: Math.round(Math.min(Math.max(now, r.at), r.end))} : r.left ? null : {...r, left: s};
}
// every place on the map, in the map's order (the tests can ask for fewer)
async function coopItems(tid){
  if(window.WGQ_TEST && WGQ_TEST.coopItems) return WGQ_TEST.coopItems.slice();
  return (await loadMap(TOPIC[tid].map)).items.map(i => i.n);
}

/* ---- the game on this device ---- */
let COOP = null; // {backend, code, seat, rec, …} while the co-op screen is open
const coopAvOf = s => raceAv(COOP.rec && COOP.rec.avatars && COOP.rec.avatars[s]);
// a join link (?coop=K7QF2M) is kept until a player is picked, then joined
(() => {
  const m = location.search.match(/[?&]coop=([A-Za-z0-9]{6})/); if(!m) return;
  try{ sessionStorage.setItem('wgq-coop-link', m[1].toUpperCase()); }catch(e){}
  const rest = location.search.replace(/[?&]coop=[^&]*/, '').replace(/^&/, '?');
  try{ history.replaceState(history.state, '', location.pathname + rest + location.hash); }catch(e){}
})();
function coopFromLink(){
  if(!player || COOP || RACE || HOP || DUEL || !raceOnline()) return;
  let code = null; try{ code = sessionStorage.getItem('wgq-coop-link'); sessionStorage.removeItem('wgq-coop-link'); }catch(e){}
  if(code){ coopJoin(code); return; }
  // back after the game was closed partway: offer to go back to it
  const saved = (LS.get('coop') || '').split('|');
  if(coopFromLink.asked) return; coopFromLink.asked = true; // ask once
  if(saved.length === 2 && raceCleanCode(saved[0])) raceBackend().then(async b => {
    const r = await b.coop.read(saved[0]);
    if(COOP || RACE || HOP || DUEL || !r || raceSeat(r, b.uid) !== saved[1] || r.left === saved[1] || !(raceNotStarted(r) || r.status === 'playing')){ LS.set('coop', ''); return; }
    toast("You're filling a map with a friend.", [{label: 'Back to it', run: () => { if(!COOP && !RACE && !HOP && !DUEL) coopOpen(saved[0], saved[1]); }}, {label: 'Not now', ghost: true, run: () => coopQuit(saved[0])}], 0);
  }).catch(() => {});
}
async function coopQuit(code){ // "Not now" on that question: the friend keeps going, or it's canceled if it hasn't started
  LS.set('coop', '');
  try{ const b = await raceBackend(); await b.coop.transact(code, r => raceWithCancel(r, b.uid) || coopWithLeave(r, b.uid, b.serverNow())); }catch(e){}
}

// the co-op screen: the play screen, with Race a friend's box for the lobby and the end, and the map for the game
let coopFrom = 'scrHome';
function coopScreen(title){
  coopFrom = SCREENS.find(id => !$(id).hidden && id !== 'scrPlay') || 'scrHome';
  returnTo = coopFrom; showScreen('scrPlay'); pushLayer(coopClose);
  ['mapSheet', 'play', 'results', 'flash', 'dailyDone'].forEach(id => $(id).hidden = true);
  $('raceBox').hidden = false; $('clock').hidden = true; $('tally').textContent = ''; $('sub').textContent = ''; $('legend').innerHTML = '';
  $('chipText').innerHTML = pics(`Fill a map together<small>${esc(title)}</small>`);
  COOP = {screen: true};
}
const coopHomeBtn = '<div class="rowbtns center"><button class="primary" data-coop="home">Back</button></div>';
const coopHead = `<h2>${COOP_TITLE}</h2>`;
async function coopCreate(tid){
  if(!player || !TOPIC[tid]) return;
  if(!COOP) coopScreen(TOPIC[tid].name); else coopStop(true);
  raceBox(`${coopHead}<p>Making your game…</p>`);
  const here = COOP;
  try{
    const b = await raceBackend(), items = await coopItems(tid);
    const code = await b.coop.create(() => coopNewRecord({uid: b.uid, avatar: raceMyAvatar(), topic: tid, items, now: b.serverNow()}));
    if(COOP !== here){ b.coop.remove(code).catch(() => {}); return; } // left meanwhile
    coopOpen(code, 'a');
  }catch(e){ if(COOP === here) raceBox(`${coopHead}<p>Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}${coopHomeBtn}`); }
}
async function coopJoin(code){
  if(!player) return;
  if(!COOP) coopScreen('Joining…'); else coopStop(true);
  raceBox(`${coopHead}<p>Joining game ${esc(code)}…</p><div class="rowbtns center"><button data-coop="home">Cancel</button></div>`);
  const here = COOP, fail = msg => { if(COOP === here) raceBox(`${coopHead}<p>${msg}</p>${coopHomeBtn}`); };
  try{
    const b = await raceBackend(), r = await b.coop.read(code);
    if(COOP !== here) return;
    if(!r || r.expires < b.serverNow()) return fail(`There's no game with the code <b>${esc(code)}</b>. Check the code, or ask your friend for a new one.`);
    if(!TOPIC[r.topic] || r.v !== 1) return fail('This game is from a newer version of the game. Update the game (⚙ Settings), then try again.');
    const mine = raceSeat(r, b.uid);
    if(mine) return coopOpen(code, mine);
    if(r.status !== 'waiting' || r.seats.b) return fail(r.status === 'canceled' ? 'That game was canceled. Ask your friend for a new code.' : 'That game already has two players. Ask your friend for a new code.');
    const ok = await b.coop.transact(code, x => raceWithJoin(x, b.uid, raceMyAvatar(), b.serverNow()));
    if(COOP !== here) return;
    if(!ok) return fail('Someone else joined that game first. Ask your friend for a new code.');
    coopOpen(code, 'b');
  }catch(e){ fail(`Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}<p>`); }
}
async function coopOpen(code, seat){
  if(!COOP) coopScreen('');
  const b = (await raceBackend()).coop, top = await raceBackend();
  const C = Object.assign(COOP, {backend: b, uid: top.uid, now: top.serverNow, code, seat, rec: null, view: '', prepared: false, busyUntil: 0,
    aim: -1, got: new Set(), passed: [], recorded: {}, practice: new Set(), seen: null, news: null});
  LS.set('coop', code + '|' + seat);
  C.unwatch = b.watch(code, rec => { if(COOP === C) coopUpdate(rec); });
  C.stopPresence = b.setPresence(code, seat);
  C.timer = setInterval(() => { if(COOP === C) coopTick(); }, 100);
  b.sweep(); raceTidy(top, 'coops', code);
}
// stop watching this game (when leaving it, or moving on to the next one); the screen stays
function coopStop(keep){
  const C = COOP; if(!C) return;
  clearInterval(C.timer); C.unwatch && C.unwatch(); C.stopPresence && C.stopPresence();
  COOP = keep ? {screen: true} : null;
}
// Leaving the co-op screen (← or the phone's back button): a game that hasn't started is canceled; one that's going on
// goes on for the friend
function coopClose(){
  const C = COOP; if(!C) return;
  holdScreen();
  const r = C.rec, b = C.backend, code = C.code;
  coopStop(false); LS.set('coop', '');
  if(b && r){
    if(r.status === 'waiting' && !r.seats.b){ b.remove(code); toast('Game canceled.'); }
    else if(raceNotStarted(r)){ b.transact(code, x => raceWithCancel(x, C.uid)); toast('Game canceled.'); }
    else if(r.status === 'playing') b.transact(code, x => coopWithLeave(x, C.uid, C.now()));
  }
  raceRestoreBar(); $('mapSheet').classList.remove('racelocked'); $('raceBox').hidden = true; $('raceBox').innerHTML = ''; $('legend').innerHTML = '';
  $('clock').hidden = true; $('clock').classList.remove('low'); $('sub').textContent = ''; $('tally').textContent = '';
  showScreen(coopFrom); itemsSaved().then(() => { if(coopFrom === 'scrRegion') renderRegion(); else renderHome(); });
}

async function coopPrepare(){
  const C = COOP, r = C.rec, t = TOPIC[r.topic];
  C.prepared = 'loading';
  try{
    if(!t) throw new Error('topic');
    const m = await loadMap(t.map); if(t.flags) await loadFlags(t.map);
    if(r.items.some(n => !m.by[n])) throw new Error('update'); // a place this version of the game doesn't have
    if(COOP !== C) return;
    C.prepared = true;
    C.backend.transact(C.code, x => raceWithReady(x, C.uid));
    coopRender();
  }catch(e){
    if(COOP !== C) return;
    C.prepared = e && e.message === 'update' ? 'update' : 'failed';
    coopRender();
  }
}
function coopUpdate(rec){
  const C = COOP;
  if(!rec){ if(C.rec && C.rec.status === 'over') return; C.rec = null; C.view = 'gone'; coopStop(true); raceBox(`${coopHead}<p>This game isn't there anymore. Ask your friend for a new code.</p>${coopHomeBtn}`); return; }
  const before = C.rec; C.rec = rec;
  if(!raceSeat(rec, C.uid)){ C.view = 'gone'; raceBox(`${coopHead}<p>You're not in this game.</p>${coopHomeBtn}`); return; }
  if(!C.prepared && rec.status !== 'canceled' && rec.status !== 'over') coopPrepare();
  if(rec.status === 'canceled' || rec.status === 'over') LS.set('coop', '');
  // what the friend just found, for a moment under the title
  const them = raceOther(C.seat), was = coopFoundOf(before), now = coopFoundOf(rec);
  const fresh = before ? Object.keys(now).filter(i => !was[i] && now[i] === them) : [];
  if(fresh.length) C.news = {n: rec.items[fresh[fresh.length - 1]], until: performance.now() + coopTime('news')};
  coopRender();
}
function coopRender(){
  const C = COOP, r = C.rec; if(!r) return;
  if((r.status === 'playing' || (r.status === 'over' && C.view === 'play')) && C.prepared !== true){ // back in a game that has started: the map first
    C.view = 'loading';
    raceBox(`${coopHead}<p>${C.prepared === 'update' ? "This game has places this version of the game doesn't know. Update the game (⚙ Settings)." : C.prepared === 'failed' ? "The map couldn't load. Check your internet connection." : 'Getting the map ready…'}</p>${C.prepared === 'loading' ? '' : coopHomeBtn}`);
    return;
  }
  if(r.status === 'playing'){ if(C.view !== 'play') coopStartView(); coopTick(); return; }
  if(r.status === 'over'){ if(C.view === 'play') coopMapEnd(); else if(C.view !== 'endmap') coopEndView(); return; }
  coopLobby();
}

/* ---- before the start: the code, who's here, how much time, and Cancel ---- */
function coopPaceText(r, p){ return `${p.name} · ${fmtTime(Math.round(r.items.length * p.s / 15) * 15000)}`; }
function coopLobby(){
  const C = COOP, r = C.rec, me = C.seat, them = raceOther(me), t = TOPIC[r.topic], av = coopAvOf;
  C.view = 'lobby';
  $('chipText').innerHTML = pics(`Fill a map together<small>${esc(t ? t.name : '')}</small>`);
  const pace = COOP_PACES.find(p => p.s === r.pace) || COOP_PACES[1];
  let html = `${coopHead}<p class="racetopic"><b>${esc(t ? t.name : '')}</b> · ${r.items.length} ${r.items.length === 1 ? 'place' : 'places'} to fill in together</p>`;
  const now = C.now();
  if(C.prepared === 'update') html += `<p>This game has places this version of the game doesn't know. Update the game (⚙ Settings), or ask your friend to update theirs.</p>`;
  else if(C.prepared === 'failed') html += `<p>The map couldn't load. Check your internet connection.</p><div class="rowbtns center"><button data-coop="retry">Try again</button></div>`;
  if(r.status === 'canceled'){
    raceBox(html + `<p class="racenote">${r.canceledBy === me ? 'You canceled the game.' : `${av(them)} canceled the game.`}</p>${coopHomeBtn}`); return;
  }
  if(r.expires < now){
    raceBox(html + `<p class="racenote">This game ran out of time before it started.</p>${coopHomeBtn}`); return;
  }
  if(r.status === 'waiting' && C.invite){ // the next game with the same friend: they join from their end screen
    html += `<p class="racenote">${C.invite} can join from their screen. No code needed.</p>
      <p class="muted racewait">Waiting for ${C.invite} to join…</p>
      <p class="racehow">Not there anymore? Send them this code: <b class="racecodesmall">${esc(C.code)}</b></p>`;
  } else if(r.status === 'waiting'){
    html += `<p>Send your friend this code. They tap <b>👫 Friends</b> at the bottom of the screen and type it in.</p>
      <p class="racecode" aria-label="Game code ${[...C.code].join(' ')}">${esc(C.code)}</p>
      <div class="rowbtns center"><button data-coop="share">📤 Send the link</button></div>
      <p class="muted racewait">Waiting for your friend to join…</p>`;
  } else {
    const st = s => raceAway(r, s) ? 'is away' : r.ready && r.ready[s] ? 'is ready ✓' : 'is getting the map…';
    html += `<div class="racevs"><span class="rv"><span class="ra">${av('a')}</span>${me === 'a' ? 'You' : 'Friend'}<small>${st('a')}</small></span><span class="rvs">+</span><span class="rv"><span class="ra">${av('b')}</span>${me === 'b' ? 'You' : 'Friend'}<small>${st('b')}</small></span></div>`;
    if(me === 'a'){
      html += `<p class="sect">How much time?</p><div class="chips pick" role="group" aria-label="How much time">${COOP_PACES.map(p => `<button data-pace="${p.s}" aria-pressed="${r.pace === p.s}">${esc(coopPaceText(r, p))}</button>`).join('')}</div>`;
      const canGo = r.ready && r.ready.a && r.ready.b && !raceAway(r, 'b');
      html += `<div class="rowbtns center"><button class="primary" data-coop="start"${canGo ? '' : ' disabled'}>Start!</button></div>${canGo ? '' : `<p class="muted racewait">${raceAway(r, 'b') ? `Waiting for ${av('b')} to come back…` : 'Getting both maps ready…'}</p>`}`;
    } else {
      html += `<p>Time: <b>${esc(coopPaceText(r, pace))}</b></p><p class="muted racewait">${raceAway(r, 'a') ? `${av('a')} is away…` : `Waiting for ${av('a')} to start…`}</p>`;
    }
  }
  html += `<p class="racehow">Work together to find every place on the map before the time runs out. You each get your own places to find, and every place either of you finds fills in on both maps.</p><div class="rowbtns center"><button class="danger" data-coop="cancel">Cancel game</button></div>`;
  raceBox(html);
}
async function coopShare(){
  const code = COOP && COOP.code; if(!code) return;
  const url = coopLink(code), text = `Let's fill a map together in World Geography Quiz! The code is ${code}.`;
  if(navigator.share){ try{ await navigator.share({title: 'Fill a map with me!', text, url}); return; }catch(e){ if(e && e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friend!'); }catch(e){ toast(`Tell your friend the code: ${code}`); }
}

/* ---- the game: each player finds their own places, and the map fills in on both screens ---- */
function coopStartView(){
  const C = COOP, r = C.rec;
  C.view = 'play'; C.drawn = {}; C.paintSig = '';
  T = TOPIC[r.topic]; M = MAPDATA[T.map]; drawMap(); current = null;
  $('raceBox').hidden = true; $('mapSheet').hidden = false; $('play').hidden = false;
  raceHideBar(); $('findQ').hidden = false; $('clock').hidden = false; C.mapDrawn = true;
  coopLegend();
  $('chipText').innerHTML = pics(`Fill a map together<small>${esc(T.name)}</small>`);
  showWholeMap(true);
}
const coopLegend = () => { $('legend').innerHTML = pics(`<span class="coopkey"><i class="me"></i>${coopAvOf(COOP.seat)} You</span><span class="coopkey"><i class="mate"></i>${coopAvOf(raceOther(COOP.seat))} Your friend</span>`); };
function coopSet(id, html){ const d = COOP.drawn || (COOP.drawn = {}); if(d[id] !== html){ d[id] = html; $(id).innerHTML = pics(html); } } // only what changed, ten times a second
// mine green, my friend's blue; at the end, the ones left are red
function coopPaint(final){
  const C = COOP, r = C.rec, f = coopFoundOf(r), me = C.seat;
  const cls = (n, i) => f[i] ? (f[i] === me ? 'ok' : 'mate') : C.got.has(i) ? 'ok' : C.showing === i ? 'sel' : final ? 'bad' : '';
  const sig = r.items.map(cls).join(',');
  if(sig === C.paintSig) return; C.paintSig = sig;
  r.items.forEach((n, i) => { if(els[n]) setPlaceClass(n, cls(n, i)); });
}
// The next place for this player: one nobody has found, not the one the friend is looking for (unless it's the last),
// and not one just passed or missed (unless there's nothing else)
function coopPick(){
  const C = COOP, r = C.rec, them = raceOther(C.seat);
  const theirs = r.left === them || !r.seats[them] || !r.aim ? -1 : r.aim[them];
  let pool = r.items.map((x, i) => i).filter(i => !coopIsFound(r, i) && !C.got.has(i));
  if(!pool.length) return -1;
  const notTheirs = pool.filter(i => i !== theirs); if(notTheirs.length) pool = notTheirs;
  const fresh = pool.filter(i => !C.passed.includes(i)); if(fresh.length) pool = fresh;
  return pool[Math.floor(Math.random() * pool.length)];
}
function coopAimAt(i){
  const C = COOP;
  Object.assign(C, {aim: i, tries: 0, lastWrong: null, firstWrong: null, lockUntil: 0, shownAt: performance.now()});
  $('mapSheet').classList.remove('racelocked');
  if(i >= 0) moveQuestion();
  if(i >= 0) C.backend.transact(C.code, x => coopWithAim(x, C.uid, i));
}
// a place goes back on the list (passed, or missed 3 times): this player gets it again only when there's nothing else
function coopPutBack(i){ const C = COOP; C.passed = [...C.passed.filter(x => x !== i), i].slice(-3); }
function coopTick(){
  const C = COOP, r = C && C.rec; if(!r || !C.backend) return;
  const now = C.now(), me = C.seat, them = raceOther(me), av = coopAvOf;
  if(raceNotStarted(r)){ // the lobby: keep "is away" and the time limit up to date
    const sig = JSON.stringify([r.presence, r.ready, r.status, r.pace, r.expires < now]);
    if(sig !== C.lobbySig){ C.lobbySig = sig; coopLobby(); }
    return;
  }
  if(r.status !== 'playing' || C.view !== 'play') return;
  const n = r.items.length, filled = coopFilled(r) + [...C.got].filter(i => !coopIsFound(r, i)).length;
  coopSet('tally', `<span class="racescore">🗺️ <b>${filled}</b> of ${n} filled in</span>`);
  const status = r.left === them ? `${av(them)} had to go. Keep going!` : raceAway(r, them) ? `${av(them)} is away`
    : C.news && performance.now() < C.news.until ? `${av(them)} found ${esc(the(C.news.n))}! 🎉` : `${av(them)} is looking too`;
  if(now < r.at){ // 3, 2, 1
    coopSet('findQ', `<span class="racecount" aria-live="off">${Math.ceil((r.at - now) / 1000)}</span>`);
    $('selLabel').textContent = 'Get ready!';
    coopSet('sub', status);
    $('clock').textContent = fmtTime(r.end - r.at); $('clock').classList.remove('low');
    coopPaint();
    return;
  }
  const left = Math.max(0, r.end - now);
  $('clock').textContent = fmtTime(Math.ceil(left / 1000) * 1000); $('clock').classList.toggle('low', left <= 15000);
  coopSet('sub', status);
  if(C.lockUntil && performance.now() >= C.lockUntil){ C.lockUntil = 0; $('mapSheet').classList.remove('racelocked'); }
  // after 3 misses the place is shown for a moment, then it goes back on the list
  if(C.showing != null && performance.now() >= C.showUntil){ const i = C.showing; C.showing = null; coopPutBack(i); coopAimAt(-1); feedback(''); }
  if(C.showing == null && left > 0){
    const theirs = r.aim && r.left !== them ? r.aim[them] : -1;
    // a new place when there's none, when it's been found, or when both picked the same one at once (the second player moves)
    if(C.aim < 0 || coopIsFound(r, C.aim) || C.got.has(C.aim) || (me === 'b' && theirs === C.aim && coopPick() !== C.aim)){
      const next = coopPick(); if(next !== C.aim || C.aim < 0) coopAimAt(next);
    }
  }
  if(C.showing != null) coopSet('findQ', `<span>Here's ${esc(the(r.items[C.showing]))}!</span>`);
  else if(left <= 0) coopSet('findQ', `<span>Time's up!</span>`);
  else if(C.aim >= 0){
    const target = r.items[C.aim];
    coopSet('findQ', (T.flags ? `${flagImg(target, 'big')}<span>Find the ${T.itemWord || 'country'} with this flag</span>` : `<span>${esc(findAsk(target))}</span>`) + `<button class="coopskip" data-coop="pass">Pass</button>`);
  } else coopSet('findQ', `<span>That's every place!</span>`);
  $('selLabel').textContent = n - filled === 1 && C.aim >= 0 ? 'Last one!' : 'Find it on the map';
  coopPaint();
  if(coopOver(r, now) && performance.now() > C.busyUntil){ C.busyUntil = performance.now() + 600; C.backend.transact(C.code, x => coopWithOver(x, C.now())); }
}
function coopTap(n){
  const C = COOP, r = C && C.rec; if(!r || r.status !== 'playing' || C.view !== 'play') return;
  const now = C.now(), at = performance.now();
  if(now < r.at){ feedback('Wait for the start…'); return; }
  if(now >= r.end){ feedback("Time's up!", 'bad'); return; }
  if(C.showing != null){ feedback(`Watch where ${esc(the(r.items[C.showing]))} is…`); return; }
  if(C.aim < 0) return;
  // a moment's wait after a wrong tap, so tapping everywhere doesn't pay; the map dims so it's clear the tap didn't count
  if(at < C.lockUntil){ feedback('Wait a moment, then tap again…', 'bad'); return; }
  const i = C.aim, target = r.items[i];
  if(n === target){
    C.got.add(i); sound('right');
    feedback(`Yes! That's <b>${esc(the(n))}</b>!`, 'ok');
    coopRecord(i, C.tries === 0);
    coopSend(i); coopAimAt(coopPick()); coopTick(); return;
  }
  if(n === C.lastWrong){ feedback(`That's ${esc(the(n))} again. Try another place!`, 'bad'); flashWrong(n); return; } // a second tap on the same place doesn't use up a try
  C.tries++; C.lastWrong = n; if(!C.firstWrong) C.firstWrong = n;
  sound('wrong'); flashWrong(n); noteMix(target, n);
  const tries = coopTime('tries') - C.tries;
  if(tries <= 0){ // show where it is, then it goes back on the list for either player
    coopRecord(i, false);
    C.showing = i; C.showUntil = at + coopTime('show'); C.paintSig = '';
    coopPaint(); toFront(target); focusItem(target);
    feedback(`That's ${esc(the(n))}. Here's <b>${esc(the(target))}</b>! It goes back on the list. ${mixTip(target, C.firstWrong)}`, 'bad');
    coopTick(); return;
  }
  C.lockUntil = at + coopTime('lock'); $('mapSheet').classList.add('racelocked');
  feedback(`Not quite, that's ${esc(the(n))}. Try again! ${tries} ${tries === 1 ? 'try' : 'tries'} left.`, 'bad');
}
function coopPass(){
  const C = COOP, r = C && C.rec; if(!r || r.status !== 'playing' || C.view !== 'play' || C.aim < 0 || C.showing != null) return;
  const i = C.aim; coopPutBack(i);
  const next = coopPick(); if(next === i){ feedback("It's the last one left. You can do it!"); return; }
  feedback(`Passed ${esc(the(r.items[i]))}. It goes back on the list.`);
  coopAimAt(next); coopTick();
}
// filling a map counts as practice: a find on the first try is learned, anything else needs more practice
function coopRecord(i, right){
  const C = COOP, r = C.rec, n = r.items[i];
  if(!right) C.practice.add(n);
  if(C.recorded[i]) return; C.recorded[i] = true;
  recordItem(player.id, r.topic, n, right);
}
// Saves this player's find, trying again if the connection drops a save, until someone has it or the game is over
async function coopSend(i){
  const C = COOP, b = C.backend;
  for(let k = 0; k < 5 && COOP === C; k++){
    if(await b.transact(C.code, r => coopWithFound(r, C.uid, i, C.now()))) return;
    const r = C.rec; if(!r || r.status !== 'playing' || coopIsFound(r, i)) return;
    await new Promise(done => setTimeout(done, 400));
  }
}

/* ---- the end: first the map as it ended, then how the team did, Play again and Practice these ---- */
function coopMapEnd(){
  const C = COOP, r = C.rec, n = r.items.length, filled = coopFilled(r);
  C.view = 'endmap'; C.showing = null; C.got = new Set(); C.paintSig = ''; C.lockUntil = 0;
  $('mapSheet').classList.remove('racelocked'); $('raceBox').hidden = true; $('mapSheet').hidden = false; $('play').hidden = false;
  raceHideBar(); $('findQ').hidden = false; $('clock').hidden = false; coopLegend();
  coopPaint(true);
  $('clock').textContent = fmtTime(Math.max(0, r.end - (r.done || r.end))); $('clock').classList.remove('low');
  $('tally').innerHTML = pics(`<span class="racescore">🗺️ <b>${filled}</b> of ${n} filled in</span>`); $('sub').textContent = '';
  $('selLabel').textContent = filled === n ? 'The whole map!' : "Time's up!";
  C.drawn = {}; coopSet('findQ', `<span>${filled === n ? 'You filled it all in! 🎉' : `You found ${filled} of ${n} together!`}</span><button class="primary coopskip" data-coop="score">See how you did ▶</button>`);
  feedback(filled === n ? '' : `The ${n - filled === 1 ? 'red one was' : `${n - filled} red ones were`} left.`, filled === n ? 'ok' : 'bad');
  showWholeMap(true);
  if(filled === n && !C.cheered){ C.cheered = true; confetti(); sound('done'); }
}
function coopEndView(){
  const C = COOP, r = C.rec, me = C.seat, them = raceOther(me), av = coopAvOf, t = TOPIC[r.topic];
  const n = r.items.length, f = coopFoundOf(r), filled = coopFilled(r);
  C.view = 'end';
  raceRestoreBar(); $('mapSheet').classList.remove('racelocked');
  $('mapSheet').hidden = true; $('play').hidden = true; $('raceBox').hidden = false; $('clock').hidden = true;
  $('sub').textContent = ''; $('tally').textContent = ''; $('legend').innerHTML = '';
  const mine = Object.values(f).filter(s => s === me).length, theirs = Object.values(f).filter(s => s === them).length;
  const all = filled === n, spare = all && r.done ? Math.max(0, r.end - r.done) : 0;
  const head = all ? 'You filled the whole map!' : `You found ${filled} of ${n} together!`;
  const sub = r.left === me ? 'You left the game.' : r.left === them ? `${av(them)} had to go, and you kept going. Great job!`
    : all ? `All ${n} with ${fmtTime(spare)} to spare. Great teamwork!` : 'Great teamwork! Play again to fill it all in.';
  const leftover = r.items.filter((x, i) => !f[i]);
  const practice = [...new Set([...leftover, ...C.practice])].filter(x => r.items.includes(x));
  // the other player already started the next game: Join
  const theirNext = r.rematch && r.rematch !== C.madeRematch;
  if(theirNext && (!C.next || C.next.code !== r.rematch)){
    C.next = {code: r.rematch, topic: null};
    C.backend.read(r.rematch).then(x => { if(COOP === C && C.next.code === r.rematch){ C.next.topic = x && x.topic; if(C.view === 'end') coopEndView(); } }).catch(() => {});
  }
  const nextName = theirNext && C.next && TOPIC[C.next.topic] ? TOPIC[C.next.topic].name : '';
  raceBox(`<h2>${esc(head)}</h2><p>${esc(sub)}</p>
    <div class="racevs"><span class="rv"><span class="ra">${av(me)}</span>You<small>found ${mine}</small></span><span class="rvs">+</span><span class="rv"><span class="ra">${av(them)}</span>Friend<small>found ${theirs}</small></span></div>
    ${leftover.length ? `<p class="racenote">Still to find:</p><p class="coopleft">${leftover.map(x => esc(x)).join(', ')}</p>` : ''}
    <div class="rowbtns center">
      ${r.left ? '' : theirNext ? `<button class="primary" data-coop="rematch">${nextName && C.next.topic !== r.topic ? `${av(them)} wants to fill another map: ${esc(nextName)}! Join` : `${av(them)} wants to play again! Join`}</button>`
        : `<button class="primary" data-coop="rematch">Play again</button><button data-coop="again">Another map</button>`}
      ${practice.length ? `<button data-coop="practice">Practice these (${practice.length})</button>` : ''}
      ${C.mapDrawn ? '<button data-coop="map">🗺️ See the map</button>' : ''}
      <button data-coop="home">Back home</button>
    </div>`);
  $('chipText').innerHTML = pics(`Fill a map together<small>${esc(t ? t.name : '')} · All done</small>`);
  C.misses = practice;
}
// The next game with the same friend, no new code: the same map (Play again) or another one (Another map).
// The other player's end screen offers to join it; if both start one at once, both join the first.
async function coopRematch(tid){
  const C = COOP, r = C.rec, b = C.backend, topic = TOPIC[tid] ? tid : r.topic, invite = coopAvOf(raceOther(C.seat));
  if(r.rematch && r.rematch !== C.madeRematch){ const code = r.rematch; coopStop(true); coopJoin(code); return; }
  $('raceBox').querySelectorAll('[data-coop="rematch"], [data-coop="again"]').forEach(x => x.disabled = true);
  try{
    const items = await coopItems(topic);
    const code = await b.create(() => coopNewRecord({uid: C.uid, avatar: raceMyAvatar(), topic, items, now: C.now()}));
    C.madeRematch = code;
    if(await b.transact(C.code, x => raceWithRematch(x, code))){ coopStop(true); COOP.invite = invite; coopOpen(code, 'a'); return; }
    // the other player started one at the same moment: join theirs
    b.remove(code).catch(() => {}); const now = await b.read(C.code);
    if(now && now.rematch){ toast(`${invite} picked first.`); coopStop(true); coopJoin(now.rematch); }
  }catch(e){ toast("Couldn't connect. Check your internet connection."); if(COOP === C && C.view === 'end') coopEndView(); }
}
function coopAgainPanel(){
  const panel = openPanel({title: 'Another map', html: `<p class="muted">Pick the next map to fill in. Your friend gets a Join button. No new code needed.</p>${coopTopicButtons()}`});
  panel.addEventListener('click', e => { const b = e.target.closest('[data-coop-topic]'); if(b) popLayer(() => { if(COOP && COOP.view === 'end') coopRematch(b.dataset.coopTopic); }); });
}

$('raceBox').addEventListener('click', e => {
  const p = e.target.closest('[data-pace]');
  if(p && COOP && COOP.backend){ const C = COOP; C.backend.transact(C.code, r => coopWithPace(r, C.uid, +p.dataset.pace)); return; }
  const a = e.target.closest('[data-coop]'); if(!a) return;
  const what = a.dataset.coop;
  if(what === 'home' || what === 'cancel'){ popLayer(); return; } // leaving cancels a game that hasn't started (coopClose)
  if(!COOP || !COOP.backend) return;
  const C = COOP;
  if(what === 'share') coopShare();
  else if(what === 'retry'){ C.prepared = false; coopPrepare(); coopLobby(); }
  else if(what === 'start'){ a.disabled = true; C.backend.transact(C.code, r => coopWithStart(r, C.uid, C.now())); }
  else if(what === 'rematch') coopRematch();
  else if(what === 'again') coopAgainPanel();
  else if(what === 'map') coopMapEnd();
  else if(what === 'practice'){ const tid = C.rec.topic, only = C.misses; popLayer(() => enterGame(tid, 'find', false, only)); }
});
$('findQ').addEventListener('click', e => {
  const a = e.target.closest('[data-coop]'); if(!a || !COOP) return;
  if(a.dataset.coop === 'pass') coopPass();
  else if(a.dataset.coop === 'score'){ raceRestoreBar(); coopEndView(); }
});

/* ---- ways in: Team up in Play with a friend (Friends in the bottom bar), and join links ---- */
// every map to fill, by place, as buttons (data-coop-topic)
function coopTopicButtons(){
  return REGIONS.map(r => ({r, ts: r.topics.filter(t => COOP_TOPIC_RE.test(t.id))})).filter(g => g.ts.length)
    .map(g => `<div class="racegroup"><span class="rgn">${esc(g.r.name)}</span><div class="chips pick">${g.ts.map(t => `<button data-coop-topic="${t.id}">${esc(t.tab)}</button>`).join('')}</div></div>`).join('');
}
// which map to fill, opened over Play with a friend: picking one closes both panels and makes the game
function openCoopPanel(){
  const panel = openPanel({title: COOP_TITLE, html: `
    <p class="muted">Pick a map to fill in. You'll get a code to send your friend.</p>
    ${coopTopicButtons()}`});
  panel.addEventListener('click', e => { const b = e.target.closest('[data-coop-topic]'); if(b) popLayer(() => popLayer(() => coopCreate(b.dataset.coopTopic))); });
}

/* ---- Play with a friend: the Friends button in the bottom bar, for all the online games ----
   One code box joins any kind of game (each kind has its own codes, so it looks in all four),
   then Race, Closest Guess, Team up or Border Hop starts a new one. Opened from a place, the games start on that place
   (Change picks another); from anywhere else, each game asks what to play on. */
const FRIEND_GAMES = [ // on: the topics each game can be played on. what: what it says when no place is picked yet
  {id:'raceBtn', icon:'flag', name:'Race', what:'Who can find it first?', on: t => RACE_TOPIC_RE.test(t.id), start: t => raceCreate(t.id), pick: () => openRacePanel()},
  {id:'duelBtn', icon:'target', name:'Closest Guess', what:'The closer pin wins', on: t => GUESS_TOPIC_RE.test(t.id), pick: t => openDuelPanel(t)},
  {id:'coopBtn', icon:'puzzle', name:'Team up', what:'Fill in a map together', on: t => COOP_TOPIC_RE.test(t.id), start: t => coopCreate(t.id), pick: () => openCoopPanel()},
  {id:'hopBtn', icon:'hop', name:'Border Hop', what:'Fewest hops wins', on: t => HOP_TOPIC_RE.test(t.id), start: t => hopCreate(t.id), pick: () => openHopPanel()},
];
function openFriendPanel(){
  let place = $('scrRegion').hidden ? null : curRegion, tab = place && curTab; // the place on the screen, if there is one
  const panel = openPanel({kind:'full', title: 'Play with a friend', html: `
    <div class="joinbox"><p>Got a code from a friend?</p>
    <form class="racejoin" id="friendJoinForm"><input id="friendCodeIn" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="ABC234" aria-label="Game code"><button class="primary" type="submit">Join</button></form>
    <p class="racemsg" id="friendMsg" aria-live="polite"></p></div>
    <p class="sect">Or start a game</p>
    <div id="friendPlace"></div>
    <div class="friendgames">${FRIEND_GAMES.map(g => `<button id="${g.id}"><span aria-hidden="true">${ICON[g.icon]}</span><b>${g.name}</b><small></small></button>`).join('')}</div>`});
  panel.parentElement.classList.add('friends');
  // the bottom bar shows Friends as the page you're on, until it closes
  const on = $('navBar').querySelector('[aria-current]'), i = layers.length - 1, close = layers[i];
  if(on) on.removeAttribute('aria-current'); $('barFriends').setAttribute('aria-current', 'page');
  layers[i] = () => { close(); $('barFriends').removeAttribute('aria-current'); if(on) on.setAttribute('aria-current', 'page'); };
  // what a game would be played on here: the topic on the screen if it can be, or else the place's first one that can
  const topicFor = g => { const ts = place ? place.topics.filter(g.on) : []; return ts.find(t => t.id === tab) || ts[0]; };
  const draw = () => {
    $('friendPlace').innerHTML = place ? `<div class="onplace" data-place="${esc(place.name)}">${thumbSvg(place.map)}<span><small>Playing on</small><b>${esc(place.name)}</b></span><button id="friendChange">Change<span class="sr"> the place</span></button></div>` : '';
    FRIEND_GAMES.forEach(g => { const t = topicFor(g), ts = place ? place.topics.filter(g.on) : [];
      panel.querySelector(`#${g.id} small`).textContent = !t ? g.what : g.start ? t.name : ts.map(x => x.tab).join(', ').replace(/, ([^,]*)$/, ' or $1'); });
  };
  loadThumbs().then(() => { if(panel.isConnected) draw(); });
  $('friendPlace').onclick = e => { if(e.target.closest('#friendChange')) openPlacePicker(r => { place = r; tab = null; draw(); }); };
  FRIEND_GAMES.forEach(g => { panel.querySelector('#' + g.id).onclick = () => { const t = topicFor(g); if(t && g.start) popLayer(() => g.start(t)); else g.pick(t); }; });
  const form = panel.querySelector('#friendJoinForm'), msg = panel.querySelector('#friendMsg');
  form.onsubmit = async e => {
    e.preventDefault();
    const code = raceCleanCode(panel.querySelector('#friendCodeIn').value);
    if(!code){ msg.textContent = 'A game code has 6 letters and numbers, like K7QF2M.'; return; }
    const go = form.querySelector('button'); go.disabled = true; msg.textContent = '';
    try{
      const b = await raceBackend(), [race, coop, hop, duel] = await Promise.all([b.read(code), b.coop.read(code), b.hop.read(code), b.guess.read(code).catch(() => null)]), now = b.serverNow();
      if(!panel.isConnected) return; // closed while looking
      // the kind of game that has that code (an open one first); with none, the race join, which also says when there's no game
      const open = x => x && x.expires >= now, kind = open(race) ? 'race' : open(coop) ? 'coop' : open(hop) ? 'hop' : open(duel) ? 'duel' : race ? 'race' : coop ? 'coop' : hop ? 'hop' : duel ? 'duel' : 'race'; // (guesses/ is refused until its rules are published in Firebase; the other games still work)
      popLayer(() => kind === 'coop' ? coopJoin(code) : kind === 'hop' ? hopJoin(code) : kind === 'duel' ? duelJoin(code) : raceJoin(code));
    }catch(err){
      if(!panel.isConnected) return;
      go.disabled = false; msg.textContent = "Couldn't connect. Check your internet connection, then try again.";
    }
  };
}
// another place for the games in Play with a friend
function openPlacePicker(done){
  const panel = openPanel({title: 'Where do you want to play?', html: `<div class="regions">${REGIONS.map(r => `
    <button class="rtile" data-place="${esc(r.name)}">${thumbSvg(r.map)}<span class="rname">${esc(r.name)}</span></button>`).join('')}</div>`});
  panel.addEventListener('click', e => { const b = e.target.closest('.rtile'); if(b) popLayer(() => done(REGIONS.find(r => r.name === b.dataset.place))); });
}
// ← in the middle of a game asks first
{
  const back = $('backHome').onclick;
  $('backHome').onclick = async () => {
    if(COOP && COOP.rec && COOP.rec.status === 'playing' && COOP.view === 'play' && !await confirmDialog({title: 'Leave the game?', text: COOP.rec.left ? 'The game ends.' : 'Your friend can keep going without you.', ok: 'Leave', danger: true})) return;
    back();
  };
}
