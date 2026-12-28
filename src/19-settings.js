// World Geography Quiz: Settings, How to play, and backups.
// One of the game's script files, loaded in number order by index.html (see src/README.md).
'use strict';

/* ===================== 11. settings, help, backup ===================== */
function openSettings(){
  const p = player.prefs;
  const panel = openPanel({title:'Settings', html:`
    <div class="toggle"><div class="txt">Easy answers<small>Pick from 4 answers instead of typing, in Test and Practice.</small></div><button class="switch" role="switch" id="swEasy" aria-checked="${!!p.easy}" aria-label="Easy answers"></button></div>
    ${CAN_SAY ? `<div class="toggle"><div class="txt">Say names out loud<small>Read names aloud on flashcards, in Find it and in Explore. You can always tap ${ICON.speaker} to hear one.</small></div><button class="switch" role="switch" id="swSay" aria-checked="${!!p.say}" aria-label="Say names out loud"></button></div>` : ''}
    <div class="toggle"><div class="txt">Up next suggestion<small>Show a suggestion on the home screen for what to play next.</small></div><button class="switch" role="switch" id="swUpnext" aria-checked="${p.upnext !== false}" aria-label="Up next suggestion"></button></div>
    <div class="toggle"><div class="txt">Sounds<small>Play a sound for right and wrong answers.</small></div><button class="switch" role="switch" id="swSound" aria-checked="${!!p.sound}" aria-label="Sounds"></button></div>
    ${CAN_BUZZ ? `<div class="toggle"><div class="txt">Buzz<small>A small buzz for right and wrong answers.</small></div><button class="switch" role="switch" id="swBuzz" aria-checked="${p.buzz !== false}" aria-label="Buzz"></button></div>` : ''}
    <p class="muted" style="margin-top:8px;font-size:.9rem">These settings are just for ${esc(player.name)}.</p>
    <p class="sect">Backup</p>
    <p class="muted" style="font-size:.95rem;margin-bottom:10px">Progress is saved only on this device. Save a backup file to keep it safe${canShareFiles() ? ', in Google Drive, OneDrive or Files,' : ','} or to move it to a new device.</p>
    <div class="rowbtns" style="justify-content:flex-start"><button id="doExport">Save a backup</button><button id="doImport" data-now>Load a backup</button>${canShareFiles() ? '<button id="doDownload">Download to this device</button>' : ''}</div>
    ${canInstall() ? `<p class="sect">App</p><p class="muted" style="font-size:.95rem;margin-bottom:10px">Put the game on your home screen. It opens like an app and works with no internet.</p><div class="rowbtns" style="justify-content:flex-start"><button id="doInstall">${ICON.phone} Install the game</button></div>` : ''}
    <p class="sect">About</p><div class="rowbtns" style="justify-content:flex-start"><button id="doAbout">About and privacy</button></div>
    <p class="muted" style="margin-top:18px;font-size:.85rem">World Geography Quiz · version ${esc(BUILD.slice(0,16).replace('T',' '))}</p>`});
  const flip = async (id, k) => { player.prefs[k] = !player.prefs[k]; panel.querySelector('#'+id).setAttribute('aria-checked', String(player.prefs[k])); await DB.put('players', player); if(k==='sound'){ showSound(); sound('right'); } if(k==='say' && player.prefs.say) say('Hello', player.name + '!'); };
  panel.querySelector('#swSound').onclick = () => flip('swSound','sound');
  panel.querySelector('#swEasy').onclick = () => flip('swEasy','easy');
  if(CAN_SAY) panel.querySelector('#swSay').onclick = () => flip('swSay','say');
  panel.querySelector('#swUpnext').onclick = async () => { player.prefs.upnext = player.prefs.upnext === false; panel.querySelector('#swUpnext').setAttribute('aria-checked', String(player.prefs.upnext)); await DB.put('players', player); renderHome(); };
  if(CAN_BUZZ) panel.querySelector('#swBuzz').onclick = async e => { player.prefs.buzz = player.prefs.buzz === false; e.currentTarget.setAttribute('aria-checked', String(player.prefs.buzz)); buzz('right'); await DB.put('players', player); };
  panel.querySelector('#doAbout').onclick = openAbout;
  panel.querySelector('#doExport').onclick = exportData;
  const down = panel.querySelector('#doDownload'); if(down) down.onclick = () => downloadBackup();
  panel.querySelector('#doImport').onclick = () => $('importFile').click();
  const inst = panel.querySelector('#doInstall'); if(inst) inst.onclick = installGame;
}
async function backupFile(){
  const data = {app:'world-geography-quiz', version:1, saved:new Date().toISOString()};
  for(const st of ['players','games','attempts','items']) data[st] = await DB.all(st);
  // .txt: Android only shares some kinds of file, and not .json. (Load a backup still takes older .json backups.)
  return new File([JSON.stringify(data)], `geography-quiz-backup-${today()}.txt`, {type:'text/plain'});
}
// Phones and tablets open the share sheet, where the player can pick Google Drive, OneDrive, Files and so on.
// Computers download the file, which is simpler there.
function canShareFiles(){
  try{
    const touch = isIos() || navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
    return touch && !!navigator.share && navigator.canShare({files:[new File(['test'], 'test.txt', {type:'text/plain'})]});
  }catch(e){ return false; }
}
async function exportData(){
  if(!canShareFiles()) return downloadBackup();
  const file = await backupFile();
  try{ await navigator.share({files:[file]}); }
  catch(e){
    // AbortError: closed the share sheet. InvalidStateError: it's already open (a double tap).
    if(!e || (e.name !== 'AbortError' && e.name !== 'InvalidStateError')) await downloadBackup(file);
    return;
  }
  toast("Backup shared. Check that it's where you want it.");
}
async function downloadBackup(file){
  file = file || await backupFile();
  const a = document.createElement('a'); a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast('Backup saved to your downloads.');
}
$('importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  let data; try{ data = JSON.parse(await f.text()); }catch(err){ data = null; }
  if(!data || data.app !== 'world-geography-quiz' || !Array.isArray(data.players)){ toast('That file is not a World Geography Quiz backup.'); return; }
  popLayer(async () => {
    const ok = await confirmDialog({title:'Load this backup?', text:`It has ${data.players.length} player${data.players.length===1?'':'s'}. Everything saved on this device now will be replaced.`, ok:'Load backup', danger:true});
    if(!ok) return;
    for(const st of ['players','games','attempts','items']){ await DB.clear(st); if(Array.isArray(data[st])) await DB.putMany(st, data[st]); }
    await loadPlayers();
    player = players.find(p => p.id === LS.get('player')) || players[0] || null;
    if(player){ LS.set('player', player.id); renderHome(); toast('Backup loaded.'); } else { renderPlayers(false); showScreen('scrPlayers'); }
  });
});
// About the game, and what grown-ups may want to know. Keep the privacy part true: check it when online play or anything saved changes.
function openAbout(){
  openPanel({kind:'full', title:'About and privacy', html:`<div class="about">
    <p>World Geography Quiz is a free map game for learning the countries, capitals, flags and landmarks of the world. It has no ads, nothing to buy and no accounts.</p>
    <h3>Privacy, for parents</h3>
    <ul>
      <li><b>Progress stays on this device.</b> Names, scores, badges and stamps are saved in this browser. They aren't sent anywhere. Removing the game or clearing the browser's data erases them, so save a backup in Settings to keep them.</li>
      <li><b>No tracking.</b> The game doesn't use analytics or advertising.</li>
      <li><b>Playing with a friend uses the internet.</b> The game sends the player's animal picture, the places in the game, and each player's answers and times to Google Firebase, with a random ID for the device. It never sends names, and players can't chat. A game can be deleted a day after it starts, and is cleaned up the next time someone plays online.</li>
      <li><b>Google helps keep online games safe.</b> When someone plays online, Google's reCAPTCHA checks that it's a real browser, and Firebase keeps IP addresses for a short time.</li>
      <li><b>The game is hosted on GitHub Pages.</b> Like most websites, GitHub records visitors' IP addresses for security.</li>
      <li><b>Say it</b> uses the browser's own voice. Some browsers make that voice online.</li>
    </ul>
    <p><a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener">Firebase privacy</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google privacy</a> · <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub privacy</a></p>
    <h3>Credits</h3>
    <ul>
      <li><b>Maps:</b> Natural Earth, in the public domain.</li>
      <li><b>Country flags:</b> flag-icons by Panayiotis Lipiridis (MIT license).</li>
      <li><b>State flags:</b> us-state-flags by Foxsense Innovations (ISC license).</li>
      <li><b>Globe:</b> d3-geo by Mike Bostock (ISC license).</li>
      <li><b>Letters:</b> Alegreya Sans by Juan Pablo del Peral, Huerta Tipográfica (SIL Open Font License).</li>
      <li><b>Landmarks, badges, icons and animals:</b> drawn for this game.</li>
    </ul>
    <p><a href="https://github.com/evmsmith-dev/world-geographhy#credits" target="_blank" rel="noopener">Full credits and licenses</a></p></div>`});
}
$('aboutLink').onclick = openAbout; // on the welcome and Who's playing screens
function openHelp(){
  // the short version first (most kids won't read more before playing); everything else is under "More help"
  openPanel({kind:'full', title:'How to play', html:`
    <ol class="quick">
      <li><b>Pick a place</b>, like Europe or the United States, then what to learn: countries, capitals, flags and more.</li>
      <li><b>Play in this order:</b> Learn (flashcards), then Find it, Practice and Test. Not sure? Tap <b>Up next</b> and the game picks for you.</li>
      <li><b>Come back every day</b> for the <b>Daily 10</b>. It brings back what you're about to forget.</li>
    </ol>
    <button class="primary" id="helpOk">Let's play!</button>
    <details class="morehelp"><summary>More help</summary>
    <ol class="steps">
      <li><h3>Pick a place</h3><p>On the home screen, tap a place: the United States, the World, Europe, Africa, Asia, Oceania, North America or South America. Then pick what to learn: <b>Countries</b>, <b>Capitals</b>, <b>Flags</b>, or <b>Land & Water</b> for mountain ranges, rivers, deserts, seas and lakes, or <b>Landmarks</b> like the Eiffel Tower and Machu Picchu. The United States also has <b>Regions</b>, <b>Small Regions</b> like New England, <b>Cities</b>, <b>National Parks</b> and its own <b>Land & Water</b>. The World has <b>Map Lines</b>, like the equator and the prime meridian. Want a shorter game? Big places like Europe, Africa, Asia and North America, and the National Parks, have a <b>Part</b> row, so you can play just one part, like West Africa or the Caribbean. Learn every one in a part to earn its badge 🏅.</p></li>
      <li><h3>Look around first</h3><p>The map on each place's screen colors in as you learn. Tap <b>Explore</b> to look around with no quiz. Tap any place to see its name, flag, capital and a fun fact. Turn <b>Show names</b> off to hide the names and quiz yourself.</p></li>
      <li><h3>Pick how to play</h3><p><b>Learn:</b> flashcards, one at a time.<br><b>Find it:</b> the game shows a name, and you tap it on the map. You get 3 tries.<br><b>Practice:</b> find out right away if you are right.<br><b>Test:</b> answer them all, then press <b>Review</b> to see your score.</p></li>
      <li><h3>Closest Guess</h3><p>In <b>Capitals</b>, <b>Landmarks</b>, <b>Cities</b> and <b>National Parks</b>, tap <b>Closest Guess</b>. The map doesn't show the place, so tap where you think it is, then press <b>Lock it in</b>. The closer you are, the more points you get.</p></li>
      <li><h3>Lost Suitcase</h3><p>Tap <b>Lost Suitcase</b> on the home screen. Pick Easy, Tricky or Expert, with 3, 4 or 6 flights to choose from. Read the clue, then pick the flight that goes to that country. Not sure? Tap <b>Another clue</b>. A wrong flight just means one more trip. Catch the suitcase at the fifth stop, and get 3 stars if every flight was right.</p></li>
      ${raceOnline() ? `<li><h3>Play with a friend</h3><p>Tap <b>Friends</b> at the bottom of the screen to play <b>Race</b>, <b>Closest Guess</b>, <b>Team up</b> or <b>Border Hop</b> with someone on another device. If you were looking at a place, it's already picked. Tap <b>Change</b> to play somewhere else.</p></li>` : ''}
      <li><h3>Tap the map</h3><p>In Practice and Test, tap a place. It turns orange. Then start typing its name in the box. Pick the name from the list and press <b>Save</b> or <b>Check</b>. Don't worry about spelling. The list helps you. Don't like typing? Turn on <b>Easy answers</b> in <b>Settings</b> to pick from 4 answers instead. Flags games always let you pick from 4.</p></li>
      <li><h3>Zoom in</h3><p>Small places are hard to tap. Pinch the map, or press <b>+</b>. Drag to move around. Press <b>⤢</b> to see the whole map again. Very small places, like Vatican City or tiny islands, have a circle you can tap. <b>Next</b> takes you to one you haven't answered.</p></li>
      <li><h3>Check your score</h3><p>After <b>Review</b>, green means right and red means missed. Press <b>Try the missed</b> to try again. Your right answers stay green.</p></li>
      <li><h3>Learn with flashcards</h3><p>Tap the card to flip it. Press <b>Got it</b> if you knew it. Press <b>Study again</b> if you didn't, and it will come back at the end. Press <b>🔊 Say it</b> to hear the answer. Flashcards are for studying. To count a place as learned and earn badges, get it right in <b>Find it</b>, <b>Practice</b>, <b>Test</b> or the <b>Daily 10</b>.</p></li>
      <li><h3>Hear the names</h3><p>Tap <b>${ICON.speaker}</b> next to a name to hear how to say it, or next to a fun fact to hear it read. Want every name read out loud? Turn on <b>Say names out loud</b> in <b>Settings</b>.</p></li>
      <li><h3>Up next</h3><p>Not sure what to play? Tap <b>Up next</b> on the home screen. It picks the next step for you, from flashcards to a perfect Test. You can turn it off in <b>Settings</b>.</p></li>
      <li><h3>World Tour</h3><p>Open <b>the World</b> and pick <b>All Countries</b>, <b>All Land & Water</b> or <b>All Landmarks</b> to play every place in the world in one game, one continent at a time. <b>Find it</b> and <b>Name it</b> go through all of them and remember where you stopped. <b>World 20</b> is a quick round from all over. What you learn here counts for each continent too.</p></li>
      <li><h3>Daily 10</h3><p>Every day, tap <b>Daily 10</b> at the top of the home screen for 10 quick questions. It brings back ones you missed and ones you might be forgetting, so they stick. Play every day to grow your streak and earn badges.</p></li>
      <li><h3>Your progress</h3><p>Each player has their own progress. Tap <b>Progress</b> at the bottom of the home screen to see your passport stamps, your Park Ranger book (a stamp for every national park you learn), your badges, your games, the ones that need practice, and how everyone in the family is doing. Some badges are secret ❓. Get a perfect Test to find out what they are! Tap your name to switch players. <b>Settings</b> also turns on sounds.</p></li>
    </ol>
    <p class="note">Your games are saved. Stop any time, and find them later under <b>Keep going</b> on the home screen.</p>
    </details>`});
  document.getElementById('helpOk').onclick = () => popLayer();
  LS.set('help-seen','1');
}
$('playHelp').onclick = () => openHelp();

/* ---- installing the game: a card on the home screen, and a button in Settings ---- */
// Android, and Chrome or Edge on a computer, have their own install prompt: Install opens it. iPhone and iPad have none,
// so Install shows the Add to Home Screen steps instead. Nothing shows once the game is installed. "Not now" hides the
// card on this device (Settings keeps an Install button for later).
let installPrompt = null;
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPads say they're Macs
// in the automatic tests (?test) the card stays away unless a test asks for it (WGQ_INSTALL_TEST), so it doesn't get in other tests' way
const installTesting = () => /[?&]test\b/.test(location.search) && !window.WGQ_INSTALL_TEST;
const canInstall = () => !installTesting() && !isInstalled() && (installPrompt !== null || isIos());
function refreshInstall(){ $('installCard').hidden = !canInstall() || LS.get('install-later') === '1'; }
async function installGame(){
  if(installPrompt){
    const p = installPrompt; installPrompt = null; // the browser's prompt can only be used once
    p.prompt();
    try{ await p.userChoice; }catch(e){} // closed without choosing
    refreshInstall(); return;
  }
  if(isIos()){
    const panel = openPanel({kind:'center', title:'Add to Home Screen', html:`<ol class="installsteps">
      <li>Tap the Share button <span aria-hidden="true">⬆︎</span>. In Safari it's in the toolbar.</li>
      <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
      <li>Tap <b>Add</b>. The game now opens from your home screen and works with no internet.</li></ol>
      <div class="rowbtns"><button class="primary" id="installOk">OK</button></div>`});
    panel.querySelector('#installOk').onclick = () => popLayer();
  }
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; refreshInstall(); }); // our own card instead of the browser's mini bar
addEventListener('appinstalled', () => { installPrompt = null; refreshInstall(); });
$('installBtn').onclick = installGame;
$('installLater').onclick = () => { LS.set('install-later', '1'); refreshInstall(); toast('You can install the game any time from Settings.'); };
refreshInstall();
