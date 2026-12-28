# Memory

London's shapes and pictures live on the graphics card. After the first draw the page lets its own copies go (`src/lean.js`), which halves the memory the game holds.

**If you add something, keep to these rules**

- A shape that is rewritten while the game runs (a flag, clock hands, a repainted bike) must say so: `geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)`. Shapes with any such attribute are left alone. Forget it and you get `Cannot read properties of null` on the next change.
- Do not read `attribute.array` of something in the scene after loading. Bounding boxes and spheres are kept.
- A picture made from numbers goes through `drop(texture)`.
- Walls: `streets.side(i)` gives `[x, z, x, z]`; they are stored in one flat list.
- Large pictures and shadow maps should have a smaller size for `phone` (from `lean.js`). Try it on a computer with `?phone`.
- `?keep` and `?film` in the address keep every copy.
- If the browser takes the graphics card away, the page reloads itself. What the rider found is saved.

## On a phone, one patch

A phone cannot hold all of London. There the game builds the patch you start in and nothing else (`src/region.js`): everything the rider can reach, 400 m from the middle of the patch, and what can be seen from there, 380 m further. Towers over 60 m and the tallest landmarks further off are still built, so the skyline is whole. Choosing another patch loads the page again for that patch. A computer still builds the whole city.

- Anything placed on the map asks `region.has(x, z)`, `region.box(...)` or `region.line(...)` before it builds, as buildings, ground, plants, parking and street things do.
- `?small` tries the phone's patch on a computer. `?whole` builds everything on a phone. `?tight` is the smaller build the page falls back to after a load has failed: 320 m and 300 m, and nobody is knocked over, because the physics is left out.
- If loading fails twice in a row the page stops and says why. It does not reload for ever. Each loading step is written down as it starts (`lps-boot` in local storage), so the notice can say where the two tries stopped.
- While loading, a phone unpacks one pedestrian at a time and surveys only its patch (`src/people.js`, `src/facade/survey.js`). Doing all of them at once, and the whole city, took over 500 MB that was thrown away again.
- A phone draws under 400 dots across, so pictures of more than 120,000 dots are halved there (`src/lean.js`, `src/textures.js`). People keep their full size.
