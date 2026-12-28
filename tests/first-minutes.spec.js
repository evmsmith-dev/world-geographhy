// The first ten minutes (from the November 2026 reviews): a short How to play, a clear start, the World Tour easy to find
import {test, expect, newPlayer, openTopic, startMode, answer} from './helpers.js';

test('How to play starts with three short steps; the rest is under More help', async ({page}) => {
  await page.goto('/?test');
  await page.click('#addPlayer');
  await page.fill('#pName', 'Ama');
  await page.click('#pForm button[type=submit]');
  await expect(page.locator('.panel ol.quick li')).toHaveCount(3);
  await expect(page.locator('#helpOk'), 'Let\'s play! is right below them').toBeInViewport();
  await expect(page.locator('details.morehelp')).not.toHaveAttribute('open', '');
  await expect(page.locator('.panel .steps')).toBeHidden();
  await page.click('details.morehelp summary');
  await expect(page.locator('.panel .steps')).toBeVisible();
});

test('a new player starts at Up next ("Start here"), and the World tile names the World Tour', async ({page}) => {
  await newPlayer(page);
  await expect(page.locator('#homeGroups .upnextsec')).toBeVisible(); // the home screen fills in a moment after it shows
  const firsts = await page.$$eval('#homeGroups > *', els => els.slice(0, 2).map(e => e.id || e.className));
  expect(firsts[0], 'Start here first').toContain('upnextsec');
  await expect(page.locator('.upnextsec h2')).toHaveText('Start here');
  await expect(page.locator('.rtile[data-region="World"] .rsub')).toHaveText('Continents & Oceans · Map Lines · All Countries · All Land & Water · All Landmarks');
});

test('results lead with what was right; places never answered fold into one line; the map is zoomed out', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Europe', 'eu-countries');
  await startMode(page, 'test');
  await answer(page, 'France');
  await answer(page, 'Italy', 'Greece');
  await page.click('#zIn'); await page.click('#zIn');
  await page.click('#reviewBtn');
  if(await page.isVisible('#dlgYes')) await page.click('#dlgYes');
  const order = await page.$$eval('#results h2', hs => hs.map(h => h.id));
  expect(order.indexOf('goodH'), 'Right before Missed').toBeLessThan(order.indexOf('badH'));
  await expect(page.locator('#badList > li:not(.blanks)')).toHaveCount(1);
  await expect(page.locator('#badList li.blanks summary')).toHaveText('Not answered (42)');
  await expect(page.locator('#badList')).not.toContainText('blank');
  // both read at the same moment: the results make the map's box taller, which changes how much is across the whole map (FULLW)
  await expect.poll(() => page.evaluate(() => Math.abs(vb.w - FULLW)), {message: 'zoomed out to the whole map'}).toBeLessThan(.01);
  await expect(page.locator('#zFit')).toBeDisabled();
});

test('a badge note sits at the bottom, clear of the buttons at the top and of the bar below it', async ({page}) => {
  await newPlayer(page);
  await page.evaluate(async () => { player.feats = {...(player.feats || {}), beatBest: 10}; await checkBadges(); });
  const box = await page.locator('.toast').boundingBox(), top = await page.locator('#homeSettings').boundingBox(), bar = await page.locator('#navBar').boundingBox();
  expect(box.y + box.height, 'above the bar').toBeLessThanOrEqual(bar.y);
  expect(box.y, 'below the top buttons').toBeGreaterThan(top.y + top.height);
  expect(box.y + box.height).toBeGreaterThan(page.viewportSize().height * 0.6);
});

test('the first visit is a welcome screen with a globe and one Play button; the globe is drawn, and stays above the players later', async ({page}) => {
  await page.goto('/?test');
  await expect(page.locator('#playersTitle')).toHaveText('World Geography Quiz');
  await expect(page.locator('#addPlayer')).toHaveText('Play');
  await expect(page.locator('#addPlayer'), 'no scrolling needed').toBeInViewport({ratio: 1});
  const drawn = () => page.evaluate(() => { const g = document.getElementById('globe'), d = g.getContext('2d').getImageData(g.width / 2, g.height / 2, 1, 1).data; return d[3]; });
  await expect.poll(drawn, {message: 'something is drawn in the middle of the globe'}).toBe(255);
  await page.click('#addPlayer');
  await page.fill('#pName', 'Ama');
  await page.click('#pForm button[type=submit]');
  await page.click('#helpOk');
  await page.click('#homePlayer');
  await expect(page.locator('#playersTitle')).toHaveText("Who's playing?");
  await expect(page.locator('#globe')).toBeVisible();
  await expect(page.locator('.ptile[data-id]')).toHaveCount(1);
});

