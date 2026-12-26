// World Geography Quiz: Border Hop Race: two players on different devices get the same trip, from one country to
// another, and hop there one neighbor at a time. The fewest hops wins the most stars; time only breaks a tie.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
// It uses Race a friend's connection (src/20-race.js, src/race-online.js), its codes and its screen. In Firebase a game
// is kept under hops/{code}, next to the races; database.rules.json has its rules.
// Which countries touch is in data/borders.json, with the boat hops (short trips across the sea, so islands can play).
// There are no names and no chat: players show up only as their emoji avatar, and join only with a code or a link.
'use strict';

/* ===================== 15. Border Hop Race ===================== */
// How a game goes. database.rules.json holds the same limits: change them together.
const HOP_TIMES = {
  rounds: 5,         // trips in a game
  round: 90000,      // most time for one trip (ms)
  catchup: 30000,    // after one player gets there, the other has this long
  count: 3000,       // the 3-2-1 before each trip
  reveal: 6000,      // showing the shortest way, after each trip
  lock: 700,         // a tap on a country that doesn't touch waits this long before the next one counts
  grace: 1500,       // after the time is up, an arrival made just before still has this long to reach the other device
  away: 15000,       // between trips, wait this long for a player who's away
  lobby: 30 * 60e3,  // a game that hasn't started is over after 30 minutes
  life: 24 * 3600e3, // a started game is deleted after a day
  longest: 40,       // the most countries on one trail
  worldRounds: 3,    // World Trip: fewer, longer trips
  worldRound: 150000,
  worldCatchup: 45000,
};
const hopTime = k => (window.WGQ_TEST && WGQ_TEST.hopTimes && WGQ_TEST.hopTimes[k] != null) ? WGQ_TEST.hopTimes[k] : HOP_TIMES[k];
// Maps to hop across: the continents with land borders. Not Oceania (every country there is an island), not the World.
const HOP_TOPIC_RE = /^(eu|af|as|na|sa)-countries$/;
const hopLink = code => location.origin + location.pathname + '?hop=' + code;
const HOP_TITLE = '🦘 Border Hop';
// World Trip: from a country on one continent to a country or landmark on another, through gateways between the
// continent maps (data/borders.json, gateways). Oceania isn't in it: its countries are all islands.
const HOP_WORLD = 'world-trip';
const HOP_WORLD_MAPS = {europe: 'eu-countries', asia: 'as-countries', africa: 'af-countries', namerica: 'na-countries', samerica: 'sa-countries'};
const HOP_CONTINENT = {europe: 'Europe', asia: 'Asia', africa: 'Africa', namerica: 'North America', samerica: 'South America'};
const hopTopic = tid => tid === HOP_WORLD ? {id: HOP_WORLD, name: 'World Trip', tab: 'World Trip'} : TOPIC[tid];
const hopIsWorld = r => !!(r && r.topic === HOP_WORLD);
const hopRoundMs = r => hopTime(hopIsWorld(r) ? 'worldRound' : 'round');

/* ---- which countries touch (data/borders.json) ---- */
let BORDERS = null;
async function loadBorders(){
  if(!BORDERS) BORDERS = await (await fetch('data/borders.json')).json();
  return BORDERS;
}
// every country's neighbors on one map: {name: {neighbor: 'land' or 'sea'}}
function hopGraph(map){
  const b = BORDERS && BORDERS[map], g = {};
  if(!b) return g;
  const add = (x, y, how) => { (g[x] = g[x] || {})[y] = how; (g[y] = g[y] || {})[x] = how; };
  for(const x in b.land) b.land[x].forEach(y => add(x, y, 'land'));
  (b.sea || []).forEach(([x, y]) => { if(!(g[x] && g[x][y])) add(x, y, 'sea'); });
  return g;
}
// Every continent's countries in one graph, joined by the gateways ('gate' plus 'land' or 'sea'), and which map each
// country is on
function hopWorldGraph(){
  const g = {}, where = {};
  for(const map in HOP_WORLD_MAPS){
    const one = hopGraph(map);
    (MAPDATA[map] ? MAPDATA[map].items.map(i => i.n) : Object.keys(one)).forEach(n => { where[n] = map; g[n] = {...(g[n] || {}), ...(one[n] || {})}; });
  }
  ((BORDERS && BORDERS.gateways) || []).forEach(([x, y, how]) => { (g[x] = g[x] || {})[y] = 'gate-' + how; (g[y] = g[y] || {})[x] = 'gate-' + how; });
  return {g, where};
}
// the fewest hops from one country to every other, and one shortest way back
function hopDistances(g, from){
  const dist = {[from]: 0}, prev = {}, queue = [from];
  while(queue.length){
    const x = queue.shift();
    for(const y of Object.keys(g[x] || {}).sort()) if(!(y in dist)){ dist[y] = dist[x] + 1; prev[y] = x; queue.push(y); }
  }
  return {dist, prev};
}
function hopShortest(g, from, to){
  const {prev, dist} = hopDistances(g, from); if(!(to in dist)) return [];
  const way = [to]; while(way[0] !== from) way.unshift(prev[way[0]]);
  return way;
}
// The fewest hops from one country to another that go through at least one of the countries in `via` (and the way)
function hopShortestVia(g, from, to, via){
  if(!via || !via.length) return hopShortest(g, from, to);
  let best = [];
  for(const c of via){
    const a = hopShortest(g, from, c), b = hopShortest(g, c, to); if(!a.length || !b.length) continue;
    const way = [...a, ...b.slice(1)]; // with the same hops, a way that never comes back through a country wins
    if(!best.length || way.length < best.length || (way.length === best.length && hopSimple(way) && !hopSimple(best))) best = way;
  }
  return best;
}
// A trail can't go through a country twice (tapping one already on it goes back there), so a stop is only picked when
// its shortest way never doubles back: no "Mexico → the United States → Mexico" to cross the Sierra Nevada.
const hopSimple = way => way.length > 0 && new Set(way).size === way.length;
const hopStopFits = (g, s, t, vc, best) => { const way = hopShortestVia(g, s, t, vc); return hopSimple(way) && way.length - 1 === best; };
// Does a trail visit the trip's must-go-through stop (if it has one)? The start and the goal don't count.
const hopViaOk = (trip, path) => !trip.vc || path.slice(1).some(n => n !== trip.g && trip.vc.includes(n));
// ...and keep out of the closed countries (if the trip has some)?
const hopTrailOk = (trip, path) => hopViaOk(trip, path) && !(trip.nc && path.some(n => trip.nc.includes(n)));
// a map's countries without the closed ones
function hopWithout(g, closed){
  if(!closed || !closed.length) return g;
  const out = {}, shut = new Set(closed);
  for(const x in g) if(!shut.has(x)){ out[x] = {}; for(const y in g[x]) if(!shut.has(y)) out[x][y] = g[x][y]; }
  return out;
}
// one shortest way that keeps a trip's rules
const hopShortestTrip = (g, trip) => hopShortestVia(hopWithout(g, trip.nc), trip.s, trip.g, trip.vc);
// Kinds of trip. Plain: a start and a goal, both named. Landmark: from one landmark to another, so the player first works
// out which countries they're in (sl, gl: the landmarks). Stop: a plain trip that must go through a mountain range, a
// desert or a landmark on the way (via: its name; vk: 'feature' or 'landmark'; vc: the countries that count).
// Closed: a plain trip where a desert or mountain range is closed, so its countries can't be hopped through and the
// player goes around (no: its name; nc: the closed countries). The shortest way around is longer than the usual one.
const hopKind = trip => trip.sl || trip.gl ? 'landmark' : trip.via ? 'stop' : trip.no ? 'closed' : 'plain';
// The landmarks a trip can use: each in one country on the map (not tiny ones)
async function hopLandmarks(map){
  try{ const l = await loadMap(map + '-landmarks'); return l.items.filter(i => i.country && i.country.length === 1).map(i => ({n: i.n, c: i.country[0]})); }catch(e){ return []; }
}
// The trips for a game: a start and a goal 3 to 6 hops apart (fewer on a small map), not tiny places (with tap circles),
// no country twice as a start or a goal, and none from the last game if there are enough others.
// Mixed: the trips take turns being plain, closed, landmark and must-go-through ones (a kind the map can't make is a plain one).
async function hopPickTrips(tid, avoid = [], mix = false){
  if(window.WGQ_TEST && WGQ_TEST.hopTrips) return WGQ_TEST.hopTrips.map(x => ({...x}));
  if(tid === HOP_WORLD) return hopPickWorld(avoid, mix);
  const map = TOPIC[tid].map, m = await loadMap(map); await loadBorders();
  const g = hopGraph(map), tiny = new Set(m.items.filter(i => i.dot).map(i => i.n));
  const names = m.items.map(i => i.n).filter(n => g[n] && !tiny.has(n)), dist = {};
  Object.keys(g).forEach(s => dist[s] = hopDistances(g, s).dist); // every country, tiny ones too (a stop can be one)
  const pairs = [];
  for(const s of names) for(const t of names) if(dist[s][t] >= 2) pairs.push({s, g: t, best: dist[s][t]});
  const most = Math.max(...pairs.map(p => p.best)), lo = Math.min(3, most), hi = Math.max(lo, 6);
  let pool = shuffle(pairs.filter(p => p.best >= lo && p.best <= hi));
  const fresh = pool.filter(p => !avoid.includes(p.s) && !avoid.includes(p.g)); if(fresh.length >= hopTime('rounds') * 2) pool = fresh;
  const n = hopTime('rounds'), used = new Set(), out = [];
  const free = (...xs) => xs.every(x => !used.has(x)), take = t => { out.push(t); used.add(t.s); used.add(t.g); if(t.sl){ used.add(t.sl); used.add(t.gl); } if(t.via) used.add(t.via); if(t.no) used.add(t.no); return true; };
  const plain = () => { for(const p of pool) if(free(p.s, p.g)) return take(p); return false; };
  const lms = mix ? (await hopLandmarks(map)).filter(l => names.includes(l.c)) : [];
  const landmark = () => {
    for(const a of shuffle(lms.slice())) for(const b of shuffle(lms.slice())){
      const d = dist[a.c][b.c];
      if(a.c !== b.c && d >= 1 && d <= 7 && free(a.n, b.n, a.c, b.c)) return take({s: a.c, g: b.c, best: d, sl: a.n, gl: b.n});
    }
    return false;
  };
  const stops = mix ? [...Object.entries((BORDERS[map] && BORDERS[map].features) || {}).map(([via, vc]) => ({via, vk: 'feature', vc: vc.filter(c => g[c])})), ...lms.map(l => ({via: l.n, vk: 'landmark', vc: [l.c]}))].filter(x => x.vc.length) : [];
  const stop = () => {
    for(const v of shuffle(stops.slice())){
      if(!free(v.via)) continue;
      for(const p of shuffle(pairs.slice())){
        if(!free(p.s, p.g) || v.vc.includes(p.s) || v.vc.includes(p.g)) continue;
        const best = Math.min(...v.vc.map(c => (dist[p.s][c] ?? 99) + (dist[c][p.g] ?? 99)));
        if(best >= 2 && best <= 7 && best - p.best <= 3 && hopStopFits(g, p.s, p.g, v.vc, best)) return take({s: p.s, g: p.g, best, via: v.via, vk: v.vk, vc: v.vc.slice()});
      }
    }
    return false;
  };
  // a closed desert or mountain range that's in the way: going around takes 1 to 3 more hops (3 to 8 in all)
  const shut = mix ? Object.entries((BORDERS[map] && BORDERS[map].features) || {}).map(([no, nc]) => ({no, nc: nc.filter(c => g[c])})).filter(x => x.nc.length) : [];
  const closed = () => {
    for(const x of shuffle(shut.slice())){
      if(!free(x.no)) continue;
      const g2 = hopWithout(g, x.nc), far = {};
      for(const p of shuffle(pairs.slice())){
        if(!free(p.s, p.g) || x.nc.includes(p.s) || x.nc.includes(p.g)) continue;
        const best = (far[p.s] = far[p.s] || hopDistances(g2, p.s).dist)[p.g];
        if(best > p.best && best - p.best <= 3 && best >= 3 && best <= 8) return take({s: p.s, g: p.g, best, no: x.no, nc: x.nc.slice()});
      }
    }
    return false;
  };
  const order = mix ? ['plain', 'closed', 'landmark', 'stop', 'closed'] : ['plain'];
  const make = {landmark, stop, closed, plain: () => false};
  for(let k = 0; out.length < n && k < n * 3; k++){ if(!make[order[out.length % order.length]]()) plain(); }
  for(const p of pool){ if(out.length >= n) break; if(!out.includes(p)) out.push(p); } // a small map (South America)
  return out.slice(0, n);
}

