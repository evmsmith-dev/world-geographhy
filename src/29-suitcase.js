// World Geography Quiz: Lost Suitcase: follow clues from country to country and catch a runaway suitcase.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 10g. Lost Suitcase ===================== */
// An animal's suitcase got on the wrong plane. At each stop the player reads clues, picks one of the flights and flies there.
// Right: the suitcase was just there, and left something behind. Wrong: a fun fact, another clue, and on from there.
// At the last stop the suitcase is caught. It has its own screen (#scrSuitcase in index.html) and its own map of the whole
// world (data/suitcase-map.json), drawn on a canvas so the plane can fly over it smoothly.
const SUIT_STOPS = 5;
const SUIT_OWNERS = ['Fox', 'Panda', 'Frog', 'Lion', 'Penguin', 'Turtle', 'Owl', 'Octopus', 'Unicorn', 'Bee', 'Dolphin', 'Koala']; // in the same order as ANIMALS (24-icons.js)
// flights: how many to pick from at each stop. alike: how many of the wrong ones are on the same continent as the right one
const SUIT_LEVELS = {
  easy: {name:'Easy', about:'3 flights, easy clues', flights:3, alike:0},
  tricky: {name:'Tricky', about:'4 flights, harder clues', flights:4, alike:1},
  expert: {name:'Expert', about:'6 flights, harder clues', flights:6, alike:2},
};

// The countries the suitcase can go to, each with a clue: its fun fact (data/facts.json), told without giving the name away.
// To add a country, add a line here. When a fun fact changes, change its clue too.
const SUIT_SAYS = {
  'Africa': {
    'Egypt': 'A giant stone pyramid here is more than 4,500 years old.',
    'Kenya': 'Runners from this country have won many Olympic medals in long-distance races.',
    'South Africa': 'A mountain here is flat on top, like a table.',
    'Morocco': 'A university here has been teaching students for more than 1,000 years.',
    'Madagascar': 'Almost all of the world\'s lemurs live only here.',
    'Nigeria': 'This country has more people than any other country in Africa.',
    'Tanzania': 'The tallest mountain in Africa is here.',
    'Ethiopia': 'Coffee is believed to have been discovered here.',
    'Ghana': 'In 1957, this country became one of the first African countries to win independence from colonial rule.',
    'Botswana': 'This country has more elephants than any other country.',
    'Mali': 'The desert city of Timbuktu, once full of old books, is here.',
    'Algeria': 'It\'s the biggest country in Africa.',
    'Senegal': 'Dakar, this country\'s capital, is the westernmost city on Africa\'s mainland.',
    'Zimbabwe': 'This country is named after a city of stone walls built hundreds of years ago.',
    'Namibia': 'A desert here has some of the tallest sand dunes in the world.',
  },
  'Asia': {
    'China': 'A wall here is thousands of miles long.',
    'India': 'This country has more people than any other country.',
    'Japan': 'This country has more than 100 active volcanoes, including Mount Fuji.',
    'Thailand': 'It\'s the only country in Southeast Asia that was never ruled by a European country.',
    'Vietnam': 'The biggest cave in the world is here.',
    'Indonesia': 'This country is made of more than 17,000 islands.',
    'Nepal': 'Mount Everest, the tallest mountain in the world, is on its border with China.',
    'Mongolia': 'This country has fewer people per square mile than any other country.',
    'South Korea': 'The alphabet used here was invented by a king in the 1400s.',
    'Turkey': 'Istanbul, this country\'s biggest city, is on two continents: Europe and Asia.',
    'Jordan': 'An ancient city here is carved into pink rock cliffs.',
    'Sri Lanka': 'It\'s one of the biggest tea growers in the world.',
    'Philippines': 'This country is made of more than 7,000 islands.',
    'Malaysia': 'Twin towers here were once the tallest buildings in the world.',
    'Cambodia': 'The biggest religious building in the world is here.',
    'Saudi Arabia': 'This country has no rivers that flow all year round.',
    'Kazakhstan': 'It\'s the biggest country in the world with no sea coast.',
  },
  'Europe': {
    'France': 'This country gets more visitors than any other country in the world.',
    'Italy': 'This country has more World Heritage Sites than any other country.',
    'Spain': 'Every year, people here have a giant tomato fight called La Tomatina.',
    'Germany': 'Gutenberg\'s printing press, which made books much easier to make, was invented here.',
    'Greece': 'The first Olympic Games were held here.',
    'United Kingdom': 'This country is made of four countries: England, Scotland, Wales and Northern Ireland.',
    'Ireland': 'Halloween grew out of an old festival from here.',
    'Norway': 'Its coast has long, deep, narrow inlets of the sea called fjords.',
    'Iceland': 'This country heats many of its homes with hot water from deep under the ground.',
    'Portugal': 'This country makes about half of all the cork in the world.',
    'Poland': 'Marie Curie, the first woman to win a Nobel Prize, was born here.',
    'Sweden': 'This country has a hotel made of ice that is rebuilt every winter.',
    'Finland': 'This country has millions of saunas, about one for every two people.',
    'Switzerland': 'This country has four official languages.',
    'Netherlands': 'About a quarter of this country is below sea level.',
    'Croatia': 'Dalmatian dogs are named after Dalmatia, a region of this country.',
    'Austria': 'Mozart, one of the most famous composers ever, was born here.',
  },
  'North America': {
    'Canada': 'This country has the longest coastline of any country in the world.',
    'United States': 'In 1969, this country became the first country to put people on the Moon.',
    'Mexico': 'Corn was first grown by farmers here thousands of years ago.',
    'Cuba': 'It\'s the biggest island in the Caribbean.',
    'Costa Rica': 'This country has no army.',
    'Panama': 'Ships cross between two oceans on a canal here.',
    'Guatemala': 'This country has the ruins of Tikal, a huge ancient Maya city.',
    'Jamaica': 'Usain Bolt, the fastest sprinter ever, is from this country.',
  },
  'South America': {
    'Brazil': 'Most of the Amazon rainforest is here.',
    'Argentina': 'The tallest mountain outside of Asia is here.',
    'Peru': 'Machu Picchu, an ancient Inca city, sits high in the mountains here.',
    'Chile': 'One of the driest places on Earth, the Atacama Desert, is here.',
    'Colombia': 'This country has more kinds of birds than any other country.',
    'Ecuador': 'This country is named after the equator, which runs through it.',
    'Bolivia': 'This country has the biggest salt flat in the world, Salar de Uyuni.',
    'Venezuela': 'The tallest waterfall in the world is here.',
  },
  'Oceania': {
    'Australia': 'The biggest coral reef in the world is here.',
    'New Zealand': 'In 1893, this country became the first country where women could vote.',
    'Papua New Guinea': 'More than 800 languages are spoken here.',
    'Fiji': 'This country is made of more than 300 islands.',
  },
};

