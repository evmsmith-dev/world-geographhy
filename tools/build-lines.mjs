// Builds data/maps/world-lines.json: the equator, the tropics, the polar circles and the prime meridian, on the world map.
// node tools/build-lines.mjs data/maps
// It needs data/suitcase-map.json (next to that folder), to check that each line really crosses the places it says.
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
if(!out) throw new Error('Say where the maps are: node tools/build-lines.mjs data/maps');

// The world map (world.json) is a Patterson projection, 992 wide with the prime meridian in the middle.
const MID = [500, 286.75], SCALE = 992 / (2 * Math.PI), LEFT = 4, RIGHT = 996;
const yOf = lat => { const a = lat * Math.PI / 180, q = a * a; return MID[1] - SCALE * a * (1.0148 + q * q * (0.23185 + q * (-0.14499 + q * 0.02406))); };

const TILT = 23.436; // how far the Earth leans over, in degrees: it sets where the tropics and the polar circles are
// lbl: where its name goes, in longitude (for the prime meridian, in latitude), away from the other names. where: what the game says about it.
// through: the places named in where, as they're called in data/suitcase-map.json
const LINES = [
  {n: 'Equator', lat: 0, lbl: -128, where: 'Latitude 0°. It goes through Ecuador, Brazil, Kenya and Indonesia.', through: ['Ecuador', 'Brazil', 'Kenya', 'Indonesia']},
  {n: 'Tropic of Cancer', lat: TILT, lbl: -128, where: 'Latitude 23½° north. It goes through Mexico, Egypt, India and China.', through: ['Mexico', 'Egypt', 'India', 'China']},
  {n: 'Tropic of Capricorn', lat: -TILT, lbl: -128, where: 'Latitude 23½° south. It goes through Chile, Brazil, South Africa and Australia.', through: ['Chile', 'Brazil', 'South Africa', 'Australia']},
  {n: 'Arctic Circle', lat: 90 - TILT, lbl: -128, where: 'Latitude 66½° north. It goes through Alaska, Canada, Norway and Russia.', through: ['United States', 'Canada', 'Norway', 'Russia']},
  {n: 'Antarctic Circle', lat: TILT - 90, lbl: -128, where: 'Latitude 66½° south. It goes around Antarctica.', through: []},
  {n: 'Prime Meridian', lon: 0, lbl: -45, where: 'Longitude 0°. It goes from the North Pole to the South Pole, through the United Kingdom, France, Spain and Ghana.', through: ['United Kingdom', 'France', 'Spain', 'Ghana']},
];

const countries = JSON.parse(fs.readFileSync(path.join(out, '..', 'suitcase-map.json'), 'utf8')); // rings of longitude, latitude, … in tenths of a degree
const crosses = (rings, line) => rings.some(r => { const at = r.filter((_, i) => i % 2 === (line.lat === undefined ? 0 : 1)), v = 10 * (line.lat ?? line.lon); return Math.min(...at) < v && Math.max(...at) > v; });
const r1 = v => Math.round(v * 10) / 10;
const items = LINES.map(l => {
  const wrong = l.through.filter(c => !crosses(countries[c], l)); if(wrong.length) throw new Error(`${l.n} doesn't go through ${wrong.join(', ')}`);
  const flat = l.lat !== undefined, y = flat && r1(yOf(l.lat));
  const b = flat ? [LEFT, y, RIGHT, y] : [MID[0], r1(yOf(90)), MID[0], r1(yOf(-90))];
  const c = flat ? [r1(MID[0] + SCALE * l.lbl * Math.PI / 180), y] : [MID[0], r1(yOf(l.lbl))];
  return {n: l.n, kind: 'line', sub: 'line', d: `M${b[0]},${b[1]}L${b[2]},${b[3]}`, b, c, where: l.where};
});
fs.writeFileSync(path.join(out, 'world-lines.json'), JSON.stringify({base: 'world', items}));
console.log(items.map(i => `${i.n}: ${i.b}`).join('\n'));