test('every badge has a picture, and a place\'s badge shows its map', async ({page}) => {
  await newPlayer(page);
  const missing = await page.evaluate(async () => { await badgeMaps(); return BADGES.filter(b => !badgePic({...b, earned: true}).startsWith('<svg') || (b.group && !badgePic(b).includes('<use'))).map(b => b.id); });
  expect(missing, 'badges with no picture').toEqual([]);
  expect(await page.$$eval('#badgeMaps path', ps => ps.length), 'one map for each place').toBe(8);
});

test('Find it: a found place takes its continent\'s color, and a place that had to be shown is white, not red', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'Africa', 'af-countries');
  await startMode(page, 'find');
  const fill = n => page.$eval(`#map path.st[data-n="${n}"]`, p => getComputedStyle(p).fill);
  const first = await page.evaluate(() => findTarget());
  await page.evaluate(n => select(n), first);
  await expect.poll(() => fill(first)).toBe('rgb(255, 159, 63)'); // --africa
  await expect.poll(() => page.evaluate(() => findTarget())).not.toBe(first);
  const second = await page.evaluate(() => findTarget());
  await page.click('#skipBtn');
  await expect.poll(() => fill(second)).toBe('rgb(255, 253, 245)'); // --shown
});

test('the bar along the bottom goes between Home, Friends and Progress, and stays out of games', async ({page}) => {
  await page.context().addInitScript(() => { window.WGQ_RACE_BACKEND = 'local'; });
  await newPlayer(page);
  await expect(page.locator('#barHome')).toHaveAttribute('aria-current', 'page');
  await page.click('#homeScores');
  await expect(page.locator('#scrScores')).toBeVisible();
  await expect(page.locator('#homeScores')).toHaveAttribute('aria-current', 'page');
  await page.click('#barFriends'); // from Progress too
  await expect(page.locator('#friendJoinForm')).toBeVisible();
  await page.click('.panel .x');
  await expect(page.locator('#scrHome')).toBeVisible();
  await page.click('#homeScores');
  await page.click('#barHome');
  await expect(page.locator('#scrHome')).toBeVisible();
  await expect(page.locator('#homeGroups')).not.toContainText('Play with a friend'); // the bar's Friends button does it
  // on a place's screen too: Friends opens over the place, and Progress and Home leave it
  await openTopic(page, 'Europe', 'eu-countries');
  await expect(page.locator('#navBar')).toBeVisible();
  await expect(page.locator('#navBar [aria-current]')).toHaveCount(0);
  await page.click('#barFriends');
  await expect(page.locator('#friendJoinForm')).toBeVisible();
  await page.click('.panel .x');
  await expect(page.locator('#scrRegion')).toBeVisible();
  await page.click('#homeScores');
  await expect(page.locator('#scrScores')).toBeVisible();
  // over a full page: Progress goes back to Progress, Home closes both in one tap
  await page.click('#passBtn');
  await expect(page.locator('.passport')).toBeVisible();
  const over = async () => { const panel = await page.locator('.scrim.full .panel').boundingBox(), bar = await page.locator('#navBar').boundingBox(); return panel.y + panel.height - bar.y; };
  await expect.poll(over, 'the passport ends above the bar, once it has slid up').toBeLessThanOrEqual(1);
  await page.click('#homeScores');
  await expect(page.locator('.passport')).toHaveCount(0);
  await expect(page.locator('#scrScores')).toBeVisible();
  await page.click('#passBtn');
  await page.click('#barHome');
  await expect(page.locator('.passport')).toHaveCount(0);
  await expect(page.locator('#scrHome')).toBeVisible();
  expect(await page.evaluate(() => layers.length), 'nothing left for the back button to close').toBe(0);
  // Who's playing has it, a game doesn't
  await page.click('#homePlayer');
  await page.click('#barHome');
  await expect(page.locator('#scrHome')).toBeVisible();
  await openTopic(page, 'Europe', 'eu-countries');
  await startMode(page, 'find');
  await expect(page.locator('#navBar')).toBeHidden();
  await page.click('#backHome');
  await expect(page.locator('#navBar')).toBeVisible();
});

