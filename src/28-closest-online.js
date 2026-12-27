// World Geography Quiz: Closest Guess online: two players on different devices guess where the same place is. Neither sees
// the other's pin until both have guessed; then both pins show, and the closer one wins the place.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
// The map, the pins and the distances are Closest Guess's (src/27-closest-guess.js). It uses Race a friend's connection
// (src/20-race.js, src/race-online.js), its codes and its screen. In Firebase a game is kept under guesses/{code}, next to
// the races; database.rules.json has its rules.
// There are no names and no chat: players show up only as their animal, and join only with a code or a link.
'use strict';

/* ===================== 16. Closest Guess online ===================== */
// How a game goes. database.rules.json holds the same limits: change them together.
const DUEL_TIMES = {
  round: 45000,      // most time for one place (ms); a pin that isn't locked in by then is locked in for the player
  catchup: 20000,    // after one player locks in, the other has this long
  reveal: 7000,      // showing both pins, after each place
};
const duelTime = k => (window.WGQ_TEST && WGQ_TEST.duelTimes && WGQ_TEST.duelTimes[k] != null) ? WGQ_TEST.duelTimes[k] : DUEL_TIMES[k] != null ? DUEL_TIMES[k] : raceTime(k); // the rest (the 3-2-1, waiting for a player who's away…) are a race's
const DUEL_TIE = 5; // miles: guesses this close to equally good both win the place
const duelLink = code => location.origin + location.pathname + '?guess=' + code;
const DUEL_TITLE = `${ICON.target} Closest Guess`;

/* ---- the game's record, as saved online ----
  guesses/{code}: like a race's record (src/20-race.js), with
    part,                       // the part of the place it's played on (like the Caribbean), if one was chosen
    rounds: [{at, end, a: {x, y, t}, b}],  // each player's pin, on the map, and when it was locked in (server time)
  and no head starts. Joining, getting ready, starting, canceling, leaving and the next game work like a race's.
  Each change below returns the new record, or null when it isn't allowed. database.rules.json makes the same checks. */
function duelNewRecord({uid, avatar, topic, part, items, now}){
  const r = {v: 1, created: Math.round(now), expires: Math.round(now + raceTime('lobby')), topic, items, seats: {a: uid}, avatars: {a: avatar}, status: 'waiting'};
  return part ? {...r, part} : r;
}
function duelWithPin(r, uid, i, at, now){
  const s = raceSeat(r, uid), R = r && raceRoundList(r)[i];
  if(!s || r.status !== 'playing' || !R || R.end || R[s] || now < R.at) return null;
  const [x, y] = at.map(v => Math.round(Math.max(0, Math.min(2000, v)) * 10) / 10);
  return {...r, rounds: raceRoundsWith(r, i, {...R, [s]: {x, y, t: Math.round(now)}})};
}
// When a place's time is up: its 45 seconds, or the catch-up time after the first guess, whichever comes first
function duelDeadline(r, i){
  const R = raceRoundList(r)[i]; if(!R) return 0;
  const first = ['a', 'b'].map(s => R[s]).filter(Boolean).map(x => x.t);
  return Math.min(R.at + duelTime('round'), first.length ? Math.min(...first) + duelTime('catchup') : Infinity);
}
// A place is over when both have guessed, or a little after its time is up, so a pin locked in just then still gets there
function duelRoundOver(r, i, now){
  const R = raceRoundList(r)[i]; if(!R || R.end || now < R.at) return false;
  return !!(R.a && R.b) || now >= duelDeadline(r, i) + duelTime('grace');
}
function duelWithEnd(r, i, now){ return r && r.status === 'playing' && duelRoundOver(r, i, now) ? {...r, rounds: raceRoundsWith(r, i, {...raceRoundList(r)[i], end: Math.round(now)})} : null; }
function duelWithNext(r, i, now){
  const list = raceRoundList(r), R = list[i];
  if(!r || r.status !== 'playing' || !R || !R.end || list[i + 1] || now < R.end + duelTime('reveal')) return null;
  if(i + 1 >= r.items.length) return {...r, status: 'over'};
  return {...r, rounds: raceRoundsWith(r, i + 1, {at: Math.round(now + duelTime('count'))})};
}
// Who won each place: the closer pin, or both when they're about as close. A place nobody guessed has no winner.
function duelScore(r){
  const t = TOPIC[r.topic], m = MAPDATA[t.map], total = {a: 0, b: 0}, list = [];
  raceRoundList(r).forEach((R, i) => {
    if(!R.end) return;
    const miles = {}, won = {a: false, b: false};
    ['a', 'b'].forEach(s => { if(R[s]) miles[s] = guessMiles(t, m.by[r.items[i]], [R[s].x, R[s].y]); });
    const best = Math.min(...Object.values(miles));
    for(const s in miles) if(miles[s] - best <= DUEL_TIE){ won[s] = true; total[s]++; }
    list.push({i, n: r.items[i], R, miles, won});
  });
  return {total, list};
}
// the places: none from the last game if there are enough others
async function duelPick(tid, part, avoid = []){
  if(window.WGQ_TEST && WGQ_TEST.closestPlaces) return WGQ_TEST.closestPlaces.slice();
  const t = TOPIC[tid], m = await loadMap(t.map), all = shuffle(part ? [...t.parts[part]] : m.items.map(i => i.n));
  return [...all.filter(n => !avoid.includes(n)), ...all.filter(n => avoid.includes(n))].slice(0, GUESS_ROUND);
}