// World Trip's trips: a country, then a landmark, then a country, each on another continent from the start, 4 to 10 hops away.
// Mixed (Mix it up): a stop on the way, then a landmark, then a closed place to go around.
// The stop: a mountain range, desert or landmark (on any continent) to go through, costing 0 to 3 more hops, 12 at most,
// on a way that never doubles back through a country (hopStopFits).
// The closed trip: a desert or mountain range closed (on any continent) that's in the way. It's picked only when
// there's still a way around, worked out on the map without the closed countries: 1 to 3 more hops, 12 at most.
// So closing the Gobi (China and Mongolia) or the Rockies (the United States and Canada) never leaves a trip impossible.
// A kind that can't be made after 300 tries is a plain trip.
async function hopPickWorld(avoid = [], mix = false){
  await loadBorders();
  const maps = Object.keys(HOP_WORLD_MAPS);
  await Promise.all(maps.map(m => loadMap(m)));
  const {g, where} = hopWorldGraph(), tiny = new Set(maps.flatMap(m => MAPDATA[m].items.filter(i => i.dot).map(i => i.n)));
  const names = Object.keys(where).filter(n => g[n] && !tiny.has(n)), lms = (await Promise.all(maps.map(hopLandmarks))).flat().filter(l => where[l.c]);
  const n = hopTime('worldRounds'), out = [], used = new Set(avoid);
  const features = mix ? maps.flatMap(m => Object.entries((BORDERS[m] && BORDERS[m].features) || {}).map(([name, cs]) => ({name, cs: cs.filter(c => g[c])}))).filter(x => x.cs.length) : [];
  const stops = [...features.map(x => ({via: x.name, vk: 'feature', vc: x.cs})), ...(mix ? lms.map(l => ({via: l.n, vk: 'landmark', vc: [l.c]})) : [])];
  const from = {}, distFrom = c => from[c] || (from[c] = hopDistances(g, c).dist); // the fewest hops from a stop's country
  const pick = xs => xs[Math.floor(Math.random() * xs.length)];
  for(let k = 0, tries = 0; out.length < n && k < 1500; k++, tries++){
    const s = pick(names), dist = hopDistances(g, s).dist, i = out.length;
    const far = x => where[x] !== where[s] && dist[x] >= 4 && dist[x] <= 10;
    if(used.has(s)) continue;
    const kind = i % 2 === 1 && !(mix && i === n - 1) ? 'landmark' : !mix || tries >= 300 ? 'plain' : i === n - 1 ? 'closed' : 'stop';
    let trip = null;
    if(kind === 'closed' && features.length){
      const x = pick(features); if(x.cs.includes(s) || used.has(x.name)) continue;
      const around = hopDistances(hopWithout(g, x.cs), s).dist;
      const t = shuffle(names.filter(y => far(y) && !used.has(y) && !x.cs.includes(y) && around[y] > dist[y] && around[y] - dist[y] <= 3 && around[y] <= 12))[0]; if(!t) continue;
      trip = {s, g: t, best: around[t], no: x.name, nc: x.cs.slice()};
    } else if(kind === 'stop' && stops.length){
      const v = pick(stops); if(v.vc.includes(s) || used.has(v.via)) continue;
      const via = y => Math.min(...v.vc.map(c => (dist[c] ?? 99) + (distFrom(c)[y] ?? 99)));
      const t = shuffle(names.filter(y => far(y) && !used.has(y) && !v.vc.includes(y))).find(y => { const b = via(y); return b - dist[y] <= 3 && b <= 12 && hopStopFits(g, s, y, v.vc, b); }); if(!t) continue;
      trip = {s, g: t, best: via(t), via: v.via, vk: v.vk, vc: v.vc.slice()};
    } else if(kind === 'landmark'){ // a landmark to get to
      const l = shuffle(lms.filter(l => far(l.c) && !used.has(l.n) && !used.has(l.c)))[0]; if(!l) continue;
      trip = {s, g: l.c, best: dist[l.c], gl: l.n};
    } else {
      const t = shuffle(names.filter(x => far(x) && !used.has(x)))[0]; if(!t) continue;
      trip = {s, g: t, best: dist[t]};
    }
    out.push(trip); tries = 0;
    [trip.s, trip.g, trip.gl, trip.via, trip.no].forEach(x => x && used.add(x));
  }
  return out;
}

/* ---- the game's record, as saved online ----
  hops/{code}: {
    v: 1 to 4, created, expires, // ms; a game is deleted after expires (30 minutes before it starts, a day after).
                                // 2: mixed trips, 3: a World Trip, 4: closed trips (on a continent or a World Trip) or a World Trip with a stop, which an older version of
                                // the game can't play (it asks to update)
    topic, trips: [{s, g, best, sl, gl, via, vk, vc, no, nc}], // each trip's start, goal and fewest hops, the same for both (hopKind)
    mix,                        // true: the trips mix landmark and must-go-through ones in
    seats: {a, b},              // anonymous player ids; a made the game (the host), b joined
    avatars: {a, b},            // numbers into AVATARS: no names
    glow: {a, b},               // true: that player's map lights up the countries next to them (for a younger player)
    ready: {a, b},              // true once that device has its map loaded
    status,                     // waiting (for b) → joined → playing → over; waiting or joined → canceled
    canceledBy, left,           // 'a' or 'b': who canceled before the start, or left during the game
    presence: {a, b},           // false while that player is away
    rounds: [{at, end, a: {done, path, ms, t, hint}, b}],  // at: when the trip shows (server time); end: when it was over;
                                // path: the countries on that player's trail; ms: their own time to get there;
                                // hint: true if they asked where a landmark is (that trip earns 2 stars at most)
    rematch,                    // the code of the next game, once someone starts one
  }
  Each change below returns the new record, or null when it isn't allowed. database.rules.json makes the same checks.
  Joining, getting ready, canceling, leaving and the next game work like a race's (raceWithJoin and the others in src/20-race.js). */
