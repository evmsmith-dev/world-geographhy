// The turning globe on the welcome screen. A module, loaded only when that screen shows (showGlobe in 06-players.js),
// so it's not in index.html. The outlines are in data/continents.json, and the maths for drawing a round world is in
// vendor/globe-geo.js; both are made by tools/build-globe.mjs.
import { geoOrthographic, geoPath, geoGraticule, geoInterpolate, geoDistance } from './vendor/globe-geo.js';

const FROM = [-74, 41], TO = [31, 30]; // the plane flies from New York to Cairo
const route = geoInterpolate(FROM, TO), trail = {type: 'LineString', coordinates: Array.from({length: 18}, (_, i) => route(i * .05))};
const grid = geoGraticule().step([30, 30])();
const PLANE = new Path2D('M14 0C14-2 10-2.6 6-2.6L-1-12h-4l3 9.4h-6l-3-4h-3L-12 0l-2 6.6h3l3-4h6L-5 12h4L6 2.6C10 2.6 14 2 14 0z');
let continents = null, running = false, spin = -15;

function draw(cv){
  const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if(!W || !H) return;
  if(cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'), css = getComputedStyle(cv), color = n => css.getPropertyValue('--' + n).trim(), ink = color('deepink');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = 'round';
  const r = Math.min(W * .43, H * .45), x = W / 2, y = H / 2;
  const at = geoOrthographic().translate([x, y]).scale(r).rotate([-spin, -14]).clipAngle(90).precision(.6), path = geoPath(at, c);
  const disc = (radius, fill) => { c.beginPath(); c.arc(x, y, radius, 0, 7); c.fillStyle = fill; c.fill(); };
  const shape = (g, stroke, width) => { c.beginPath(); path(g); c.strokeStyle = stroke; c.lineWidth = width; };
  disc(r * 1.09, '#ffffff1c'); disc(r * 1.035, ink); disc(r, color('sea'));
  shape(grid, '#ffffff66', 1); c.stroke();
  for(const o of continents){ shape(o.g, ink, 1.3); c.fillStyle = color(o.c === 'antarctica' ? 'land' : o.c); c.fill(); c.stroke(); }
  // shade along the lower right edge, so it looks round
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x - r * .1, y - r * .1, r * .99, 0, 7, true); c.clip('evenodd'); disc(r, '#10183838'); c.restore();
  shape(trail, ink, 2.5); c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]);
  const here = route(.85);
  if(geoDistance(here, [spin, 14]) < 1.45){ // the plane, while it's on this side of the world
    const a = at(here), b = at(route(.89)), size = Math.max(.8, r / 115);
    c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); c.scale(size, size);
    c.fillStyle = '#fff'; c.strokeStyle = ink; c.lineWidth = 1.3; c.fill(PLANE); c.stroke(PLANE); c.restore();
  }
}

// Draws the globe, and turns it for as long as it's on the screen. With still = true it doesn't turn.
export async function turnGlobe(cv, still){
  continents = continents || await fetch('data/continents.json').then(r => { if(!r.ok) throw new Error('globe ' + r.status); return r.json(); });
  draw(cv);
  if(running) return;
  running = true;
  let last = performance.now(), size = '';
  requestAnimationFrame(function step(now){
    if(!cv.offsetParent){ running = false; return; } // another screen is showing
    const box = cv.clientWidth + 'x' + cv.clientHeight; // redrawn when the phone turns, even when it stands still
    if(document.getElementById('splash')) last = now; // it waits behind the opening splash, whose own globe is turning (splash.js)
    else if(still ? box !== size : now - last > 32){ if(!still) spin += Math.min(60, now - last) * -.006; last = now; size = box; draw(cv); }
    requestAnimationFrame(step);
  });
}
