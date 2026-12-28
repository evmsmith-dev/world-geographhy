# The game's code

Plain JavaScript, no libraries and no build step: `index.html` loads these files in number order, and that's all.

| File | What's in it |
|---|---|
| `01-helpers.js` | Small helpers used everywhere: `$`, `esc`, `shuffle`, the saved-settings store (`LS`), toasts |
| `02-topics.js` | What can be learned: the topics, capitals, pronunciations (`SAY`), Land & Water names, mix-up tips (`LOOKALIKES`) |
| `03-storage.js` | Saving progress on the device (IndexedDB, with an in-memory fallback) |
| `04-screens.js` | Moving between screens, the back button, panels and dialogs |
| `05-sound.js` | Sounds, speech ("Say it") and confetti |
| `06-players.js` | Players: making, picking and editing them |
| `07-home.js` | The home screen and the place screen (its map, which colors in what's been learned, the tabs and the ways to play) |
| `08-map.js` | Loading and drawing maps, zooming, dragging, tapping and search |
| `09-game.js` | Playing: Test, Practice and Review, answers and scores |
| `10-find-it.js` | Find it: the game names a place and the player taps it |
| `11-easy-answers.js` | Easy answers: pick from 4 instead of typing |
| `12-flashcards.js` | Flashcards (Learn) |
| `13-scores.js` | The Scores screen |
| `14-explore.js` | Explore: tap anything on the map to learn about it |
| `15-daily.js` | The Daily 10, streaks and badges |
| `16-world-tour.js` | The World Tour: every country, or every Land & Water place, in one game on the continent maps |
| `17-games.js` | Mystery Country and Beat the Clock |
| `18-passport.js` | The passport, with a stamp for each landmark learned, and the Park Ranger book, with a stamp for each national park. Their pages turn like a real book's (`flipBook`) |
| `19-settings.js` | Settings, How to play, backups, and the offer to install the game (the home screen card and the Settings button) |
| `20-race.js` | Race a friend: the race itself, its lobby (with Cancel), the end screen, and its Firebase settings (`RACE_FIREBASE`) |
| `21-coop.js` | Fill a map together: two players on different devices find every place on one map before the time runs out. It uses Race a friend's connection, codes and screen |
| `22-hop.js` | Border Hop: two players on different devices race from one country to another, hopping across borders; the fewest hops wins. Which countries touch (and the boat hops across the sea, the mountains and deserts, and World Trip's gateways between continents) is in `data/borders.json`. It uses Race a friend's connection, codes and screen |
| `23-badge-pictures.js` | The badges' pictures, all drawn in the code: one for each badge, and each place's map with a small picture in the corner |
| `24-icons.js` | The line icons (`ICON`), the animals players pick (`ANIMALS`), and our own drawings for the emoji in messages (`pics`), all drawn in the code |
| `25-play-feel.js` | What a game shows as you play: the pop and the name on the map, the progress bar, the stars at the end, and the sound button |
| `26-motion.js` | How things move: the old screen dissolving into the new one, on to the next question, panels sliding away, progress bars filling up, the small buzz, and how long a tapped button shows as pressed (how it looks is in `app.css`) |
| `27-closest-guess.js` | Closest Guess: tap where you think a place is, and score by how close it was. Its measuring and its pins know nothing about who is playing, so a game for two can use them |
| `28-closest-online.js` | Closest Guess online: two players on different devices guess where the same place is, both pins show once both have guessed, and the closer one wins. It uses Race a friend's connection, codes and screen, and Closest Guess's map, pins and distances |
| `29-suitcase.js` | Lost Suitcase: follow clues from country to country and catch a runaway suitcase. The countries it can go to and their clues are at the top (`SUIT_SAYS`, land and water in `SUIT_LAND`, and the equator, tropics and prime meridian in `SUIT_LINES`), then the drawings, the map of the whole world (on a canvas, with the plane) and the chase itself. It has its own screen, `#scrSuitcase` |
| `globe.js` | The turning globe on the welcome and Who's playing screens. A module, loaded only when one of them shows, so it's not in `index.html` |
| `splash.js` | Turns the globe on the opening splash around once. A module that starts as soon as it has loaded, without waiting for the other files |
| `race-online.js` | The connection to Firebase for Race a friend (`races/`), Fill a map together (`coops/`), Border Hop (`hops/`) and Closest Guess online (`guesses/`). A module, loaded only when someone plays online, so it's not in `index.html` |
| `race-local.js` | A stand-in for Firebase that only the automatic tests use (two tabs race each other, fill a map together, or play Border Hop or Closest Guess through it) |
| `vendor/firebase.js` | The parts of Firebase that `race-online.js` uses, made by `tools/build-firebase.mjs`. Don't edit by hand |
| `vendor/globe-geo.js` | The parts of d3-geo that `globe.js` and `splash.js` use, made by `tools/build-globe.mjs`. Don't edit by hand |
| `99-start.js` | Updates and start-up. It runs last and starts the game (it's 99 so new files can go before it) |
| `app.css` | The look ("Sunny sea"). Its colors are the variables at the top, with one for each continent. There is no dark mode, on purpose |

## How the files work together

The files share one set of names: a `const` or `function` at the top of one file can be used in any other. Two rules
keep that working:

- **Code that runs right away can only use names from its own file or earlier files.** Most code runs later (when the
  player taps something), and that can use anything. The game starts at the end of `99-start.js`, when every file
  has loaded.
- **Every top-level name must be unique across all the files.** Using the same name twice stops the game from loading;
  the automatic tests catch it.

## Adding a file

1. Give it a number for where it belongs in the order.
2. Add a `<script src="src/NN-name.js" defer></script>` line to `index.html`, in order.
3. Add it to the list in `sw.js`, and change the `CACHE` version there so devices pick it up. (A test checks the list.)
