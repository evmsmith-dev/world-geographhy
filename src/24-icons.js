// World Geography Quiz: The drawn icons, and the animals players pick as their picture.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== icons and animals ===================== */
// Line icons on a 24 by 24 square. They take the color of the words around them.
const lineIcon = d => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: lineIcon('<path d="M14.5 5 7.5 12l7 7"/>'),
  go: lineIcon('<path d="m9.5 5 7 7-7 7"/>'),
  check: lineIcon('<path d="m5 12.5 5 5L19.5 7"/>'),
  gear: lineIcon('<circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.6 2.5 1.7 1 2.5-.7 1.7 2.9-1.9 1.8v2l1.9 1.8-1.7 2.9-2.5-.7-1.7 1-.6 2.5h-3.4l-.6-2.5-1.7-1-2.5.7-1.7-2.9 1.9-1.8v-2L3.8 8.7l1.7-2.9 2.5.7 1.7-1z"/>'),
  home: lineIcon('<path d="M3.5 11.5 12 4l8.5 7.5M6 10v9.5h12V10"/>'),
  medal: lineIcon('<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5 6 3h4l2 5 2-5h4l-2.5 7.5"/>'),
  friends: lineIcon('<circle cx="8.5" cy="8" r="3.3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19.5c0-4 2.5-6 6-6s6 2 6 6M16.5 14.5c3 0 5 1.7 5 5"/>'),
  search: lineIcon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
  clock: lineIcon('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.8h5"/>'),
  book: lineIcon('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zm0 0v13"/>'),
  pin: lineIcon('<path d="M12 21C7.5 15 5.5 12.5 5.5 9.3a6.5 6.5 0 0 1 13 0C18.5 12.5 16.5 15 12 21z"/><circle cx="12" cy="9.5" r="2.2"/>'),
  target: lineIcon('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  pencil: lineIcon('<path d="M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19z"/>'),
  test: lineIcon('<path d="M6 4.5h12v16H6zM9.5 3h5v3h-5zM9 13l2.2 2.2L15.5 11"/>'),
  flag: lineIcon('<path d="M5 21V4c5-2.5 8 2.5 14 0v10c-6 2.5-9-2.5-14 0"/>'),
  hop: lineIcon('<path d="M4 16c0-11 8-11 8 0c0-11 8-11 8 0"/><circle cx="4" cy="18.5" r="1.6" fill="currentColor"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor"/><circle cx="20" cy="18.5" r="1.6" fill="currentColor"/>'),
  puzzle: lineIcon('<path d="M4 8h4.5a2.2 2.2 0 1 1 4 0H17v4.5a2.2 2.2 0 1 1 0 4V21H4z"/>'),
  world: lineIcon('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c-5.5 5-5.5 12 0 17 5.5-5 5.5-12 0-17z"/>'),
  passport: lineIcon('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10.5" r="3.5"/><path d="M9 17.5h6"/>'),
  pine: lineIcon('<path d="M12 3 7.5 9.5H10L5.5 16h13L14 9.5h2.5zM12 16v5"/>'),
  // World Heritage sites: our own medal (UNESCO's emblem isn't ours to use)
  heritage: '<svg class="icon heritage" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1f6f8b"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#ffe08a" stroke-width="1.2"/><path d="M12 5.6l1.9 4 4.4.6-3.2 3 .8 4.3-3.9-2.1-3.9 2.1.8-4.3-3.2-3 4.4-.6z" fill="#ffd95e"/></svg>',
  phone: lineIcon('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7v7m-2.8-2.8L12 14l2.8-2.8M10.5 18h3"/>'),
  speaker: lineIcon('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9c1.7 1.7 1.7 4.3 0 6M18.3 6.3c3.2 3.2 3.2 8.2 0 11.4"/>'),
  music: lineIcon('<path d="M9 18V5.5L19 3.5V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  musicOff: lineIcon('<path d="M9 18V9.5M9 5.5l10-2V13"/><circle cx="6.5" cy="18" r="2.5"/><path d="M3.5 3.5l17 17"/>'),
  share: lineIcon('<path d="M12 15V4M8 7.5 12 3.5l4 4M6 11.5H4.5v9h15v-9H18"/>'),
  map: lineIcon('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"/>'),
  undo: lineIcon('<path d="M8.5 5 4 9.5 8.5 14M4 9.5h10a5.5 5 0 0 1 0 10H9"/>'),
  bulb: lineIcon('<path d="M9 17c0-3-3.5-4-3.5-8a6.5 6.5 0 0 1 13 0c0 4-3.5 5-3.5 8zM10 20.5h4"/>'),
  suitcase: lineIcon('<rect x="3.5" y="8" width="17" height="11.5" rx="2.5"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M8 8v11.5M16 8v11.5"/>'),
  trophy: lineIcon('<path d="M7.5 4h9v6a4.5 4.5 0 0 1-9 0zM7.5 5.5H4c0 4 1.5 5.5 4 5.5M16.5 5.5H20c0 4-1.5 5.5-4 5.5M12 14.5V20M8 20.5h8"/>'),
  dice: lineIcon('<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.7 8.7h.01M15.3 8.7h.01M12 12h.01M8.7 15.3h.01M15.3 15.3h.01" stroke-width="3"/>'),
  flame: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 1.5c.8 4 6.5 6.5 6.5 12.7A7 7 0 0 1 12 22a7 7 0 0 1-7-7.5c0-3 1.6-4.7 2.7-6.3.6 1.5 1.3 2.2 2.3 2.6-.4-3.7.3-7 2.5-9.3z" fill="#ff7a2f" stroke="#5a1c08" stroke-width="1.1" stroke-linejoin="round"/><path d="M12.2 11.5c.4 2.2 3 3 3 5.7a3.2 3.2 0 0 1-6.4.2c0-2.2 2.3-3.2 3.4-5.9z" fill="#ffd84d"/></svg>',
};
// the icons written in index.html: <i data-icon="gear"></i>
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = ICON[el.dataset.icon]; });
const MODE_ICON = {flash: ICON.book, find: ICON.pin, practice: ICON.pencil, test: ICON.test};