/* ---- the game on this device ---- */
let DUEL = null; // {backend, code, seat, rec, at, shown, …} while the screen is open
const duelAvOf = s => raceAv(DUEL.rec && DUEL.rec.avatars && DUEL.rec.avatars[s]);
const duelName = r => { const t = TOPIC[r.topic]; return !t ? '' : r.part ? `${partTitle(t.group, r.part)} ${t.tab}` : t.name; };
const DUEL_COLOR = {me: 'var(--sel)', them: 'var(--mate)'};
// a join link (?guess=K7QF2M) is kept until a player is picked, then joined
(() => {
  const m = location.search.match(/[?&]guess=([A-Za-z0-9]{6})/); if(!m) return;
  try{ sessionStorage.setItem('wgq-guess-link', m[1].toUpperCase()); }catch(e){}
  const rest = location.search.replace(/[?&]guess=[^&]*/, '').replace(/^&/, '?');
  try{ history.replaceState(history.state, '', location.pathname + rest + location.hash); }catch(e){}
})();
function duelFromLink(){
  if(!player || DUEL || RACE || COOP || HOP || !raceOnline()) return;
  let code = null; try{ code = sessionStorage.getItem('wgq-guess-link'); sessionStorage.removeItem('wgq-guess-link'); }catch(e){}
  if(code){ duelJoin(code); return; }
  // back after the game was closed partway: offer to go back to it
  const saved = (LS.get('guess') || '').split('|');
  if(duelFromLink.asked) return; duelFromLink.asked = true; // ask once
  if(saved.length === 2 && raceCleanCode(saved[0])) raceBackend().then(async b => {
    const r = await b.guess.read(saved[0]);
    if(DUEL || RACE || COOP || HOP || !r || raceSeat(r, b.uid) !== saved[1] || !(raceNotStarted(r) || r.status === 'playing')){ LS.set('guess', ''); return; }
    toast("You're playing Closest Guess with a friend.", [{label: 'Back to it', run: () => { if(!DUEL && !RACE && !COOP && !HOP) duelOpen(saved[0], saved[1]); }}, {label: 'Not now', ghost: true, run: () => duelQuit(saved[0])}], 0);
  }).catch(() => {});
}
async function duelQuit(code){ // "Not now" on that question: it's over for both, or canceled if it hasn't started
  LS.set('guess', '');
  try{ const b = await raceBackend(); await b.guess.transact(code, r => raceWithCancel(r, b.uid) || raceWithLeave(r, b.uid)); }catch(e){}
}

