# World Geography Quiz

A map quiz for kids: US states, capitals, flags, regions, cities, national parks, land & water and landmarks, countries, capitals and flags of Europe, Africa, Asia, Oceania, North America and South America, their major mountain ranges, rivers, deserts, seas and lakes, famous landmarks, the continents and oceans, and the lines on the world map (the equator, the tropics, the polar circles and the prime meridian), plus a World Tour of all 195 countries (or all the mountains, deserts and waters, or all the landmarks) in one game. Mystery Country gives clues one at a time to guess a country or state, and Beat the Clock asks for as many right answers as possible in 60 seconds. Lost Suitcase follows clues from country to country, flying over a map of the whole world, to catch a runaway suitcase. Closest Guess asks where a landmark, city, national park or capital is on a map that doesn't show it, and gives more points the closer the tap; with a friend on another device, the closer one wins. Race a friend puts two players on different devices against each other: both see the same place and race to tap it first. Fill a map together puts two players on the same team instead: each gets their own places to find, and together they try to fill in a whole map (every country of a continent, or every state) before the time runs out. Both need online play to be set up, see `docs/firebase-setup.md`. Each landmark learned earns a stamp, with its drawing, in the player's passport, and each national park a stamp in their Park Ranger book. It installs as an app on phones, tablets and computers, works offline, and keeps separate scores, streaks, badges and passports for each player on the device.

## Put it on GitHub Pages

1. On github.com, create a new **public** repository, for example `world-geography-quiz`.
2. On the empty repository page, click **uploading an existing file**.
3. Click **choose your files**, select all the files and folders (Ctrl+A on Windows, Cmd+A on Mac), and click **Open**. Then click **Commit changes**.
4. Go to **Settings → Pages**. Under *Build and deployment*, set **Source** to **GitHub Actions**.
5. Go to **Actions**, open **Tests and publish**, and click **Run workflow**. When the tests pass (about 5 minutes), it publishes the game and shows your link: `https://YOUR-USERNAME.github.io/world-geography-quiz/`

## Install it

The game offers this itself: until it's installed, the home screen has an **Install** card (and ⚙ Settings has an Install button). On Android and on computers it opens the browser's own install prompt; on iPhone and iPad it shows these steps.


- **iPhone / iPad (Safari):** open the link, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap **⋮**, then **Install app**.
- **Computer (Chrome or Edge):** click the install icon at the right end of the address bar.

## Updating

Changes now arrive as pull requests on GitHub. Each one runs the automatic tests (see `tests/README.md`): a green check means they passed, a red X means something broke. Review a pull request, then click **Merge**. The tests run again on main, and only if they all pass is the game published to GitHub Pages, about 5 minutes after merging. If they fail, the site keeps the last good version. Publishing stamps the version (`WGQ_BUILD` in `index.html`) with the time of the last change to the game itself, so devices are offered an update only when the game changed; there's no need to change the stamp by hand.
The app checks for a new version when it opens or comes back on screen (at most once an hour) and shows **A new version is ready** with an **Update** button.

After it's published, GitHub can take a few more minutes before every device sees the new files.

## Scores and backups

Scores are saved only on the device, in the browser's storage for this site. Nothing is sent anywhere, except during Race a friend, Fill a map together, Border Hop and Closest Guess with a friend (the game says this too, under **About and privacy**, so keep both true): then the game (the places, each player's avatar number, times, and which places each one found or where they put their pins, no names) goes through Firebase, and is deleted a day later.
Removing the app or clearing the browser's site data erases them, so use **⚙ Settings → Save a backup** before switching devices or reinstalling, and **Load a backup** afterward. The backup is a `.txt` file: phones and tablets open the share sheet, to save it to Google Drive, OneDrive, Files and so on (or tap **Download to this device**); computers download it. Older `.json` backups still load.

## Files

| File or folder | Purpose |
|---|---|
| `index.html` | The page. Its version stamp is filled in when the game is published |
| `sw.js` | Offline support: the list of files saved on the device. It stays at the top level so it can serve the whole game |
| `manifest.webmanifest` | App name, colors and icons for installing |
| `src/` | The game's code, in numbered files (`01-helpers.js` … `99-start.js`, see `src/README.md`), its look (`app.css`), and the online part of Race a friend and Fill a map together |
| `data/maps/` | Map shapes: `us.json`, `world.json`, `world-lines.json` (the equator and the other **Map Lines**) and one file per continent (`europe.json`, `africa.json`, …), plus each continent's **Land & Water** places (`europe-geo.json`, …) each continent's **Landmarks** (`europe-landmarks.json`, …), and the US **Regions**, **Small Regions**, **Cities**, **National Parks**, **Land & Water** and **Landmarks** (`usregions.json`, `ussubregions.json`, `uscities.json`, `usparks.json`, `us-geo.json`, `us-landmarks.json`) |
| `data/` | `flags.json` (country flags), `usflags.json` (state flags), `facts.json` (the “Did you know?” fun facts), `thumbs.json` (small map pictures for the home screen), `suitcase-map.json` (the whole world, country by country, for Lost Suitcase) |
| `assets/landmarks/` | A drawing of each landmark, shown in Explore, on flashcards and in "Which landmark is this?" questions (made by `tools/build-pictures.mjs`) |
| `assets/icons/` | App icons |
| `assets/preview.png` | The picture shown when someone shares the link (made by `tools/build-preview.mjs`; its address is in `index.html`) |
| `assets/fonts/` | Fonts, stored locally so the game works offline |
| `database.rules.json` | The Firebase database rules for Race a friend and Fill a map together: paste them into the Firebase console (see `docs/firebase-setup.md`) |
| `docs/firebase-setup.md` | How to set up Firebase so Race a friend and Fill a map together work |
| `tests/` | Automatic tests that run on GitHub (see `tests/README.md`). Not part of the published game |
| `tools/` | Scripts that build the Land & Water, Landmarks, US Regions, Cities, National Parks and Map Lines maps. Not part of the published game |
| `.github/workflows/` | Runs the tests, and publishes the game when they pass |

When you add a file the game uses, add it to the list in `sw.js` too (a test checks this).

## Credits

Mountain range, plain, desert, sea, lake and national park shapes and city locations come from Natural Earth (https://www.naturalearthdata.com), which is in the public domain. Parks that Natural Earth doesn't include are placed by hand at the park (Arches, Acadia, Mammoth Cave and Carlsbad Caverns from the US National Park Service's coordinates, also public domain). The continents on the welcome screen's globe and the countries on Lost Suitcase's map are from Natural Earth too. Landmarks are placed by hand at each landmark's location, and which ones are World Heritage sites comes from UNESCO's list (https://whc.unesco.org/en/list). The shapes of the Galápagos and Easter Island are from Natural Earth. The landmarks' drawings are original, made for this game.

The letters are [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans) by Juan Pablo del Peral, Huerta Tipográfica, used under the SIL Open Font License.

The globe is drawn with parts of [d3-geo](https://github.com/d3/d3-geo) (Copyright 2010-2024 Mike Bostock), used under the ISC license (its text is below, under State flag credits).

Flag images come from the flag-icons project (https://github.com/lipis/flag-icons), used under the MIT License:

```
The MIT License (MIT)

Copyright (c) 2013 Panayiotis Lipiridis

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## State flag credits

US state flag artwork comes from the [us-state-flags](https://www.npmjs.com/package/us-state-flags) package by Foxsense Innovations, used under the ISC license. The lettering on the California and Illinois flags was redrawn, and the Ohio flag was drawn by hand.

ISC License

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