function hopNewRecord({uid, avatar, topic, trips, now, mix = false}){
  return {v: trips.some(t => t.no || (topic === HOP_WORLD && t.via)) ? 4 : topic === HOP_WORLD ? 3 : mix ? 2 : 1, created: Math.round(now), expires: Math.round(now + hopTime('lobby')), topic, trips, mix: !!mix, seats: {a: uid}, avatars: {a: avatar}, glow: {a: false, b: false}, status: 'waiting'};
}
function hopWithGlow(r, uid, seat, on){
  return raceSeat(r, uid) === 'a' && raceNotStarted(r) && (seat === 'a' || seat === 'b') && typeof on === 'boolean' ? {...r, glow: {...r.glow, [seat]: on}} : null;
}
function hopWithStart(r, uid, now){
  if(raceSeat(r, uid) !== 'a' || r.status !== 'joined' || !(r.ready && r.ready.a && r.ready.b)) return null;
  return {...r, status: 'playing', expires: Math.round(now + hopTime('life')), rounds: {0: {at: Math.round(now + hopTime('count'))}}};
}
// When a trip's time is up: its 90 seconds, or the catch-up time after the first arrival, whichever comes first
function hopDeadline(r, i){
  const R = raceRoundList(r)[i]; if(!R) return 0;
  const done = ['a', 'b'].map(s => R[s]).filter(x => x && x.done).map(x => x.t);
  return Math.min(R.at + hopRoundMs(r), done.length ? Math.min(...done) + hopTime(hopIsWorld(r) ? 'worldCatchup' : 'catchup') : Infinity);
}
// A player's trail for trip i: done when it gets to the goal (through the stop, and around what's closed). Saved once.
function hopWithResult(r, uid, i, path, ms, now, hint = false){
  const s = raceSeat(r, uid), R = r && raceRoundList(r)[i], trip = r && r.trips && r.trips[i];
  if(!s || r.status !== 'playing' || !R || !trip || R.end || R[s] || now < R.at || now > hopDeadline(r, i) + hopTime('grace')) return null;
  if(!Array.isArray(path) || !path.length || path.length > hopTime('longest') || path[0] !== trip.s || path.some(n => typeof n !== 'string' || !n || n.length > 60)) return null;
  const done = path.length > 1 && path[path.length - 1] === trip.g && hopTrailOk(trip, path);
  const res = {done, path: path.slice(), ms: done ? Math.max(250, Math.min(hopRoundMs(r), Math.round(ms))) : 0, t: Math.round(Math.max(now, R.at))};
  if(hint) res.hint = true;
  return {...r, rounds: raceRoundsWith(r, i, {...R, [s]: res})};
}
// A trip is over when both players are done, or a little after its time is up (an arrival on its way still counts)
function hopRoundOver(r, i, now){
  const R = raceRoundList(r)[i]; if(!R || R.end || now < R.at) return false;
  if(R.a && R.b) return true;
  return now >= hopDeadline(r, i) + hopTime('grace');
}
function hopWithEnd(r, i, now){ return r && r.status === 'playing' && hopRoundOver(r, i, now) ? {...r, rounds: raceRoundsWith(r, i, {...raceRoundList(r)[i], end: Math.round(Math.max(now, raceRoundList(r)[i].at))})} : null; }
function hopWithNext(r, i, now){
  const list = raceRoundList(r), R = list[i];
  if(!r || r.status !== 'playing' || !R || !R.end || list[i + 1] || now < R.end + hopTime('reveal')) return null;
  if(i + 1 >= r.trips.length) return {...r, status: 'over'};
  return {...r, rounds: raceRoundsWith(r, i + 1, {at: Math.round(now + hopTime('count'))})};
}
// hops on a trail: one fewer than its countries
const hopHops = res => res && res.path ? res.path.length - 1 : 0;
// Stars for one trip: 3 for the fewest hops, 2 for one more, 1 for getting there at all, 0 for not getting there.
// Asking where a landmark is: 2 at most.
function hopStars(trip, res){
  if(!res || !res.done || !hopTrailOk(trip, res.path || [])) return 0;
  const h = hopHops(res), k = h <= trip.best ? 3 : h === trip.best + 1 ? 2 : 1;
  return res.hint ? Math.min(2, k) : k;
}
const hopStarText = k => k ? '⭐'.repeat(k) : '—';
// The score: stars for each trip; with the same stars, the less time wins (a trip not finished counts as its whole time)
function hopScore(r){
  const total = {a: 0, b: 0}, time = {a: 0, b: 0}, list = [];
  raceRoundList(r).forEach((R, i) => {
    if(!R.end || !r.trips[i]) return;
    const stars = {};
    ['a', 'b'].forEach(s => { stars[s] = hopStars(r.trips[i], R[s]); total[s] += stars[s]; time[s] += R[s] && R[s].done ? R[s].ms : hopRoundMs(r); });
    list.push({i, trip: r.trips[i], R, stars});
  });
  const winner = total.a !== total.b ? (total.a > total.b ? 'a' : 'b') : time.a !== time.b ? (time.a < time.b ? 'a' : 'b') : null;
  return {total, time, list, winner, onTime: total.a === total.b && !!winner};
}

/* ---- the game on this device ---- */
let HOP = null; // {backend, code, seat, rec, …} while the Border Hop screen is open
const hopAvOf = s => raceAv(HOP.rec && HOP.rec.avatars && HOP.rec.avatars[s]);
// a join link (?hop=K7QF2M) is kept until a player is picked, then joined
(() => {
  const m = location.search.match(/[?&]hop=([A-Za-z0-9]{6})/); if(!m) return;
  try{ sessionStorage.setItem('wgq-hop-link', m[1].toUpperCase()); }catch(e){}
  const rest = location.search.replace(/[?&]hop=[^&]*/, '').replace(/^&/, '?');
  try{ history.replaceState(history.state, '', location.pathname + rest + location.hash); }catch(e){}
})();
function hopFromLink(){
  if(!player || HOP || RACE || COOP || DUEL || !raceOnline()) return;
  let code = null; try{ code = sessionStorage.getItem('wgq-hop-link'); sessionStorage.removeItem('wgq-hop-link'); }catch(e){}
  if(code){ hopJoin(code); return; }
  // back after the game was closed partway: offer to go back to it
  const saved = (LS.get('hop') || '').split('|');
  if(hopFromLink.asked) return; hopFromLink.asked = true; // ask once
  if(saved.length === 2 && raceCleanCode(saved[0])) raceBackend().then(async b => {
    const r = await b.hop.read(saved[0]);
    if(HOP || RACE || COOP || DUEL || !r || raceSeat(r, b.uid) !== saved[1] || !(raceNotStarted(r) || r.status === 'playing')){ LS.set('hop', ''); return; }
    toast("You're in a Border Hop game.", [{label: 'Back to it', run: () => { if(!HOP && !RACE && !COOP && !DUEL) hopOpen(saved[0], saved[1]); }}, {label: 'Not now', ghost: true, run: () => hopQuit(saved[0])}], 0);
  }).catch(() => {});
}
async function hopQuit(code){ // "Not now" on that question: the game ends, or is canceled if it hasn't started
  LS.set('hop', '');
  try{ const b = await raceBackend(); await b.hop.transact(code, r => raceWithCancel(r, b.uid) || raceWithLeave(r, b.uid)); }catch(e){}
}

// the Border Hop screen: the play screen, with Race a friend's box for the lobby and the end, and the map for the trips
let hopFrom = 'scrHome';
function hopScreen(title){
  hopFrom = SCREENS.find(id => !$(id).hidden && id !== 'scrPlay') || 'scrHome';
  returnTo = hopFrom; showScreen('scrPlay'); pushLayer(hopClose);
  ['mapSheet', 'play', 'results', 'flash', 'dailyDone'].forEach(id => $(id).hidden = true);
  $('raceBox').hidden = false; $('clock').hidden = true; $('tally').textContent = ''; $('sub').textContent = ''; $('legend').innerHTML = '';
  $('chipText').innerHTML = pics(`Border Hop<small>${esc(title)}</small>`);
  HOP = {screen: true};
}
const hopHomeBtn = '<div class="rowbtns center"><button class="primary" data-hop="home">Back</button></div>';
const hopHead = `<h2>${HOP_TITLE}</h2>`;
// Mix it up (landmark and must-go-through trips): the choice is kept on this device for the next game
const hopMixPref = () => LS.get('hop-mix') !== 'no';
async function hopCreate(tid, avoid, mix = hopMixPref()){
  if(!player || !hopTopic(tid)) return;
  if(!HOP) hopScreen(hopTopic(tid).name); else hopStop(true);
  raceBox(`${hopHead}<p>Making your game…</p>`);
  const here = HOP;
  try{
    const b = await raceBackend(), trips = await hopPickTrips(tid, avoid || [], mix);
    const code = await b.hop.create(() => hopNewRecord({uid: b.uid, avatar: raceMyAvatar(), topic: tid, trips, mix, now: b.serverNow()}));
    if(HOP !== here){ b.hop.remove(code).catch(() => {}); return; } // left meanwhile
    hopOpen(code, 'a');
  }catch(e){ if(HOP === here) raceBox(`${hopHead}<p>Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}${hopHomeBtn}`); }
}
async function hopJoin(code){
  if(!player) return;
  if(!HOP) hopScreen('Joining…'); else hopStop(true);
  raceBox(`${hopHead}<p>Joining game ${esc(code)}…</p><div class="rowbtns center"><button data-hop="home">Cancel</button></div>`);
  const here = HOP, fail = msg => { if(HOP === here) raceBox(`${hopHead}<p>${msg}</p>${hopHomeBtn}`); };
  try{
    const b = await raceBackend(), r = await b.hop.read(code);
    if(HOP !== here) return;
    if(!r || r.expires < b.serverNow()) return fail(`There's no game with the code <b>${esc(code)}</b>. Check the code, or ask your friend for a new one.`);
    if(!hopTopic(r.topic) || ![1, 2, 3, 4].includes(r.v)) return fail('This game is from a newer version of the game. Update the game (⚙ Settings), then try again.');
    const mine = raceSeat(r, b.uid);
    if(mine) return hopOpen(code, mine);
    if(r.status !== 'waiting' || r.seats.b) return fail(r.status === 'canceled' ? 'That game was canceled. Ask your friend for a new code.' : 'That game already has two players. Ask your friend for a new code.');
    const ok = await b.hop.transact(code, x => raceWithJoin(x, b.uid, raceMyAvatar(), b.serverNow()));
    if(HOP !== here) return;
    if(!ok) return fail('Someone else joined that game first. Ask your friend for a new code.');
    hopOpen(code, 'b');
  }catch(e){ fail(`Couldn't connect. Check your internet connection, then try again.</p>${raceWhy(e)}<p>`); }
}
async function hopOpen(code, seat){
  if(!HOP) hopScreen('');
  const top = await raceBackend(), b = top.hop;
  const H = Object.assign(HOP, {backend: b, uid: top.uid, now: top.serverNow, code, seat, rec: null, round: -1, view: '', prepared: false, busyUntil: 0});
  LS.set('hop', code + '|' + seat);
  H.unwatch = b.watch(code, rec => { if(HOP === H) hopUpdate(rec); });
  H.stopPresence = b.setPresence(code, seat);
  H.timer = setInterval(() => { if(HOP === H) hopTick(); }, 100);
  b.sweep(); raceTidy(top, 'hops', code);
}
// stop watching this game (when leaving it, or moving on to the next one); the screen stays
function hopStop(keep){
  const H = HOP; if(!H) return;
  clearInterval(H.timer); H.unwatch && H.unwatch(); H.stopPresence && H.stopPresence();
  HOP = keep ? {screen: true} : null;
}
// Leaving the Border Hop screen (← or the phone's back button): a game that hasn't started is canceled; one that's going on ends
function hopClose(){
  const H = HOP; if(!H) return;
  holdScreen();
  const r = H.rec, b = H.backend, code = H.code;
  hopStop(false); LS.set('hop', '');
  if(b && r){
    if(r.status === 'waiting' && !r.seats.b){ b.remove(code); toast('Game canceled.'); }
    else if(raceNotStarted(r)){ b.transact(code, x => raceWithCancel(x, H.uid)); toast('Game canceled.'); }
    else if(r.status === 'playing') b.transact(code, x => raceWithLeave(x, H.uid));
  }
  raceRestoreBar(); $('mapSheet').classList.remove('racelocked'); $('raceBox').hidden = true; $('raceBox').innerHTML = ''; $('legend').innerHTML = '';
  $('clock').hidden = true; $('clock').classList.remove('low'); $('sub').textContent = ''; $('tally').textContent = '';
  showScreen(hopFrom); itemsSaved().then(() => { if(hopFrom === 'scrRegion') renderRegion(); else renderHome(); });
}

