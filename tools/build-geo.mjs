// Builds the "Land & Water" map files (data/maps/europe-geo.json, africa-geo.json, ...).
// Each file holds only mountain ranges, deserts, seas, lakes and rivers; the game draws the continent's countries underneath as a gray background.
// Data: Natural Earth (public domain), https://www.naturalearthdata.com
//   ne_10m_geography_marine_polys, ne_50m_lakes, ne_10m_geography_regions_polys, ne_50m_rivers_lake_centerlines (from github.com/nvkelso/natural-earth-vector)
// Usage: node tools/build-geo.mjs <folder with the Natural Earth .geojson files> <output folder>
// Needs: npm i d3-geo polygon-clipping
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const d3 = require('d3-geo'), pc = require('polygon-clipping');
const [NE, OUT] = [process.argv[2], process.argv[3] || '.'];
const load = f => JSON.parse(fs.readFileSync(path.join(NE, f + '.geojson'))).features;

import { PROJ, projectionFor } from './projections.mjs'; // each map's projection, shared with build-landmarks.mjs
// [name in the game, kind, source, names in the data]. Natural Earth splits some seas into smaller named parts
// (the Tyrrhenian and Ionian in the Mediterranean, the Gulf of Bothnia in the Baltic...), so those parts are joined back in. Seas sit under the land; lakes and mountains sit on top of it.
const FEATURES = {
  us: [['Rocky Mountains','range','mtn',['ROCKY MOUNTAINS']], ['Appalachian Mountains','range','mtn',['APPALACHIAN MTS.']], ['Cascade Range','range','mtn',['CASCADE RANGE']],
    ['Sierra Nevada','range','mtn',['SIERRA NEVADA']], ['Black Hills','range','mtn',['Black Hills']],
    ['Great Plains','plain','mtn',['GREAT PLAINS']], ['Central Lowlands','plain','mtn',['CENTRAL LOWLAND']], ['Coastal Plain','plain','mtn',['COASTAL PLAIN']],
    ['Colorado Plateau','plateau','mtn',['COLORADO PLATEAU']], ['Ozark Plateau','plateau','mtn',['Ozark Plateau']], ['Great Basin','basin','mtn',['GREAT BASIN']], ['Central Valley','valley','mtn',['Central Valley']],
    ['Mojave Desert','desert','hand',['Mojave Desert']], ['Sonoran Desert','desert','mtn',['SONORAN DESERT']], ['Chihuahuan Desert','desert','mtn',['CHIHUAHUAN DESERT']],
    ['Lake Superior','lake','lake',['Lake Superior']], ['Lake Michigan','lake','lake',['Lake Michigan']], ['Lake Huron','lake','lake',['Lake Huron']], ['Lake Erie','lake','lake',['Lake Erie']], ['Lake Ontario','lake','lake',['Lake Ontario']],
    ['Great Salt Lake','lake','lake',['Great Salt Lake']], ['Lake Okeechobee','lake','lake',['Lake Okeechobee']],
    // rivers: lines, not shapes. The same name can be a river elsewhere too (a Colorado in Texas and one in Argentina), so each keeps only
    // the parts inside a longitude/latitude box; the Colorado stops at the Mexican border
    ['Mississippi River','river','river',['Mississippi'],{box:[-96, 28, -88, 48]}], ['Missouri River','river','river',['Missouri'],{box:[-114, 38, -90, 49]}],
    ['Ohio River','river','river',['Ohio'],{box:[-90, 36, -79, 41]}], ['Colorado River','river','river',['Colorado'],{box:[-116, 32.6, -105, 41]}],
    ['Rio Grande','river','river',['Rio Grande'],{box:[-108, 25, -96, 38]}],
    ['Gulf of Mexico','gulf','sea',['Gulf of Mexico']], ['Chesapeake Bay','bay','sea',['Chesapeake Bay'],{over:true}], ['San Francisco Bay','bay','sea',['San Francisco Bay'],{over:true}], ['Gulf of Maine','gulf','sea',['Gulf of Maine']]],
  namerica: [['Rocky Mountains','range','mtn',['ROCKY MOUNTAINS']], ['Appalachian Mountains','range','mtn',['APPALACHIAN MTS.']],
    ['Sierra Madre','range','mtn',['SIERRA MADRE OCCIDENTAL','SIERRA MADRE ORIENTAL','Sierra Madre del Sur']],
    ['Gulf of Mexico','gulf','sea',['Gulf of Mexico','Bahía de Campeche']], ['Hudson Bay','bay','sea',['Hudson Bay','James Bay']], ['Caribbean Sea','sea','sea',['Caribbean Sea','Gulf of Honduras']], ['Bering Sea','sea','sea',['Bering Sea']],
    ['Lake Superior','lake','lake',['Lake Superior']], ['Lake Michigan','lake','lake',['Lake Michigan']], ['Lake Huron','lake','lake',['Lake Huron']], ['Lake Erie','lake','lake',['Lake Erie']], ['Lake Ontario','lake','lake',['Lake Ontario']],
    ['Sierra Nevada','range','mtn',['SIERRA NEVADA']], ['Great Salt Lake','lake','lake',['Great Salt Lake']],
    ['Sonoran Desert','desert','mtn',['SONORAN DESERT']], ['Chihuahuan Desert','desert','mtn',['CHIHUAHUAN DESERT']], ['Mojave Desert','desert','hand',['Mojave Desert']],
    // rivers, as on the US map (the Colorado and the Rio Grande go on into Mexico here)
    ['Mississippi River','river','river',['Mississippi'],{box:[-96, 28, -88, 48]}], ['Missouri River','river','river',['Missouri'],{box:[-114, 38, -90, 49]}], ['Colorado River','river','river',['Colorado'],{box:[-116, 31, -105, 41]}],
    ['Rio Grande','river','river',['Rio Grande'],{box:[-108, 25, -96, 38]}], ['Yukon River','river','river',['Yukon'],{box:[-166, 60, -134, 67]}], ['Mackenzie River','river','river',['Mackenzie'],{box:[-136, 60, -113, 70]}],
    ['St. Lawrence River','river','hand-river',[],{box:[-77, 44, -66, 50]}]],
  // big land regions come first, so they draw under the mountain ranges they touch (Patagonia under the Andes)
  samerica: [['Patagonia','region','mtn',['PATAGONIA']], ['Brazilian Highlands','highlands','mtn',['BRAZILIAN HIGHLANDS']], ['Guiana Highlands','highlands','mtn',['GUIANA HIGHLANDS']],
    ['Andes','range','mtn',['ANDES']], ['Lake Titicaca','lake','lake',['Lago Titicaca']], ['Río de la Plata','estuary','sea',['Río de la Plata']], ['Atacama Desert','desert','mtn',['DESIERTO DE ATACAMA'],{top:true}],
    // the data calls the Paraguay River the Paraná too, so that line is left out (not)
    ['Amazon River','river','river',['Amazonas'],{box:[-74, -5, -48, 1]}], ['Orinoco River','river','river',['Orinoco'],{box:[-69, 1, -60, 10]}], ['Paraná River','river','river',['Paraná'],{box:[-62, -35, -47, -14], not:[-60, -19, -54, -14]}], ['São Francisco River','river','river',['São  Francisco'],{box:[-47, -21, -36, -8]}]],
  europe: [['Alps','range','mtn',['ALPS']], ['Pyrenees','range','mtn',['PYRENEES']], ['Ural Mountains','range','mtn',['URAL MOUNTAINS']], ['Caucasus Mountains','range','mtn',['CAUCASUS MTS.','Lesser Caucasus']],
    ['Scandinavian Mountains','range','mtn',['KJØLEN MOUNTAINS']],
    ['Mediterranean Sea','sea','sea',['Mediterranean Sea','Alboran Sea','Balearic Sea','Golfe du Lion','Gulf of Gabès','Gulf of Sidra','Ionian Sea','Ligurian Sea','Tyrrhenian Sea']], ['Adriatic Sea','sea','sea',['Adriatic Sea']], ['Aegean Sea','sea','sea',['Aegean Sea','Sea of Crete']], ['Black Sea','sea','sea',['Black Sea']], ['Baltic Sea','sea','sea',['Baltic Sea','Gulf of Bothnia','Gulf of Finland','Gulf of Riga','Mecklenburger Bucht']], ['North Sea','sea','sea',['North Sea','Skagerrak']],
    ['Carpathian Mountains','range','mtn',['CARPATHIAN MOUNTAINS']], ['Bay of Biscay','bay','sea',['Bay of Biscay']], ['English Channel','channel','sea',['English Channel']],
    // a river has a different name in each language, so its parts are joined back in too (the Donau and the Danube)
    ['Danube River','river','river',['Donau','Danube'],{box:[8, 43, 30, 50]}], ['Rhine River','river','river',['Rhein','Rhin','Rhine','Waal'],{box:[3, 46, 10, 53]}], ['Volga River','river','river',['Volga'],{box:[32, 45, 51, 59]}],
    ['Dnieper River','river','river',['Dnipro'],{box:[30, 46, 36, 56]}], ['Seine River','river','river',['Seine'],{box:[0, 47, 5, 50]}], ['Thames River','river','river',['Thames'],{box:[-3, 51, 1, 52]}]],
  africa: [['Atlas Mountains','range','mtn',['ATLAS MOUNTAINS','HAUT ATLAS','ATLAS SAHARIEN','Anti Atlas','Moyen Atlas','Atlas Tellien']], ['Ethiopian Highlands','highlands','mtn',['ETHIOPIAN HIGHLANDS']],
    ['Red Sea','sea','sea',['Red Sea']], ['Lake Victoria','lake','lake',['Lake Victoria']], ['Lake Tanganyika','lake','lake',['Lake Tanganyika']], ['Lake Malawi','lake','lake',['Lake Malawi']],
    ['Drakensberg','range','mtn',['DRAKENSBERG']], ['Gulf of Guinea','gulf','sea',['Gulf of Guinea','Bight of Benin','Bight of Biafra']], ['Gulf of Aden','gulf','sea',['Gulf of Aden']], ['Lake Chad','lake','lake',['Lake Chad']],
    ['Sahara','desert','mtn',['SAHARA']], ['Kalahari Desert','desert','mtn',['KALAHARI DESERT']], ['Namib Desert','desert','mtn',['NAMIB DESERT']],
    // the Nile is the White Nile from Lake Victoria and the Blue Nile from Ethiopia, which meet in Sudan
    ['Nile River','river','river',['Nile','El Bahr el Abyad','Bahr el Jebel','Albert Nile','Victoria Nile','El Bahr el Azraq','Abay'],{box:[29, -1, 39, 32]}],
    ['Congo River','river','river',['Congo','Lualaba'],{box:[12, -9, 28, 3]}], ['Niger River','river','river',['Niger'],{box:[-11, 4, 7, 18]}], ['Zambezi River','river','river',['Zambezi'],{box:[22, -19, 37, -11]}], ['Orange River','river','river',['Orange'],{box:[16, -31, 30, -27]}]],
  asia: [['Himalayas','range','mtn',['HIMALAYAS']], ['Hindu Kush','range','mtn',['HINDU KUSH']], ['Tian Shan','range','mtn',['TIAN SHAN']],
    ['Caspian Sea','lake','sea',['Caspian Sea']], ['Arabian Sea','sea','sea',['Arabian Sea']], ['Persian Gulf','gulf','sea',['Persian Gulf']], ['Bay of Bengal','bay','sea',['Bay of Bengal']],
    ['South China Sea','sea','sea',['South China Sea','Gulf of Tonkin']], ['Sea of Japan','sea','sea',['Sea of Japan']], ['Lake Baikal','lake','lake',['Lake Baikal']],
    ['Zagros Mountains','range','mtn',['ZAGROS MOUNTAINS']], ['Yellow Sea','sea','sea',['Yellow Sea','Bo Hai']], ['East China Sea','sea','sea',['East China Sea']], ['Aral Sea','lake','lake',['South Aral Sea','North Aral Sea']], ['Dead Sea','lake','lake',['Dead Sea']],
    ['Arabian Desert','desert','mtn',['RUB’ AL KHALI','An Nafud Desert']], ['Gobi Desert','desert','mtn',['GOBI DESERT']], ['Taklamakan Desert','desert','mtn',['TAKLIMAKAN DESERT']], ['Thar Desert','desert','mtn',['THAR DESERT']],
    ['Yangtze River','river','river',['Jinsha','Chang Jiang','Yangtze'],{box:[98, 25, 122, 33]}], ['Yellow River','river','river',['Huang'],{box:[96, 33, 120, 42]}], ['Ganges River','river','river',['Ganges'],{box:[77, 21, 91, 32]}],
    ['Indus River','river','river',['Indus'],{box:[67, 23, 81, 36]}], ['Mekong River','river','river',['Lancang','Mekong'],{box:[94, 9, 107, 34]}], ['Tigris River','river','river',['Dicle','Tigris'],{box:[39, 30, 48, 39]}], ['Euphrates River','river','river',['Firat','Euphrates'],{box:[37, 30, 48, 41]}]],
  oceania: [['Great Dividing Range','range','mtn',['GREAT DIVIDING RANGE']], ['Coral Sea','sea','sea',['Coral Sea']], ['Tasman Sea','sea','sea',['Tasman Sea']],
    ['Southern Alps','range','mtn',['SOUTHERN ALPS']], ['Gulf of Carpentaria','gulf','sea',['Gulf of Carpentaria']], ['Great Australian Bight','bay','sea',['Great Australian Bight']],
    ['Great Victoria Desert','desert','mtn',['GREAT VICTORIA DESERT']], ['Great Sandy Desert','desert','mtn',['GREAT SANDY DESERT']], ['Simpson Desert','desert','mtn',['Simpson Desert']],
    ['Murray River','river','river',['Murray'],{box:[139, -37, 149, -33]}], ['Darling River','river','river',['Darling'],{box:[141, -35, 148, -29]}]],
};
// Natural Earth has no Mojave Desert, so its outline is drawn here by hand (longitude, latitude), going clockwise:
// from the Antelope Valley north past Death Valley, east to Las Vegas and the Colorado River, then back west along the edge of the Sonoran Desert
const HAND = [{type:'Feature', properties:{name:'Mojave Desert'}, geometry:{type:'Polygon', coordinates:[[
  [-118.45,34.75], [-118.2,35.25], [-117.95,35.75], [-117.55,36.2], [-117.2,36.75], [-116.8,37.1], [-116.3,36.95], [-115.7,36.65], [-115.1,36.45],
  [-114.55,36.2], [-114.05,35.75], [-114.2,35.2], [-114.45,34.75], [-114.9,34.35], [-115.5,34.05], [-116.2,33.95], [-116.75,34.15], [-117.3,34.35],
  [-117.85,34.5], [-118.45,34.75]]]}}];