// Land and water for the clues: the names are the ones in Land & Water, and each has every country above that it's in, runs
// through or touches. After the |, countries that only just count: they get no clue about it, but aren't offered as a wrong
// flight beside it either. A name that gives a country away is skipped for that country (the Gulf of Mexico).
const SUIT_LAND = {
  sea: {small:'The country has a coast here:', all: {
    'Red Sea':'Egypt, Saudi Arabia | Jordan', 'Gulf of Guinea':'Ghana, Nigeria', 'Arabian Sea':'India', 'Persian Gulf':'Saudi Arabia',
    'Bay of Bengal':'India, Sri Lanka | Indonesia, Thailand, Malaysia', 'South China Sea':'China, Vietnam, Malaysia, Philippines, Indonesia | Cambodia, Thailand',
    'Yellow Sea':'China, South Korea', 'East China Sea':'China, Japan, South Korea', 'Mediterranean Sea':'France, Spain, Italy, Greece, Turkey, Egypt, Algeria, Morocco | Croatia',
    'Adriatic Sea':'Italy, Croatia | Greece', 'Aegean Sea':'Greece, Turkey', 'Black Sea':'Turkey', 'Baltic Sea':'Germany, Poland, Sweden, Finland',
    'North Sea':'Norway, United Kingdom, Netherlands, Germany | France, Sweden', 'Bay of Biscay':'France, Spain', 'English Channel':'France | United Kingdom',
    'Caribbean Sea':'Cuba, Jamaica, Mexico, Guatemala, Costa Rica, Panama, Colombia, Venezuela | United States', 'Gulf of Mexico':'United States, Mexico, Cuba',
    'Hudson Bay':'Canada', 'Bering Sea':'United States', 'Coral Sea':'Australia, Papua New Guinea', 'Tasman Sea':'Australia, New Zealand', 'Gulf of Carpentaria':'Australia',
    'Río de la Plata':'Argentina',
    'Atlantic Ocean':'Senegal, Ireland, Portugal, Iceland | Morocco, Ghana, Nigeria, South Africa, Namibia, France, Spain, United Kingdom, Norway, Netherlands, Germany, Canada, United States, Mexico, Cuba, Jamaica, Guatemala, Costa Rica, Panama, Colombia, Venezuela, Brazil, Argentina, Chile',
    'Pacific Ocean':'Fiji, Japan, Philippines | New Zealand, Australia, Papua New Guinea, Indonesia, Malaysia, Vietnam, Thailand, Cambodia, China, South Korea, Canada, United States, Mexico, Guatemala, Costa Rica, Panama, Colombia, Ecuador, Peru, Chile',
    'Indian Ocean':'Madagascar, Kenya, Tanzania, Sri Lanka | South Africa, India, Indonesia, Malaysia, Thailand, Australia, Egypt, Saudi Arabia'}},
  desert: {small:'This desert is in the country:', all: {
    'Sahara':'Egypt, Algeria, Mali, Morocco | Senegal, Nigeria, Ethiopia', 'Kalahari Desert':'Botswana, Namibia, South Africa | Zimbabwe', 'Gobi Desert':'China, Mongolia', 'Taklamakan Desert':'China',
    'Thar Desert':'India', 'Sonoran Desert':'United States, Mexico', 'Chihuahuan Desert':'United States, Mexico', 'Mojave Desert':'United States', 'Atacama Desert':'Chile | Peru, Bolivia, Argentina',
    'Great Victoria Desert':'Australia', 'Great Sandy Desert':'Australia', 'Simpson Desert':'Australia'}},
  mountains: {small:'These mountains are in the country:', all: {
    'Atlas Mountains':'Morocco, Algeria', 'Drakensberg':'South Africa', 'Himalayas':'Nepal, India, China', 'Tian Shan':'China, Kazakhstan',
    'Alps':'France, Italy, Switzerland, Austria, Germany', 'Pyrenees':'France, Spain', 'Scandinavian Mountains':'Norway, Sweden | Finland', 'Carpathian Mountains':'Poland | Austria',
    'Rocky Mountains':'Canada, United States', 'Appalachian Mountains':'United States | Canada', 'Sierra Madre':'Mexico | Guatemala, Philippines', 'Sierra Nevada':'United States | Spain',
    'Andes':'Argentina, Chile, Peru, Bolivia, Ecuador, Colombia, Venezuela', 'Guiana Highlands':'Venezuela | Brazil, Colombia', 'Great Dividing Range':'Australia', 'Southern Alps':'New Zealand'}},
  lake: {small:'The country has a shore on this lake:', all: {
    'Lake Victoria':'Kenya, Tanzania', 'Lake Tanganyika':'Tanzania', 'Lake Malawi':'Tanzania', 'Lake Chad':'Nigeria', 'Caspian Sea':'Kazakhstan', 'Aral Sea':'Kazakhstan', 'Dead Sea':'Jordan',
    'Lake Superior':'Canada, United States', 'Lake Huron':'Canada, United States', 'Lake Erie':'Canada, United States', 'Lake Ontario':'Canada, United States', 'Lake Michigan':'United States',
    'Great Salt Lake':'United States', 'Lake Titicaca':'Peru, Bolivia'}},
  river: {small:'This river runs through the country or along its edge:', all: {
    'Nile River':'Egypt | Ethiopia, Kenya, Tanzania', 'Niger River':'Mali, Nigeria', 'Zambezi River':'Zimbabwe | Botswana, Namibia', 'Orange River':'South Africa, Namibia',
    'Yangtze River':'China', 'Yellow River':'China', 'Ganges River':'India', 'Indus River':'India | China', 'Mekong River':'China, Thailand, Cambodia, Vietnam',
    'Tigris River':'Turkey', 'Euphrates River':'Turkey', 'Danube River':'Germany, Austria, Croatia', 'Rhine River':'Switzerland, Germany, France, Netherlands | Austria',
    'Seine River':'France', 'Thames River':'United Kingdom', 'Mississippi River':'United States', 'Missouri River':'United States', 'Colorado River':'United States | Mexico',
    'Rio Grande':'United States, Mexico', 'Yukon River':'Canada, United States', 'Mackenzie River':'Canada', 'St. Lawrence River':'Canada | United States',
    'Amazon River':'Brazil, Peru, Colombia', 'Orinoco River':'Venezuela, Colombia', 'Paraná River':'Brazil, Argentina', 'São Francisco River':'Brazil',
    'Murray River':'Australia', 'Darling River':'Australia'}},
  region: {small:'This windy place is in the country:', all: {'Patagonia':'Argentina, Chile'}},
};
// The lines on a globe, and every country above that each one crosses. The line is drawn on the map while its clue shows.
// near: they stop so close to the line that the map can't show it, so they aren't offered as a wrong flight beside it
const SUIT_LINES = {
  'The equator': {lat: 0, on: ['Kenya', 'Indonesia', 'Brazil', 'Colombia', 'Ecuador'], near: ['Peru', 'Malaysia']},
  'The Tropic of Cancer': {lat: 23.44, on: ['Egypt', 'Algeria', 'Mali', 'Saudi Arabia', 'India', 'China', 'Mexico'], near: ['Cuba']},
  'The Tropic of Capricorn': {lat: -23.44, on: ['Namibia', 'Botswana', 'South Africa', 'Madagascar', 'Australia', 'Chile', 'Argentina', 'Brazil'], near: ['Bolivia']},
  'The prime meridian': {lng: 0, on: ['United Kingdom', 'France', 'Spain', 'Algeria', 'Mali', 'Ghana'], near: []},
};

