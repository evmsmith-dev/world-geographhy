// Turns the globe on the opening splash (index.html) around once. It draws the same picture as the icon
// (tools/build-icon.mjs), starts and ends exactly as the icon looks, and the pin hops while the world turns under it.
// Until this has loaded, or if it can't, the still icon shows instead.
import { geoOrthographic, geoPath, geoGraticule } from './vendor/globe-geo.js';

const TURN = 1500; // how long the turn takes, in milliseconds
const R = 196, X = 256 - R * .06, Y = 256 + R * .1, EDGE = R * .045; // the icon's measures, in its square of 512
const PIN = new Path2D('M0 0C-24-32-36-46-36-66a36 36 0 0 1 72 0C36-46 24-32 0 0z');
const grid = geoGraticule().step([30, 30])();

// small islands would only be specks: leave out every shape that's less than about 9 degrees across, like the icon does
const across = ring => { const lat = ring.map(p => p[1]), lon = ring.map(p => p[0]), top = Math.max(...lat), low = Math.min(...lat);
  return Math.sqrt((top - low) * (Math.max(...lon) - Math.min(...lon)) * Math.cos((top + low) / 2 * Math.PI / 180)); };
// every other point of an outline is enough at this size, and it turns more smoothly on a slow phone
const big = g => ({type: 'MultiPolygon', coordinates: g.coordinates.filter(c => across(c[0]) > 9).map(c => c.map(ring => ring.filter((p, i) => i % 2 === 0 || i === ring.length - 1)))});

async function turnSplash(){
  const splash = document.getElementById('splash'), icon = splash && splash.querySelector('.icon');
  if(!icon || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const land = (await (await fetch('data/continents.json')).json()).map(o => ({c: o.c === 'antarctica' ? 'land' : o.c, g: big(o.g)}));
  if(!splash.isConnected || splash.classList.contains('gone')) return;

  const css = getComputedStyle(document.documentElement), color = n => css.getPropertyValue('--' + n).trim(), ink = color('deepink'), sea = color('sea'), yellow = color('go');
  for(const o of land) o.fill = color(o.c);
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = cv.height = Math.round(220 * Math.min(2, devicePixelRatio || 1));
  const globe = geoOrthographic().translate([X, Y]).scale(R).clipAngle(90), path = geoPath(globe, c);
  const [pinX, pinY] = globe.rotate([-8, -14])([48, 24]), s = 1.9; // the pin's size in the icon

  function draw(turned){ // 0 is the start of the turn and 1 the end
    const k = cv.width / 512, up = Math.sin(Math.PI * turned) * 22;
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 512, 512); c.lineJoin = 'round';
    const disc = (r, fill) => { c.beginPath(); c.arc(X, Y, r, 0, 7); c.fillStyle = fill; c.fill(); };
    globe.rotate([-8 + 360 * turned, -14]);
    disc(R + EDGE * 1.5, ink); disc(R, sea);
    globe.precision(.8); // the grid's lines are bent to fit; the outlines have enough points without that
    c.beginPath(); path(grid); c.strokeStyle = '#ffffff66'; c.lineWidth = EDGE * .4; c.stroke();
    globe.precision(0); c.strokeStyle = ink; c.lineWidth = EDGE * .7;
    for(const o of land){ c.beginPath(); path(o.g); c.fillStyle = o.fill; c.fill(); c.stroke(); }
    c.beginPath(); c.ellipse(pinX, pinY, 9 * s, 4 * s, 0, 0, 7); c.fillStyle = ink + '59'; c.fill();
    c.translate(pinX, pinY - up); c.scale(s, s); c.lineWidth = 4.5;
    c.fillStyle = yellow; c.fill(PIN); c.stroke(PIN);
    c.beginPath(); c.arc(0, -66, 13, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke();
  }

  draw(0); icon.replaceChildren(cv);
  // when the phone is busy starting the game, the world waits a moment instead of jumping ahead
  let gone = 0, last = performance.now();
  await new Promise(done => requestAnimationFrame(function step(now){
    gone += Math.max(0, Math.min(70, now - last)); last = now;
    const t = Math.min(1, gone / TURN);
    draw(t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)); // starts and stops gently
    if(t < 1 && splash.isConnected) requestAnimationFrame(step); else done();
  }));
}
window.splashTurn = turnSplash().catch(() => {}); // 99-start.js keeps the splash until the turn is done
