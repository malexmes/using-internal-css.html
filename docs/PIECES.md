# The map in pieces
The centre loads before the first ride, as it always has. Every other part of London is a **piece**: files of its own in `public/data/<id>/`, loaded behind the ride once the rider is 1.5 km from it, or first thing if they land there from the map. East London (`east`) is the first, and north-west London (`north`) the second.

The loading is in `src/pieces.js`. A piece is built next to the running game in small steps, a few milliseconds a frame, and then joined on: streets, docks, traffic, lamps, sounds, map labels and all. Until that moment the edge of the map stays where it was. If a load fails, the ride goes on and it is tried again a minute later.

## Rules
- The centre knows nothing about the pieces. Building one must leave the centre's files as they are.
- A piece fits round the centre: nothing is in both. Houses that stand on the border belong to the centre, and `streets.json` lists the corners the two share (`join`).
- Long work in a piece is a generator (`src/step.js`), so that the ride never waits for it.
- Landmarks of a piece have `meta.piece: '<id>'`, and the building ids in `meta.replaces` are those of the piece.
- Starts and sights go in `src/places.js` with the rest. Landing on one loads its piece first.

## Making one
1. Give it an outline in `tools/pieces.py` (degrees) and `src/pieces.js` (metres). The two must be the same.
2. Get the data: a Greater London extract from Geofabrik, and `tools/overture.py`. Keep both out of the repository. The scripts need Python with `osmium`, `shapely`, `duckdb`, `mapbox_earcut` and `numpy`.
3. Run these from `tools/`, with `PIECE=<id>` set: `extract.py`, `build_map.py`, `features.py`, `extras.py`. Then from the root, still with `PIECE=<id>`: `node tools/kerb-ease.mjs` and `node tools/lane-ease.mjs`.
4. Bake what stands in the streets, in this order, and again after any change to the landmarks, starts, sights or `src/placing.js`:
```
node tools/piece-bake.mjs <id> layout
node tools/piece-bake.mjs <id> green
node tools/piece-open.mjs <id> 5
```
5. Check it. `node tools/test.mjs` loads every piece for the docks, sights, shops, starts, lanes and plaques suites, and `node tools/check-map.mjs` compares every packed file with its source. `PIECE=<id> node tools/test.mjs docks` tries the docks of that piece alone.

The bakes and the tests play the game in Chrome. On a machine that has none, `CHROME_BIN=/path/to/chromium` runs a browser of your own choosing. Without a graphics card the game takes minutes to load and each open-ground browser wants about 7 GB of memory: `SLOW=6` gives every wait on the page six times as long, and `node tools/piece-open.mjs <id> 1` bakes with one browser.

## What the East has
21 square kilometres in two boxes: Whitechapel, Wapping, Limehouse, Poplar and Canary Wharf, and north of them Shoreditch and Bethnal Green. 104 docks, six places to start, ten sights and four modelled landmarks: One Canada Square, Canary Wharf station, the Traffic Light Tree and St Anne's Limehouse. Other buildings have the same fronts as in the centre, chosen by what the map says of them and where they stand.

## What the North has
17 square kilometres in one box: Regent's Park and the Zoo, St John's Wood, Primrose Hill, Swiss Cottage, Finchley Road and Hampstead, and Hampstead Heath up to Kenwood. It meets the centre along the south of Regent's Park, at eight corners. 24 docks, the northernmost in Camden Town: the hire scheme stops short of Swiss Cottage and Hampstead. Five places to start, ten sights and four modelled landmarks: the Hill Garden Pergola, the Snowdon Aviary, the London Zoo entrance and Kenwood House. Two shops, Panzer's on Circus Road and Natural Natural on Goldhurst Terrace, have their real names on their name boards, in plain letters and with no logos (`src/shops.js`). Other buildings have the same fronts as in the centre, chosen by what the map says of them and where they stand. The ground is flat, as everywhere on the map, so Primrose Hill and Parliament Hill are views in name only.