// Stretches of rivers Natural Earth leaves out, drawn here by hand (longitude, latitude), each starting where its line stops:
// the Nile's two branches to the Mediterranean, the Danube's and the Amazon's last miles, and the Euphrates across Syria
const RIVER_JOINS = {
  'Nile River': [[[31.24,30.12], [30.95,30.55], [30.75,31.0], [30.4,31.45]], [[31.24,30.12], [31.2,30.5], [31.4,31.05], [31.82,31.5]]],
  'Danube River': [[[28.76,45.23], [29.2,45.15], [29.65,45.15]]],
  'Amazon River': [[[-52.66,-1.55], [-52.0,-1.2], [-51.4,-0.5], [-50.7,0.1], [-50.1,0.6]]],
  'Euphrates River': [[[38.03,36.84], [38.2,36.2], [39.0,35.95], [40.15,35.33], [40.99,34.43]]],
  // Natural Earth has only a short piece of the St. Lawrence, so the whole river is here, from Lake Ontario to the sea
  'St. Lawrence River': [[[-76.45,44.2], [-75.79,44.5], [-74.71,45.0], [-73.95,45.35], [-73.5,45.6], [-73.1,46.05], [-72.5,46.35], [-71.75,46.65], [-71.2,46.82],
    [-70.6,47.05], [-70.0,47.55], [-69.4,48.0], [-68.6,48.5], [-67.6,48.9], [-66.6,49.2]]],
};
const SRC = {sea: load('ne_10m_geography_marine_polys'), lake: load('ne_50m_lakes'), mtn: load('ne_10m_geography_regions_polys'), hand: HAND, river: load('ne_50m_rivers_lake_centerlines')};
const nameOf = f => f.properties.name || f.properties.NAME;