async function hopPrepare(){
  const H = HOP, r = H.rec, t = hopTopic(r.topic);
  H.prepared = 'loading';
  try{
    if(!t) throw new Error('topic');
    await loadBorders();
    if(hopIsWorld(r)){ // every continent's map, its flags and its landmarks
      // (and the Land & Water maps, for a mountain range or desert to cross, or a closed one)
      const geo = r.trips.some(x => x.no || x.vk === 'feature'), onGeo = n => Object.keys(HOP_WORLD_MAPS).some(m => MAPDATA[m + '-geo'].by[n]);
      await Promise.all(Object.keys(HOP_WORLD_MAPS).map(async m => { await loadMap(m); await loadFlags(m); await loadMap(m + '-landmarks'); if(geo) await loadMap(m + '-geo'); }));
      const w = hopWorldGraph();
      if(r.trips.some(x => !w.where[x.s] || !w.where[x.g] || (x.no && !onGeo(x.no)) || (x.vk === 'feature' && !onGeo(x.via)))) throw new Error('update');
      if(HOP !== H) return;
      H.graph = w.g; H.where = w.where;
    } else {
      const m = await loadMap(t.map); await loadFlags(t.map);
      // the mountains and deserts to go through are drawn from the Land & Water map
      if(r.trips.some(x => x.vk === 'feature' || x.no)) await loadMap(t.map + '-geo');
      if(r.trips.some(x => x.sl || x.gl || x.vk === 'landmark')) await loadMap(t.map + '-landmarks');
      if(r.trips.some(x => !m.by[x.s] || !m.by[x.g] || (x.vk === 'feature' && !MAPDATA[t.map + '-geo'].by[x.via]) || (x.no && !MAPDATA[t.map + '-geo'].by[x.no]))) throw new Error('update'); // a place this version of the game doesn't have
      if(HOP !== H) return;
      H.graph = hopGraph(t.map); H.where = null;
    }
    H.prepared = true;
    H.backend.transact(H.code, x => raceWithReady(x, H.uid));
    hopRender();
  }catch(e){
    if(HOP !== H) return;
    H.prepared = e && e.message === 'update' ? 'update' : 'failed';
    hopRender();
  }
}
function hopUpdate(rec){
  const H = HOP;
  if(!rec){ if(H.rec && H.rec.status === 'over') return; H.rec = null; H.view = 'gone'; hopStop(true); raceBox(`${hopHead}<p>This game isn't there anymore. Ask your friend for a new code.</p>${hopHomeBtn}`); return; }
  H.rec = rec;
  if(!raceSeat(rec, H.uid)){ H.view = 'gone'; raceBox(`${hopHead}<p>You're not in this game.</p>${hopHomeBtn}`); return; }
  if(!H.prepared && rec.status !== 'canceled' && rec.status !== 'over') hopPrepare();
  if(rec.status === 'canceled' || rec.status === 'over') LS.set('hop', '');
  hopRender();
}
function hopRender(){
  const H = HOP, r = H.rec; if(!r) return;
  if(r.status === 'playing' && H.prepared !== true){ // back in a game that has started: the map first
    H.view = 'loading';
    raceBox(`${hopHead}<p>${H.prepared === 'update' ? "This game has places this version of the game doesn't know. Update the game (⚙ Settings)." : H.prepared === 'failed' ? "The map couldn't load. Check your internet connection." : 'Getting the map ready…'}</p>${H.prepared === 'loading' ? '' : hopHomeBtn}`);
    return;
  }
  if(r.status === 'playing'){ if(H.view !== 'play') hopStartView(); hopTick(); return; }
  if(r.status === 'over'){ hopEndView(); return; }
  hopLobby();
}