// the play screen, with Race a friend's box for the lobby and the end, and the map for the places
let duelFrom = 'scrHome';
function duelScreen(title){
  duelFrom = SCREENS.find(id => !$(id).hidden && id !== 'scrPlay') || 'scrHome';
  returnTo = duelFrom; showScreen('scrPlay'); pushLayer(duelClose);
  ['mapSheet', 'play', 'results', 'flash', 'dailyDone'].forEach(id => $(id).hidden = true);
  $('raceBox').hidden = false; $('clock').hidden = true; $('tally').textContent = ''; $('sub').textContent = ''; $('legend').innerHTML = '';
  $('chipText').innerHTML = `Closest Guess<small>${esc(title)}</small>`;
  DUEL = {screen: true};
}
const duelHomeBtn = '<div class="rowbtns center"><button class="primary" data-duel="home">Back</button></div>';
const duelHead = `<h2>${DUEL_TITLE}</h2>`;
async function duelCreate(tid, part){
  const t = TOPIC[tid]; if(!player || !t) return;
  if(part && !(t.parts && t.parts[part])) part = null;
  if(!DUEL) duelScreen(duelName({topic: tid, part})); else duelStop(true);
  raceBox(`${duelHead}<p>Making your game…</p>`);
  const here = DUEL;
  try{
    const top = await raceBackend(), items = await duelPick(tid, part);
    const code = await top.guess.create(() => duelNewRecord({uid: top.uid, avatar: raceMyAvatar(), topic: tid, part, items, now: top.serverNow()}));
    if(DUEL !== here){ raceDrop(top.guess, code); return; } // left meanwhile
    duelOpen(code, 'a');
  }catch(e){ if(DUEL === here) raceBox(`${duelHead}<p>Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}${duelHomeBtn}`); }
}
async function duelJoin(code){
  if(!player) return;
  if(!DUEL) duelScreen('Joining…'); else duelStop(true);
  raceBox(`${duelHead}<p>Joining game ${esc(code)}…</p><div class="rowbtns center"><button data-duel="home">Cancel</button></div>`);
  const here = DUEL, fail = msg => { if(DUEL === here) raceBox(`${duelHead}<p>${msg}</p>${duelHomeBtn}`); };
  try{
    const top = await raceBackend(), b = top.guess, r = await b.read(code);
    if(DUEL !== here) return;
    if(!r || r.expires < top.serverNow()) return fail(`There's no game with the code <b>${esc(code)}</b>. Check the code, or ask your friend for a new one.`);
    const t = TOPIC[r.topic];
    if(!t || !GUESS_TOPIC_RE.test(r.topic) || r.v !== 1 || (r.part && !(t.parts && t.parts[r.part]))) return fail('This game is from a newer version of the game. Update the game (⚙ Settings), then try again.');
    const mine = raceSeat(r, top.uid);
    if(mine) return duelOpen(code, mine);
    if(r.status !== 'waiting' || r.seats.b) return fail(r.status === 'canceled' ? 'That game was canceled. Ask your friend for a new code.' : 'That game already has two players. Ask your friend for a new code.');
    const ok = await b.transact(code, x => raceWithJoin(x, top.uid, raceMyAvatar(), top.serverNow()));
    if(DUEL !== here) return;
    if(!ok) return fail('Someone else joined that game first. Ask your friend for a new code.');
    duelOpen(code, 'b');
  }catch(e){ fail(`Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}<p>`); }
}
async function duelOpen(code, seat){
  if(!DUEL) duelScreen('');
  const here = DUEL, top = await raceBackend(), b = top.guess; if(DUEL !== here) return;
  const D = Object.assign(DUEL, {backend: b, uid: top.uid, now: top.serverNow, code, seat, rec: null, round: -1, view: '', recorded: {}, prepared: false, busyUntil: 0, at: null, shown: false});
  LS.set('guess', code + '|' + seat);
  D.unwatch = b.watch(code, rec => { if(DUEL === D) duelUpdate(rec); });
  D.stopPresence = b.setPresence(code, seat);
  D.timer = setInterval(() => { if(DUEL === D) duelTick(); }, 100);
  b.sweep(); raceTidy(top, 'guesses', code);
}
// stop watching this game (when leaving it, or moving on to the next one); the screen stays
function duelStop(keep){
  const D = DUEL; if(!D) return;
  clearInterval(D.timer); D.unwatch && D.unwatch(); D.stopPresence && D.stopPresence();
  DUEL = keep ? {screen: true} : null;
}
// Leaving the screen (← or the phone's back button): a game that hasn't started is canceled; one that's going on is over
function duelClose(){
  const D = DUEL; if(!D) return;
  holdScreen();
  const r = D.rec, b = D.backend, code = D.code;
  duelStop(false); LS.set('guess', '');
  if(b && r){
    if(r.status === 'waiting' && !r.seats.b){ b.remove(code); toast('Game canceled.'); }
    else if(raceNotStarted(r)){ b.transact(code, x => raceWithCancel(x, D.uid)); toast('Game canceled.'); }
    else if(r.status === 'playing') b.transact(code, x => raceWithLeave(x, D.uid));
  }
  raceRestoreBar(); $('raceBox').hidden = true; $('raceBox').innerHTML = ''; $('legend').innerHTML = '';
  $('clock').hidden = true; $('clock').classList.remove('low'); $('sub').textContent = ''; $('tally').textContent = '';
  showScreen(duelFrom); itemsSaved().then(() => { if(duelFrom === 'scrRegion') renderRegion(); else renderHome(); });
}

