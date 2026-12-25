// Builds the two files behind the turning globe on the welcome screen (src/globe.js):
//   data/continents.json     each continent's outline, from Natural Earth's countries (public domain)
//   src/vendor/globe-geo.js  the few parts of d3-geo that draw a round world, as one file
// The game has no build step, so both are kept in the repo. See tools/README.md for how to run it.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const here = process.cwd(), need = createRequire(here + '/'), get = async n => import(pathToFileURL(need.resolve(n)).href);
const { geoArea, geoCentroid } = await get('d3-geo');
const { geoStitch } = await get('d3-geo-projection');
const { topology } = await get('topojson-server');
const { merge } = await get('topojson-client');
const { build } = await get('esbuild');

const KEY = {'Africa':'africa', 'Europe':'europe', 'Asia':'asia', 'North America':'namerica', 'South America':'samerica', 'Oceania':'oceania', 'Antarctica':'antarctica'};
const world = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const shapes = topology({c: world}, 1e5);
const out = Object.entries(KEY).map(([name, c]) => {
  const g = merge(shapes, shapes.objects.c.geometries.filter(x => x.properties.CONTINENT === name));
  return {c, g: geoStitch(g)};
});
// d3-geo wants each outline drawn clockwise; one drawn the other way would mean "everywhere except this land"
for(const o of out) o.g.coordinates = o.g.coordinates.map(p => geoArea({type: 'Polygon', coordinates: p}) > 2 * Math.PI ? p.map(r => r.slice().reverse()) : p);
// French Guiana is part of France, but on the globe it belongs in South America's color
const eu = out.find(o => o.c === 'europe').g, sa = out.find(o => o.c === 'samerica').g;
const inGuiana = p => { const [x, y] = geoCentroid({type: 'Polygon', coordinates: p}); return x < -40 && x > -60 && y > 0 && y < 8; };
sa.coordinates.push(...eu.coordinates.filter(inGuiana)); eu.coordinates = eu.coordinates.filter(p => !inGuiana(p));
const json = JSON.stringify(out, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
writeFileSync(new URL('../data/continents.json', import.meta.url), json + '\n');

const version = JSON.parse(readFileSync(need.resolve('d3-geo').replace(/src\/index\.js$|dist\/.*$/, 'package.json'), 'utf8')).version;
const js = await build({stdin: {contents: 'export { geoOrthographic, geoPath, geoGraticule, geoInterpolate, geoDistance } from "d3-geo";', resolveDir: here, loader: 'js'},
  bundle: true, format: 'esm', minify: true, legalComments: 'none', write: false});
writeFileSync(new URL('../src/vendor/globe-geo.js', import.meta.url),
  `// Parts of d3-geo ${version} (https://github.com/d3/d3-geo), Copyright 2010-2024 Mike Bostock, ISC License.\n// Made by tools/build-globe.mjs. Don't edit by hand.\n` + js.outputFiles[0].text);
console.log(`data/continents.json: ${Math.round(json.length / 1024)} KB, src/vendor/globe-geo.js: ${Math.round(js.outputFiles[0].text.length / 1024)} KB`);