/* ---- before the start: the code, who's here, the helper glow, and Cancel ---- */
const hopHow = '<p class="racehow">Hop from one country to the other by tapping countries that touch. 🚢 Boat hops cross a short stretch of sea. Take the shortest way for ⭐⭐⭐, one extra hop for ⭐⭐, and any way there for ⭐. Most stars wins!</p>';
const hopHowWorldMix = '<p class="racehow">🎒 Stop: go through the mountains, desert or landmark on the way. 🚧 Closed: a desert or mountains is closed, so go around it.</p>';
const hopHowWorld = '<p class="racehow">🌍 World Trip: the map changes when you cross to another continent. Look for the 🌍 signs on the gateway countries, then tap a crossing button.</p>';
const hopHowMix = '<p class="racehow">🏛️ Landmark trips: first tap the country the landmark is in. 🎒 Stops: go through the mountains, desert or landmark on the way. 🚧 Closed: a desert or mountains is closed, so go around it.</p>';
function hopLobby(){
  const H = HOP, r = H.rec, me = H.seat, them = raceOther(me), t = hopTopic(r.topic), av = hopAvOf;
  H.view = 'lobby';
  $('chipText').innerHTML = pics(`Border Hop<small>${esc(t ? t.name : '')}</small>`);
  let html = `${hopHead}<p class="racetopic"><b>${esc(t ? t.name.replace(/^Countries of /, '') : '')}</b> · ${r.trips.length} ${r.trips.length === 1 ? 'trip' : 'trips'}${hopIsWorld(r) ? ` across the continents${r.trips.some(x => x.via) ? ', one with 🎒 a stop on the way' : ''}${r.trips.some(x => x.no) ? ', one with 🚧 a closed place' : ''}` : r.mix ? ' · 🏛️ landmarks, ⛰️ stops and 🚧 closed places mixed in' : ''}</p>`;
  const now = H.now();
  if(H.prepared === 'update') html += `<p>This game has places this version of the game doesn't know. Update the game (⚙ Settings), or ask your friend to update theirs.</p>`;
  else if(H.prepared === 'failed') html += `<p>The map couldn't load. Check your internet connection.</p><div class="rowbtns center"><button data-hop="retry">Try again</button></div>`;
  if(r.status === 'canceled'){
    raceBox(html + `<p class="racenote">${r.canceledBy === me ? 'You canceled the game.' : `${av(them)} canceled the game.`}</p>${hopHomeBtn}`); return;
  }
  if(r.expires < now){
    raceBox(html + `<p class="racenote">This game ran out of time before it started.</p>${hopHomeBtn}`); return;
  }
  if(r.status === 'waiting' && H.invite){ // the next game with the same friend: they join from their end screen
    html += `<p class="racenote">${H.invite} can join from their screen. No code needed.</p>
      <p class="muted racewait">Waiting for ${H.invite} to join…</p>
      <p class="racehow">Not there anymore? Send them this code: <b class="racecodesmall">${esc(H.code)}</b></p>`;
  } else if(r.status === 'waiting'){
    html += `<p>Send your friend this code. They tap <b>👫 Friends</b> at the bottom of the screen and type it in.</p>
      <p class="racecode" aria-label="Game code ${[...H.code].join(' ')}">${esc(H.code)}</p>
      <div class="rowbtns center"><button data-hop="share">📤 Send the link</button></div>
      <p class="muted racewait">Waiting for your friend to join…</p>`;
  } else {
    const st = s => raceAway(r, s) ? 'is away' : r.ready && r.ready[s] ? 'is ready ✓' : 'is getting the map…';
    html += `<div class="racevs"><span class="rv"><span class="ra">${av('a')}</span>${me === 'a' ? 'You' : 'Friend'}<small>${st('a')}</small></span><span class="rvs">vs</span><span class="rv"><span class="ra">${av('b')}</span>${me === 'b' ? 'You' : 'Friend'}<small>${st('b')}</small></span></div>`;
    const glow = r.glow || {};
    if(me === 'a'){
      html += `<p class="sect">Helper glow (for a younger player): the countries next to you light up</p>` + ['a', 'b'].map(s => `<div class="racehead"><span>${av(s)} ${s === me ? 'You' : 'Your friend'}</span><div class="chips pick" role="group" aria-label="Helper glow for ${s === me ? 'you' : 'your friend'}">${[false, true].map(on => `<button data-glow="${s}" data-on="${on}" aria-pressed="${!!glow[s] === on}">${on ? 'On' : 'Off'}</button>`).join('')}</div></div>`).join('');
      const canGo = r.ready && r.ready.a && r.ready.b && !raceAway(r, 'b');
      html += `<div class="rowbtns center"><button class="primary" data-hop="start"${canGo ? '' : ' disabled'}>Start!</button></div>${canGo ? '' : `<p class="muted racewait">${raceAway(r, 'b') ? `Waiting for ${av('b')} to come back…` : 'Getting both maps ready…'}</p>`}`;
    } else {
      const given = ['a', 'b'].filter(s => glow[s]).map(s => `${s === me ? 'Your' : `${av(s)}'s`} map has the helper glow.`).join(' ');
      html += `${given ? `<p>${given}</p>` : ''}<p class="muted racewait">${raceAway(r, 'a') ? `${av('a')} is away…` : `Waiting for ${av('a')} to start…`}</p>`;
    }
  }
  html += `${hopHow}${r.mix ? hopIsWorld(r) ? hopHowWorldMix : hopHowMix : ''}${hopIsWorld(r) ? hopHowWorld : ''}<div class="rowbtns center"><button class="danger" data-hop="cancel">Cancel game</button></div>`;
  raceBox(html);
}
async function hopShare(){
  const code = HOP && HOP.code; if(!code) return;
  const url = hopLink(code), text = `Let's play Border Hop in World Geography Quiz! The code is ${code}.`;
  if(navigator.share){ try{ await navigator.share({title: 'Border Hop with me!', text, url}); return; }catch(e){ if(e && e.name === 'AbortError') return; } }
  try{ await navigator.clipboard.writeText(url); toast('Link copied. Send it to your friend!'); }catch(e){ toast(`Tell your friend the code: ${code}`); }
}

/* ---- a trip: from the start, one neighbor at a time, to the goal ---- */
function hopStartView(){
  const H = HOP, r = H.rec;
  H.view = 'play'; H.round = -1;
  $('raceBox').hidden = true; $('mapSheet').hidden = false; $('play').hidden = false;
  raceHideBar(); $('findQ').hidden = false; $('clock').hidden = false;
  hopShowMap(hopIsWorld(r) ? H.where[r.trips[0].s] : TOPIC[r.topic].map);
  showWholeMap(true);
}
// Draws one continent's map, with its boat hops (and on a World Trip, the gateway signs to other continents)
function hopShowMap(map){
  const H = HOP;
  T = TOPIC[HOP_WORLD_MAPS[map] || HOP.rec.topic]; M = MAPDATA[map]; drawMap(); H.map = map; H.paintSig = ''; current = null;
  hopDrawBoats(); hopDrawGates();
  $('legend').innerHTML = pics(`<span class="coopkey"><i></i>Your trail</span><span class="coopkey"><i class="hopgoalkey"></i>Where you're going</span>${hopBoatLines(map).length ? '<span class="coopkey"><b class="hopseakey" aria-hidden="true">🚢</b>Boat hop</span>' : ''}${H.where ? '<span class="coopkey"><b aria-hidden="true">🌍</b>Way to another continent</span>' : ''}${H.rec.trips.some(t => t.nc) ? '<span class="coopkey"><i class="hopclosedkey"></i>Closed</span>' : ''}`);
  $('chipText').innerHTML = pics(`Border Hop<small>${esc(hopIsWorld(H.rec) ? `World Trip · ${HOP_CONTINENT[map]}` : T.name)}</small>`);
}
// World Trip: the map follows the player: the continent of the country they're in (or the trip's start)
function hopSyncMap(){
  const H = HOP; if(!H.where || H.view !== 'play') return;
  const trip = H.rec.trips[H.round], at = H.path.length ? H.path[H.path.length - 1] : trip && trip.s, map = at && H.where[at];
  if(map && map !== H.map){ hopShowMap(map); cancelAnimationFrame(anim); anim = 0; setVB({x: 0, y: 0, w: VW}); showWholeMap(); if(trip) hopDrawStop(trip); }
}
// the gateways out of this map: a sign on each gateway country naming where it goes, and where I am, buttons to cross
const hopGatesOut = n => Object.entries(HOP.graph[n] || {}).filter(([y, how]) => how.startsWith('gate') && HOP.where[y] !== HOP.where[n]).map(([y, how]) => ({y, how, map: HOP.where[y]}));
function hopDrawGates(){
  const old = svg.querySelector('#hopGates'); if(old) old.remove();
  if(!HOP.where) return;
  const g = document.createElementNS(SVGNS, 'g'); g.id = 'hopGates'; g.setAttribute('aria-hidden', 'true');
  for(const it of M.items){
    const to = [...new Set(hopGatesOut(it.n).map(x => HOP_CONTINENT[x.map]))]; if(!to.length || !it.c) continue;
    // a tiny country's sign goes beside its tap circle, not over it, so the circle (and where you are) can still be seen
    // (on its left near the map's right edge: Trinidad and Tobago)
    const left = it.dot && it.dot[0] > VW * 0.85, [x, y] = it.dot ? [it.dot[0] + VW * 0.022 * (left ? -1 : 1), it.dot[1]] : it.c;
    const t = document.createElementNS(SVGNS, 'text'); t.setAttribute('class', 'hopgate' + (it.dot ? left ? ' side left' : ' side' : '')); t.setAttribute('x', x); t.setAttribute('y', y);
    t.setAttribute('font-size', VW * 0.018); t.textContent = 'to ' + to.join(' · '); g.appendChild(t);
  }
  svg.appendChild(g);
}
// The boat hops, drawn on the map as dashed lines across the sea with a 🚢, so players can see which countries a boat
// joins. Each line runs between the two coasts' nearest points (worked out once for each map), on each country's big
// pieces of land only (so Norway's boat to Iceland leaves from Norway, not from its far-off Arctic islands). A short
// crossing (the English Channel) is drawn a little longer, into both countries, so it can be seen.
const HOP_BOATS = {};
const HOP_BOAT_MIN = 0.06; // the shortest line, as a share of the map's width
function hopBigLand(n){
  const it = ITEM[n]; if(it.dot) return [it.dot];
  const rings = it.d.split(/(?=M)/).map(r => { const p = r.match(/-?\d+(\.\d+)?/g), out = []; if(p) for(let k = 0; k + 1 < p.length; k += 2) out.push([+p[k], +p[k + 1]]); return out; }).filter(r => r.length > 2);
  const area = r => Math.abs(r.reduce((s, [x, y], k) => { const [u, v] = r[(k + 1) % r.length]; return s + x * v - u * y; }, 0)) / 2;
  const big = Math.max(...rings.map(area));
  return rings.filter(r => area(r) >= big * 0.25).flat();
}
function hopBoatLines(map){
  if(HOP_BOATS[map]) return HOP_BOATS[map];
  return HOP_BOATS[map] = ((BORDERS[map] && BORDERS[map].sea) || []).filter(([x, y]) => ITEM[x] && ITEM[y]).map(([x, y]) => {
    let best = [Infinity];
    const b = hopBigLand(y);
    for(const p of hopBigLand(x)) for(const q of b){ const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if(d < best[0]) best = [d, p, q]; }
    let [, p, q] = best; const len = Math.sqrt(best[0]), min = VW * HOP_BOAT_MIN;
    if(len < min){ // stretch it the same amount at both ends
      const ux = len ? (q[0] - p[0]) / len : 1, uy = len ? (q[1] - p[1]) / len : 0, e = (min - len) / 2;
      p = [p[0] - ux * e, p[1] - uy * e]; q = [q[0] + ux * e, q[1] + uy * e];
    }
    return {x, y, p, q};
  });
}
function hopDrawBoats(){
  const old = svg.querySelector('#hopBoats'); if(old) old.remove();
  const g = document.createElementNS(SVGNS, 'g'); g.id = 'hopBoats'; g.setAttribute('aria-hidden', 'true');
  const size = VW * 0.045;
  for(const {x, y, p, q} of hopBoatLines(HOP.map)){
    const l = document.createElementNS(SVGNS, 'line'); l.setAttribute('class', 'hopsea'); l.dataset.route = x + '|' + y;
    [['x1', p[0]], ['y1', p[1]], ['x2', q[0]], ['y2', q[1]]].forEach(([k, v]) => l.setAttribute(k, v)); g.appendChild(l);
    const b = document.createElementNS(SVGNS, 'g'); b.setAttribute('class', 'hopboat'); b.innerHTML = DRAWN['🚢']; // our own drawing, on the middle of the line
    [['x', (p[0] + q[0] - size) / 2], ['y', (p[1] + q[1] - size) / 2], ['width', size], ['height', size]].forEach(([k, v]) => b.firstChild.setAttribute(k, v)); g.appendChild(b);
  }
  svg.appendChild(g);
}
const hopRaiseBoats = () => ['#hopStop', '#hopBoats', '#hopGates'].forEach(id => { const g = svg.querySelector(id); if(g) svg.appendChild(g); }); // over the countries (they don't catch taps)
function hopSet(id, html){ const d = HOP.drawn || (HOP.drawn = {}); if(d[id] !== html){ d[id] = html; $(id).innerHTML = pics(html); } } // only what changed, ten times a second
const hopHere = () => HOP.path[HOP.path.length - 1];
const hopNext = (from, to) => (HOP.graph[from] || {})[to]; // 'land', 'sea', or nothing
// my trail green, where I am outlined, the goal purple; with the helper glow, the countries next to me light up
// With the helper glow (or after 💡 Where?), a landmark trip shows its start and goal, and a landmark stop its country
const hopHelped = () => !!(HOP.hint || (HOP.rec.glow && HOP.rec.glow[HOP.seat]));
function hopPaint(){
  const H = HOP, trip = H.rec.trips[H.round]; if(!trip) return;
  hopSyncMap();
  const here = hopHere(), on = new Set(H.path), helped = hopHelped(), glow = here && H.rec.glow && H.rec.glow[H.seat] && !H.done ? H.graph[here] || {} : {};
  const goal = !trip.gl || helped, stop = trip.vk === 'landmark' && helped ? new Set(trip.vc) : new Set(), shut = new Set(trip.nc || []);
  const cls = n => shut.has(n) ? 'hopclosed' : n === trip.g && !on.has(n) && goal ? 'hopgoal' + (glow[n] ? ' hophint' : '') : n === here ? 'ok hophere' : on.has(n) ? 'ok'
    : !here && n === trip.s && helped ? 'hophint' : stop.has(n) ? 'hopvia' + (glow[n] ? ' hophint' : '') : glow[n] ? 'hophint' : '';
  const sig = NAMES.map(cls).join(',');
  if(sig === H.paintSig) return; H.paintSig = sig;
  NAMES.forEach(n => setPlaceClass(n, cls(n)));
  if(here) toFront(here); // the outline of where I am shows over its neighbors
  hopRaiseBoats();
}
// A mountain range or desert to go through (or a closed one) is drawn over the countries, striped, for the whole trip
function hopDrawStop(trip){
  const old = svg.querySelector('#hopStop'); if(old) old.remove();
  const geo = MAPDATA[HOP.map + '-geo'], it = geo && (trip.vk === 'feature' ? geo.by[trip.via] : trip.no ? geo.by[trip.no] : null); if(!it) return;
  const p = document.createElementNS(SVGNS, 'path'); p.id = 'hopStop'; p.setAttribute('d', it.d); p.setAttribute('aria-hidden', 'true');
  p.setAttribute('class', 'hopfeature ' + (it.kind === 'desert' ? 'desert' : 'mtn') + (trip.no ? ' closed' : '')); svg.appendChild(p);
}
// "the Alps", "the Eiffel Tower", but "Stonehenge" and "Mount Fuji"
function hopThe(trip, n){
  const kind = trip.vk === 'feature' ? '-geo' : '-landmarks', maps = HOP.where ? Object.keys(HOP_WORLD_MAPS) : [HOP.map];
  const it = maps.map(m => MAPDATA[m + kind] && MAPDATA[m + kind].by[n]).find(Boolean);
  return /^Mount |^Patagonia$/.test(n) || (it && it.noThe) ? n : 'the ' + n;
}
function hopEnterRound(i){
  const H = HOP, r = H.rec, R = raceRoundList(r)[i], trip = r.trips[i];
  // a landmark trip starts with no trail: first the player taps the country the landmark is in
  Object.assign(H, {round: i, shown: false, shownAt: 0, revealed: false, lockUntil: 0, path: trip.sl ? [] : [trip.s], startTries: 0, hint: false, done: false, sent: !!R[H.seat], paintSig: ''});
  if(R[H.seat]){ H.path = R[H.seat].path.slice(); H.done = R[H.seat].done; H.hint = !!R[H.seat].hint; }
  hopSyncMap();
  H.drawn = {}; current = null; cancelAnimationFrame(anim); anim = 0; $('mapSheet').classList.remove('racelocked'); setVB({x: 0, y: 0, w: VW}); // every trip starts from the whole map
  hopDrawStop(trip); hopPaint(); feedback('');
}
// the trip, at the top: two countries with their flags, or two landmarks with their drawings; and a stop, ticked once visited
function hopRouteHtml(trip, path){
  const end = (n, lm) => lm ? `${picImg(lm, 'hoplm', '')}${esc(lm)}` : `${flagImg(n, 'tiny')}${esc(n)}`;
  let html = `<span class="hoproute">${end(trip.s, trip.sl)} <i aria-label="to">→</i> ${end(trip.g, trip.gl)}</span>`;
  if(trip.via){
    const ok = path && hopViaOk(trip, path);
    html += `<span class="hopstop${ok ? ' ok' : ''}">🎒 ${trip.vk === 'landmark' ? `${picImg(trip.via, 'hoplm', '')}Visit` : 'Cross'} ${esc(hopThe(trip, trip.via))} on the way ${ok ? '✅' : '☐'}</span>`;
  }
  if(trip.no) html += `<span class="hopstop hopno">🚧 ${esc(hopCap(hopThe({vk: 'feature'}, trip.no)))} ${hopIsAre(trip.no)} closed! Go around ${hopIsAre(trip.no) === 'are' ? 'them' : 'it'}.</span>`;
  return html;
}
const hopCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const hopIsAre = n => /s$/.test(n) ? 'are' : 'is'; // "the Alps are", "the Sahara is"
const hopHopsText = k => `${k} ${k === 1 ? 'hop' : 'hops'}`;
function hopTick(){
  const H = HOP, r = H && H.rec; if(!r || !H.backend) return;
  const now = H.now(), me = H.seat, them = raceOther(me), av = hopAvOf;
  if(raceNotStarted(r)){ // the lobby: keep "is away" and the time limit up to date
    const sig = JSON.stringify([r.presence, r.ready, r.status, r.glow, r.expires < now]);
    if(sig !== H.lobbySig){ H.lobbySig = sig; hopLobby(); }
    return;
  }
  if(r.status !== 'playing' || H.view !== 'play') return;
  const list = raceRoundList(r), i = list.length - 1, R = list[i], n = r.trips.length, trip = r.trips[i];
  if(i < 0 || !trip) return;
  if(i !== H.round) hopEnterRound(i);
  const {total} = hopScore(r);
  hopSet('tally', `<span class="racescore">${av(me)} You ⭐ <b>${total[me]}</b></span> <span class="racescore">${av(them)} ⭐ <b>${total[them]}</b></span>`);
  const theirs = R[them];
  const status = raceAway(r, them) ? `${av(them)} is away` : theirs ? (theirs.done ? `${av(them)} got there! ✅` : `${av(them)} stopped`) : `${av(them)} is on the way…`;
  if(now < R.at){ // 3, 2, 1
    $('selLabel').textContent = `Trip ${i + 1} of ${n}: get ready!`;
    hopSet('findQ', `<span class="racecount" aria-live="off">${Math.ceil((R.at - now) / 1000)}</span>`);
    hopSet('sub', raceAway(r, them) ? status : `${av(them)} is ready`);
    $('clock').textContent = fmtTime(hopRoundMs(r)); $('clock').classList.remove('low');
    return;
  }
  if(!R.end){
    if(!H.shown){ H.shown = true; H.shownAt = performance.now(); requestAnimationFrame(() => { if(HOP === H && H.round === i) H.shownAt = performance.now(); }); }
    const left = Math.max(0, hopDeadline(r, i) - now);
    if(H.lockUntil && performance.now() >= H.lockUntil){ H.lockUntil = 0; $('mapSheet').classList.remove('racelocked'); }
    $('clock').textContent = fmtTime(Math.ceil(left / 1000) * 1000); $('clock').classList.toggle('low', left <= 10000);
    const hops = Math.max(0, H.path.length - 1);
    const where = trip.gl && !hopHelped() ? '<button data-hop="hint">💡 Where?</button>' : '';
    const gates = H.where && H.path.length ? hopGatesOut(hopHere()).map(x => `<button class="hopgatebtn" data-hop-gate="${esc(x.y)}">${x.how === 'gate-sea' ? '🚢' : '🌍'} ${esc(x.y)} <small>${esc(HOP_CONTINENT[x.map])}</small></button>`).join('') : '';
    const tools = H.done || left <= 0 ? '' : `<span class="hoptools"><button data-hop="undo"${hops ? '' : ' disabled'}>↩ Undo</button>${where}</span>${gates ? `<span class="hopgates">Cross to another continent: ${gates}</span>` : ''}`;
    hopSet('findQ', hopRouteHtml(trip, H.path) + tools);
    hopSet('selLabel', H.done ? `You got there in ${hopHopsText(hops)}!` : left <= 0 ? "Time's up!" : !H.path.length ? `Trip ${i + 1} of ${n} · First, tap the country ${esc(hopThe({vk: 'landmark'}, trip.sl))} is in`
      : theirs && theirs.done ? `Hurry! ${av(them)} got there! · Can you do it in ${trip.best}?`
      : `Trip ${i + 1} of ${n} · ${hops ? `${hopHopsText(hops)} so far · ` : ''}Can you do it in ${trip.best}?`);
    hopSet('sub', status);
    hopPaint();
    // out of time before getting there: the trail so far is saved, so the trip can end
    if(!H.sent && now >= hopDeadline(r, i)){ H.sent = true; hopSend(i, H.path.length ? H.path.slice() : [trip.s], 0); }
    if(hopRoundOver(r, i, now) && performance.now() > H.busyUntil){ H.busyUntil = performance.now() + 600; H.backend.transact(H.code, x => hopWithEnd(x, i, H.now())); }
    return;
  }
  if(!H.revealed) hopReveal(i);
  $('clock').textContent = fmtTime(0); $('clock').classList.remove('low');
  // after the reveal, on to the next trip, waiting a little for a player who's away
  const more = i + 1 < n, wait = more && raceAway(r, them);
  if(now >= R.end + hopTime('reveal')){
    if(wait && now < R.end + hopTime('reveal') + hopTime('away')){ hopSet('sub', `Waiting for ${av(them)}…`); return; }
    if(performance.now() > H.busyUntil){ H.busyUntil = performance.now() + 600; H.backend.transact(H.code, x => hopWithNext(x, i, H.now())); }
  }
}
function hopTap(n){
  const H = HOP, r = H && H.rec; if(!r || r.status !== 'playing' || H.view !== 'play') return;
  const i = H.round, R = raceRoundList(r)[i], trip = r.trips[i]; if(!R || !trip) return;
  if(R.end || H.done || H.sent) return;
  if(!H.shown && H.now() >= R.at) hopTick(); // the trip is due but the next tick hasn't drawn it yet: draw it now
  if(!H.shown){ feedback('Wait for the start…'); return; }
  if(H.now() >= hopDeadline(r, i)){ feedback("Time's up!", 'bad'); return; }
  const at = performance.now();
  if(at < H.lockUntil){ feedback('Wait a moment, then tap again…', 'bad'); return; }
  if(!H.path.length){ // a landmark trip: first, the country the start landmark is in (3 tries, then it's shown)
    const lm = esc(hopThe({vk: 'landmark'}, trip.sl));
    if(n === trip.s){ H.path = [n]; sound('right'); feedback(`Yes! ${hopCap(lm)} is in <b>${esc(n)}</b>. Now hop to ${esc(hopThe({vk: 'landmark'}, trip.gl))}!`, 'ok'); hopTick(); return; }
    sound('wrong'); flashWrong(n);
    if(++H.startTries >= 3){ H.path = [trip.s]; feedback(`${hopCap(lm)} is in <b>${esc(trip.s)}</b>. Start there, and hop to ${esc(hopThe({vk: 'landmark'}, trip.gl))}!`, 'bad'); hopTick(); return; }
    H.lockUntil = at + hopTime('lock'); $('mapSheet').classList.add('racelocked');
    feedback(`That's ${esc(n)}. ${hopCap(lm)} isn't there. Try again!`, 'bad'); return;
  }
  const here = hopHere();
  if(n === here){ feedback(`You're in <b>${esc(n)}</b>. Tap a country that touches it.`); return; }
  const k = H.path.indexOf(n), finish = n === trip.g && hopNext(here, n) && hopTrailOk(trip, [...H.path, n]);
  if(k >= 0 && !finish){ // a country already on the trail: go back to it (but the goal, once the stop is done, finishes the trip)
    H.path = H.path.slice(0, k + 1); sound('tap');
    feedback(`Back to <b>${esc(n)}</b>.`); hopTick(); return;
  }
  if(trip.nc && trip.nc.includes(n)){ // closed: no hopping in
    sound('wrong'); flashWrong(n);
    H.lockUntil = at + hopTime('lock'); $('mapSheet').classList.add('racelocked');
    feedback(`🚧 ${esc(n)} is closed, because ${esc(hopThe({vk: 'feature'}, trip.no))} ${hopIsAre(trip.no)}. Find a way around!`, 'bad');
    return;
  }
  const how = hopNext(here, n);
  if(!how){
    sound('wrong'); flashWrong(n);
    H.lockUntil = at + hopTime('lock'); $('mapSheet').classList.add('racelocked');
    // say where the player is (a tiny country can be hard to see), and if the country touches one further back on the
    // trail, how to get there
    const back = H.path.slice(0, -1).reverse().find(x => hopNext(x, n));
    feedback(`${esc(n)} doesn't touch ${esc(here)}, where you are now. ${back ? `Tap <b>${esc(back)}</b> to go back there first, then hop to ${esc(n)}!` : `Look for a country next to ${esc(here)}!`}`, 'bad');
    return;
  }
  if(H.path.length >= hopTime('longest')){ feedback("That's a very long trip! Tap ↩ Undo, or tap a country on your trail to go back.", 'bad'); return; }
  H.path.push(n);
  const hops = H.path.length - 1, cross = how.startsWith('gate') && H.where && H.where[n] !== H.where[here];
  const boat = cross ? `${how === 'gate-sea' ? '🚢' : '🌍'} Crossing to ${HOP_CONTINENT[H.where[n]]}! ` : how === 'sea' || how === 'gate-sea' ? '🚢 Boat hop! ' : '';
  if(n === trip.g && hopTrailOk(trip, H.path)){
    H.done = true; sound('right');
    const stars = hopStars(trip, {done: true, path: H.path, hint: H.hint});
    feedback(`${boat}You made it to <b>${esc(n)}</b>${trip.gl ? `, where ${esc(hopThe({vk: 'landmark'}, trip.gl))} is,` : ''} in ${hopHopsText(hops)}! ${hopStarText(stars)}`, 'ok');
    hopSend(i, H.path.slice(), at - H.shownAt); hopTick(); return;
  }
  sound('right');
  const stopNow = trip.vc && trip.vc.includes(n) && n !== trip.g && H.path.filter(x => trip.vc.includes(x)).length === 1;
  feedback(n === trip.g ? `${boat}You're in <b>${esc(n)}</b>, but don't forget ${esc(hopThe(trip, trip.via))}! 🎒`
    : stopNow ? `${boat}Hop to <b>${esc(n)}</b>! You ${trip.vk === 'landmark' ? 'visited' : 'crossed'} ${esc(hopThe(trip, trip.via))}! ✅` : `${boat}Hop to <b>${esc(n)}</b>! ${hopHopsText(hops)}.`, n === trip.g ? 'bad' : 'ok');
  hopTick();
}
function hopUndo(){
  const H = HOP; if(!H || H.view !== 'play' || H.done || H.sent || H.path.length < 2) return;
  H.path.pop(); feedback(`Back to <b>${esc(hopHere())}</b>.`); hopTick();
}
// 💡 Where? on a landmark trip: shows the start (if it hasn't been found) and the goal; that trip earns 2 stars at most
function hopHint(){
  const H = HOP; if(!H || H.view !== 'play' || H.done || H.sent || H.hint) return;
  const trip = H.rec.trips[H.round]; if(!trip || !trip.gl) return;
  H.hint = true; H.paintSig = '';
  feedback(`${hopCap(esc(hopThe({vk: 'landmark'}, trip.gl)))} is in <b>${esc(trip.g)}</b> (purple)${H.path.length || !trip.sl ? '' : `, and ${esc(hopThe({vk: 'landmark'}, trip.sl))} is in <b>${esc(trip.s)}</b>`}. This trip can earn ⭐⭐ now.`);
  hopTick();
}
// Saves this player's trail for trip i, trying again if the connection drops a save, until the trip is over
async function hopSend(i, path, ms){
  const H = HOP, b = H.backend; H.sent = true;
  for(let k = 0; k < 5 && HOP === H; k++){
    if(await b.transact(H.code, r => hopWithResult(r, H.uid, i, path, ms, H.now(), H.hint))) return;
    const R = H.rec && raceRoundList(H.rec)[i]; if(!R || R.end || R[H.seat]) return;
    await new Promise(done => setTimeout(done, 400));
  }
}
// After each trip: the shortest way in blue (my own trail stays green), and how each player did
function hopReveal(i){
  const H = HOP, r = H.rec, me = H.seat, them = raceOther(me), R = raceRoundList(r)[i], trip = r.trips[i], av = hopAvOf;
  H.revealed = true; H.lockUntil = 0; $('mapSheet').classList.remove('racelocked');
  const mine = R[me], my = mine ? mine.path : H.path, best = hopShortestTrip(H.graph, trip);
  const on = new Set(my), way = new Set(best);
  NAMES.forEach(n => setPlaceClass(n, on.has(n) && (mine && mine.done) ? 'ok' : way.has(n) ? 'mate' : on.has(n) ? 'ok' : ''));
  hopRaiseBoats();
  const line = (x, who) => x && x.done ? `${who}: ${hopHopsText(hopHops(x))} ${hopStarText(hopStars(trip, x))}${x.hint ? ' (💡 asked where, so ⭐⭐ at most)' : ''}` : `${who}: didn't get there`;
  const short = mine && mine.done && hopHops(mine) <= trip.best;
  const blue = short && best.every(n => on.has(n)) ? '' : ` (in blue)`;
  const lms = trip.sl ? `${hopCap(esc(hopThe({vk: 'landmark'}, trip.sl)))} is in ${esc(trip.s)}, and ${esc(hopThe({vk: 'landmark'}, trip.gl))} is in ${esc(trip.g)}. `
    : trip.gl ? `${hopCap(esc(hopThe({vk: 'landmark'}, trip.gl)))} is in ${esc(trip.g)}. ` : '';
  feedback(`${short ? 'You found the shortest way! 🎉 ' : ''}${lms}A shortest way${blue}: ${best.map(esc).join(' → ')}, ${hopHopsText(trip.best)}. ${line(mine, 'You')} · ${line(R[them], av(them))}.`, mine && mine.done ? 'ok' : 'bad');
  hopSet('findQ', hopRouteHtml(trip, my));
  $('selLabel').textContent = i + 1 < r.trips.length ? 'The shortest way' : 'That was the last trip!';
  if(short) sound('done');
}

/* ---- the end: the stars, each trip, Play again and Another map ---- */
function hopEndView(){
  const H = HOP, r = H.rec, me = H.seat, them = raceOther(me), av = hopAvOf, {total, time, list, winner, onTime} = hopScore(r);
  const first = H.view !== 'end'; H.view = 'end';
  raceRestoreBar(); $('mapSheet').classList.remove('racelocked');
  $('mapSheet').hidden = true; $('play').hidden = true; $('raceBox').hidden = false; $('clock').hidden = true;
  $('sub').textContent = ''; $('tally').textContent = ''; $('legend').innerHTML = '';
  const my = total[me], their = total[them];
  const head = r.left ? (r.left === me ? 'You left the game' : `${av(them)} had to go`)
    : winner === me ? (onTime ? `You won! Same stars, and you were faster.` : `You won, ${my} ⭐ to ${their} ⭐!`)
    : winner === them ? (onTime ? `${av(them)} won! Same stars, and ${av(them)} was faster.` : `${av(them)} won, ${their} ⭐ to ${my} ⭐!`)
    : `It's a tie, ${my} ⭐ each!`;
  const sub = r.left ? `The stars were ${my} to ${their}.` : winner === me ? 'Great hopping!' : winner === them ? 'Great hopping! Every star counts.' : 'Neck and neck!';
  const shortest = list.filter(x => x.stars[me] === 3).length;
  // 💡 by the stars: that player asked Where? on that trip, so it could earn ⭐⭐ at most (a note under the table says so)
  const cell = (x, s) => x.R[s] && x.R[s].done ? `${hopHopsText(hopHops(x.R[s]))}<br>${x.R[s].hint ? '<span class="hophintmark" title="Asked where: ⭐⭐ at most">💡</span>' : ''}${hopStarText(x.stars[s])}` : '—';
  const hinted = list.some(x => ['a', 'b'].some(s => x.R[s] && x.R[s].done && x.R[s].hint));
  const theirNext = r.rematch && r.rematch !== H.madeRematch;
  if(theirNext && (!H.next || H.next.code !== r.rematch)){
    H.next = {code: r.rematch, topic: null};
    H.backend.read(r.rematch).then(x => { if(HOP === H && H.next.code === r.rematch){ H.next.topic = x && x.topic; if(H.view === 'end') hopEndView(); } }).catch(() => {});
  }
  const nextName = theirNext && H.next && hopTopic(H.next.topic) ? hopTopic(H.next.topic).name.replace(/^Countries of /, '') : '';
  raceBox(`<h2>${esc(head)}</h2><p>${esc(sub)}</p>
    ${list.length ? `<p class="racenote">You found the shortest way ${shortest === 1 ? 'once' : `${shortest} times`}!${onTime ? ` Your time: ${raceSecs(time[me])}. ${av(them)}: ${raceSecs(time[them])}.` : ''}</p>` : ''}
    ${list.length ? `<table class="racelist hoplist"><thead><tr><th scope="col">Trip</th><th scope="col">Shortest</th><th scope="col">${av(me)} You</th><th scope="col">${av(them)}</th></tr></thead><tbody>${list.map(x => `<tr><td>${esc(x.trip.sl || x.trip.s)} → ${esc(x.trip.gl || x.trip.g)}${x.trip.via ? `<br><small>🎒 ${esc(x.trip.via)}</small>` : ''}${x.trip.no ? `<br><small>🚧 ${esc(x.trip.no)} closed</small>` : ''}</td><td>${hopHopsText(x.trip.best)}</td><td>${cell(x, me)}</td><td>${cell(x, them)}</td></tr>`).join('')}</tbody></table>${hinted ? '<p class="racenote hophintnote">💡 = asked Where? to find a landmark, so that trip could earn ⭐⭐ at most.</p>' : ''}` : ''}
    <div class="rowbtns center">
      ${r.left ? '' : theirNext ? `<button class="primary" data-hop="rematch">${nextName && H.next.topic !== r.topic ? `${av(them)} wants to hop across ${esc(nextName)}! Join` : `${av(them)} wants to play again! Join`}</button>`
        : `<button class="primary" data-hop="rematch">Play again</button><button data-hop="again">Another map</button>`}
      <button data-hop="home">Back home</button>
    </div>`);
  $('chipText').innerHTML = pics(`Border Hop<small>${esc(hopTopic(r.topic) ? hopTopic(r.topic).name : '')} · All done</small>`);
  if(first && !r.left && winner === me){ confetti(); sound('done'); }
}
// The next game with the same friend, no new code: the same map with new trips (Play again), or another map.
// The other player's end screen offers to join it; if both start one at once, both join the first.
async function hopRematch(tid){
  const H = HOP, r = H.rec, b = H.backend, topic = hopTopic(tid) ? tid : r.topic, invite = hopAvOf(raceOther(H.seat));
  if(r.rematch && r.rematch !== H.madeRematch){ const code = r.rematch; hopStop(true); hopJoin(code); return; }
  $('raceBox').querySelectorAll('[data-hop="rematch"], [data-hop="again"]').forEach(x => x.disabled = true);
  try{
    const trips = await hopPickTrips(topic, topic === r.topic ? r.trips.flatMap(x => [x.s, x.g]) : [], !!r.mix);
    const code = await b.create(() => hopNewRecord({uid: H.uid, avatar: raceMyAvatar(), topic, trips, mix: !!r.mix, now: H.now()}));
    H.madeRematch = code;
    if(await b.transact(H.code, x => raceWithRematch(x, code))){ hopStop(true); HOP.invite = invite; hopOpen(code, 'a'); return; }
    // the other player started one at the same moment: join theirs
    b.remove(code).catch(() => {}); const now = await b.read(H.code);
    if(now && now.rematch){ toast(`${invite} picked first.`); hopStop(true); hopJoin(now.rematch); }
  }catch(e){ toast("Couldn't connect. Check your internet connection."); if(HOP === H && H.view === 'end') hopEndView(); }
}
function hopAgainPanel(){
  const panel = openPanel({title: 'Another map', html: `<p class="muted">Pick the next map to hop across. Your friend gets a Join button. No new code needed.</p>${hopTopicButtons()}`});
  panel.addEventListener('click', e => { const b = e.target.closest('[data-hop-topic]'); if(b) popLayer(() => { if(HOP && HOP.view === 'end') hopRematch(b.dataset.hopTopic); }); });
}

$('raceBox').addEventListener('click', e => {
  const g = e.target.closest('[data-glow]');
  if(g && HOP && HOP.backend){ const H = HOP; H.backend.transact(H.code, r => hopWithGlow(r, H.uid, g.dataset.glow, g.dataset.on === 'true')); return; }
  const a = e.target.closest('[data-hop]'); if(!a) return;
  const what = a.dataset.hop;
  if(what === 'home' || what === 'cancel'){ popLayer(); return; } // leaving cancels a game that hasn't started (hopClose)
  if(!HOP || !HOP.backend) return;
  const H = HOP;
  if(what === 'share') hopShare();
  else if(what === 'retry'){ H.prepared = false; hopPrepare(); hopLobby(); }
  else if(what === 'start'){ a.disabled = true; H.backend.transact(H.code, r => hopWithStart(r, H.uid, H.now())); }
  else if(what === 'rematch') hopRematch();
  else if(what === 'again') hopAgainPanel();
});
$('findQ').addEventListener('click', e => {
  const gate = e.target.closest('[data-hop-gate]'); if(gate && HOP){ hopTap(gate.dataset.hopGate); return; }
  const a = e.target.closest('[data-hop]'); if(!a || !HOP) return; if(a.dataset.hop === 'undo') hopUndo(); else if(a.dataset.hop === 'hint') hopHint(); });

/* ---- ways in: Border Hop in Play with a friend (Friends in the bottom bar) (src/21-coop.js), a button on each map's screen, and join links ---- */
const hopModeButton = t => raceOnline() && HOP_TOPIC_RE.test(t.id) ? `<button class="modebig hopmode" data-hop-topic="${t.id}"><span class="mi">${ICON.hop}</span><span class="mn">Border Hop</span><span class="md">Race a friend on another device from one country to another, hopping across borders. Fewest hops wins!</span></button>` : '';
// every map to hop across, as buttons (data-hop-topic)
function hopTopicButtons(){
  const ts = REGIONS.flatMap(r => r.topics.filter(t => HOP_TOPIC_RE.test(t.id)).map(t => ({r, t})));
  return `<div class="chips pick">${ts.map(({r, t}) => `<button data-hop-topic="${t.id}">${esc(r.name)}</button>`).join('')}</div>
    <button class="passbtn racebtn hopworld" data-hop-topic="${HOP_WORLD}"><span class="pi" aria-hidden="true">${ICON.world}</span><span class="pt">World Trip</span><span class="pd">3 long trips from one continent to another, to a country or a landmark. Mix it up adds a stop on the way and a closed place.</span></button>`;
}
// which map to hop across, opened over Play with a friend: picking one closes both panels and makes the game
function openHopPanel(){
  const panel = openPanel({title: HOP_TITLE, html: `
    <p class="muted">Pick a map. You'll both get the same trips, from one country to another. You'll get a code to send your friend.</p>
    <label class="hopmix"><input type="checkbox" id="hopMix"${hopMixPref() ? ' checked' : ''}> <span><b>Mix it up</b>: trips from one landmark to another, stops at mountains, deserts and landmarks on the way, and closed places to go around</span></label>
    ${hopTopicButtons()}`});
  panel.querySelector('#hopMix').onchange = e => LS.set('hop-mix', e.target.checked ? 'yes' : 'no');
  panel.addEventListener('click', e => { const b = e.target.closest('[data-hop-topic]'); if(b) popLayer(() => popLayer(() => hopCreate(b.dataset.hopTopic))); });
}
$('regionBody').addEventListener('click', e => { const b = e.target.closest('[data-hop-topic]'); if(b) hopCreate(b.dataset.hopTopic); });
// ← in the middle of a game asks first: leaving ends it for both players
{
  const back = $('backHome').onclick;
  $('backHome').onclick = async () => {
    if(HOP && HOP.rec && HOP.rec.status === 'playing' && HOP.view === 'play' && !await confirmDialog({title: 'Leave the game?', text: 'The game ends for both of you.', ok: 'Leave', danger: true})) return;
    back();
  };
}
