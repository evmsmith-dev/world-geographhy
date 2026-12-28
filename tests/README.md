# Automatic tests

These tests play the game the way a kid would, on a phone and on an iPad, and check the game's data. They run on GitHub
on every pull request (see `.github/workflows/tests.yml`). There they run as twelve jobs side by side (the data checks; then for the phone and the iPad, the long "tap every
place" tests, one per topic, shared out three ways, and everything else two or three ways), and one check named **test**
passes only when all of them do. A green check on the pull request means everything passed; a
red X means something broke. Click **Details** next to it to see which test failed and why.

The game itself doesn't use anything in this folder.

## What they check

| File | What it checks |
|---|---|
| `data.spec.js` | The game's lists agree with each other and with its files: every place has a fun fact and every fun fact has a place, every topic's count matches its map, every flag game has every flag, mix-up tips and pronunciations name real places, the offline list in `sw.js` has every file, all JSON is valid. |
| `tap-everything.spec.js` | A whole game of Find it on every map, answered by tapping with a finger, so every place can be tapped (zooming in where a kid would have to). A few questions of each Capitals and Flags game. |
| `modes.spec.js` | Test (and its Master badge), Practice with mix-up tips, flashcards, Explore (including the National Parks), the passport and the Park Ranger book, the Daily 10 (including Land & Water questions and same-kind choices), Up next, Scores, How to play, and tabs tapped quickly. |
| `book.spec.js` | The pages of the passport and the Park Ranger book: turning them by swiping, with Back and Next, the arrow keys and the tabs, tapping fast, a swipe that isn't far enough, no tap on a stamp after a swipe, every stamp fitting on its page without scrolling, and just a fade on a device set to reduce motion. |
| `tour.spec.js` | The World Tour: its tabs, progress shared both ways with the continents, stopping and picking up later, a whole Land & Water tour tapped place by place (with its badges), and World 20 with practice of missed ones. |
| `saved.spec.js` | Progress survives closing the game; a backup made by an older version still loads with every player, score and badge; a backup saved now (a `.txt` file) loads on another device; phones and tablets open the share sheet, and computers download; a quick tap on Load a backup opens the file picker right away (Safari ignores it otherwise); old Central America progress moves to North America. |
| `race.spec.js` | Race a friend, with two tabs racing each other through a stand-in for Firebase: joining by code and by link, 3 tries, head starts, points, the end screen and a rematch; canceling a race that hasn't started (before anyone joins, by either player, with the back button, and when it runs out of time); a player leaving partway. |
| `hop.spec.js` | Border Hop, with two tabs through the same stand-in: the helper glow, hopping only to countries that touch (and boat hops), going back along the trail and Undo, stars for the fewest hops, the shortest way shown after each trip, the end screen and the next game with no new code, joining by link, a player leaving, and the rules for trails; mixed trips (landmark to landmark with 💡 Where?, a mountain range to cross, a landmark to visit on the way) and how they're picked; World Trip across continents (gateway signs and buttons, the map changing, Undo back across; with Mix it up, a stop on the way, a landmark and a closed place to go around). `data.spec.js` checks the list of borders, and the mountains and deserts each one crosses, against the maps. |
| `suitcase.spec.js` | Lost Suitcase: a whole chase with a wrong flight, picking flights with the buttons and on the map, stars, the badge and what's saved; every clue for every country (none gives the name away, and the ones about land, water, the equator, the tropics and the prime meridian are true for no other flight); the flights at every stop can be told apart, and Expert's six names never cover each other on the map; the same animal from the start to the end; leaving in the middle of a flight; a way out always in view, on the end screen too; everything fitting on the screen, on a small phone too. |
| `coop.spec.js` | Fill a map together, with two tabs through the same stand-in: joining by code and by link, each player getting a different place, Pass, 3 tries then the place is shown, finds filling in on both maps in each player's color, the time running out (the places left in red, and Practice these), a player leaving while the other keeps going, the next game with no new code, the rules for finds, each device cleaning up its own old games, and the home screen's Play with a friend card (one code box for both games, then Race or Team up). |
| `closest.spec.js` | Closest Guess: the pin can be moved until it's locked in, nothing is given away before that, points and the best score, playing only one part, and that the distances are the real ones on every map. |
| `closest-online.spec.js` | Closest Guess with a friend, with two tabs through the same stand-in: joining by code and by link, the friend's pin staying hidden until both have guessed, the closer pin winning, ties, a pin that's locked in when the time runs out, the end screen and the next game with no new code, a player leaving, and that the other games' codes still work before Firebase has the new rules. |
| `install.spec.js` | The offer to install the game: the home screen card and the Settings button, the browser's own prompt on Android and computers, the Add to Home Screen steps on iPhone and iPad, Not now, and nothing once it's installed. |
| `layout.spec.js` | Tabs aren't cut off, the place screen is centered, the zoom buttons don't cover the map, the game fits on the screen without scrolling, and the map fills its whole box when it's zoomed in (also after the screen turns), with dragging and pinching following the fingers. |
| `menus.spec.js` | No menu needs scrolling on a Galaxy S26 (home, every tab of every place, Friends and Progress), the place screen's map colors in what's been learned, nothing on it moves from tab to tab, the map fades from one to the next, and Friends starts with the place you're on. |
| `offline.spec.js` | After one visit, the game opens and plays with no internet. |
| `upgrade.spec.js` | A device with an older version (from before the files moved into folders) updates to this one when the kid presses Update, keeps its progress, and still works offline. It reads the old version from the git history. |

"Phone" is a Galaxy-sized screen in Chromium (the engine in Chrome and Samsung Internet). "iPad" is an iPad (7th
generation) in WebKit (the engine in Safari).

## The test hook

The tests read the game's data through `window.WGQ_TEST`, which `src/99-start.js` creates only when the page is opened with
`?test` in the address. Players never see it. When the code is reorganized, keep `WGQ_TEST` working with the same names.

## The old backup file

`fixtures/backup-2026-11.json` is a backup saved by the game in November 2026 (two players, Ama and Kofi, with some
progress and a badge). It stands for kids' real saved data, so don't remake it: if a change to the game breaks loading
it, the change needs fixing, not the file.

## Running them on a computer

You need Node.js and Python 3.

```
cd tests
npm ci
npx playwright install chromium webkit
npx playwright test
```

`npx playwright test --project=phone` runs only the phone tests; `npx playwright test layout` runs only `layout.spec.js`.
If WebKit can't be installed, `CHROMIUM_ONLY=1 npx playwright test` runs the iPad tests in Chromium instead.