test('the welcome screen has no bar, and deleting the player takes it away', async ({page}) => {
  await page.goto('/?test');
  await expect(page.locator('#addPlayer')).toBeVisible();
  await expect(page.locator('#navBar')).toBeHidden();
  await newPlayer(page);
  await page.click('#homePlayer');
  await expect(page.locator('#navBar')).toBeVisible();
  await page.locator('[data-edit]').first().click();
  await page.click('#pDel');
  await page.click('#dlgYes');
  await expect(page.locator('#navBar')).toBeHidden();
});

test('the place screen points to the step to do now, and checks off the ones before it', async ({page}) => {
  await newPlayer(page);
  await openTopic(page, 'World', 'world');
  await expect(page.locator('.modebig.now')).toHaveAttribute('data-mode', 'flash');
  await startMode(page, 'find');
  const first = await page.evaluate(() => { const t = findTarget(); select(t); return t; });
  await expect.poll(() => page.evaluate(() => findTarget())).not.toBe(first);
  await page.click('#backHome');
  await expect(page.locator('.modebig.now')).toHaveAttribute('data-mode', 'find');
  await expect(page.locator('.modebig[data-mode="flash"]')).toContainText('done');
});

test('every player picture has a drawn animal, and nothing on the home and place screens shows raw code', async ({page}) => {
  await newPlayer(page);
  expect(await page.evaluate(() => [ANIMALS.length, AVATARS.length, AV_BG.length])).toEqual([12, 12, 12]);
  await expect(page.locator('#homePlayer .av svg')).toBeVisible();
  for(const t of ['world-countries', 'world-geo', 'world-landmarks']){
    await page.click('.rtile[data-region="World"]');
    await page.click(`#regionTabs [data-tab="${t}"]`);
    await expect(page.locator('.modebig').first()).toHaveAttribute('data-tour', t);
    await expect(page.locator('#scrRegion')).not.toContainText('${');
    await page.click('#regionBack');
  }
  await openTopic(page, 'Africa', 'af-landmarks');
  await expect(page.locator('#scrRegion')).not.toContainText('${');
});

test('the globe on the opening splash turns once and stops where it began, before the splash goes', async ({page}) => {
  // notes the picture at every frame, and whether the splash was still fully there. It keeps a small copy: reading the
  // full picture every frame slowed the turn so much on a busy machine that the splash's time ran out before the end
  await page.addInitScript(() => {
    window.seen = [];
    const copy = document.createElement('canvas'), c = copy.getContext('2d', {willReadFrequently: true}); copy.width = copy.height = 110;
    const small = cv => { c.clearRect(0, 0, 110, 110); c.drawImage(cv, 0, 0, 110, 110); return copy.toDataURL(); };
    requestAnimationFrame(function look(){
      const cv = document.querySelector('#splash canvas');
      if(cv) window.seen.push({up: !document.querySelector('#splash.gone'), picture: small(cv)});
      if(!cv && window.seen.length) return; // the splash is gone
      requestAnimationFrame(look);
    });
  });
  await page.goto('/?test');
  await expect(page.locator('#splash canvas')).toBeVisible();
  await expect(page.locator('#splash')).toHaveCount(0);
  const seen = await page.evaluate(() => window.seen), up = seen.filter(s => s.up).map(s => s.picture), end = seen.at(-1).picture;
  expect(new Set(up).size, 'different pictures while it turns').toBeGreaterThan(4);
  expect(up[0], 'the first picture is the same as the last').toBe(end);
  expect(new Set(seen.filter(s => !s.up).map(s => s.picture)).size, 'it stands still while the splash fades').toBeLessThanOrEqual(1);
});

test('with reduced motion on, the globe on the opening splash stands still', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/?test', {waitUntil: 'commit'});
  await expect(page.locator('#splash img')).toBeVisible();
  await expect(page.locator('#splash canvas')).toHaveCount(0);
  await expect(page.locator('#splash')).toHaveCount(0);
});

test('the opening splash shows the icon and the game\'s name, then goes away by itself', async ({page}) => {
  await page.goto('/?test', {waitUntil: 'commit'});
  await expect(page.locator('#splash')).toContainText('Geography');
  await expect(page.locator('#splash')).toHaveCount(0);
  await expect(page.locator('#addPlayer')).toBeVisible();
});