/* ---------- the drawings ---------- */
const suitSvg = (box, d, cls = '') => `<svg viewBox="0 0 ${box}" class="${cls}" aria-hidden="true">${d}</svg>`;
// where the flag stickers go: across, down, and how much they lean
const SUIT_STICKERS = [[40, 100, -9], [128, 96, 8], [38, 152, 6], [130, 150, -7], [84, 164, 3]];
const suitStickers = (flags, at = SUIT_STICKERS) => flags.slice(-at.length).map((n, i) => { const [x, y, r] = at[i];
  return `<g transform="rotate(${r} ${x + 16} ${y + 11})"><rect x="${x - 3}" y="${y - 3}" width="38" height="28.5" rx="4" fill="#fff"/><image href="${suitFlag(n)}" x="${x}" y="${y}" width="32" height="22.5" preserveAspectRatio="xMidYMid slice"/></g>`; }).join('');
const suitPic = (flags = [], happy = false) => suitSvg('200 204', `
  <ellipse cx="100" cy="197" rx="74" ry="6" fill="#06202c" opacity=".25"/>
  <path d="M66 184v11M134 184v11" stroke="${EYE}" stroke-width="13" stroke-linecap="round"/>
  <path d="M74 50V26a9 9 0 0 1 9-9h34a9 9 0 0 1 9 9v24" fill="none" stroke="${EYE}" stroke-width="16"/>
  <path d="M74 50V26a9 9 0 0 1 9-9h34a9 9 0 0 1 9 9v24" fill="none" stroke="#ffc93c" stroke-width="8"/>
  <rect x="20" y="46" width="160" height="142" rx="24" fill="#e2574c" stroke="${EYE}" stroke-width="5"/>
  <path d="M22.5 72a24 24 0 0 1 22-23.5h111a24 24 0 0 1 22 23.5v6h-155z" fill="#f27a6c"/>
  <path d="M46 48.5h13v137H46zM141 48.5h13v137h-13z" fill="#a83530"/>
  <circle cx="80" cy="84" r="15" fill="#fff" stroke="${EYE}" stroke-width="3.5"/><circle cx="120" cy="84" r="15" fill="#fff" stroke="${EYE}" stroke-width="3.5"/>
  <circle cx="${happy ? 80 : 84}" cy="85" r="7" fill="${EYE}"/><circle cx="${happy ? 120 : 124}" cy="85" r="7" fill="${EYE}"/><circle cx="${happy ? 82.5 : 86.5}" cy="82" r="2.3" fill="#fff"/><circle cx="${happy ? 122.5 : 126.5}" cy="82" r="2.3" fill="#fff"/>
  <path d="M${happy ? '80 112q20 26 40 0z' : '86 114q14 13 28 0'}" fill="${happy ? '#7c1f22' : 'none'}" stroke="${EYE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${suitStickers(flags)}`, 'case');

// What falls out: [its name in a sentence, its drawing on a 60 by 60 square]
const SUIT_THINGS = [
  ['a stripy sock', '<path d="M20 5h20v26l12 9c7 6 1 16-8 14L24 47c-4-2-5-5-5-9z" fill="#74bdf5"/><path d="M20 13h20v6H20zM20 25h20v6H20z" fill="#fff"/><path d="M52 40c7 6 1 16-8 14l-4-1.5c0-6 5-12 12-12.5zM19 38c5-1 10 3 9 11l-4-2c-4-2-5-5-5-9z" fill="#ff8577"/><path d="M20 5h20v26l12 9c7 6 1 16-8 14L24 47c-4-2-5-5-5-9z" fill="none" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/>'],
  ['a toothbrush', '<g transform="rotate(45 30 30)"><rect x="25" y="2" width="10" height="56" rx="5" fill="#62c98a" stroke="#2a2233" stroke-width="2.5"/><path d="M35 6h8v17h-8z" fill="#fff" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M35 12h8M35 17.5h8" stroke="#74bdf5" stroke-width="2"/></g>'],
  ['a rubber duck', '<path d="M8 34c6 3 13 2 17-1-6-4-8-9-7-14C19 11 26 6 33 7s12 7 11 14c0 4-2 7-4 9 7 0 12-2 15-6 2 16-6 28-24 28C16 52 7 45 8 34z" fill="#ffd23f" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M43 17l10 2c0 5-5 7-10 6z" fill="#f07a13" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><circle cx="35" cy="17" r="3" fill="#2a2233"/><path d="M22 38c4 6 12 6 17 1" fill="none" stroke="#c98a10" stroke-width="2.5" stroke-linecap="round"/>'],
  ['a pair of sunglasses', '<path d="M6 22 3 14M54 22l3-8" stroke="#2a2233" stroke-width="4" stroke-linecap="round"/><path d="M5 21h22c1 12-3 20-11 20S4 33 5 21zM33 21h22c1 12-3 20-11 20s-12-8-11-20z" fill="#e8638c" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 25h12c0 7-2 11-6 11s-6-4-6-11zM38 25h12c0 7-2 11-6 11s-6-4-6-11z" fill="#2f4a66"/><path d="M27 24q3-3 6 0" fill="none" stroke="#2a2233" stroke-width="3.5"/><path d="M13 27l4 0M41 27h4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'],
  ['a banana', '<path d="M46 6l5 3c5 20-6 42-34 45-6 0-10-3-9-6 18-3 33-16 34-38z" fill="#ffd23f" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M41.5 9.5l3-6 6 2-.5 5z" fill="#7a5a2a" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M47 18c0 15-10 26-27 31" fill="none" stroke="#c98a10" stroke-width="2.5" stroke-linecap="round"/>'],
  ['a teddy bear', '<circle cx="17" cy="14" r="8" fill="#b8763f" stroke="#2a2233" stroke-width="2.5"/><circle cx="43" cy="14" r="8" fill="#b8763f" stroke="#2a2233" stroke-width="2.5"/><circle cx="30" cy="31" r="22" fill="#cf8d50" stroke="#2a2233" stroke-width="2.5"/><ellipse cx="30" cy="39" rx="10" ry="8" fill="#f6dfbd"/><circle cx="21" cy="28" r="3" fill="#2a2233"/><circle cx="39" cy="28" r="3" fill="#2a2233"/><path d="M26 35h8l-4 4z" fill="#2a2233"/><path d="M26 42q4 4 8 0" fill="none" stroke="#2a2233" stroke-width="2.2" stroke-linecap="round"/>'],
  ['a sun hat', '<ellipse cx="30" cy="40" rx="27" ry="11" fill="#f3d38a" stroke="#2a2233" stroke-width="2.5"/><path d="M14 38c0-18 5-27 16-27s16 9 16 27c-9 6-23 6-32 0z" fill="#f9e2a8" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/><path d="M14.3 31c9 5 22 5 31.4 0l.3 7c-9 6-23 6-32 0z" fill="#e2574c" stroke="#2a2233" stroke-width="2.5" stroke-linejoin="round"/>'],
];
const suitThing = (i, cls = '') => suitSvg('60 60', SUIT_THINGS[i][1], cls);
// The open suitcase at the end, with everything back inside
const suitOpen = (things, flags) => suitSvg('340 292', `
  <ellipse cx="170" cy="284" rx="140" ry="7" fill="#06202c" opacity=".28"/>
  <rect x="38" y="12" width="264" height="150" rx="22" fill="#e2574c" stroke="${EYE}" stroke-width="5"/>
  <rect x="54" y="28" width="232" height="134" rx="12" fill="#ffd9a0" stroke="${EYE}" stroke-width="3"/>
  <path d="M54 60l232 74M286 60L54 134" stroke="#e2574c" stroke-width="7"/><circle cx="170" cy="97" r="9" fill="#ffc93c" stroke="${EYE}" stroke-width="3"/>
  ${things.map((t, i) => `<g transform="translate(${46 + i * 60} ${i % 2 ? 92 : 106}) rotate(${[-10, 6, -5, 12][i]} 36 36) scale(1.2)">${SUIT_THINGS[t][1]}</g>`).join('')}
  <rect x="26" y="160" width="288" height="118" rx="24" fill="#e2574c" stroke="${EYE}" stroke-width="5"/>
  <path d="M28.5 182v-1a19 19 0 0 1 19-18.5h245a19 19 0 0 1 19 18.5v1z" fill="#f27a6c"/>
  <path d="M58 162.5h15v113H58zM267 162.5h15v113h-15z" fill="#a83530"/>
  <circle cx="148" cy="204" r="14" fill="#fff" stroke="${EYE}" stroke-width="3.5"/><circle cx="192" cy="204" r="14" fill="#fff" stroke="${EYE}" stroke-width="3.5"/>
  <circle cx="148" cy="202" r="6.5" fill="${EYE}"/><circle cx="192" cy="202" r="6.5" fill="${EYE}"/><circle cx="150.5" cy="199.5" r="2" fill="#fff"/><circle cx="194.5" cy="199.5" r="2" fill="#fff"/>
  <path d="M150 229q20 24 40 0z" fill="#7c1f22" stroke="${EYE}" stroke-width="4" stroke-linejoin="round"/>
  ${suitStickers(flags, [[84, 194, -8], [224, 194, 9], [82, 238, 6], [226, 238, -6], [36, 214, 12]].slice(0, 5))}`, 'case');