async function duelPrepare(){
  const D = DUEL, r = D.rec, t = TOPIC[r.topic];
  D.prepared = 'loading';
  try{
    if(!t) throw new Error('topic');
    const m = await loadMap(t.map);
    if(r.items.some(n => !m.by[n])) throw new Error('update'); // a place this version of the game doesn't have
    if(DUEL !== D) return;
    D.prepared = true;
    D.backend.transact(D.code, x => raceWithReady(x, D.uid));
  }catch(e){
    if(DUEL !== D) return;
    D.prepared = e && e.message === 'update' ? 'update' : 'failed';
  }
  duelRender();
}
function duelUpdate(rec){
  const D = DUEL;
  if(!rec){ if(D.rec && D.rec.status === 'over') return; D.rec = null; D.view = 'gone'; duelStop(true); duelBoxOnly(); raceBox(`${duelHead}<p>This game isn't there anymore. Ask your friend for a new code.</p>${duelHomeBtn}`); return; }
  D.rec = rec;
  if(!raceSeat(rec, D.uid)){ D.view = 'gone'; duelBoxOnly(); raceBox(`${duelHead}<p>You're not in this game.</p>${duelHomeBtn}`); return; }
  if(!D.prepared && rec.status !== 'canceled') duelPrepare(); // the end needs the map too, to measure the guesses
  if(rec.status === 'canceled' || rec.status === 'over') LS.set('guess', '');
  duelRender();
}
// the box on its own, without the map
function duelBoxOnly(){
  raceRestoreBar(); $('mapSheet').hidden = true; $('play').hidden = true; $('raceBox').hidden = false; $('clock').hidden = true;
  $('sub').textContent = ''; $('tally').textContent = ''; $('legend').innerHTML = '';
}
function duelRender(){
  const D = DUEL, r = D.rec; if(!r) return;
  if((r.status === 'playing' || r.status === 'over') && D.prepared !== true){ // back in a game that has started: the map first
    D.view = 'loading';
    raceBox(`${duelHead}<p>${D.prepared === 'update' ? "This game has places this version of the game doesn't know. Update the game (⚙ Settings)." : D.prepared === 'failed' ? "The map couldn't load. Check your internet connection." : 'Getting the map ready…'}</p>${D.prepared === 'loading' ? '' : duelHomeBtn}`);
    return;
  }
  if(r.status === 'playing'){ if(D.view !== 'play') duelStartView(); duelTick(); return; }
  if(r.status === 'over'){ duelEndView(); return; }
  duelLobby();
}

