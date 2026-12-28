// World Geography Quiz: The badges' pictures.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== badge pictures ===================== */
// Every picture is drawn here, on a 64 by 64 square, with the same dark outline. A place's badges (15-daily.js) show the
// place's own map in its color, with a small picture in the corner for what was learned there.
const BADGE_LINE = 'stroke="#2a2233" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const drawn = d => `<svg viewBox="0 0 64 64" aria-hidden="true"><g ${BADGE_LINE}>${d}</g></svg>`;
const badgeFlame = (x, s) => `<g transform="translate(${x} 0) scale(${s})"><path d="M31 3c2 11 18 18 18 35A18 18 0 0 1 31 58 18 18 0 0 1 13 39c0-8 4.5-13 7.5-17.5 1.5 4 3.5 6 6.5 7.5-1-10-.5-18.5 4-26z" fill="#ff7a2f"/><path d="M31 31c1 6 8.5 8.5 8.5 16a8.5 8.5 0 0 1-17 .5C22.5 41 29 38.5 31 31z" fill="#ffd84d" stroke="none"/></g>`;
const badgeRibbon = (t, c = '#17708f') => `<path d="M9 44h46l-5 7.5 5 7.5H9l5-7.5z" fill="${c}"/><text x="32" y="56" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff" stroke="none" font-family="Alegreya Sans,sans-serif">${t}</text>`;
const BADGE_STAR = 'M32 4l8.4 17.6 19.2 2.6-14 13.4 3.5 19.1L32 47.4l-17.1 9.3 3.5-19.1-14-13.4 19.2-2.6z';
const BADGE_PIC = {
  first: drawn('<path d="M7 58l13-34 21 21z" fill="#ffc93c"/><path d="M13.5 41l11.5 11.5M17.5 30.5 34.5 47.5" stroke="#e2574c" stroke-width="4"/><ellipse cx="30.5" cy="34.5" rx="5" ry="14.5" transform="rotate(-45 30.5 34.5)" fill="#fff3d0"/><path d="M34 27c-3-7 5-9 2-17M40 33c6 2 7-7 15-4" fill="none" stroke="#17708f" stroke-width="3.5"/><g stroke-width="1.5"><circle cx="50" cy="12" r="4" fill="#e2574c"/><circle cx="24" cy="12" r="3" fill="#62c98a"/><circle cx="55" cy="44" r="3.5" fill="#b7a3f5"/><path d="M42 18l5 2-3 5zM57 21l-1 6-5-3z" fill="#74bdf5"/></g>'),
  perfect: drawn(`<path d="${BADGE_STAR}" fill="#ffc93c"/><path d="M32 12l5.5 12 12.5 2" fill="none" stroke="#fff3b8" stroke-width="3.5"/><circle cx="25" cy="31" r="1.8" fill="#2a2233"/><circle cx="39" cy="31" r="1.8" fill="#2a2233"/><path d="M26 37c3.5 4 8.5 4 12 0" fill="none"/>`),
  speed: drawn('<path d="M38 3 12 36h15l-5 25 30-36H35z" fill="#ffc93c"/><path d="M34 12 21 31" stroke="#fff3b8" stroke-width="3.5"/><path d="M3 20h12M2 46h11M50 48h11" stroke="#17708f" stroke-width="3"/>'),
  explorer: drawn('<circle cx="32" cy="8" r="4.5" fill="#fff" /><circle cx="32" cy="35" r="24" fill="#ff9f3f"/><circle cx="32" cy="35" r="18" fill="#fff8e8"/><path d="M32 20v3M32 47v3M17 35h3M44 35h3"/><path d="M41 26 35.5 38.5 28.5 31.5z" fill="#e2574c"/><path d="M23 44l5.5-12.5 7 7z" fill="#74bdf5"/>'),
  daily1: drawn('<rect x="7" y="11" width="50" height="46" rx="6" fill="#fff"/><path d="M7 24V17a6 6 0 0 1 6-6h38a6 6 0 0 1 6 6v7z" fill="#e2574c"/><path d="M20 6v10M44 6v10" stroke-width="4"/><path d="M20 40l9 9 16-17" fill="none" stroke="#1f8a57" stroke-width="6"/>'),
  daily10: drawn('<circle cx="32" cy="32" r="27" fill="#e2574c"/><circle cx="32" cy="32" r="19.5" fill="#fff"/><circle cx="32" cy="32" r="12" fill="#e2574c"/><circle cx="32" cy="32" r="4.5" fill="#fff"/><path d="M32 32 53 11" stroke-width="4"/><path d="M50 14l1-8 5-4 .5 5.5L62 8l-4 5z" fill="#74bdf5"/>'),
  streak3: drawn(badgeFlame(4, .9) + badgeRibbon('3 days')), streak7: drawn(badgeFlame(-8, .82) + badgeFlame(19, .82) + badgeRibbon('7 days', '#7a4fc0')),
  streak30: drawn('<path d="M16 12H6c0 12 5 18 13 19M48 12h10c0 12-5 18-13 19" fill="none" stroke-width="4"/><path d="M15 5h34v16c0 12-7 20-17 20S15 33 15 21z" fill="#ffc93c"/><path d="M22 10v11c0 5 2 9 4 11" fill="none" stroke="#fff3b8" stroke-width="3.5"/><path d="M28 40h8v7h-8z" fill="#e0a21c"/>' + badgeRibbon('30 days', '#c8402b')),
  clock20: drawn('<path d="M27 4h10v7H27z" fill="#e2574c"/><path d="M48 13l5 5" stroke-width="5"/><circle cx="32" cy="36" r="24" fill="#17708f"/><circle cx="32" cy="36" r="17.5" fill="#fff"/><path d="M32 36V18.5a17.5 17.5 0 0 1 15 26.5z" fill="#ffc93c"/><circle cx="32" cy="36" r="2.5" fill="#2a2233"/>'),
  detective: drawn('<path d="M12 60c0-12 8-17 20-17s20 5 20 17z" fill="#b98a55"/><path d="M26 44l6 9 6-9z" fill="#fff"/><circle cx="32" cy="33" r="13" fill="#ffd9b0"/><path d="M16 23c1-12 7-18 16-18s15 6 16 18z" fill="#8a6238"/><path d="M8 24c8-4 40-4 48 0-6 5-42 5-48 0z" fill="#a87a48"/><path d="M17.5 18h29" stroke="#e2574c" stroke-width="4"/><circle cx="26" cy="34" r="1.7" fill="#2a2233"/><path d="M28 41c2.5 1.5 5 1.5 8 0" fill="none"/><circle cx="41" cy="35" r="8" fill="#cfeef7"/><circle cx="40" cy="34.5" r="2.6" fill="#2a2233"/><path d="M47 41l9 10" stroke-width="5"/>'),
  suitcase: drawn('<path d="M23 18v-7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7" fill="none" stroke-width="7"/><path d="M23 18v-7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7" fill="none" stroke="#ffc93c" stroke-width="3.5"/><path d="M17 58v3M47 58v3" stroke-width="5"/><rect x="5" y="17" width="54" height="41" rx="8" fill="#e2574c"/><path d="M13 18h5v39h-5zM46 18h5v39h-5z" fill="#a83530" stroke="none"/><circle cx="26" cy="31" r="5" fill="#fff"/><circle cx="38" cy="31" r="5" fill="#fff"/><circle cx="26.5" cy="31.5" r="2" fill="#2a2233" stroke="none"/><circle cx="38.5" cy="31.5" r="2" fill="#2a2233" stroke="none"/><path d="M26 41q6 8 12 0z" fill="#7c1f22"/>'),
  secret: drawn('<path d="M32 4l24 8v18c0 15-10 25-24 30C18 55 8 45 8 30V12z" fill="#8f7fd6"/><path d="M32 4l24 8v18c0 15-10 25-24 30z" fill="#7a68c8" stroke="none"/><path d="M24 25c0-11 17-11 17 0 0 7-8.5 7-8.5 14" fill="none" stroke="#fff" stroke-width="5.5"/><circle cx="32.5" cy="47.5" r="1.8" fill="#fff" stroke="#fff" stroke-width="3"/>'),
  // the secret badges, seen only once they're earned
  flawless: drawn('<path d="M16 8h32l12 17-28 33L4 25z" fill="#74bdf5"/><path d="M16 8 22 25 32 8 42 25 48 8M4 25h56M22 25l10 33 10-33" fill="#cfeef7"/><path d="M52 3v8M48 7h8M7 44v7M3.5 47.5h7" stroke="#ffc93c" stroke-width="3"/>'),
  sweep: drawn('<path d="M53 5 32 31" stroke-width="7"/><path d="M53 5 32 31" stroke="#c98a4a" stroke-width="3.5"/><path d="M25 25 39 37l-3 6L20 30z" fill="#e2574c"/><path d="M20 30 36 43c-3 9-9 14-18 17L5 49c8-3 13-9 15-19z" fill="#ffc93c"/><path d="M23 37 12 53M29.5 42 20 57" stroke-width="1.7"/><path d="M50 36v9M45.5 40.5h9M54 52v6M51 55h6" stroke="#17708f" stroke-width="3"/>'),
  lightning: drawn('<path d="M35 28 20 46h10l-5 15 19-21H33l7-12z" fill="#ffc93c"/><path d="M17 36C8 36 4 30 5 24c1-5 5-8 10-8C17 8 23 4 31 4c8 0 14 5 15 12 7-1 13 4 13 10s-5 10-12 10z" fill="#b7a3f5"/><path d="M14 22c1-3 3-4 6-4M25 11c2-2 4-2 6-2" fill="none" stroke="#fff" stroke-width="3"/><path d="M12 44l-3 7M52 43l-3 7" stroke="#17708f" stroke-width="3"/>'),
  globetrotter: drawn('<circle cx="30" cy="36" r="23" fill="#8ed3e2"/><path d="M12 26c6-9 15-8 16-2s-7 6-7 12-5 5-9 1c-2-3-2-7 0-11zM34 40c6-4 14-3 14 3s-6 12-12 13c-4-4 1-8-2-16z" fill="#62c98a"/><path d="M9 52C20 48 36 36 42 25" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 6"/><path d="M61 4c-3-3-7-1-10 2l-5 5-17-4-3 3 14 8-6 7-5-1-2 2 7 4 4 7 2-2-1-5 7-6 8 14 3-3-4-17 5-5c3-3 6-6 3-9z" fill="#fff"/>'),
  comeback: drawn('<path d="M8 58V40c0-6 4-9 8-12L22 9c1-4 4-6 8-6h8c4 0 6 3 5 6l-1 5c-1 3-4 4-7 4h-4l-1 11c5-4 11-6 17-4 8 2 13 9 12 17-1 9-8 16-18 16z" fill="#ffd0a0"/><path d="M34 3v8M39 4v7M30 29c0 5-2 8-6 10" fill="none"/><path d="M8 48h13v10H8z" fill="#e2574c"/><path d="M52 6v9M47.5 10.5h9" stroke="#ffc93c" stroke-width="3.5"/>'),
  worldtour: drawn('<path d="M21 53h22l4 8H17z" fill="#ffc93c"/><path d="M50 9a27 27 0 0 1-36 39" fill="none" stroke-width="7"/><path d="M50 9a27 27 0 0 1-36 39" fill="none" stroke="#ffc93c" stroke-width="3.5"/><circle cx="31" cy="27" r="20" fill="#8ed3e2"/><path d="M15 18c5-8 13-10 17-6s-4 7-6 11-1 6-5 5-8-4-6-10zM33 27c5-3 13-2 14 3-1 7-6 12-12 14-3-5 1-9-2-17z" fill="#62c98a"/><path d="M20 15c2-3 5-5 8-5.5" fill="none" stroke="#fff" stroke-width="2.5"/>')};