// The players' animals on a 60 by 60 square, in the same order as AVATARS (02-topics.js), because a player's picture is
// saved as its place in that list. AVATARS is still used where a picture sits in the middle of a sentence.
const EYE = '#2a2233', eyes = (x, y, r = 2.8) => `<circle cx="${30 - x}" cy="${y}" r="${r}" fill="${EYE}"/><circle cx="${30 + x}" cy="${y}" r="${r}" fill="${EYE}"/>`;
const smile = (y, w = 5) => `<path d="M${30 - w} ${y}q${w} ${w} ${w * 2} 0" fill="none" stroke="${EYE}" stroke-width="2.2" stroke-linecap="round"/>`;
const ANIMALS = [
  /* fox */ '<path d="M12 12l11 8h14l11-8 1 20C47 44 38 52 30 54 22 52 13 44 11 32z" fill="#f0792b"/><path d="M11 32c7 0 14 5 19 12 5-7 12-12 19-12-2 12-11 20-19 22-8-2-17-10-19-22z" fill="#fff"/>' + eyes(8, 31) + `<path d="M26 45h8l-4 5z" fill="${EYE}"/><path d="M15 17l5 4-4 4zM45 17l-5 4 4 4z" fill="#7a2e12"/>`,
  /* panda */ `<circle cx="15" cy="16" r="7.5" fill="${EYE}"/><circle cx="45" cy="16" r="7.5" fill="${EYE}"/><ellipse cx="30" cy="33" rx="20" ry="18.5" fill="#fff"/><ellipse cx="21.5" cy="31" rx="5.5" ry="7" transform="rotate(28 21.5 31)" fill="${EYE}"/><ellipse cx="38.5" cy="31" rx="5.5" ry="7" transform="rotate(-28 38.5 31)" fill="${EYE}"/><circle cx="22.5" cy="30.5" r="2.2" fill="#fff"/><circle cx="37.5" cy="30.5" r="2.2" fill="#fff"/><ellipse cx="30" cy="38.5" rx="3.5" ry="2.5" fill="${EYE}"/>` + smile(43, 4),
  /* frog */ '<circle cx="18" cy="18" r="8.5" fill="#57b04a"/><circle cx="42" cy="18" r="8.5" fill="#57b04a"/><ellipse cx="30" cy="34" rx="22" ry="17" fill="#57b04a"/><circle cx="18" cy="17.5" r="5.5" fill="#fff"/><circle cx="42" cy="17.5" r="5.5" fill="#fff"/>' + eyes(12, 18) + `<path d="M15 36c6 9 24 9 30 0" fill="none" stroke="${EYE}" stroke-width="2.5" stroke-linecap="round"/><circle cx="14" cy="33" r="3" fill="#ff9a8c"/><circle cx="46" cy="33" r="3" fill="#ff9a8c"/><circle cx="27.5" cy="29" r="1" fill="${EYE}"/><circle cx="32.5" cy="29" r="1" fill="${EYE}"/>`,
  /* lion */ '<path d="M30 5l7 4 8-1 3 7 7 4-1 8 3 7-5 6-1 8-8 2-6 5-7-2-7 2-6-5-8-2-1-8-5-6 3-7-1-8 7-4 3-7 8 1z" fill="#b8622a"/><circle cx="30" cy="31" r="16.5" fill="#ffc75f"/><ellipse cx="30" cy="39" rx="8.5" ry="6" fill="#fff1d0"/>' + eyes(7.5, 29) + `<path d="M26 35h8l-4 4.5z" fill="${EYE}"/>` + smile(41, 3.5),
  /* penguin */ '<path d="M30 8c14 0 20 10 20 24 0 12-7 21-20 21s-20-9-20-21C10 18 16 8 30 8z" fill="#2f4a66"/><path d="M30 24c3-6 14-6 14 5 0 13-5 20-14 20s-14-7-14-20c0-11 11-11 14-5z" fill="#fff"/>' + eyes(7, 28) + '<path d="M24.5 33.5h11L30 41z" fill="#ffab2e"/><circle cx="19.5" cy="35" r="2.5" fill="#ffb9ae"/><circle cx="40.5" cy="35" r="2.5" fill="#ffb9ae"/>',
  /* turtle */ '<ellipse cx="13" cy="47" rx="6" ry="4.5" fill="#7cc46a"/><ellipse cx="35" cy="47" rx="6" ry="4.5" fill="#7cc46a"/><path d="M5 44C5 28 13 19 24 19s19 9 19 25z" fill="#2f8f6b"/><path d="M24 25l7 5-2.5 8h-9L17 30zM8 36l6-1 3 9M40 36l-6-1-3 9" fill="#57b98f" stroke="#1f6b4f" stroke-width="1.8" stroke-linejoin="round"/><path d="M40 44c-2-8-1-20 7-21 8 0 11 6 9 13-2 6-8 9-10 10z" fill="#7cc46a"/><circle cx="48.5" cy="30" r="2.7" fill="#2a2233"/><path d="M47 38c3 1 5 0 7-2" fill="none" stroke="#2a2233" stroke-width="2" stroke-linecap="round"/>',
  /* owl */ '<path d="M13 10l10 6h14l10-6 2 22c0 14-8 22-19 22S11 46 11 32z" fill="#7a5a43"/><path d="M20 40c2 9 5 13 10 14 5-1 8-5 10-14z" fill="#d9b991"/><circle cx="22" cy="29" r="9" fill="#fff"/><circle cx="38" cy="29" r="9" fill="#fff"/>' + eyes(7, 29, 4.2) + '<path d="M27 35h6l-3 6z" fill="#f5a623"/>',
  /* octopus */ '<path d="M12 28C12 14 20 7 30 7s18 7 18 21c0 5-2 8-2 12 0 5 7 4 8 8-5 4-12 2-14-3-1 5-1 8-5 9-3-2-3-5-5-9-2 4-2 7-5 9-4-1-4-4-5-9-2 5-9 7-14 3 1-4 8-3 8-8 0-4-2-7-2-12z" fill="#e8638c"/><circle cx="22" cy="28" r="5.5" fill="#fff"/><circle cx="38" cy="28" r="5.5" fill="#fff"/>' + eyes(7.5, 28.5) + smile(35.5, 4) + '<g fill="#f7a3bd"><circle cx="22" cy="15" r="2.5"/><circle cx="30" cy="12.5" r="1.8"/><circle cx="39" cy="17" r="2.2"/></g>',
  /* unicorn */ '<path d="M33 3l4 17h-9z" fill="#ffc93c"/><path d="M29.5 14.5l6.5-1.5" stroke="#c98a10" stroke-width="1.8"/><path d="M20 15l-3-9 9 6zM41 15l4-8-9 5z" fill="#fff"/><path d="M17 30c0-11 5-16 13.5-16S45 20 45 30c0 5-2 7-2 13s-5 11-12 11-12-5-12-11-2-8-2-13z" fill="#fff"/><path d="M27 13c-9-2-17 4-17 14 0 5-3 7-5 9 4 2 8 1 10-1 0 5-2 8-4 10 6 1 11-3 11-9 0-9 8-10 5-23z" fill="#b483e6"/><path d="M27 13c-5 1-9 5-10 12-1 5-3 8-6 10" fill="none" stroke="#ff8fbf" stroke-width="3" stroke-linecap="round"/><ellipse cx="31" cy="46" rx="9" ry="6.5" fill="#ffd3e2"/><circle cx="26.5" cy="31" r="2.8" fill="#2a2233"/><circle cx="38.5" cy="31" r="2.8" fill="#2a2233"/><circle cx="27.5" cy="45" r="1.2" fill="#2a2233"/><circle cx="34.5" cy="45" r="1.2" fill="#2a2233"/>',
  /* bee */ '<ellipse cx="17" cy="20" rx="11" ry="8" transform="rotate(35 17 20)" fill="#dff3fb" stroke="#8fc6dc" stroke-width="1.5"/><ellipse cx="43" cy="20" rx="11" ry="8" transform="rotate(-35 43 20)" fill="#dff3fb" stroke="#8fc6dc" stroke-width="1.5"/><path d="M24 15c-1-5-3-7-6-8M36 15c1-5 3-7 6-8" fill="none" stroke="#2a2233" stroke-width="2.2" stroke-linecap="round"/><circle cx="17.5" cy="7" r="2.3" fill="#2a2233"/><circle cx="42.5" cy="7" r="2.3" fill="#2a2233"/><ellipse cx="30" cy="34" rx="16.5" ry="20" fill="#ffc93c"/><path d="M14.2 38h31.6a20 20 0 0 1-2 6H16.2a20 20 0 0 1-2-6zM19.5 49.5h21C38 52.5 34.5 54 30 54s-8-1.5-10.5-4.5z" fill="#2a2233"/>' + eyes(6.5, 26) + smile(31, 4) + '<circle cx="18.5" cy="31" r="2.3" fill="#ff9a6b"/><circle cx="41.5" cy="31" r="2.3" fill="#ff9a6b"/>',
  /* dolphin */ '<path d="M3 53c10-6 14 2 27-1s18-2 27 1v7H3z" fill="#74bdf5"/><path d="M57 29c-5 1-8 0-11-3C41 14 30 9 17 12c3 2 5 4 5 6C12 25 9 36 12 48c5 5 13 4 17 1-3-8 1-14 10-15 8 0 15 0 18-5z" fill="#3f86c9"/><path d="M57 29c-5 1-8 1-12 1-13 0-22 5-22 21 3 0 5-1 6-2-3-8 1-14 10-15 8 0 15 0 18-5z" fill="#d7ecfa"/><circle cx="41" cy="24" r="2.5" fill="#2a2233"/><path d="M27 32c-1 6-5 9-9 10 0-5 2-9 5-12z" fill="#2f6ba5"/>',
  /* koala */ '<circle cx="12.5" cy="22" r="10" fill="#8d98a5"/><circle cx="47.5" cy="22" r="10" fill="#8d98a5"/><circle cx="12.5" cy="22" r="5.5" fill="#f3c3cb"/><circle cx="47.5" cy="22" r="5.5" fill="#f3c3cb"/><path d="M30 12c12 0 18 8 18 20S41 52 30 52 12 44 12 32s6-20 18-20z" fill="#a9b4bf"/>' + eyes(10, 29) + `<ellipse cx="30" cy="35" rx="5" ry="7.5" fill="${EYE}"/><ellipse cx="28.5" cy="31.5" rx="1.5" ry="2" fill="#6a6473"/>` + smile(45, 3.5),
].map(d => `<svg viewBox="0 0 60 60" aria-hidden="true">${d}</svg>`);