/* ---- before the start: the code, who's here, and Cancel ---- */
function duelLobby(){
  const D = DUEL, r = D.rec, me = D.seat, them = raceOther(me), av = duelAvOf, places = `${r.items.length} ${r.items.length === 1 ? 'place' : 'places'}`;
  D.view = 'lobby';
  $('chipText').innerHTML = `Closest Guess<small>${esc(duelName(r))}</small>`;
  let html = `${duelHead}<p class="racetopic"><b>${esc(duelName(r))}</b> · ${places} to guess</p>`;
  if(D.prepared === 'update') html += `<p>This game has places this version of the game doesn't know. Update the game (⚙ Settings), or ask your friend to update theirs.</p>`;
  else if(D.prepared === 'failed') html += `<p>The map couldn't load. Check your internet connection.</p><div class="rowbtns center"><button data-duel="retry">Try again</button></div>`;
  if(r.status === 'canceled'){
    raceBox(html + `<p class="racenote">${r.canceledBy === me ? 'You canceled the game.' : `${av(them)} canceled the game.`}</p>${duelHomeBtn}`); return;
  }
  if(r.expires < D.now()){
    raceBox(html + `<p class="racenote">This game ran out of time before it started.</p>${duelHomeBtn}`); return;
  }
  if(r.status === 'waiting' && D.invite){ // the next game with the same friend: they join from their end screen
    html += `<p class="racenote">${D.invite} can join from their screen. No code needed.</p>
      <p class="muted racewait">Waiting for ${D.invite} to join…</p>
      <p class="racehow">Not there anymore? Send them this code: <b class="racecodesmall">${esc(D.code)}</b></p>`;
  } else if(r.status === 'waiting'){
    html += `<p>Send your friend this code. They tap <b>👫 Friends</b> at the bottom of the screen and type it in.</p>
      <p class="racecode" aria-label="Game code ${[...D.code].join(' ')}">${esc(D.code)}</p>
      <div class="rowbtns center"><button data-duel="share">📤 Send the link</button></div>
      <p class="muted racewait">Waiting for your friend to join…</p>`;
  } else {
    const st = s => raceAway(r, s) ? 'is away' : r.ready && r.ready[s] ? 'is ready ✓' : 'is getting the map…';
    html += `<div class="racevs"><span class="rv"><span class="ra">${av('a')}</span>${me === 'a' ? 'You' : 'Friend'}<small>${st('a')}</small></span><span class="rvs">vs</span><span class="rv"><span class="ra">${av('b')}</span>${me === 'b' ? 'You' : 'Friend'}<small>${st('b')}</small></span></div>`;
    if(me === 'a'){
      const canGo = r.ready && r.ready.a && r.ready.b && !raceAway(r, 'b');
      html += `<div class="rowbtns center"><button class="primary" data-duel="start"${canGo ? '' : ' disabled'}>Start!</button></div>${canGo ? '' : `<p class="muted racewait">${raceAway(r, 'b') ? `Waiting for ${av('b')} to come back…` : 'Getting both maps ready…'}</p>`}`;
    } else html += `<p class="muted racewait">${raceAway(r, 'a') ? `${av('a')} is away…` : `Waiting for ${av('a')} to start…`}</p>`;
  }
  html += `<p class="racehow">You both guess where the same place is. Your pins stay secret until you've both locked them in. The closer one wins the place!</p><div class="rowbtns center"><button class="danger" data-duel="cancel">Cancel game</button></div>`;
  raceBox(html);
}
async function duelShare(){
  const code = DUEL && DUEL.code; if(!code) return;
  const url = duelLink(code), text = `Play Closest Guess with me in World Geography Quiz! The code is ${code}.`;
  if(navigator.share){ try{ await navigator.share({title: 'Play Closest Guess with me!', text, url}); return; }catch(e){ if(e && e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friend!'); }catch(e){ toast(`Tell your friend the code: ${code}`); }
}

/* ---- the game: one place at a time ---- */
function duelStartView(){
  const D = DUEL, r = D.rec, av = duelAvOf;
  D.view = 'play'; D.round = -1;
  T = TOPIC[r.topic]; M = MAPDATA[T.map]; drawMap(); guessingMap(); current = null;
  $('raceBox').hidden = true; $('mapSheet').hidden = false; $('play').hidden = false;
  $('legend').innerHTML = pics(`<span class="coopkey"><i style="background:${DUEL_COLOR.me}"></i>${av(D.seat)} You</span><span class="coopkey"><i style="background:${DUEL_COLOR.them}"></i>${av(raceOther(D.seat))} Your friend</span>`);
  raceHideBar(); $('findQ').hidden = false; $('clock').hidden = false;
  $('chipText').innerHTML = `Closest Guess<small>${esc(duelName(r))}</small>`;
  D.frame = guessFrame(T, M, r.part); setVB(frameView(D.frame)); showWholeMap(true);
}
function duelSet(id, html){ const d = DUEL.drawn || (DUEL.drawn = {}); if(d[id] !== html){ d[id] = html; $(id).innerHTML = pics(html); } } // only what changed, ten times a second
const duelPinOf = x => x ? [x.x, x.y] : null;
function duelEnterRound(i){
  const D = DUEL, mine = duelPinOf(raceRoundList(D.rec)[i][D.seat]);
  svg.querySelectorAll('.here').forEach(p => p.classList.remove('here'));
  Object.assign(D, {round: i, asked: false, at: mine, shown: true, sent: !!mine, revealed: false, drawn: {}}); // shown: the pin can't be moved (yet)
  if(mine) showGuesses([{at: mine, color: DUEL_COLOR.me}]); else clearGuesses();
  cancelAnimationFrame(anim); anim = 0; setVB(frameView(D.frame)); feedback('');
}
function duelTick(){
  const D = DUEL, r = D && D.rec; if(!r || !D.backend) return;
  const now = D.now(), me = D.seat, them = raceOther(me), av = duelAvOf;
  if(raceNotStarted(r)){ // the lobby: keep "is away" and the time limit up to date
    const sig = JSON.stringify([r.presence, r.ready, r.status, r.expires < now]);
    if(sig !== D.lobbySig){ D.lobbySig = sig; duelLobby(); }
    return;
  }
  if(r.status !== 'playing' || D.view !== 'play') return;
  const list = raceRoundList(r), i = list.length - 1, R = list[i], n = r.items.length; if(i < 0) return;
  if(i !== D.round) duelEnterRound(i);
  const {total} = duelScore(r);
  duelSet('tally', `<span class="racescore">${av(me)} You <b>${total[me]}</b></span> <span class="racescore">${av(them)} <b>${total[them]}</b></span>`);
  const status = raceAway(r, them) ? `${av(them)} is away` : R[them] ? `${av(them)} has locked in a guess ✅` : `${av(them)} is thinking…`;
  if(now < R.at){ // 3, 2, 1
    $('selLabel').textContent = `Place ${i + 1} of ${n}: get ready!`;
    duelSet('findQ', `<span class="racecount" aria-live="off">${Math.ceil((R.at - now) / 1000)}</span>`);
    duelSet('sub', raceAway(r, them) ? status : `${av(them)} is ready`);
    $('clock').textContent = fmtTime(duelTime('round')); $('clock').classList.remove('low');
    return;
  }
  if(!R.end){
    if(!D.asked){ // the place, the same moment on both devices
      D.asked = true; D.shown = D.sent;
      duelSet('findQ', guessQuestion(r.items[i]) + `<button class="primary" id="lockGuess" data-duel="lock" disabled>${D.sent ? 'Locked in' : 'Lock it in'}</button>`);
      moveQuestion();
    }
    const left = Math.max(0, duelDeadline(r, i) - now);
    if(left <= 0 && !D.sent && D.at) duelLock(); // time's up: the pin counts where it is
    $('clock').textContent = fmtTime(Math.ceil(left / 1000) * 1000); $('clock').classList.toggle('low', left <= 10000);
    $('selLabel').textContent = D.sent ? 'Your guess is in' : left <= 0 ? "Time's up!" : R[them] ? 'Hurry! Your friend is done' : `Place ${i + 1} of ${n}`;
    duelSet('sub', status);
    if(duelRoundOver(r, i, now) && performance.now() > D.busyUntil){ D.busyUntil = performance.now() + 600; D.backend.transact(D.code, x => duelWithEnd(x, i, D.now())); }
    return;
  }
  if(!D.revealed) duelReveal(i);
  $('clock').textContent = fmtTime(0); $('clock').classList.remove('low');
  // after the reveal, on to the next place, waiting a little for a player who's away
  if(now >= R.end + duelTime('reveal')){
    if(i + 1 < n && raceAway(r, them) && now < R.end + duelTime('reveal') + duelTime('away')){ duelSet('sub', `Waiting for ${av(them)}…`); return; }
    if(performance.now() > D.busyUntil){ D.busyUntil = performance.now() + 600; D.backend.transact(D.code, x => duelWithNext(x, i, D.now())); }
  }
}
// the map takes a pin (src/27-closest-guess.js): while a place is being asked, and until this player's guess is in
const duelOn = () => !!DUEL && DUEL.view === 'play' && !!DUEL.rec && DUEL.rec.status === 'playing';
function duelLock(){
  const D = DUEL; if(!duelOn() || !D.at || D.sent || !D.asked) return;
  D.sent = D.shown = true; sound('tap');
  const btn = $('lockGuess'); if(btn){ btn.disabled = true; btn.textContent = 'Locked in'; }
  if(!raceRoundList(D.rec)[D.round][raceOther(D.seat)]) feedback(`Your guess is in! Waiting for ${duelAvOf(raceOther(D.seat))}…`);
  duelSend(D.round, D.at);
}
// Saves this player's pin, trying again if the connection drops a save, until the place is over
async function duelSend(i, at){
  const D = DUEL;
  for(let k = 0; k < 5 && DUEL === D; k++){
    if(await D.backend.transact(D.code, r => duelWithPin(r, D.uid, i, at, D.now()))) return;
    const R = D.rec && raceRoundList(D.rec)[i]; if(!R || R.end || R[D.seat]) return;
    await new Promise(done => setTimeout(done, 400));
  }
}
function duelReveal(i){
  const D = DUEL, r = D.rec, me = D.seat, them = raceOther(me), av = duelAvOf, x = duelScore(r).list.find(y => y.i === i), it = ITEM[x.n];
  const late = D.sent && !x.R[me];
  D.revealed = D.shown = true; D.at = duelPinOf(x.R[me]);
  els[x.n].classList.add('here'); const pic = $('findQ').querySelector('img'); if(pic) pic.classList.add('seen');
  showGuesses([[them, DUEL_COLOR.them], [me, DUEL_COLOR.me]].filter(([s]) => x.R[s]).map(([s, color]) => ({at: duelPinOf(x.R[s]), color})), {at: guessSpot(T, it), name: key(x.n)});
  frameGuesses();
  if(!$('lockGuess')) duelSet('findQ', guessQuestion(x.n)); else $('lockGuess').hidden = true; // (back in the game in the middle of a reveal)
  const how = (s, who) => x.miles[s] == null ? `${who} didn't guess` : `${who}: <b>${x.miles[s] ? milesText(x.miles[s]) : 'right on it'}</b>`;
  const win = x.won[me] && x.won[them] ? "It's a tie! You both win this one." : x.won[me] ? 'You were closer!' : x.won[them] ? `${av(them)} was closer!` : 'Nobody guessed this one.';
  feedback(`<b>${win}</b> ${how(me, 'You')} · ${how(them, av(them))}.${late ? ' Time was up before your guess got there.' : ''}${it.where ? ` It's in ${esc(it.where)}.` : ''}`, x.won[me] ? 'ok' : '');
  $('selLabel').textContent = i + 1 < r.items.length ? 'Here it is' : 'That was the last one!';
  duelSet('sub', 'The green star is where it really is.');
  sound(x.won[me] ? 'right' : 'late', r.items.length - 1 - i);
  // like playing alone: a guess right on it counts as learned, and one that's off never counts against a place
  if(!D.recorded[i] && x.R[me] && !T.showsItem && guessPoints(T, it, x.miles[me], D.frame) === GUESS_TOP) recordItem(player.id, r.topic, x.n, true);
  D.recorded[i] = true;
}

/* ---- the end: who won, how close each guess was, and the next game ---- */
function duelEndView(){
  const D = DUEL, r = D.rec, me = D.seat, them = raceOther(me), av = duelAvOf, {total, list} = duelScore(r);
  const first = D.view !== 'end'; D.view = 'end';
  duelBoxOnly();
  const my = total[me], their = total[them];
  const head = r.left ? (r.left === me ? 'You left the game' : `${av(them)} had to go`) : my > their ? `You won, ${my} to ${their}!` : my < their ? `${av(them)} won, ${their} to ${my}!` : `It's a tie, ${my} to ${my}!`;
  const sub = r.left ? `The score was ${my} to ${their}.` : my === their ? 'Neck and neck!' : my < their ? 'Great guessing! Every guess helps you learn the map.' : 'Great guessing!';
  const best = list.filter(x => x.miles[me] != null).sort((x, y) => x.miles[me] - y.miles[me])[0];
  const cell = (x, s) => x.miles[s] == null ? '—' : `${x.won[s] ? '⭐ ' : ''}${x.miles[s] ? milesText(x.miles[s]) : 'right on it'}`;
  // the other player already started the next game: show what it's on (read from the new game), and Join
  const theirNext = r.rematch && r.rematch !== D.madeRematch;
  if(theirNext && (!D.next || D.next.code !== r.rematch)){
    D.next = {code: r.rematch, rec: null};
    D.backend.read(r.rematch).then(x => { if(DUEL === D && D.next.code === r.rematch){ D.next.rec = x; if(D.view === 'end') duelEndView(); } }).catch(() => {});
  }
  const nextName = theirNext && D.next.rec ? duelName(D.next.rec) : '';
  raceBox(`<h2>${esc(head)}</h2><p>${esc(sub)}</p>
    ${best ? `<p class="racenote">Your closest: ${esc(TOPIC[r.topic].answer(best.n))}, ${best.miles[me] ? milesText(best.miles[me]) + ' away' : 'right on it'}.</p>` : ''}
    ${list.length ? `<table class="racelist duellist"><thead><tr><th scope="col">Place</th><th scope="col">${av(me)} You</th><th scope="col">${av(them)}</th></tr></thead><tbody>${list.map(x => `<tr><td>${esc(TOPIC[r.topic].answer(x.n))}</td><td>${cell(x, me)}</td><td>${cell(x, them)}</td></tr>`).join('')}</tbody></table>` : ''}
    <div class="rowbtns center">
      ${r.left ? '' : theirNext ? `<button class="primary" data-duel="rematch">${nextName && nextName !== duelName(r) ? `${av(them)} wants to play again: ${esc(nextName)}! Join` : `${av(them)} wants a rematch! Join`}</button>`
        : `<button class="primary" data-duel="rematch">Rematch</button><button data-duel="again">Play again: pick a topic</button>`}
      <button data-duel="home">Back home</button>
    </div>`);
  $('chipText').innerHTML = `Closest Guess<small>${esc(duelName(r))} · All done</small>`;
  if(first && !r.left){ if(my > their) confetti(); sound(my >= their ? 'done' : 'end'); }
  if(first) checkBadges();
}
// The next game with the same friend, no new code: the same topic with new places, or another one.
// The other player's end screen offers to join it; if both start one at once, both join the first.
async function duelRematch(tid){
  const D = DUEL, r = D.rec, b = D.backend, topic = TOPIC[tid] ? tid : r.topic, part = TOPIC[tid] ? null : r.part, invite = duelAvOf(raceOther(D.seat));
  if(r.rematch){ const code = r.rematch; duelStop(true); duelJoin(code); return; }
  $('raceBox').querySelectorAll('[data-duel="rematch"], [data-duel="again"]').forEach(x => x.disabled = true);
  try{
    const items = await duelPick(topic, part, topic === r.topic ? r.items : []);
    const code = await b.create(() => duelNewRecord({uid: D.uid, avatar: raceMyAvatar(), topic, part, items, now: D.now()}));
    if(DUEL !== D){ raceDrop(b, code); return; } // left meanwhile
    D.madeRematch = code;
    if(await b.transact(D.code, x => raceWithRematch(x, code))){ if(DUEL !== D){ raceDrop(b, code); return; } duelStop(true); DUEL.invite = invite; duelOpen(code, 'a'); return; }
    // the other player started one at the same moment: join theirs
    raceDrop(b, code); const now = await b.read(D.code);
    if(DUEL === D && now && now.rematch){ toast(`${invite} picked first.`); duelStop(true); duelJoin(now.rematch); }
  }catch(e){ toast("Couldn't connect. Check your internet connection."); if(DUEL === D && D.view === 'end') duelEndView(); }
}
function duelAgainPanel(){
  const panel = openPanel({title: 'Play again', html: `<p class="muted">Pick what to guess next. Your friend gets a Join button. No new code needed.</p>${duelTopicButtons()}`});
  panel.addEventListener('click', e => { const b = e.target.closest('[data-duel-topic]'); if(b) popLayer(() => { if(DUEL && DUEL.view === 'end') duelRematch(b.dataset.duelTopic); }); });
}
$('raceBox').addEventListener('click', e => {
  const a = e.target.closest('[data-duel]'); if(!a) return;
  const what = a.dataset.duel;
  if(what === 'home' || what === 'cancel'){ popLayer(); return; } // leaving cancels a game that hasn't started (duelClose)
  if(!DUEL || !DUEL.backend) return;
  const D = DUEL;
  if(what === 'share') duelShare();
  else if(what === 'retry'){ D.prepared = false; duelPrepare(); duelLobby(); }
  else if(what === 'start'){ a.disabled = true; D.backend.transact(D.code, r => raceWithStart(r, D.uid, D.now())); }
  else if(what === 'rematch') duelRematch();
  else if(what === 'again') duelAgainPanel();
});
$('findQ').addEventListener('click', e => { if(e.target.closest('[data-duel="lock"]')) duelLock(); });

/* ---- ways in: Closest Guess in Play with a friend (src/21-coop.js), and join links ---- */
// every topic to guess, by place, as buttons (data-duel-topic)
function duelTopicButtons(){
  return REGIONS.map(r => ({r, ts: r.topics.filter(t => GUESS_TOPIC_RE.test(t.id))})).filter(g => g.ts.length)
    .map(g => `<div class="racegroup"><span class="rgn">${esc(g.r.name)}</span><div class="chips pick">${g.ts.map(t => `<button data-duel-topic="${t.id}">${esc(t.tab)}</button>`).join('')}</div></div>`).join('');
}
// what to guess, opened over Play with a friend, which closes with it when the game is made. With a topic (from the place on
// the screen) that one is already picked, along with the part last chosen there; without one, it starts with every topic.
function openDuelPanel(t){
  const panel = openPanel({title: 'Closest Guess', html: '<div class="duelpick"></div>'}), box = panel.querySelector('.duelpick');
  const go = (tid, part) => popLayer(() => popLayer(() => duelCreate(tid, part)));
  let r = null, part = null;
  const pick = x => { t = x; r = withParts(REGIONS.find(g => g.name === t.group), t); part = getPart(r); draw(); };
  const draw = () => { box.innerHTML = !t ? `
    <p class="muted">Pick what to guess. You'll get a code to send your friend.</p>
    ${duelTopicButtons()}` : `
    <p class="muted">You both guess the same places in ${esc(t.group === 'United States' ? 'the United States' : t.group)}. The closer pin wins!</p>
    <p class="sect">What to guess</p>
    <div class="chips pick">${REGIONS.find(g => g.name === t.group).topics.filter(x => GUESS_TOPIC_RE.test(x.id)).map(x => `<button data-guess="${x.id}" aria-pressed="${x === t}">${esc(x.tab)}</button>`).join('')}</div>
    ${r.parts ? `<p class="sect">Which part</p>${partChips(r, part)}` : ''}
    <button class="primary duelstart" id="duelStart">Start</button>`; };
  if(t) pick(t); else draw();
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.dataset.duelTopic){ const x = TOPIC[b.dataset.duelTopic]; if(x.parts) pick(x); else go(x.id, null); } // a topic with parts asks which one
    else if(b.dataset.guess) pick(TOPIC[b.dataset.guess]);
    else if(b.dataset.part){ part = b.dataset.part; draw(); }
    else if(b.id === 'duelStart') go(t.id, part === 'All' ? null : part);
  });
}
// ← in the middle of a game asks first: leaving ends it for both players
{
  const back = $('backHome').onclick;
  $('backHome').onclick = async () => {
    if(duelOn() && !await confirmDialog({title: 'Leave the game?', text: 'The game ends for both of you.', ok: 'Leave', danger: true})) return;
    back();
  };
}