/* ---------- what the clues are made from ---------- */
const suitTouch = (n, t) => ((BORDERS[t.map] || {land:{}}).land[n]) || []; // the countries next door (Oceania's have none)
let SUIT_PLACES = null, suitLoading = null; // {country: {group, x, y, says, fact, where, cap, near, pics, land, lines}}
const suitFlag = n => FLAGURL[n] || '';
const suitFlagImg = (n, cls = '') => `<img class="${cls}" src="${suitFlag(n)}" alt="" draggable="false">`;
const suitThe = n => /^(United|Netherlands|Philippines)/.test(n) ? 'the ' + n : n;
const suitList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const suitY = lat => -1.25 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * RAD)) / RAD; // Miller's map of the world: degrees across, and this down
const suitLoad = () => SUIT_PLACES ? Promise.resolve() : suitLoading || (suitLoading = suitGather().catch(e => { suitLoading = null; throw e; }));
async function suitGather(){
  const groups = Object.keys(SUIT_SAYS).map(g => { const t = mysteryTopic(g); return {g, t, m: null, marks: null}; });
  const [land] = await Promise.all([fetch('data/suitcase-map.json').then(r => { if(!r.ok) throw new Error('map ' + r.status); return r.json(); }),
    loadFlags('europe'), loadFacts(), loadBorders(), ...groups.map(async x => { x.m = await loadMap(x.t.map); x.marks = await loadMap(x.t.map + '-landmarks'); })]);
  if(!FACTS) throw new Error('facts');
  const places = {}, was = [T, M, ITEM];
  for(const {g, t, m, marks} of groups){
    T = t; M = m; ITEM = m.by; // whereClue (17-games.js) reads these
    for(const [n, says] of Object.entries(SUIT_SAYS[g])){
      const it = m.by[n], cap = it.cap;
      places[n] = {group: g, x: it.ll[0], y: suitY(it.ll[1]), says, fact: FACTS.country[n],
        where: (await whereClue(n)).replace(/^It's in |\.$/g, ''),
        cap: givesAway(cap, n) || cap.split(/[\s-]+/).some(w => w.length > 3 && n.includes(w)) ? null : cap, // not Mexico City
        near: suitTouch(n, t).filter(x => !givesAway(x, n)), // not North Korea for South Korea
        pics: marks.items.filter(l => l.country.length === 1 && l.country[0] === n && !givesAway(l.n, n)).map(l => l.n),
        land: suitLandOf(n, says), lines: Object.keys(SUIT_LINES).filter(l => SUIT_LINES[l].on.includes(n))};
    }
  }
  [T, M, ITEM] = was;
  suitShapes(land); SUIT_PLACES = places;
}
// The land and water a country can get a clue about: [{small, text, on: every country it's also true for}]
function suitLandOf(n, says){
  return Object.values(SUIT_LAND).flatMap(({small, all}) => Object.entries(all).flatMap(([x, list]) => {
    const [sure, just = ''] = list.split(' | ').map(s => s.split(', ')), main = x.replace(/ (River|Desert|Mountains)$/, '');
    return !sure.includes(n) || givesAway(x, n) || says.includes(main) ? [] : [{small, text: noThe(x) ? x : 'The ' + x, on: [...sure, ...just]}];
  }));
}
// The clues for a country, in the order they're given. Easy: one of many kinds, then where it is and its first letter.
// The others: two of many kinds, then its capital and flag. not: the kind the last stop began with, so this one begins with another
function suitClues(n, level, not){
  const p = SUIT_PLACES[n], one = a => a[Math.floor(Math.random() * a.length)], pic = one(p.pics), land = one(p.land), line = one(p.lines), c = {
    pic: pic && {small:'A postcard fell out!', text: pic, img: picSrc(pic), say:['A postcard fell out. It shows', pic]},
    land,
    line: line && {small:'This line on the map crosses the country:', text: line, line, on: [...SUIT_LINES[line].on, ...SUIT_LINES[line].near]},
    says: {small:'Someone on the plane said:', text: p.says},
    near: level !== 'easy' && p.near.length && {small: p.near.length > 1 ? 'Countries next door:' : 'The country next door:', text: suitList(shuffle([...p.near]).slice(0, 3).sort())},
    where: {small:'The pilot was heading for', text: p.where},
    letter: {small:'The ticket is torn. The country starts with', text: n[0]},
    cap: p.cap && {small:'The plane was going to land in the capital,', text: p.cap},
    flag: {small:'This flag was painted on the plane.', text:'Whose flag is it?', img: suitFlag(n), flag: true},
  };
  const kinds = shuffle(['pic', 'land', 'line', 'says', 'near'].filter(k => c[k])).sort((a, b) => (a === not) - (b === not));
  const list = level === 'easy' ? [kinds[0], 'where', 'letter'] : [kinds[0], kinds[1] || 'where', c.cap ? 'cap' : 'where', 'flag'];
  return [...new Set(list)].map(k => ({...c[k], kind: k}));
}
// The countries the suitcase goes to: none twice, and mostly on to another continent
function suitRoute(first, level){
  const all = Object.keys(SUIT_PLACES), route = [];
  while(route.length < SUIT_STOPS){
    const last = route[route.length - 1] || first, far = level === 'easy' || Math.random() < .7;
    const can = all.filter(n => n !== first && !route.includes(n) && (!far || SUIT_PLACES[n].group !== SUIT_PLACES[last].group));
    route.push(can[Math.floor(Math.random() * can.length)]);
  }
  return route;
}
// The other flights at a stop. Easy: each on its own continent, with its own first letter, so any clue can tell them apart.
// Tricky and Expert: some are from the same continent as the right one. None are countries the suitcase has been to or will go to,
// or ones that a clue about land, water or a line is true for too.
function suitFlights(n, clues = []){
  const {level, start, here, route} = CHASE, P = SUIT_PLACES, touch = suitTouch(n, mysteryTopic(P[n].group)), out = [];
  const free = shuffle(Object.keys(P).filter(x => x !== here && x !== start && !route.includes(x) && !touch.includes(x) && !clues.some(c => c.on && c.on.includes(x))));
  const {flights, alike} = SUIT_LEVELS[level];
  out.push(...free.filter(x => P[x].group === P[n].group).slice(0, alike));
  for(const x of free){
    if(out.length === flights - 1) break;
    if(!out.includes(x) && ![n, ...out].some(y => P[y].group === P[x].group || (level === 'easy' && y[0] === x[0]))) out.push(x);
  }
  while(out.length < flights - 1) out.push(free.find(x => !out.includes(x) && (P[x].group !== P[n].group))); // a small continent (Oceania) can run out
  return shuffle([n, ...out]);
}

/* ---------- the map ---------- */
let suitLand = []; // {n, fill, edge, box, sand}: each country's shape, ready to draw, and the box it fits in
let suitView = {x:0, y:0, s:1}, suitW = 1, suitH = 1, suitDpr = 1, suitMove = null, suitPins = [];
const suitCv = $('suitMap'), suitC = suitCv.getContext('2d');
const SUIT_SAND = ['#f7e6bd', '#f3deac', '#faedcd', '#eed8a4'], SUIT_DARK = '#0d2f3f', SUIT_CARD = '#fff8e8', SUIT_GO = '#ffc93c'; // as in app.css
const SUIT_COLOR = {Africa:'#ff9f3f', Europe:'#b7a3f5', Asia:'#ff8577', 'North America':'#62c98a', 'South America':'#ffd23f', Oceania:'#ff9fcb'};
function suitShapes(land){
  suitLand = Object.entries(land).map(([n, rings]) => {
    const fill = new Path2D(), edge = new Path2D(), box = [1e9, 1e9, -1e9, -1e9];
    for(const r of rings){
      let turn = 0; // an outline that goes over the 180° line carries on, instead of jumping to the other side of the world
      for(let k = 0; k < r.length; k += 2){
        if(k && Math.abs(r[k] - r[k - 2]) > 1800) turn += r[k] < r[k - 2] ? 360 : -360;
        const x = r[k] / 10 + turn, y = suitY(r[k + 1] / 10), cut = k && Math.abs(r[k]) >= 1799 && Math.abs(r[k - 2]) >= 1799; // where the atlas cuts Russia at that line, there's no border
        box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
        if(k) fill.lineTo(x, y); else fill.moveTo(x, y);
        if(!k || cut) edge.moveTo(x, y); else edge.lineTo(x, y);
      }
      fill.closePath();
    }
    return {n, fill, edge, box, sand: SUIT_SAND[sandOf(n)]};
  });
}
// a country's spot on the map, on the side of the world that's nearest to x: the map repeats, so a flight can cross the Pacific
const suitSpot = (n, x = 0) => { const p = SUIT_PLACES[n]; return {x: p.x + 360 * Math.round((x - p.x) / 360), y: p.y}; };
const suitAround = p => [p, {x: p.x - 13, y: p.y - 9}, {x: p.x + 13, y: p.y + 9}];
function suitFrame(points){ // the view that shows all of these spots, with room for their names
  const xs = points.map(p => p.x), ys = points.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const side = 58, top = 56, bottom = 66, s = Math.min((suitW - side * 2) / Math.max(x1 - x0, 1), Math.max(40, suitH - top - bottom) / Math.max(y1 - y0, 1), 9);
  return {x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (bottom - top) / 2 / s, s};
}
const suitWanted = () => suitFrame(CHASE.phase === 'landed' ? suitAround(CHASE.at) : [CHASE.at, ...CHASE.flights.filter(f => !f.no).map(f => f.at)]);
const suitBend = (a, b, t) => { // a curved way from a to b
  const u = 1 - t, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.min(28, Math.abs(b.x - a.x) * .22 + 2);
  return {x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y};
};
const suitAim = (a, b, t) => { const p = suitBend(a, b, Math.max(0, t - .01)), q = suitBend(a, b, Math.min(1, t + .01)); return Math.atan2(q.y - p.y, q.x - p.x); };
const suitPx = p => ({x: (p.x - suitView.x) * suitView.s + suitW / 2, y: (p.y - suitView.y) * suitView.s + suitH / 2});
const SUIT_PLANE = new Path2D('M20 0C20-2.5 16-3.5 12-3.5H5L-4-17h-5l4 13.5h-7L-16-9h-4l2.5 9L-20 9h4l4-5.5h7L-9 17h5L5 3.5h7C16 3.5 20 2.5 20 0z');

function suitDraw(plane){ // plane: where it is while it flies ({x, y, a: which way it points, z: how big})
  if(!CHASE) return;
  const c = suitC, V = suitView, R = CHASE, base = () => c.setTransform(suitDpr, 0, 0, suitDpr, 0, 0);
  const picking = R.phase === 'pick', sel = picking ? R.pick : null, open = new Set(R.phase === 'landed' ? [] : R.flights.filter(f => !f.no).map(f => f.n)), been = new Set([R.start, ...R.trail.map(t => t.n)]);
  base(); c.fillStyle = '#8ed3e2'; c.fillRect(0, 0, suitW, suitH); c.lineJoin = 'round';
  const half = suitW / 2 / V.s, tall = suitH / 2 / V.s, m = 5 / V.s;
  for(let k = Math.floor((V.x - half + 180) / 360); k <= Math.floor((V.x + half + 180) / 360); k++){ // every copy of the world that shows
    const x = V.x - k * 360, seen = suitLand.filter(({box: b}) => b[2] > x - half - m && b[0] < x + half + m && b[3] > V.y - tall - m && b[1] < V.y + tall + m); // only what's on the screen, to keep the flight smooth
    c.setTransform(suitDpr * V.s, 0, 0, suitDpr * V.s, suitDpr * (suitW / 2 + (k * 360 - V.x) * V.s), suitDpr * (suitH / 2 - V.y * V.s));
    c.strokeStyle = '#b9e6ec'; c.lineWidth = 7 / V.s; for(const l of seen) c.stroke(l.edge);
    for(const l of seen){ c.fillStyle = l.n === sel ? SUIT_GO : open.has(l.n) || been.has(l.n) ? SUIT_COLOR[SUIT_PLACES[l.n].group] : l.sand; c.fill(l.fill); }
    c.strokeStyle = '#b8925a'; c.lineWidth = .8 / V.s; for(const l of seen) c.stroke(l.edge);
    c.strokeStyle = SUIT_DARK; c.lineWidth = 1.8 / V.s; for(const l of seen) if(l.n === sel || open.has(l.n)) c.stroke(l.edge);
  }
  base();
  const way = (a, b, color, dash) => { c.beginPath(); for(let i = 0; i <= 30; i++){ const q = suitPx(suitBend(a, b, i / 30)); if(i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
    c.strokeStyle = color; c.lineWidth = 3.5; c.lineCap = 'round'; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
  for(const t of R.trail) way(t.from, t.to, 'rgb(12 74 99 / .55)', [1, 7]);
  const to = R.flights.find(f => f.n === sel);
  if(to) way(R.at, to.at, '#0c4a63', [9, 8]);
  const lines = picking ? R.clues.slice(0, R.shown).filter(x => x.line).flatMap(x => suitLine(x.line)) : [];
  suitPins = []; if(picking) suitNames(sel, lines);
  if(R.phase !== 'landed'){
    const p = plane || {...R.at, a: to ? suitAim(R.at, to.at, 0) : -.6, z: 1}, q = suitPx(p);
    c.save(); c.translate(q.x, q.y); c.rotate(p.a); c.scale(p.z, p.z); c.lineWidth = 5; c.strokeStyle = SUIT_DARK; c.stroke(SUIT_PLANE); c.fillStyle = '#fff'; c.fill(SUIT_PLANE); c.restore();
  } else {
    const q = suitPx(R.at), dot = (r, color) => { c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fillStyle = color; c.fill(); };
    dot(12.5, SUIT_DARK); dot(9.5, SUIT_CARD); dot(4, SUIT_DARK);
    c.font = '700 18px "Alegreya Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = SUIT_CARD; c.strokeText(R.here, q.x, q.y + 26); c.fillStyle = SUIT_DARK; c.fillText(R.here, q.x, q.y + 26);
  }
}
// The equator, a tropic or the prime meridian, with its name beside it, off the pins and the plane. Gives back where the name is
function suitLine(name){
  const c = suitC, {lat, lng} = SUIT_LINES[name], label = name.replace('The ', '').replace(/^./, m => m.toUpperCase()), at = [];
  if(lat != null) at.push(suitPx({x: suitView.x, y: suitY(lat)}).y);
  else for(let k = -2; k <= 2; k++) at.push(suitPx({x: lng + k * 360, y: 0}).x); // every copy of the world
  const pins = [CHASE.at, ...CHASE.flights.map(f => f.at)].map(suitPx), boxes = [];
  c.font = '800 14px "Alegreya Sans"'; const w = c.measureText(label).width; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineCap = 'butt';
  for(const p of at){
    const path = () => { c.beginPath(); if(lat != null){ c.moveTo(0, p); c.lineTo(suitW, p); } else { c.moveTo(p, 0); c.lineTo(p, suitH); } c.stroke(); };
    c.strokeStyle = '#fff'; c.lineWidth = 5; path(); c.strokeStyle = '#b3261e'; c.lineWidth = 2.5; c.setLineDash([9, 6]); path(); c.setLineDash([]);
    const spots = lat != null ? [p - 11, p + 11].flatMap(y => [0, .25, .5, .75, 1].map(k => [8 + k * (suitW - w - 16), y])) : [30, 50, 70, 90, suitH - 32].flatMap(y => [[p + 7, y], [p - 7 - w, y]]);
    const [x, y] = spots.find(([x, y]) => !pins.some(q => q.x > x - 21 && q.x < x + w + 21 && Math.abs(q.y - y) < 29)) || spots[0]; boxes.push([x - 2, y - 9, w + 4, 18]);
    c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.strokeText(label, x, y); c.fillStyle = '#b3261e'; c.fillText(label, x, y);
  }
  return boxes;
}
// Where each name goes: the free spot closest to its pin, off the other names, the pins, the plane and the names of lines (lines). A name that finds
// no room goes first on the next try, and the try with the fewest left over wins
function suitSpots(list, lines){ // [{n, x, y, w}] -> {n: [x, y, wide, tall]}
  const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const here = suitPx(CHASE.at), h = 26, pins = [...lines, [here.x - 19, here.y - 19, 38, 38], ...list.map(p => [p.x - 11, p.y - 11, 22, 22])];
  const room = new Map(list.map(p => {
    const w = p.w, near = [[-w / 2, 14], [-w / 2, -14 - h], [14, -13], [-14 - w, -13]], far = [];
    for(let dx = -156; dx <= 156; dx += 12) for(let dy = -112; dy <= 112; dy += 7) far.push([dx - w / 2, dy - h / 2]);
    const off = ([dx, dy]) => Math.hypot(Math.max(dx, 0, -dx - w), Math.max(dy, 0, -dy - h)) + Math.abs(dx + w / 2) / 50;
    const spots = [...near, ...far.sort((a, b) => off(a) - off(b))].map(([dx, dy]) => [Math.max(5, Math.min(suitW - w - 5, p.x + dx)), Math.max(24, Math.min(suitH - h - 23, p.y + dy)), w, h]);
    return [p, spots.filter(s => !pins.some(z => hit(s, z)))];
  }));
  let order = [...list], best = null;
  for(let i = 0; i < 6; i++){
    const at = {}, full = [], left = [];
    for(const p of order){ const s = room.get(p).find(s => !full.some(z => hit(s, z))); if(s){ at[p.n] = s; full.push(s); } else left.push(p); }
    if(!best || left.length < best.left.length) best = {at, left};
    if(!left.length) break;
    order = [...left, ...order.filter(p => !left.includes(p))];
  }
  for(const p of best.left) best.at[p.n] = room.get(p)[0] || [Math.max(5, Math.min(suitW - p.w - 5, p.x - p.w / 2)), Math.max(24, Math.min(suitH - h - 23, p.y + 14)), p.w, h];
  return best.at;
}
// a pin and a name for each flight, with a line between them when the name had to move away
function suitNames(sel, lines){
  const c = suitC; c.font = '700 16px "Alegreya Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'round';
  const list = CHASE.flights.map(f => ({n: f.n, no: f.no, ...suitPx(f.at), w: c.measureText(f.n).width + 18})), at = suitSpots(list, lines);
  const line = p => { const b = at[p.n], x = Math.max(b[0] + 9, Math.min(b[0] + b[2] - 9, p.x)), y = Math.max(b[1] + 9, Math.min(b[1] + b[3] - 9, p.y)); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke(); };
  c.lineWidth = 5; c.strokeStyle = SUIT_CARD; list.forEach(line); c.lineWidth = 2; c.strokeStyle = SUIT_DARK; list.forEach(line);
  for(const p of list.sort((a, b) => (a.n === sel) - (b.n === sel))){ // the one picked is on top
    const on = p.n === sel, box = at[p.n];
    c.globalAlpha = p.no ? .55 : 1; c.strokeStyle = SUIT_DARK;
    c.beginPath(); c.arc(p.x, p.y, on ? 11 : 9, 0, 7); c.fillStyle = p.no ? '#cfc6ae' : on ? SUIT_GO : SUIT_CARD; c.fill(); c.lineWidth = 3; c.stroke();
    c.beginPath(); if(c.roundRect) c.roundRect(...box, 9); else c.rect(...box); c.fillStyle = on ? '#0c4a63' : SUIT_CARD; c.fill(); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = on ? '#fff' : SUIT_DARK; c.fillText(p.n, box[0] + box[2] / 2, box[1] + box[3] / 2 + 1); c.globalAlpha = 1;
    if(!p.no) suitPins.push({n: p.n, x: p.x, y: p.y, box});
  }
}
// One movement at a time: a new one takes over from the last. Leaving the game stops it (suitMove = null)
function suitRun(ms, step, done){
  const mine = suitMove = {}, t0 = performance.now(), last = reduceMotion ? 1 : ms;
  requestAnimationFrame(function go(now){
    if(suitMove !== mine) return;
    const t = Math.min(1, Math.max(0, now - t0) / last); step(t);
    if(t < 1) requestAnimationFrame(go); else { suitMove = null; if(done) done(); }
  });
}
const suitEase = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
const suitBetween = (a, b, t) => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s * (b.s / a.s) ** t});
function suitLook(ms){ const a = {...suitView}, b = suitWanted(); suitRun(ms, t => { suitView = suitBetween(a, b, suitEase(t)); suitDraw(); }); }
function suitMeasure(){
  const r = suitCv.getBoundingClientRect(); if(!r.width || !r.height) return false;
  suitW = r.width; suitH = r.height; suitDpr = Math.min(2, devicePixelRatio || 1); suitCv.width = suitW * suitDpr; suitCv.height = suitH * suitDpr; return true;
}
if('ResizeObserver' in window) new ResizeObserver(() => { // the clues below take more or less room, or the screen was turned
  if(!CHASE || !suitMeasure() || CHASE.phase === 'fly') return;
  suitMove = null; suitView = suitWanted(); suitDraw();
}).observe(suitCv);
suitCv.addEventListener('click', e => { // the pin or name nearest to the finger
  if(!CHASE || CHASE.phase !== 'pick') return;
  const r = suitCv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const far = p => Math.min(Math.hypot(p.x - x, p.y - y), Math.hypot(Math.max(p.box[0] - x, 0, x - p.box[0] - p.box[2]), Math.max(p.box[1] - y, 0, y - p.box[1] - p.box[3])));
  const best = suitPins.map(p => ({n: p.n, d: far(p)})).sort((a, b) => a.d - b.d)[0];
  if(best && best.d < 36) suitChoose(best.n);
});

/* ---------- the chase ---------- */
// {level, route, start, here, at, stop, wrong, flown, trail, things, names, no, flights, clues, shown, pick, phase: 'pick', 'fly' or 'landed'}
let CHASE = null, suitOwner = Math.floor(Math.random() * SUIT_OWNERS.length);
const suitCard = () => `<button class="passbtn" id="suitcaseBtn"><span class="pi" aria-hidden="true">${ICON.suitcase}</span>
    <span class="pt">Lost Suitcase</span><span class="pd">Follow the clues around the world and catch it!</span></button>`;
const suitQuiet = () => { if(CAN_SAY) speechSynthesis.cancel(); };
const suitTitle = () => `${SUIT_OWNERS[suitOwner]}'s suitcase`;
function suitPart(id){ ['suitStart', 'suitGame', 'suitEnd'].forEach(x => { $(x).hidden = x !== id; }); }
function openSuitcase(){
  showScreen('scrSuitcase');
  pushLayer(() => { holdScreen(); CHASE = null; suitMove = null; suitQuiet(); showScreen('scrHome'); renderHome(); });
  suitStart();
  screenReady('scrSuitcase');
  suitLoad().catch(() => {}); // get everything ready while the player picks a level
}
// Every chase begins here, so the player always meets the animal that lost its suitcase: a different one from last time
function suitStart(){
  CHASE = null; suitMove = null;
  suitOwner = (suitOwner + 1 + Math.floor(Math.random() * (SUIT_OWNERS.length - 1))) % SUIT_OWNERS.length;
  suitPart('suitStart');
  $('suitHall').innerHTML = '<div id="suitBelt"></div>' + suitPic();
  $('suitWho').innerHTML = `${avatar({avatar: suitOwner}, true)}<span>${suitTitle()} got on the wrong plane! Follow the clues and catch it.</span>`;
  const kept = player.suitcase || {};
  $('suitLevels').innerHTML = Object.entries(SUIT_LEVELS).map(([id, l]) => `<button data-level="${id}"><b>${l.name}</b><span>${l.about}</span>${kept[id] ? `<small>Caught ${kept[id].n === 1 ? 'once' : `${kept[id].n} times`}</small>` : ''}</button>`).join('');
}
async function suitBegin(level){
  const open = layers.length;
  try{ await suitLoad(); }
  catch(e){ if(!$('suitStart').hidden) $('suitWho').textContent = 'The map could not load. Check your internet connection, then try again.'; return; }
  if($('scrSuitcase').hidden || layers.length !== open || (CHASE && CHASE.phase !== 'done')) return; // left, or tapped twice, meanwhile
  const all = Object.keys(SUIT_PLACES), set = window.WGQ_TEST && WGQ_TEST.suitRoute, start = set ? set[0] : all[Math.floor(Math.random() * all.length)]; // tests can set the way it goes
  CHASE = {level, route: set ? set.slice(1) : suitRoute(start, level), start, here: start, at: suitSpot(start), stop: 0, wrong: 0, flown: 0, trail: [], things: shuffle(SUIT_THINGS.map((_, i) => i)).slice(0, SUIT_STOPS - 1), flights: []};
  suitPart('suitGame'); $('suitTitle').textContent = suitTitle(); suitSound(); newClimb();
  suitMeasure(); suitView = {...CHASE.at, s: 2}; suitStop();
}
function suitStop(){ // a new stop: new clues, new flights
  const R = CHASE, n = R.route[R.stop];
  R.clues = suitClues(n, R.level, R.clues && R.clues[0].kind); R.names = suitFlights(n, R.clues); R.shown = 1; R.no = new Set();
  suitAsk(true); suitLook(900);
}
function suitAsk(fresh){ // pick a flight, from wherever the plane is now
  const R = CHASE; R.phase = 'pick'; R.pick = null;
  R.flights = R.names.filter(n => n !== R.here).map(n => ({n, no: R.no.has(n), at: suitSpot(n, R.at.x)}));
  suitTop(); suitPaint(fresh);
}
function suitTop(){ // what it has left behind so far, and the suitcase waiting at the end
  const R = CHASE, last = SUIT_STOPS - 1;
  $('suitFound').innerHTML = Array.from({length: SUIT_STOPS}, (_, i) => i < Math.min(R.stop, last) ? `<i class="on${i === R.stop - 1 && R.phase === 'landed' && R.here === R.route[i] ? ' fresh' : ''}">${suitThing(R.things[i])}</i>`
    : i === last ? `<i class="last${R.stop > last ? ' on' : R.stop === i ? ' now' : ''}">${suitPic()}</i>` : `<i class="${i === R.stop ? 'now' : ''}">${i + 1}</i>`).join('');
  $('suitFound').setAttribute('aria-label', `Stop ${Math.min(R.stop + 1, SUIT_STOPS)} of ${SUIT_STOPS}`);
}
function suitPaint(fresh){ // the clues so far (fresh: the newest has just come), and the flights
  const R = CHASE, more = R.shown < R.clues.length, clues = R.clues.slice(0, R.shown);
  const parts = clues.flatMap(c => [...(c.say || [c.small, c.text]), '.']);
  $('suitSheet').innerHTML = `<div class="shead"><h2 tabindex="-1">Where did it go?</h2>${sayBtn('the clues', parts)}${more ? '<button id="suitMore">Another clue</button>' : ''}</div>
    <ul id="suitClues">${clues.map((c, i) => `<li${fresh && i === R.shown - 1 ? ' class="new"' : ''}>${c.img ? `<img src="${c.img}" alt="${c.flag ? 'A flag' : ''}"${c.flag ? ' class="sflag"' : ''} draggable="false">` : ''}<span><small>${esc(c.small)}</small><b>${esc(c.text)}</b></span></li>`).join('')}</ul>
    <div id="suitFlights"${R.names.length === 4 ? ' class="four"' : ''}>${R.names.map(n => `<button data-fly="${esc(n)}" aria-pressed="${n === R.pick}"${R.no.has(n) ? ' disabled class="no"' : ''}>${esc(n)}</button>`).join('')}</div>
    ${R.pick ? `<button class="primary sgo" id="suitGo">Fly to ${esc(suitThe(R.pick))}</button>` : '<p id="suitHint">Pick a flight here or on the map.</p>'}`;
  $('suitClues').scrollTop = 1e4; // the newest, when they don't all fit
}
$('suitSheet').addEventListener('click', e => {
  const R = CHASE, b = e.target.closest('button'); if(!R || !b) return;
  if(b.dataset.fly){ suitChoose(b.dataset.fly); const again = $('suitSheet').querySelector(`[data-fly="${CSS.escape(b.dataset.fly)}"]`); if(again) again.focus({preventScroll:true}); }
  else if(b.id === 'suitMore' && R.phase === 'pick'){ sound('tap'); R.shown++; suitPaint(true); $('suitSheet').querySelector('h2').focus({preventScroll:true}); if(!suitMove) suitDraw(); }
  else if(b.id === 'suitGo' && R.phase === 'pick') suitFly();
  else if(b.id === 'suitOn' && R.phase === 'landed'){ sound('tap');
    if(R.stop === SUIT_STOPS) suitFinish();
    else if(R.here === R.route[R.stop - 1]) suitStop();
    else { suitAsk(R.newClue); suitLook(700); } }
});
function suitChoose(n){
  if(CHASE.phase !== 'pick' || CHASE.no.has(n)) return;
  sound('tap'); CHASE.pick = n; suitPaint(); if(!suitMove) suitLook(300);
}
function suitFly(){
  const R = CHASE, n = R.pick, a = R.at, b = R.flights.find(f => f.n === n).at, from = {...suitView}, wide = suitFrame([a, b]), close = suitFrame(suitAround(b));
  R.phase = 'fly'; suitQuiet(); sound('fly');
  $('suitSheet').querySelectorAll('button').forEach(x => { x.disabled = x.id !== 'suitGo'; }); $('suitGo').textContent = 'Up, up and away!';
  suitRun(2100, t => { // out until both countries show, across, and in on the new one
    const e = suitEase(t); suitView = t < .35 ? suitBetween(from, wide, suitEase(t / .35)) : t > .6 ? suitBetween(wide, close, suitEase((t - .6) / .4)) : wide;
    suitDraw({...suitBend(a, b, e), a: suitAim(a, b, e), z: 1 + .55 * Math.sin(Math.PI * e)});
  }, () => suitArrive(n, a, b));
}
function suitArrive(n, from, to){
  const R = CHASE, right = n === R.route[R.stop], last = right && R.stop === SUIT_STOPS - 1, flag = suitFlagImg(n), name = esc(suitThe(n));
  R.flown++; R.trail.push({n, from, to}); R.here = n; R.at = to; R.phase = 'landed';
  let pic, title, text;
  if(right){
    const thing = R.things[R.stop]; R.stop++; sound('right', SUIT_STOPS - R.stop);
    pic = last ? suitPic(R.route, true) : suitThing(thing); title = last ? 'You caught it!' : 'It was here!';
    text = last ? `The suitcase was hiding in ${name}.` : `The suitcase left ${SUIT_THINGS[thing][0]} behind in ${name}.`;
  } else {
    R.wrong++; R.no.add(n); sound('wrong'); R.newClue = R.shown < R.clues.length; if(R.newClue) R.shown++;
    pic = avatar({avatar: suitOwner}, true); title = 'No suitcase here'; text = `It didn't go to ${name}. ${R.newClue ? 'Here comes another clue.' : 'Try a different flight.'}`;
  }
  const fact = SUIT_PLACES[n].fact;
  $('suitSheet').innerHTML = `<div class="sland"><div class="spic${last ? ' caught' : ''}">${pic}</div><h2 tabindex="-1">${title}</h2><p>${flag}${text}</p></div>
    <div class="sfact"><span>${esc(fact)}</span>${sayBtn('the fun fact', [fact])}</div>
    <button class="primary sgo" id="suitOn">${last ? 'Open the suitcase' : right ? 'Keep chasing' : 'Keep looking'}</button>`;
  $('suitSheet').scrollTop = 0; $('suitSheet').querySelector('h2').focus({preventScroll:true});
  suitTop(); suitLook(400);
}
async function suitFinish(){
  const R = CHASE, stars = R.wrong === 0 ? 3 : R.wrong < 3 ? 2 : 1; R.phase = 'done';
  const kept = (player.suitcase || {})[R.level] || {n: 0};
  player.suitcase = {...(player.suitcase || {}), [R.level]: {n: kept.n + 1, best: Math.min(R.wrong, kept.best == null ? 99 : kept.best)}}; // best: the fewest wrong flights
  if(!R.wrong) player.feats = {...(player.feats || {}), suitcase: true};
  suitPart('suitEnd'); $('suitEnd').scrollTop = 0;
  $('suitEndH').innerHTML = `${avatar({avatar: suitOwner}, true)}<span>${SUIT_OWNERS[suitOwner]} says thank you!</span>`;
  $('suitEndP').textContent = R.wrong ? `You caught it in ${R.flown} flights. Can you do it in ${SUIT_STOPS}?` : `Only ${SUIT_STOPS} flights. That's the fewest you can do it in!`;
  $('suitOpen').innerHTML = suitOpen(R.things, R.route);
  $('suitWent').innerHTML = R.route.map(n => `<li>${suitFlagImg(n)}${esc(n)}</li>`).join('');
  showStars($('suitStars'), stars); sound('done'); if(stars === 3) confetti();
  $('suitEndH').focus({preventScroll:true});
  await DB.put('players', player); checkBadges();
}
function suitSound(){ const on = !!player.prefs.sound; $('suitSnd').innerHTML = on ? ICON.music : ICON.musicOff; $('suitSnd').setAttribute('aria-pressed', String(on)); }
$('suitSnd').onclick = async () => { player.prefs.sound = !player.prefs.sound; suitSound(); sound('tap'); await DB.put('players', player); };
$('suitBack').onclick = $('suitBack2').onclick = $('suitHome').onclick = () => popLayer();
$('suitAgain').onclick = () => { const {level} = CHASE; sound('tap'); suitQuiet(); suitStart(); $('suitLevels').querySelector(`[data-level="${level}"]`).focus({preventScroll:true}); };
$('suitLevels').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if(b){ sound('tap'); suitBegin(b.dataset.level); } });
$('homeGroups').addEventListener('click', e => { if(e.target.closest('#suitcaseBtn')) openSuitcase(); });