// Emoji inside messages are swapped for our own drawings, so they look the same on every device. The emoji stays in the
// text, hidden, for screen readers (and it's how the code and the online games write a player's animal).
const DRAWN = Object.fromEntries(Object.entries({
  '⭐': '<path d="M12 1.8l3.1 6.5 7.1 1-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-1z" fill="#ffc93c" stroke="#c98a10"/>',
  '✅': '<circle cx="12" cy="12" r="10.5" fill="#1f8a57" stroke="none"/><path d="m7 12.5 3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="3"/>',
  '🎒': '<path d="M8.5 6V4.5a3.5 3 0 0 1 7 0V6" fill="none" stroke-width="2"/><path d="M5 21V11a7 6 0 0 1 14 0v10z" fill="#e8734a"/><path d="M8 21v-6.5h8V21M8.5 10h7" fill="#ffc93c"/>',
  '🚧': '<path d="M6 13v8M18 13v8" stroke-width="2.4"/><rect x="2" y="5" width="20" height="8.5" rx="1.5" fill="#ffc93c"/><path d="M8 5 4.5 13.5M14 5l-3.5 8.500M20 5l-3.5 8.5" stroke-width="2.6"/>',
  '🚢': '<path d="M7 11V6.500h9V11" fill="#fff"/><path d="M10 6.500V3h3.500v3.5" fill="#ffc93c"/><path d="M2.5 11h19l-3 8.500h-13z" fill="#e2574c"/><path d="M2 21.500q2.5-2 5 0t5 0 5 0 5 0" fill="none" stroke="#17708f" stroke-width="1.8"/>',
  '🌍': '<circle cx="12" cy="12" r="10" fill="#6cc5dc"/><path d="M6 5.5 11 4l3 2.5-2 3 2 2.5-2.5 6-2-1-.5-4.500L5 11zM16 9l4-1.5 1 5-2.5 3z" fill="#7cc46a" stroke-width=".8"/>',
  '🏛️': '<path d="M2.5 9 12 3l9.5 6z" fill="#f4e3bd"/><path d="M4 19h16v2.500H4zM5.5 9.500h2.500V19H5.500zM10.8 9.500h2.500V19h-2.500zM16 9.500h2.500V19H16z" fill="#fff8e8"/>',
  '⛰️': '<path d="M1.5 20.5 9 6l4 7 2.5-4 7 11.500z" fill="#9a7455"/><path d="M9 6l2.3 4-2.3 1.5-2-1.500z" fill="#fff"/>',
  '💡': '<path d="M9 17c0-3-3.5-4-3.5-8a6.5 6.5 0 0 1 13 0c0 4-3.5 5-3.5 8z" fill="#ffd95e"/><path d="M9.5 20.500h5" stroke-width="2.4"/>',
  '❔': '<circle cx="12" cy="12" r="10" fill="#dfe6e4"/><path d="M9 9.500c0-4 6-4 6-.5 0 2.5-3 2.5-3 5M12 17.500h.01" fill="none" stroke-width="2.4"/>',
}).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" stroke="#2a2233" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`]));
Object.assign(DRAWN, {'🎉': BADGE_PIC.first, '🏁': ICON.flag, '🤝': ICON.puzzle, '🦘': ICON.hop, '👫': ICON.friends, '📤': ICON.share, '🗺️': ICON.map, '🛂': ICON.passport, '⚙': ICON.gear, '↩': ICON.undo});
AVATARS.forEach((a, i) => { DRAWN[a] = `<svg viewBox="-6 -6 72 72" class="animal" style="background:${AV_BG[i]}" aria-hidden="true">${ANIMALS[i].replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`; });
const DRAWN_RE = new RegExp(`<[^>]*>|${Object.keys(DRAWN).join('|')}`, 'gu');
const pics = html => html.replace(DRAWN_RE, m => m[0] === '<' ? m : `<span class="em">${DRAWN[m]}<span class="emt">${m}</span></span>`); // tags are matched whole, so an emoji in a title or label is left alone
