// Builds data/suitcase-map.json: the whole world in one map, country by country, for Lost Suitcase (src/29-suitcase.js).
// Each country is a list of outlines, and each outline is longitude, latitude, longitude, latitude… in tenths of a degree.
// The shapes are Natural Earth's (from world-atlas), with fewer points. Two borders are drawn as in the rest of the game
// (see borders.mjs): Crimea is part of Ukraine, and Morocco stops at its recognised southern border.
// Usage: node tools/build-suitcase-map.mjs <folder with world-atlas, topojson-client, topojson-simplify and polygon-clipping installed> [data]
import fs from 'fs';
import path from 'path';
import {createRequire} from 'module';
const mods = process.argv[2], out = process.argv[3] || 'data';
const require = createRequire(path.resolve(mods, 'node_modules', 'x.js'));
const {feature} = require('topojson-client'), {presimplify, simplify} = require('topojson-simplify'), pc = require('polygon-clipping');

const world = simplify(presimplify(require('world-atlas/countries-50m.json')), .03);
const land = {};
for(const g of world.objects.countries.geometries){
  const shape = feature(world, g).geometry, n = g.properties.name === 'United States of America' ? 'United States' : g.properties.name;
  if(shape && n !== 'Antarctica') land[n] = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates;
}
const middle = ring => { const x = ring.map(p => p[0]), y = ring.map(p => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
// Crimea
const k = land.Russia.findIndex(([ring]) => { const [x, y] = middle(ring); return x > 33 && x < 36 && y > 44 && y < 46.5; });
if(k < 0) throw new Error('Crimea was not found in Russia: has the map changed?');
land.Ukraine = pc.union(land.Ukraine, [land.Russia.splice(k, 1)[0]]);
// Western Sahara
const south = [[[-20, 15], [-5, 15], [-5, 27 + 40 / 60], [-20, 27 + 40 / 60], [-20, 15]]], part = pc.intersection(land.Morocco, south);
land.Morocco = pc.difference(land.Morocco, south); land['W. Sahara'] = pc.union(land['W. Sahara'], part);

const lines = Object.entries(land).map(([n, polys]) => {
  const rings = polys.flat().map(r => r.map(p => p.map(v => Math.round(v * 10))).filter((p, i, a) => !i || p[0] !== a[i-1][0] || p[1] !== a[i-1][1])).filter(r => r.length > 3);
  return rings.length ? `${JSON.stringify(n)}:${JSON.stringify(rings.map(r => r.flat()))}` : null;
}).filter(Boolean);
fs.writeFileSync(path.join(out, 'suitcase-map.json'), `{\n${lines.join(',\n')}\n}\n`);
console.log(`${lines.length} countries and territories`);