// the small pictures in the corner of a place's badge
const BADGE_CORNER = {
  flags: '<path d="M4 30V3" stroke-width="3"/><path d="M4 4c8-4 12 4 22 0v13c-10 4-14-4-22 0z" fill="#e2574c"/>',
  capitals: '<path d="M2 11 15 3l13 8z" fill="#ffc93c"/><path d="M5 12v12M11.5 12v12M18.5 12v12M25 12v12" stroke-width="3.5" stroke="#fff"/><path d="M5 12v12M11.5 12v12M18.5 12v12M25 12v12" stroke-width="1.2"/><path d="M2 24h26v4H2z" fill="#ffc93c"/>',
  cities: '<path d="M2 28V13h9v15zM11 28V4h9v24zM20 28V10h8v18z" fill="#ffc93c"/><path d="M14 9h3M14 14h3M14 19h3M5 18h3M23 15h2M23 20h2"/>',
  regions: '<path d="M2 3h13v12H2z" fill="#ff8577"/><path d="M15 3h13v12H15z" fill="#62c98a"/><path d="M2 15h13v12H2z" fill="#ffc93c"/><path d="M15 15h13v12H15z" fill="#b7a3f5"/>',
  lines: '<circle cx="15" cy="15" r="13" fill="#8ed3e2"/><path d="M2 15h26" stroke="#e2574c" stroke-width="3"/><path d="M4.5 8h21M4.5 22h21M15 2v26"/>',
  geo: '<path d="M1 27 11 8l6 10 4-6 9 15z" fill="#62c98a"/><path d="M7.5 15 11 8l3.7 6-3.7 2z" fill="#fff"/>',
  landmarks: '<path d="M4 29c5-6 7.5-14 9-25h4c1.5 11 4 19 9 25h-6c-1-5-9-5-10 0z" fill="#ff9f3f"/><path d="M9.5 18h11"/>'};
