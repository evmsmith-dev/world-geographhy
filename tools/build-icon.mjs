// Draws the game's icon, the globe from the welcome screen with a yellow pin in it, and makes every size of it in
// assets/icons/.
// Android also builds its opening splash from it, with the background color in manifest.webmanifest. See tools/README.md for how to run it.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const need = createRequire(process.cwd() + '/'), get = async n => import(pathToFileURL(need.resolve(n)).href);
const { geoOrthographic, geoPath, geoGraticule, geoArea } = await get('d3-geo');
const pw = await get('playwright'), chromium = pw.chromium || pw.default.chromium;
const game = new URL('../', import.meta.url), at = p => fileURLToPath(new URL(p, game));

const css = readFileSync(at('src/app.css'), 'utf8'), color = n => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]+)`))[1];
const INK = color('deepink'), PAGE = color('page');
const continents = JSON.parse(readFileSync(at('data/continents.json'), 'utf8'));

// src/splash.js draws this same picture, turning, on the opening splash: change them together.
// the globe and its pin, inside a 512 by 512 square; r is the globe's size
function art(r){
  const cx = 256 - r * .06, cy = 256 + r * .1;
  const p = geoOrthographic().translate([cx, cy]).scale(r).rotate([-8, -14]).clipAngle(90).precision(.4), path = geoPath(p).digits(1);
  const w = r * .045;
  // small islands would only be specks on an icon
  const land = continents.map(o => { const g = {type: 'MultiPolygon', coordinates: o.g.coordinates.filter(c => geoArea({type: 'Polygon', coordinates: c}) > .012)};
    return `<path d="${path(g) || ''}" fill="${color(o.c === 'antarctica' ? 'land' : o.c)}"/>`; }).join('');
  const [x, y] = p([48, 24]), s = r / 100;
  return `<circle cx="${cx}" cy="${cy}" r="${r + w * 1.5}" fill="${INK}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color('sea')}"/>
<path d="${path(geoGraticule().step([30, 30])())}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="${w * .4}"/>
<g stroke="${INK}" stroke-width="${w * .7}" stroke-linejoin="round">${land}</g>
<ellipse cx="${x}" cy="${y}" rx="${9 * s}" ry="${4 * s}" fill="${INK}" fill-opacity=".35"/>
<g transform="translate(${x} ${y}) scale(${s})" stroke="${INK}" stroke-width="${w / s}" stroke-linejoin="round"><path d="M0 0C-24-32-36-46-36-66a36 36 0 0 1 72 0C36-46 24-32 0 0z" fill="${color('go')}"/><circle cy="-66" r="13" fill="#fff"/></g>`;
}
const svg = (r, corner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n<rect width="512" height="512" rx="${corner}" fill="${PAGE}"/>\n${art(r).replace(/(\d+\.\d)\d+/g, '$1')}\n</svg>\n`;
const plain = svg(196, 112), square = svg(196, 0), safe = svg(162, 0); // safe: Android may cut the icon to a circle, so everything stays near the middle
writeFileSync(at('assets/icons/globe.svg'), plain);

const browser = await chromium.launch(), page = await browser.newPage();
async function shot(html, w, h, file, clear){
  await page.setViewportSize({width: w, height: h});
  await page.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh;background:${clear ? 'transparent' : PAGE}">${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path: at(file), omitBackground: !!clear});
}
const sized = (s, n) => s.replace('width="512" height="512"', `width="${n}" height="${n}" style="display:block"`);
for(const [s, n, file] of [[plain, 192, 'globe-192'], [plain, 512, 'globe-512'], [safe, 512, 'globe-maskable-512'], [square, 180, 'globe-apple-touch-icon'], [plain, 32, 'globe-favicon-32']])
  await shot(sized(s, n), n, n, `assets/icons/${file}.png`, s === plain);
await browser.close();
