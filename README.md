# London Phone Snatcher

**A game by Andrew Jude Rajanathan.**

**Play it now: https://malexmes.github.io/LDN-Phone-Snatch-Game/**

A five-minute arcade game in a 3D London, played in the browser and made for phones. You ride a hire bike past people who are busy with their phones, take what you can carry and get it to a fence before the police get to you.

**How could it be better? [Tell me here](https://github.com/malexmes/LDN-Phone-Snatch-Game/issues/new?template=feedback.yml).** It takes a minute. You need a free GitHub account.

**Thank you** to [altantutar](https://x.com/altantutar), Terminum Labs and everyone behind [Boris Bikes](https://github.com/terminum-labs/boris-bikes), the open-source London this is built on, and to [kreb](https://x.com/kreb_ai), whose [Boris Snatches](https://boris-snatches.pages.dev/) inspired it. [Full credits](#who-made-what).

It is a work of fiction and a satire. Taking a phone from somebody's hand is a crime that hurts real people.

## Key details

| | |
|---|---|
| Made by | Andrew Jude Rajanathan. This version is his own: the phone game, its rules, display, words, music and sound were made for it |
| Built on | [Boris Bikes](https://github.com/terminum-labs/boris-bikes) by [altantutar](https://github.com/altantutar), Terminum Labs and their contributors, which gives the city, its people, its traffic and its bikes |
| Inspired by | [Boris Snatches](https://boris-snatches.pages.dev/) by [kreb](https://x.com/kreb_ai), another game built on Boris Bikes ([its source](https://github.com/k-r-e-b/uk-phone-snatcher)). None of its code, pictures, words or music is used here |
| Licence | [MIT](LICENSE), the same licence as Boris Bikes. Fork it, change it and publish your own |
| Plays on | Any recent phone or computer browser. No install, no account, nothing to pay |
| A run | Five minutes, one player |
| Where | Central London, East London and the north-west: start in the West End, on the South Bank, in St John's Wood, Primrose Hill, Swiss Cottage or Hampstead. On a computer more of the map loads as you ride. On a phone the game builds the patch you choose, about 800 metres across, and choosing another patch loads that one |
| Made with | JavaScript, [three.js](https://threejs.org), Jolt Physics and Vite. No server is needed to host it |
| Feedback | [Say what you think](../../issues/new/choose): what was fun, what was unfair, what broke |
| Status | Playable. Tested in an emulated phone browser. Reports from real phones are welcome |

## The game in one minute

| You do | What happens |
|---|---|
| Ride within arm's reach of somebody holding a phone | A marker lights over them: green if their head is down, amber if they are looking |
| Press Snatch | Green usually comes away clean. Amber usually means a struggle |
| Win the struggle | The owner holds on. Tap Pull fast, or press it when the needle is on green. Win and the phone is worth a quarter more |
| Lose the struggle | Most people just keep the phone. Somebody who can look after themselves pulls you off the bike and squares up |
| Fight your way out | Dodge left, block or dodge right as each one comes, then shove. Take two and you are down, and it is you who is robbed |
| Go faster and chain grabs | Each phone is worth more |
| Reach a fence, the green beam, and roll in slowly | The bag turns into money. Nothing counts until then |
| Get noticed | Heat rises. First a courier with a helmet camera turns up, shouts so that the street looks up and films you. Then the police come |
| Carry on with the heat up | Each bar of heat adds 20% to the next phone, and makes the police faster and quicker to nick you |
| Take another phone | The level goes up, from 1 to 5, and never comes down. Everything above gets harder |
| Let a police car stay close | The collar closes. In the first three minutes they keep the bag and let you go. After that the run ends. What you had already cashed in is yours either way |

Cars keep to the road. A bike does not have to: parks, alleys and the wrong way down a one-way street all lose a pursuer.

### It gets harder with every phone

The level runs from 1 to 5 and is set by the phones taken in the run. It reaches 5 at the eleventh phone. Cashing in does not bring it down.

| | Level 1 (no phones yet) | Level 3 (5 phones) | Level 5 (11 phones) |
|---|---|---|---|
| An owner with their head down holds on | 8% of the time | 32% | 60% |
| An owner who is looking holds on | 50% | 70% | 95% |
| Taps of Pull to win, and the time for them | 5 to 6 in 2.6 s | 7 to 8 in 2.4 s | 10 to 11 in 2.1 s |
| Green part of the timing bar | 30% | 25% | 18% |
| A lost struggle becomes a fight (with somebody who will have one) | 35% | 65% | Always |
| What they throw in a fight | 2, with 1.35 s to answer the first | 3, with 1.1 s | 5, with 0.7 s |
| Dodges or blocks in a row before you can shove | 1 | 2 | 3 |
| One that lands costs | Your best phone | Your best phone | Your 2 best phones |
| Floored: the bag goes, and this share of your cash | 20% | 34% | 50% |
| Heat added by every crime | As listed | A third more | 80% more |
| Heat never falls below | 0 | 0.7 bars | 1.6 bars |
| A patrol car notices a full bag from | 26 m | 41 m | 60 m |
| Police cars, on top of what heat gives them | Nothing | 0.6 m/s faster, collar a third quicker | 1.3 m/s faster, collar 65% quicker, one more car |
| The courier needs to film you for | 2.6 s | 2.1 s | 1.5 s |

Pensioners, children, parents, anybody with a pram and anybody on a bench never fight. The rider only ever dodges, blocks and shoves. It is slapstick: nobody is hurt.

Every one of these numbers is a pair in `src/snatch/rules.js`, written `[at level 1, at level 5]`. Change `LEVEL.phones` to make the climb slower or faster.

### Where you can ride

| Part of the map | What is there |
|---|---|
| Central London | The West End, the South Bank, the City, Westminster, Kensington and Chelsea. It loads before the first ride |
| East London | Whitechapel, Wapping, Limehouse, Poplar, Canary Wharf, Shoreditch and Bethnal Green |
| North-west London | Regent's Park and the Zoo entrance with the Snowdon Aviary, St John's Wood and the Abbey Road crossing, Primrose Hill, Swiss Cottage, Finchley Road, Hampstead, the Heath, the Hill Garden and Pergola and Kenwood House. This is as far north as the map goes |

East and north-west London load when you start there or ride towards them. The streets, buildings, trees and docks come from open map data. The ground is flat, so the hills have no view yet. Two north-west shops, Panzer's in St John's Wood and Natural Natural on Finchley Road, carry their real names in plain letters. Every other shop name is invented.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5199. It needs Node 22.12 or newer. `npm run build` writes the finished site to `dist/`.

On a phone the bike pedals by itself. Slide a thumb anywhere to steer and use the buttons on the right: Snatch, Boost, Brake and Hop. On a keyboard `W` pedals, `A` and `D` steer, `S` brakes, `Shift` boosts and `Space` or `E` snatches.

Add `?ride` to the address for the plain city without the phone game: a free ride with docks, deliveries and sights. The title screen has the same under Free ride.

## Build on it

The whole game mode lives in `src/snatch/`. Nothing else needs to change for new rules, words, places or music.

| File | What it holds | Change it to |
|---|---|---|
| `rules.js` | Every number: the level, run length, reach, pay, the struggle, the fight, heat, police, the courier, the fences | Tune the game. Start here |
| `copy.js` | Every word the player reads, the handsets, the ranks, the patches, the fences and the riders | Rewrite the script, add a patch, a fence or a rider |
| `marks.js` | Who in the crowd holds a phone, who is in reach, who saw it | Change what counts as a mark |
| `heat.js` | The heat level, the police cars and the courier | Change who comes after you and when |
| `struggle.js` | The tug of war over a phone and the fight that follows if it is lost | Change how owners fight back |
| `drops.js` | The fences: green beams on the map | Change how cashing in looks |
| `double.js` | Who you ride as: a figure from the crowd follows every movement of the city's own rider | Change how a stand-in is fitted to the bike |
| `hud.js`, `snatch.css` | The display: title, figures, markers, touch controls, results | Restyle the game |
| `music.js`, `sfx.js` | The soundtrack and effects, synthesised in the browser | Write your own tune as lists of notes |
| `index.js` | The referee that ties these together | Add a new rule or game state |

### Add a patch or a fence

A patch is a place where a run starts. Add a line to `PATCHES` in `src/snatch/copy.js`: an id, a name, a line of description and `at: [latitude, longitude, heading in degrees]`. If it lies in a part of the map that loads on demand, name that piece too (see [docs/PIECES.md](docs/PIECES.md)).

A fence is a line in `FENCES` in the same file: `[name, latitude, longitude]`. It is moved to the nearest street when a run starts.

### Add a rider

The title screen offers a man or a woman. The woman is the city's own sculpted rider. The man is a figure from the crowd who follows her skeleton, so pedalling, reaching, falling, running and remounting all work without further code. A rider is a line in `RIDERS` in `src/snatch/copy.js`: an id, a name, a `body` from `src/people/cast.js`, a set of colours (`pal`) and any colours of your own (`tone`). The first entry is what a new player gets.

### Where the game touches the city

The city under the game is an existing open-source project (see Provenance). The phone game joins it in a few marked places, so that changes to either side stay easy to merge:

| File | What was added |
|---|---|
| `src/main.js` | Creates the game, shows its title in place of the opening flight, and calls it once a step (`drive`, `update`) and once a picture (`frame`, `backdrop`) |
| `src/traffic.js` | A vehicle with `chase` set goes after the bike: `hunt()` finds the shortest way a car may drive, pursuers run the lights and the queue ahead of them is waved through |
| `src/ui.js` | The dial map takes extra marks (`extra`) and can leave out docks and sights (`quiet`) |
| `src/hero.js`, `src/hero/acts.js` | The rider reaches out to one side (`grab`) |
| `src/hero/skin.js`, `src/rider.js` | The hands and sleeves seen from the saddle can be dyed (`DYE`), so that they match whoever rides |

### The people in the game are invented

The courier with the camera is a type, not a person: no real individual, account or catchphrase is used, and none should be added without that person's consent. The same goes for names on handsets and shop signs: no logos and no real brands on models.

## Put it online

This repository publishes itself. The workflow in `.github/workflows/pages.yml` builds the game after every change to `main` and puts the finished site on the `gh-pages` branch, which GitHub Pages serves. The game then lives at `https://<account>.github.io/<repository>/`. If the link shows nothing, switch Pages on once: Settings, Pages, Source: Deploy from a branch, Branch: `gh-pages`.

Anywhere else, it is a static site: install with `npm ci`, build with `npm run build` and publish `dist/`. Set `SITE_URL` to the site's full address when building (such as `https://example.com`) so that shared links show the preview picture.

Let browsers revalidate `index.html` on each visit. The files in `assets/` and the `data-*` folder have versioned paths and can be cached long term. Publish them before the new page.

The build zips the map, models and code because some hosts serve files as they are. The map packer (`tools/zip.mjs`) stores steps between neighbouring values and the game (`src/data.js`) restores the original bits. After adding something that loads at the start, run `node tools/first.mjs` with the dev server going: it refreshes the list of models and textures fetched while the town is built.

The `Dockerfile` serves the site and the shared London (`world/`, people seeing each other ride in the plain city) from one small service. The phone game itself is single-player.

## Test it

```bash
npm run build && node tools/check-map.mjs && node tools/check-crowds.mjs && node tools/smoke.mjs
```

These are the checks that run on every pull request. They compare every packed map section with the source data, check the bounds of moving and parked objects and start the built game, checking for missing files and duplicate picture downloads. They need Chrome or Chromium but no graphics card. Set `CHROME_BIN` to a browser's path if Chrome is not installed.

`node tools/test.mjs <suite>` plays the plain city in headless Chrome (it opens the game with `?ride`). Suites: docks, sights, shops, startups, starts, jobs, bells, plaques, photos, models, traffic, hours, keys, buttons, panels, touch, saves, speed, lanes, falls, devices, spill, crashes, roads, fox. They need a real graphics card.

The phone game can be driven from the browser console for testing: `LDN.snatch` is the referee, `LDN.snatch.start('westend')` starts a run and `LDN.step(seconds)` advances the game's clock without drawing.

## Find your way around

| Folder | What is there |
|---|---|
| `src/snatch/` | London Phone Snatcher: the game mode |
| `src/` | The city. `main.js` starts it; `models/` holds the London models |
| `public/data/` | The packed map, pictures and scans |
| `tools/` | Map building, tests and picture tools |
| `world/` | The shared London, a small service for the plain city |
| `docs/` | How each part of the city works. Read [MEMORY.md](docs/MEMORY.md) before adding shapes |

## Who made what

London Phone Snatcher is Andrew Jude Rajanathan's own game. It stands on other people's work, and that work is credited here and in the game under Credits.

| Part | Whose it is | Licence |
|---|---|---|
| The phone game: `src/snatch/`, its rules, display, words, music, sound and the choice of rider | Andrew Jude Rajanathan | MIT |
| The city: streets, buildings, people, traffic, bikes, weather and the engine that draws them | [Boris Bikes](https://github.com/terminum-labs/boris-bikes) by [altantutar](https://github.com/altantutar), Terminum Labs and their contributors, as it stood at commit `ea67fe8` | MIT |
| The idea of snatching phones on these streets | Inspired by [Boris Snatches](https://boris-snatches.pages.dev/) by [kreb](https://x.com/kreb_ai). Nothing from it is used | Not applicable |
| Map data, scanned models, photographs, motion capture and typefaces | Their authors, listed under Credits and licences below | ODbL, CC BY 4.0, CC0 and OFL |

The first commit of this repository is Boris Bikes exactly as it was published. Everything after it is this project. The original's landing page, hosting badge and visitor counter were removed. Its MIT notice stays in [LICENSE](LICENSE) beside this project's own, as the licence asks.

Thank you to the makers of Boris Bikes for an open London to build on, and to kreb for the idea that started this.

## Feedback

Played it? [Open the feedback form](../../issues/new/choose). Say what was fun, what felt unfair, what broke and what you played on. Ideas for new patches, handsets and rules are welcome too.

## Make it your own

The MIT licence lets you copy, change and publish this, for free or for money, as long as the notices in [LICENSE](LICENSE) stay with it.

1. Press **Fork** at the top of this page.
2. Change the game in `src/snatch/`. The table under Build on it says what each file holds.
3. Put your own name in `MAKER` and your own address in `REPO`, both in `src/snatch/copy.js`, and add your copyright line to `LICENSE` above the others.
4. Keep the credits for Boris Bikes and for the map data, models and typefaces.

## Credits and licences

Map data, scans and textures come from many authors under open licences. Each is listed in `src/credits/`, `src/credits.js` and `src/facade/shopcredits.js`, and shown in the game under Credits. Keep those credits if you reuse anything here.

| What | Licence |
|---|---|
| Map data in `public/data/` (streets, buildings, ground, horizon and what is placed from them) | Made from © OpenStreetMap contributors and Overture Maps: [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Dock positions: Powered by TfL Open Data |
| Live closures, road works and dock bikes | Powered by TfL Open Data |
| Live weather | Airport reports by way of the [Aviation Weather Center](https://aviationweather.gov) of the US National Weather Service |
| Scanned 3D models in `public/data/m/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) or CC0, as said in `src/credits/<id>.json` |
| Photographs of skies, surfaces and shop windows | CC0, from Poly Haven and ambientCG |
| Recordings of people getting up, in `public/data/getups.json` | From the [CMU motion capture database](http://mocap.cs.cmu.edu): free to use, also in products that are sold, but the data itself may not be resold |
| Typefaces in `src/fonts/`: Cabin and Archivo Narrow | SIL Open Font License 1.1, in the files beside them |
| Everything else, the code of the city and of the phone game included | [MIT](LICENSE) |

The build carries three.js, Jolt Physics and meshoptimizer, all MIT. `npm run build` writes their notices, and those of the typefaces, to `dist/licences.txt`.

Not affiliated with Transport for London, Santander, the Metropolitan Police, any council, any phone maker or any business whose name appears on a sign. Company names in the startup tour of the plain city belong to their owners, who are not connected with this project.

Pull requests are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