const cornerOf = t => t.landmarks ? 'landmarks' : t.flags ? 'flags' : t.showsItem ? 'capitals' : t.lines ? 'lines' : t.geo ? 'geo' : t.id === 'us-cities' ? 'cities' : /^us-(sub)?regions$/.test(t.id) ? 'regions' : '';
// The places' little maps are long drawings and there are over a hundred badges, so each map goes on the page once
// and every badge points to it.
async function badgeMaps(){
  await loadThumbs();
  if($('badgeMaps')) return;
  const box = document.createElement('div'); box.id = 'badgeMaps'; box.hidden = true;
  box.innerHTML = `<svg>${REGIONS.filter(r => THUMBS[r.map]).map(r => `<path id="bmap-${r.map}" d="${THUMBS[r.map].d}"/>`).join('')}</svg>`;
  document.body.appendChild(box);
}
// a badge's picture; call badgeMaps() before showing any
function badgePic(b){
  if(b.secret && !b.earned) return BADGE_PIC.secret;
  if(!b.group) return BADGE_PIC[b.id] || '';
  const map = REGIONS.find(r => r.name === b.group).map, m = THUMBS && THUMBS[map], corner = BADGE_CORNER[cornerOf(b.tour ? TOUR[b.tour] : TOPIC[b.topic])];
  const k = m ? 46 / Math.max(m.w, m.h) : 1;
  return `<svg class="bplace" data-place="${esc(b.group)}" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="16" ${BADGE_LINE}/>${m ? `<use href="#bmap-${map}" transform="translate(${(32 - m.w * k / 2).toFixed(2)} ${(32 - m.h * k / 2).toFixed(2)}) scale(${k.toFixed(4)})" stroke="#2a2233" stroke-width="${(.7 / k).toFixed(2)}" stroke-linejoin="round"/>` : ''}${corner ? `<g transform="translate(37 36) scale(.85)" ${BADGE_LINE}>${corner}</g>` : ''}</svg>`;
}