// Ramer–Douglas–Peucker on one closed ring (split at the far point first, so the ring can't collapse)
function rdp(pts, tol){
  if(pts.length < 3) return pts;
  const d2 = (p, a, b) => { const dx = b[0]-a[0], dy = b[1]-a[1], L = dx*dx + dy*dy; let t = L ? ((p[0]-a[0])*dx + (p[1]-a[1])*dy) / L : 0; t = Math.max(0, Math.min(1, t)); const x = a[0]+t*dx - p[0], y = a[1]+t*dy - p[1]; return x*x + y*y; };
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length-1] = 1;
  const stack = [[0, pts.length-1]];
  while(stack.length){ const [i, j] = stack.pop(); let m = -1, md = tol*tol; for(let k = i+1; k < j; k++){ const dd = d2(pts[k], pts[i], pts[j]); if(dd > md){ md = dd; m = k; } } if(m > 0){ keep[m] = 1; stack.push([i, m], [m, j]); } }
  return pts.filter((_, k) => keep[k]);
}
function simplifyRing(ring, tol){
  const r = ring[0][0] === ring[ring.length-1][0] && ring[0][1] === ring[ring.length-1][1] ? ring.slice(0, -1) : ring.slice();
  if(r.length < 4) return r;
  let far = 0, fd = -1; r.forEach((p, k) => { const d = (p[0]-r[0][0])**2 + (p[1]-r[0][1])**2; if(d > fd){ fd = d; far = k; } });
  const a = rdp(r.slice(0, far+1), tol), b = rdp([...r.slice(far), r[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
const area = ring => { let s = 0; for(let i = 0, j = ring.length-1; i < ring.length; j = i++) s += (ring[j][0]+ring[i][0]) * (ring[j][1]-ring[i][1]); return s/2; };
const centroid = ring => { let a = 0, x = 0, y = 0; for(let i = 0, j = ring.length-1; i < ring.length; j = i++){ const f = ring[j][0]*ring[i][1] - ring[i][0]*ring[j][1]; a += f; x += (ring[j][0]+ring[i][0])*f; y += (ring[j][1]+ring[i][1])*f; } a /= 2; return [x/(6*a), y/(6*a)]; };

// A river: its lines inside opt.box (longitude/latitude), projected, cut at the map's edges and simplified
function riverItem(n, feats, proj, P, opt){
  const [w, s, e, nn] = opt.box, lines = [], touches = ([a, b, c, d2], line) => line.some(([x, y]) => x > a && x < c && y > b && y < d2);
  for(const f of [...feats, ...(RIVER_JOINS[n] ? [{geometry: {type: 'MultiLineString', coordinates: RIVER_JOINS[n]}}] : [])]){
    const parts = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for(const line of parts){
      if(opt.not && touches(opt.not, line)) continue;
      let cur = [];
      for(const [lon, lat] of line){
        const p = lon >= w && lon <= e && lat >= s && lat <= nn ? proj([lon, lat]) : null;
        if(p && p[0] >= 0 && p[0] <= P.w && p[1] >= 0 && p[1] <= P.h) cur.push(p); else { if(cur.length > 1) lines.push(cur); cur = []; }
      }
      if(cur.length > 1) lines.push(cur);
    }
  }
  const simple = lines.map(l => rdp(l, 0.5)).filter(l => l.length > 1);
  const d = simple.map(l => 'M' + l.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L')).join('');
  const all = simple.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const longest = simple.slice().sort((a, b) => b.length - a.length)[0];
  return {n, kind: 'river', sub: 'river', layer: 'over', d, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => +v.toFixed(1)),
    c: longest[longest.length >> 1].map(v => +v.toFixed(1))};
}

for(const [region, list] of Object.entries(FEATURES)){
  const P = PROJ[region];
  const proj = projectionFor(P);
  const box = [[[0,0],[P.w,0],[P.w,P.h],[0,P.h],[0,0]]];
  // the land of this map's own places (the lower 48 states), read from its map file
  const land = P.landOnly ? pc.union(...JSON.parse(fs.readFileSync(path.join(OUT, `${region}.json`), 'utf8')).items.filter(i => !['Alaska', 'Hawaii'].includes(i.n))
    .flatMap(i => i.d.split('Z').filter(Boolean).map(r => [[...r.slice(1).split('L').map(p => p.split(',').map(Number)), r.slice(1).split('L')[0].split(',').map(Number)]]))) : null;
  const items = [];
  for(const [n, sub, src, dataNames, opt = {}] of list){
    const feats = (SRC[src] || []).filter(f => dataNames.includes(nameOf(f)));
    if(!feats.length && !RIVER_JOINS[n]) throw new Error('not found: ' + n);
    if(sub === 'river'){ items.push(riverItem(n, feats, proj, P, opt)); continue; }
    // project each feature to flat map coordinates (d3 handles the globe; we read the projected rings back)
    const parts = [];
    for(const f of feats){
      const rings = [];
      const stream = proj.stream({ point(x, y){ rings[rings.length-1].push([x, y]); }, lineStart(){ rings.push([]); }, lineEnd(){}, polygonStart(){}, polygonEnd(){}, sphere(){} });
      d3.geoStream(f, stream);
      const good = rings.filter(r => r.length >= 3).map(r => [...r, r[0]]);
      // a feature's own rings: xor, so a ring inside another becomes a hole (an island in a lake)
      if(good.length) parts.push(good.length > 1 ? pc.xor(...good.map(r => [r])) : [[good[0]]]);
    }
    // several features (the sub-ranges of the Atlas, the parts of the Mediterranean) overlap or touch: join them
    let shape = parts.length > 1 ? pc.union(...parts) : (parts[0] || []);
    shape = pc.intersection(shape, box);               // only what is on this map
    if(land && (src === 'mtn' || src === 'hand')) shape = pc.intersection(shape, land);
    const tol = src === 'mtn' || src === 'hand' ? 1.2 : 0.6;
    shape = shape.map(poly => poly.map(r => simplifyRing(r, tol)).filter(r => r.length >= 3 && Math.abs(area(r)) > 0.8)).filter(p => p.length);
    if(!shape.length){ console.log(`  ${region}: ${n} is off this map, skipped`); continue; }
    const d = shape.map(poly => poly.map(r => 'M' + r.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z').join('')).join('');
    const all = shape.flat(2); const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => +v.toFixed(1));
    const big = shape.map(p => p[0]).sort((u, v) => Math.abs(area(v)) - Math.abs(area(u)))[0];
    let c = centroid(big).map(v => +v.toFixed(1));
    const onLand = src === 'mtn' || src === 'hand';
    const flat = ['plain', 'plateau', 'basin', 'valley'].includes(sub); // the US's plains and plateaus: land, but not mountains
    const item = {n, kind: sub === 'desert' ? 'desert' : flat ? 'plain' : onLand ? 'mountain' : 'water', sub, layer: (sub === 'lake' || onLand || opt.over) ? 'over' : 'under', d, b, c}; // bays tucked inside the states' land are drawn on top of it (opt.over)
    if(opt.top) item.top = 1;
    if(Math.max(b[2]-b[0], b[3]-b[1]) < (sub === 'lake' || opt.over ? 32 : 14)) item.dot = c; // too small to tap: give it a tap circle (lakes sit inside land and mountains, so a bit more generous)
    items.push(item);
  }
  // places on land are drawn bottom to top: deserts, then big regions and highlands, then mountain ranges, then lakes.
  // A desert that lies inside a mountain range (the Atacama, in the Andes) is marked top, so it sits above the range
  const rank = i => i.layer === 'under' ? 0 : i.kind === 'river' ? 6 : i.top ? 4 : i.kind === 'plain' ? 0.5 : i.sub === 'desert' ? 1 : (i.sub === 'region' || i.sub === 'highlands') ? 2 : i.sub === 'range' ? 3 : 5;
  items.sort((u, v) => rank(u) - rank(v));
  items.forEach(i => delete i.top);
  const out = {base: region, items};
  fs.writeFileSync(path.join(OUT, `${region}-geo.json`), JSON.stringify(out));
  console.log(region, items.length, 'features', (JSON.stringify(out).length/1024).toFixed(0) + ' KB', items.filter(i => i.dot).map(i => i.n).join(', '));
}
