import {cloud, sun, arches, repeat, star} from './common.mjs';
import {DAY, DUSK, COLD, land, water, peak, falls, pine, volcano, smoke} from './pieces.mjs';
export default {
'Eiffel Tower': [['#bfe0f4', '#e8f4fb'], `
  ${cloud(38, 34)}${cloud(160, 46, .8)}
  <path d="M0,136 Q50,130 100,134 T200,132 V160 H0 Z" fill="#8cc068"/>
  <g fill="#7a5a3c">
    <path d="M56,140 L77,103 L123,103 L144,140 L127,140 Q100,110 73,140 Z"/>
    <rect x="70" y="98" width="60" height="7" rx="1.5"/>
    <path d="M79,98 L121,98 L112,68 L88,68 Z"/>
    <rect x="84" y="64" width="32" height="6" rx="1.5"/>
    <path d="M89,64 L111,64 L102.5,20 L97.5,20 Z"/>
    <rect x="96" y="13" width="8" height="8" rx="1.5"/>
    <rect x="99.2" y="4" width="1.6" height="10"/>
  </g>
  <g stroke="#a98058" stroke-width="1" opacity=".9" fill="none">
    <path d="M83,96 L117,70 M117,96 L83,70 M92,62 L106,30 M108,62 L94,30 M63,136 L80,106 M137,136 L120,106"/>
  </g>`],

'Colosseum': [['#a9d4f0', '#e6f3fb'], `
  ${cloud(160, 30, .9)}
  <rect y="124" width="200" height="36" fill="#d8c49c"/>
  <path d="M120,62 L176,70 V126 H120 Z" fill="#b8925f"/>
  ${arches(124, 4, 13, 8, 76, 92, '#7f6040')}${arches(124, 4, 13, 8, 100, 118, '#7f6040')}
  <defs><clipPath id="wall"><path d="M24,126 V60 Q70,51 118,54 L122,54 L126,66 L136,68 L140,82 L178,86 V126 Z"/></clipPath></defs>
  <path d="M24,126 V60 Q70,51 118,54 L122,54 L126,66 L136,68 L140,82 L178,86 V126 Z" fill="#dcb987"/>
  <g clip-path="url(#wall)">
    ${arches(29, 12, 13, 8, 102, 122, '#9c7a50')}${arches(29, 12, 13, 8, 82, 97, '#9c7a50')}${arches(29, 12, 13, 8, 64, 78, '#9c7a50')}
    <g fill="#ecd4ad"><rect x="20" y="98" width="170" height="3"/><rect x="20" y="79" width="170" height="2.5"/><rect x="20" y="61" width="170" height="2"/></g>
  </g>`],

'Big Ben': [['#b9cfe0', '#e8eff5'], `
  ${cloud(40, 30, .8)}
  <rect y="128" width="200" height="32" fill="#6e93a8"/>
  <path d="M0,128 H200" stroke="#8fb0c2" stroke-width="2"/>
  <g fill="#c9a465">
    <rect x="0" y="100" width="84" height="28"/><rect x="116" y="100" width="84" height="28"/>
    ${repeat(7, i => `<path d="M${4+i*12},100 l2,-8 l2,8 Z"/>`)}${repeat(7, i => `<path d="M${122+i*12},100 l2,-8 l2,8 Z"/>`)}
  </g>
  <g fill="#8f7346">${repeat(7, i => `<rect x="${5+i*11}" y="106" width="4" height="8" rx="2"/><rect x="${5+i*11}" y="117" width="4" height="7"/>`)}${repeat(7, i => `<rect x="${121+i*11}" y="106" width="4" height="8" rx="2"/><rect x="${121+i*11}" y="117" width="4" height="7"/>`)}</g>
  <rect x="88" y="62" width="24" height="68" fill="#d4b06a"/>
  <g stroke="#b08d4e" stroke-width="1"><path d="M94,64 V128 M100,64 V128 M106,64 V128"/></g>
  <rect x="84" y="38" width="32" height="26" fill="#d9b874"/>
  <circle cx="100" cy="51" r="10.5" fill="#fffaf0" stroke="#b08d4e" stroke-width="1.5"/>
  <path d="M100,51 V44 M100,51 L105,53" stroke="#3b3b3b" stroke-width="1.4" stroke-linecap="round"/>
  <rect x="88" y="28" width="24" height="10" fill="#c9a465"/>
  <g fill="#8f7346">${repeat(4, i => `<rect x="${90.5+i*5.5}" y="30" width="3" height="7" rx="1.5"/>`)}</g>
  <path d="M86,29 L100,4 L114,29 Z" fill="#4b5a66"/>
  <g fill="#4b5a66"><path d="M84,38 l2,-9 l2,9 Z M112,38 l2,-9 l2,9 Z"/></g>
  <rect x="99.3" y="1" width="1.4" height="5" fill="#4b5a66"/>`],

'Leaning Tower of Pisa': [['#a9d4f0', '#e8f4fb'], `
  ${cloud(40, 34)}${cloud(165, 52, .7)}
  <path d="M0,130 Q100,124 200,130 V160 H0 Z" fill="#86bb62"/>
  <g transform="rotate(6 100 132)">
    <rect x="80" y="112" width="40" height="20" fill="#f4efe4" stroke="#d3c8b2"/>
    ${arches(83, 5, 7, 5, 116, 130, '#d8ccb4')}
    ${repeat(6, i => `<rect x="82" y="${100-i*12}" width="36" height="12" fill="#f4efe4" stroke="#d3c8b2"/>
      <rect x="82" y="${100-i*12}" width="36" height="2" fill="#e2d8c4"/>
      ${arches(84, 6, 5.6, 3.6, 103-i*12, 111-i*12, '#d8ccb4')}`)}
    <rect x="86" y="30" width="28" height="10" fill="#f4efe4" stroke="#d3c8b2"/>
    ${arches(88.5, 4, 6.3, 4, 32, 39, '#d8ccb4')}
    <rect x="108" y="30" width="10" height="102" fill="#000" opacity=".06"/>
    <rect x="80" y="28" width="40" height="3" fill="#e2d8c4"/>
  </g>`],

'Acropolis': [['#8ec7ec', '#e3f2fb'], `
  ${sun(162, 30, 11)}
  <path d="M0,160 V118 Q20,104 40,100 L160,98 Q182,104 200,116 V160 Z" fill="#b8946a"/>
  <path d="M0,160 V130 Q30,118 60,124 Q100,112 140,122 Q170,116 200,128 V160 Z" fill="#9c7b55"/>
  <g fill="#6f8f4a"><circle cx="24" cy="132" r="7"/><circle cx="34" cy="136" r="6"/><circle cx="176" cy="136" r="7"/><circle cx="166" cy="140" r="5"/></g>
  <rect x="46" y="92" width="108" height="5" fill="#e3d6bd"/><rect x="42" y="96" width="116" height="4" fill="#d8c9ad"/>
  <g fill="#f3ebdc">${repeat(8, i => `<rect x="${52+i*13}" y="66" width="7" height="26"/>`)}</g>
  <g fill="#e1d4bc">${repeat(8, i => `<rect x="${57+i*13}" y="66" width="2" height="26"/>`)}</g>
  <rect x="46" y="58" width="108" height="8" fill="#efe5d2"/>
  <path d="M44,58 L100,42 L156,58 Z" fill="#f3ebdc"/>
  <path d="M54,56 L100,46 L146,56 Z" fill="#e6dac4"/>`],

'Sagrada Família': [['#9fd0ee', '#f0e6d6'], `
  ${cloud(32, 30, .8)}
  <rect y="130" width="200" height="30" fill="#c9b796"/>
  ${[[100, 6, 7, '#dcc49e'], [80, 22, 6, '#d6bb92'], [120, 22, 6, '#d6bb92']].map(([x, t, w, c]) =>
    `<path d="M${x-w},110 L${x-w+1},${t+40} Q${x-w+2},${t+12} ${x},${t} Q${x+w-2},${t+12} ${x+w-1},${t+40} L${x+w},110 Z" fill="${c}"/>`).join('')}
  ${[[52, 28], [68, 20], [132, 20], [148, 28]].map(([x, t]) =>
    `<path d="M${x-7},130 L${x-6},${t+40} Q${x-5},${t+12} ${x},${t} Q${x+5},${t+12} ${x+6},${t+40} L${x+7},130 Z" fill="#cfae80"/>
     <g fill="#8a6c45">${repeat(5, i => `<ellipse cx="${x}" cy="${t+44+i*12}" rx="1.6" ry="3"/>`)}</g>
     <circle cx="${x}" cy="${t-2}" r="2.6" fill="${x < 100 ? '#e0564a' : '#f2c14e'}"/>`).join('')}
  <circle cx="100" cy="4" r="3" fill="#f2c14e"/><circle cx="80" cy="20" r="2.4" fill="#5aa469"/><circle cx="120" cy="20" r="2.4" fill="#5aa469"/>
  <path d="M30,130 V108 L100,96 L170,108 V130 Z" fill="#c8a674"/>
  ${arches(82, 3, 13, 9, 108, 130, '#7d6243')}
  <g fill="#7d6243"><path d="M40,130 V116 Q45,110 50,116 V130 Z M150,130 V116 Q155,110 160,116 V130 Z"/></g>`],

'Stonehenge': [['#9ec3e0', '#f6dcb0'], `
  ${sun(100, 98, 16, '#f9d27a')}
  <path d="M0,104 Q100,96 200,104 V160 H0 Z" fill="#8cbf68"/>
  <path d="M0,130 Q100,122 200,132 V160 H0 Z" fill="#7cb15a"/>
  <g fill="#8e9196">
    ${[[30, 86, 7, 18], [42, 86, 7, 18], [68, 84, 7, 20], [80, 84, 7, 20], [118, 84, 7, 20], [130, 84, 7, 20], [156, 86, 7, 18], [168, 86, 7, 18]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/>`).join('')}
    <rect x="28" y="81" width="23" height="6" rx="1"/><rect x="66" y="79" width="23" height="6" rx="1"/><rect x="116" y="79" width="23" height="6" rx="1"/><rect x="154" y="81" width="23" height="6" rx="1"/>
  </g>
  <g fill="#7b7e83">
    ${[[14, 96, 13, 32], [32, 96, 13, 32], [74, 92, 14, 36], [94, 92, 14, 36], [140, 96, 13, 32], [158, 96, 13, 32]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/>`).join('')}
    <rect x="12" y="88" width="35" height="9" rx="1.5"/><rect x="72" y="84" width="38" height="9" rx="1.5"/><rect x="138" y="88" width="35" height="9" rx="1.5"/>
    <rect x="178" y="122" width="22" height="9" rx="2" transform="rotate(-8 189 126)"/>
  </g>
  <g fill="#a3a6ab"><rect x="12" y="88" width="35" height="3" rx="1.5"/><rect x="72" y="84" width="38" height="3" rx="1.5"/><rect x="138" y="88" width="35" height="3" rx="1.5"/></g>`],

'Neuschwanstein Castle': [['#a8d3ef', '#e8f4fb'], `
  <path d="M0,96 L40,50 L70,80 L110,36 L150,76 L178,52 L200,70 V160 H0 Z" fill="#8aa0b8"/>
  <path d="M30,62 L40,50 L50,60 Z M100,46 L110,36 L120,46 Z M170,59 L178,52 L186,60 Z" fill="#fff"/>
  <path d="M0,120 Q40,100 70,110 L100,104 Q140,98 200,112 V160 H0 Z" fill="#3f7a4c"/>
  <path d="M60,160 L72,118 L130,116 L144,160 Z" fill="#8c8c84"/>
  <path d="M0,140 Q50,128 100,140 T200,136 V160 H0 Z" fill="#2f6a3f"/>
  <g fill="#f3f1ec" stroke="#d6d2c8" stroke-width=".8">
    <rect x="82" y="66" width="44" height="52"/>
    <rect x="62" y="50" width="13" height="68"/><rect x="126" y="60" width="12" height="58"/>
    <rect x="102" y="40" width="10" height="28"/>
    <rect x="72" y="86" width="12" height="32"/>
  </g>
  <g fill="#4d6a8e">
    <path d="M80,67 L104,50 L128,67 Z"/>
    <path d="M60,51 L68.5,22 L77,51 Z"/><path d="M124,61 L132,36 L140,61 Z"/><path d="M100,41 L107,24 L114,41 Z"/><path d="M71,87 L78,74 L85,87 Z"/>
  </g>
  <g fill="#6d7f93">${repeat(4, i => `<rect x="${87+i*10}" y="76" width="4" height="7" rx="2"/><rect x="${87+i*10}" y="92" width="4" height="7" rx="2"/>`)}<rect x="66" y="62" width="4" height="7" rx="2"/><rect x="66" y="80" width="4" height="7" rx="2"/><rect x="130" y="72" width="4" height="7" rx="2"/></g>`],

'Kremlin': [['#9fcbea', '#e5f1fa'], `
  ${cloud(160, 26, .8)}
  ${[[34, 76, 8, 30], [55, 72, 10, 34], [150, 74, 8, 32]].map(([x, y, w, h]) => `<rect x="${x-w/2}" y="${y}" width="${w}" height="${h}" fill="#f1ece2"/>
    <path d="M${x-w/2-1},${y} Q${x-w/2-4},${y-8} ${x},${y-16} Q${x+w/2+4},${y-8} ${x+w/2+1},${y} Z" fill="#e2b34a"/><rect x="${x-.6}" y="${y-22}" width="1.2" height="7" fill="#e2b34a"/>`).join('')}
  <rect y="128" width="200" height="32" fill="#eef1f4"/>
  <rect y="100" width="200" height="30" fill="#b23a2e"/>
  <g fill="#b23a2e">${repeat(17, i => `<path d="M${i*12},101 V93 L${i*12+3},96 L${i*12+6},93 V101 Z"/>`)}</g>
  <rect x="84" y="62" width="32" height="68" fill="#bf4436"/>
  <rect x="84" y="62" width="32" height="4" fill="#d6d0c4"/>
  <circle cx="100" cy="76" r="7" fill="#fbf6ea" stroke="#d4a93f" stroke-width="1.6"/>
  <path d="M100,76 V71.5 M100,76 L103,77.5" stroke="#333" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M94,130 V112 Q100,104 106,112 V130 Z" fill="#7a2a22"/>
  <rect x="89" y="44" width="22" height="18" fill="#bf4436"/>
  <g fill="#7a2a22">${repeat(3, i => `<rect x="${92+i*6}" y="48" width="3" height="9" rx="1.5"/>`)}</g>
  <path d="M88,45 L100,14 L112,45 Z" fill="#3f6b55"/>
  ${star(100, 10, 6, '#d6283a')}`],

'Brandenburg Gate': [['#9fcbea', '#e5f1fa'], `
  ${cloud(36, 30, .9)}
  <rect y="128" width="200" height="32" fill="#c9c2b4"/>
  <g fill="#d1bb90"><rect x="0" y="92" width="30" height="36"/><rect x="170" y="92" width="30" height="36"/></g>
  <g fill="#b9a275"><rect x="6" y="98" width="4" height="30"/><rect x="18" y="98" width="4" height="30"/><rect x="178" y="98" width="4" height="30"/><rect x="190" y="98" width="4" height="30"/></g>
  <rect x="28" y="120" width="144" height="8" fill="#cdb78c"/>
  <g fill="#e2cfa6">${repeat(6, i => `<rect x="${36+i*24}" y="76" width="9" height="44"/>`)}</g>
  <g fill="#c8b184">${repeat(6, i => `<rect x="${42+i*24}" y="76" width="3" height="44"/>`)}</g>
  <rect x="30" y="64" width="140" height="12" fill="#dcc79c"/>
  <g fill="#c2aa7c">${repeat(14, i => `<rect x="${34+i*10}" y="67" width="3" height="6"/>`)}</g>
  <path d="M58,64 V52 H142 V64 Z" fill="#d8c296"/>
  <g fill="#4e6b5a">
    <path d="M78,52 V44 Q80,38 84,40 L86,36 L88,42 L92,38 L94,44 Q98,38 102,40 L104,36 L106,42 L110,38 L112,44 Q116,38 120,40 L122,46 V52 Z"/>
    <rect x="99" y="22" width="2" height="22"/><circle cx="100" cy="21" r="4" fill="none" stroke="#4e6b5a" stroke-width="1.6"/>
    <path d="M96,44 Q100,28 104,44 Z"/>
  </g>`],

'Venice': [['#9fd0ee', '#fdeccb'], `
  ${cloud(150, 24, .8)}
  <g stroke="rgba(0,0,0,.12)" stroke-width="1"><rect x="0" y="44" width="42" height="72" fill="#d9825b"/><rect x="42" y="34" width="30" height="82" fill="#f0c987"/><rect x="128" y="38" width="32" height="78" fill="#e8a27c"/><rect x="160" y="48" width="40" height="68" fill="#f3d9a0"/></g>
  ${arches(6, 3, 12, 7, 54, 70, '#5d7f8a')}${arches(6, 3, 12, 7, 82, 98, '#5d7f8a')}${arches(47, 2, 12, 7, 46, 62, '#5d7f8a')}${arches(47, 2, 12, 7, 74, 90, '#5d7f8a')}${arches(133, 2, 13, 8, 50, 66, '#5d7f8a')}${arches(166, 3, 11, 7, 60, 76, '#5d7f8a')}
  <rect y="114" width="200" height="46" fill="#3f9aa8"/>
  <path d="M52,118 V104 Q100,62 148,104 V118 H132 Q100,84 68,118 Z" fill="#f6efe0" stroke="#cdbf9f"/>
  <path d="M56,101 Q100,60 144,101" stroke="#cdbf9f" stroke-width="3" fill="none"/>
  <path d="M10,126 h28 M150,124 h34 M20,150 h24 M156,150 h30" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <path d="M44,134 Q50,132 54,140 H146 Q156,138 158,126 Q166,130 160,142 Q150,150 130,150 H72 Q52,150 44,134 Z" fill="#23262e"/>
  <rect x="84" y="131" width="26" height="9" rx="3" fill="#b3332e"/>
  <path d="M134,140 V122" stroke="#2c4a78" stroke-width="5" stroke-linecap="round"/><path d="M131,124 h7 M131,129 h7" stroke="#fff" stroke-width="2"/><circle cx="134.5" cy="115" r="4.5" fill="#e2b48c"/><path d="M128,112 h13" stroke="#e6c66a" stroke-width="3" stroke-linecap="round"/><path d="M137,124 L122,156" stroke="#7a5a3c" stroke-width="2.5"/>`],

'Pompeii': [DUSK, `
  ${smoke(112, 28, 1, '#8d8288')}
  ${volcano(106, 38, 92, 108, '#7b6f86', 15)}
  ${land(108, '#c9a873', 4)}
  <path d="M84,160 L96,108 H106 L132,160 Z" fill="#a99a86"/><g stroke="#857762" stroke-width="1.5" fill="none"><path d="M92,124 H112 M88,142 H122 M100,108 V124 M104,124 V142 M98,142 V160"/></g>
  <g fill="#efe3c9" stroke="#c4b18b"><rect x="14" y="66" width="9" height="66"/><rect x="38" y="66" width="9" height="66"/><rect x="62" y="66" width="9" height="66"/><rect x="8" y="58" width="69" height="9"/><rect x="8" y="131" width="69" height="6"/></g>
  <g fill="#efe3c9" stroke="#c4b18b"><rect x="142" y="82" width="9" height="50"/><rect x="164" y="64" width="9" height="68"/><path d="M184,132 V92 l5,-6 l4,8 V132 Z"/><rect x="136" y="131" width="64" height="6"/></g>
  <rect x="22" y="96" width="16" height="35" fill="#b04a35"/><rect x="47" y="96" width="15" height="35" fill="#b04a35"/>`],

'Mont-Saint-Michel': [['#a9d2ec', '#f3f1e2'], `
  ${cloud(34, 30)}${cloud(168, 44, .7)}
  <rect y="124" width="200" height="36" fill="#7fb0bd"/><path d="M0,140 Q60,134 110,142 T200,138 V160 H0 Z" fill="#d9c79b"/>
  <path d="M36,128 Q42,104 62,98 L84,76 H118 L142,100 Q160,106 166,128 Z" fill="#6f8f5a"/>
  <g fill="#cdbb98" stroke="#a3916c" stroke-width=".8"><rect x="70" y="62" width="62" height="28"/><rect x="82" y="46" width="38" height="20"/><path d="M94,46 V32 H108 V46 Z"/></g>
  <path d="M94,32 L101,5 L108,32 Z" fill="#5a6673"/><path d="M80,46 H122 L116,38 H86 Z" fill="#5a6673"/>
  ${arches(74, 7, 8, 5, 68, 82, '#7a6b4f')}${arches(86, 5, 7, 4, 50, 60, '#7a6b4f')}
  <g fill="#e6d8b8" stroke="#a3916c" stroke-width=".7">${repeat(9, i => `<rect x="${44 + i * 13}" y="${100 + (i % 2) * 4}" width="12" height="14"/>`)}</g>
  <g fill="#5a6673">${repeat(9, i => `<path d="M${42 + i * 13},${100 + (i % 2) * 4} l8,-9 l8,9 Z"/>`)}</g>
  <path d="M32,130 V116 H170 V130 Z" fill="#b8a681"/><g fill="#b8a681"><rect x="28" y="108" width="12" height="22"/><rect x="96" y="108" width="12" height="22"/><rect x="162" y="108" width="12" height="22"/></g>`],

'Alhambra': [DUSK, `
  ${peak(40, 40, 60, 100, '#8fa3bd', 22)}${peak(110, 30, 80, 100, '#9db0c8', 28)}${peak(170, 44, 60, 100, '#8fa3bd', 20)}
  <path d="M0,112 Q100,92 200,112 V160 H0 Z" fill="#4f7d4a"/>
  <g fill="#c8744c"><rect x="20" y="80" width="164" height="38"/><rect x="28" y="58" width="30" height="60"/><rect x="88" y="46" width="38" height="72"/><rect x="152" y="62" width="26" height="56"/></g>
  <g fill="#c8744c">${repeat(4, i => `<rect x="${28 + i * 8}" y="53" width="5" height="6"/>`)}${repeat(5, i => `<rect x="${88 + i * 8.2}" y="41" width="5" height="6"/>`)}${repeat(4, i => `<rect x="${152 + i * 7}" y="57" width="4.5" height="6"/>`)}</g>
  <path d="M126,46 V118 H112 V46 Z M58,58 V118 H48 V58 Z M178,62 V118 H168 V62 Z" fill="rgba(0,0,0,.12)"/>
  ${arches(93, 3, 10, 7, 60, 76, '#5b2f22')}${arches(34, 2, 11, 6, 68, 80, '#5b2f22')}${arches(157, 2, 9, 5, 72, 84, '#5b2f22')}${arches(62, 2, 12, 6, 92, 104, '#5b2f22')}${arches(131, 2, 10, 5, 92, 104, '#5b2f22')}
  <g fill="#2f5d3a">${[12, 30, 50, 72, 128, 146, 166, 188].map((x, i) => `<path d="M${x - 6},134 Q${x - 6},${112 - i % 3 * 6} ${x},${98 - i % 3 * 6} Q${x + 6},${112 - i % 3 * 6} ${x + 6},134 Z"/>`).join('')}</g>
  <path d="M0,134 Q100,122 200,134 V160 H0 Z" fill="#6b9a58"/>`],

'Plitvice Lakes': [DAY, `
  <rect y="14" width="200" height="70" fill="#5d9150"/>${pine(20, 52, 1, '#3c7347')}${pine(50, 48, .9, '#3c7347')}${pine(152, 50, 1, '#3c7347')}${pine(182, 54, .9, '#3c7347')}
  <rect x="0" y="0" width="200" height="16" fill="#bfe0f2"/>
  <path d="M0,52 Q100,44 200,52 V84 H0 Z" fill="#2fa7a8"/>
  <path d="M0,78 H200 V104 H0 Z" fill="#8a7a55"/>${falls(18, 78, 14, 24)}${falls(56, 78, 20, 24)}${falls(104, 78, 14, 24)}${falls(146, 78, 22, 24)}
  <path d="M0,102 H200 V126 H0 Z" fill="#38b3b0"/>
  <path d="M0,122 H200 V146 H0 Z" fill="#7b6c49"/>${falls(34, 122, 20, 22)}${falls(84, 122, 14, 22)}${falls(124, 122, 24, 22)}${falls(174, 122, 12, 22)}
  <rect y="143" width="200" height="17" fill="#2fa7a8"/>
  <g fill="#6aa35a"><ellipse cx="46" cy="80" rx="8" ry="4"/><ellipse cx="92" cy="80" rx="9" ry="4"/><ellipse cx="134" cy="80" rx="9" ry="4"/><ellipse cx="184" cy="80" rx="12" ry="5"/><ellipse cx="70" cy="124" rx="10" ry="4"/><ellipse cx="112" cy="124" rx="9" ry="4"/><ellipse cx="162" cy="124" rx="9" ry="4"/><ellipse cx="14" cy="124" rx="14" ry="5"/></g>`],

"Giant's Causeway": [COLD, `
  ${cloud(40, 28)}${cloud(150, 38, .8)}
  <path d="M0,40 Q40,44 64,84 L70,100 H0 Z" fill="#6f9a5a"/><path d="M0,62 Q34,64 58,92 L66,104 H0 Z" fill="#8b7a5e"/>
  ${water(96, '#3f7fa3')}
  ${[[14, 104], [34, 98], [54, 104], [74, 96], [94, 106], [114, 100], [134, 112], [24, 116], [44, 112], [64, 118], [84, 112], [104, 120], [124, 122], [144, 126], [14, 132], [34, 128], [54, 134], [74, 128], [94, 136], [114, 138], [134, 140], [156, 142]]
    .map(([x, y], i) => `<path d="M${x - 11},${y} V160 H${x + 11} V${y} Z" fill="${['#5d5852', '#6a645c', '#524e49'][i % 3]}"/><path d="M${x - 11},${y} l5.5,-5 h11 l5.5,5 l-5.5,5 h-11 Z" fill="${['#968d7f', '#a59b8b', '#8a8275'][i % 3]}" stroke="#4a4641" stroke-width=".8"/>`).join('')}`],

'Geirangerfjord': [DAY, `
  ${peak(100, 34, 60, 96, '#8fa6bd', 20)}
  <path d="M0,16 Q30,14 48,40 Q66,70 84,104 H0 Z" fill="#5f7f5c"/><path d="M0,16 Q30,14 48,40 L38,46 L26,36 L12,42 L0,34 Z" fill="#fff"/>
  <path d="M200,10 Q172,14 154,40 Q134,72 116,104 H200 Z" fill="#527250"/><path d="M200,10 Q172,14 154,40 L166,46 L178,36 L190,42 L200,34 Z" fill="#fff"/>
  <g stroke="#eef8fd" stroke-width="3" stroke-linecap="round" fill="none"><path d="M160,50 L157,102 M168,48 L166,102 M176,46 L175,102 M184,48 L184,102"/><path d="M34,52 Q40,76 36,102" stroke-width="4"/></g>
  <rect y="100" width="200" height="60" fill="#2f6f92"/><path d="M12,112 h26 M150,114 h34 M20,148 h36 M140,150 h40" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>
  <path d="M52,126 H150 L142,142 H62 Z" fill="#fff"/><path d="M58,138 H145 L142,142 H62 Z" fill="#c8452f"/><rect x="70" y="116" width="60" height="10" fill="#f3f3f0"/><rect x="82" y="108" width="36" height="8" fill="#e6e6e0"/><rect x="96" y="99" width="9" height="9" fill="#c8452f"/>
  <g fill="#2f5b77">${repeat(9, i => `<rect x="${74 + i * 6}" y="119" width="3.5" height="3.5"/>`)}${repeat(12, i => `<circle cx="${66 + i * 6.5}" cy="131" r="1.5"/>`)}</g>`],

'Thingvellir': [COLD, `
  ${cloud(44, 24)}${cloud(150, 30, .8)}
  ${peak(40, 50, 60, 92, '#8296ad', 14)}${peak(118, 44, 74, 92, '#7488a0', 18)}
  <rect y="84" width="200" height="20" fill="#4f93b8"/><path d="M110,92 h26 M150,97 h30" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <path d="M0,98 Q60,92 110,100 T200,100 V160 H0 Z" fill="#8fae5e"/>
  <path d="M0,62 L16,56 L30,66 L44,62 L56,78 L70,82 L78,104 L84,160 H0 Z" fill="#4f4a4c"/><path d="M0,62 L16,56 L30,66 L44,62 L56,78 L70,82 L74,92 L52,90 L38,76 L18,72 L0,76 Z" fill="#7da356"/>
  <path d="M14,78 V160 M34,82 V160 M52,96 L56,160 M68,100 L72,160" stroke="#332f31" stroke-width="2.4" fill="none"/>
  <path d="M200,84 L184,80 L170,92 L156,94 L146,112 L134,160 H200 Z" fill="#5a5457"/><path d="M200,84 L184,80 L170,92 L156,94 L149,106 L166,104 L180,94 L200,98 Z" fill="#7da356"/>
  <path d="M182,102 V160 M164,110 L160,160 M150,116 L144,160" stroke="#3b3639" stroke-width="2.4" fill="none"/>
  <path d="M84,160 Q92,130 102,104 H112 Q118,132 134,160 Z" fill="#d9c79b"/>
  <g><circle cx="106" cy="124" r="3.6" fill="#e2b48c"/><path d="M101,138 V131 Q106,125 111,131 V138 Z" fill="#c8452f"/><path d="M104,138 V146 M108,138 V146" stroke="#2c4a78" stroke-width="2.6" stroke-linecap="round"/></g>`],

'Surtsey': [['#6f8fae', '#f3d9b8'], `
  <g fill="#6a6670"><circle cx="100" cy="44" r="17"/><circle cx="82" cy="30" r="17"/><circle cx="118" cy="28" r="19"/><circle cx="98" cy="12" r="22"/><circle cx="136" cy="10" r="19"/><circle cx="64" cy="10" r="16"/></g><g fill="#8b8791"><circle cx="92" cy="36" r="10"/><circle cx="110" cy="18" r="13"/><circle cx="78" cy="14" r="10"/><circle cx="134" cy="6" r="11"/></g>
  <g stroke="#ff8a3c" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M96,74 Q90,54 76,52 M100,72 V46 M104,74 Q110,54 126,54"/></g><g fill="#ffc24a"><circle cx="70" cy="58" r="2.6"/><circle cx="132" cy="60" r="2.6"/><circle cx="86" cy="46" r="2.2"/><circle cx="116" cy="46" r="2.2"/></g>
  <path d="M34,118 Q66,108 88,74 Q100,80 112,74 Q134,108 168,118 Z" fill="#3d383c"/><path d="M112,74 Q134,108 168,118 H122 Q118,96 112,74 Z" fill="rgba(0,0,0,.2)"/>
  <path d="M92,77 Q100,81 108,77 Q106,92 114,104 L110,118 H100 Q104,104 97,96 Q94,88 92,77 Z" fill="#f0602c"/><path d="M97,79 Q100,81 103,79 Q102,92 108,104 L106,118 Q108,104 101,94 Z" fill="#ffc24a"/>
  ${water(114, '#2f6f92')}
  <g fill="#fff" opacity=".85"><ellipse cx="104" cy="116" rx="16" ry="5"/><ellipse cx="92" cy="113" rx="8" ry="5"/><ellipse cx="118" cy="112" rx="9" ry="6"/></g>
  <g stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M22,60 q6,-6 10,0 q4,-6 10,0 M158,74 q5,-5 9,0 q4,-5 9,0"/></g>`],

'Vatnajökull': [['#8fb8dc', '#eef6fb'], `
  ${cloud(50, 22)}${cloud(160, 28, .8)}
  <path d="M0,60 Q50,36 100,42 T200,52 V110 H0 Z" fill="#f7fbfd"/><path d="M0,60 Q50,36 100,42 T200,52 V60 Q150,48 100,52 T0,72 Z" fill="#dcebf4"/>
  <path d="M0,72 L20,64 L42,100 L52,118 H0 Z" fill="#5d6470"/><path d="M200,64 L176,60 L156,98 L148,118 H200 Z" fill="#525966"/>
  <path d="M62,48 Q100,42 138,50 Q146,86 166,114 H34 Q58,84 62,48 Z" fill="#dff0f8"/>
  <g stroke="#8fc3de" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M70,62 Q100,72 130,62 M64,78 Q100,90 137,78 M54,96 Q100,110 146,96 M86,52 Q82,84 68,112 M114,52 Q118,84 132,112"/></g>
  ${water(112, '#3f8fb0')}
  <g><path d="M22,130 L34,112 L46,116 L56,130 Z" fill="#c9ecf7"/><path d="M34,112 L46,116 L56,130 H40 Z" fill="#8fd0e8"/><path d="M84,142 L98,116 L112,122 L124,142 Z" fill="#dff5fb"/><path d="M98,116 L112,122 L124,142 H104 Z" fill="#9bd6ec"/><path d="M148,132 L158,118 L170,120 L180,132 Z" fill="#c9ecf7"/><path d="M158,118 L170,120 L180,132 H164 Z" fill="#8fd0e8"/></g>
  <g transform="translate(46,150)"><path d="M-20,2 Q-14,-10 2,-9 Q14,-9 20,-16 Q28,-18 28,-10 Q26,0 12,3 Z" fill="#6f6a6c"/><path d="M-20,2 l-9,-6 l1,9 Z" fill="#6f6a6c"/><circle cx="23" cy="-12" r="1.5" fill="#1f1c1e"/></g>`],
};
