// The Pergola of the Hill Garden, on the West Heath at Hampstead. Thomas Mawson built it from 1905 for the soap maker William Lever, later Lord Leverhulme:
// a raised walk of stone columns under oak beams, on brick arches, with a domed trellis where it turns. It follows the outline on the map: x is east, z is south.
const H = 4.2, D = H + .25, CH = 3, TOP = D + CH;      // the brick base, the stone floor on it, the columns, the underside of the beams
// the middle line of each straight stretch, and its width
const RUNS = [[[-85, -37.6], [-40.1, -33.8], 6.5], [[-40.1, -34.7], [.2, -31], 4.3], [[.2, -30.8], [23.8, -23.3], 5.2], [[29.2, -34.35], [12.9, 20.35], 5.2], [[12.9, 20.35], [41.75, 28.75], 3.6], [[41.75, 28.75], [34.45, 52.7], 4.7], [[34.45, 52.7], [36.85, 106.95], 4]];
// a point of a stretch: so far along it and so far to its right
const on = ([a, b], x, z) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [+(a[0] + dx / L * x - dz / L * z).toFixed(2), +(a[1] + dz / L * x + dx / L * z).toFixed(2)]; };
// the steps down into the garden, beside the first stretch
const LAND = 1.5, STEPS = [20, 27.8, RUNS[0][2] / 2, RUNS[0][2] / 2 + 2], stairs = [on(RUNS[0], STEPS[0], STEPS[2]), on(RUNS[0], STEPS[1], STEPS[2]), on(RUNS[0], STEPS[1], STEPS[3]), on(RUNS[0], STEPS[0], STEPS[3])];
export const meta = {
  id: 'hill_garden_pergola', name: 'The Hill Garden Pergola',
  about: 'A raised walk nearly 250 metres long, begun in 1905 for the soap maker William Lever. It stands on earth dug out of the Hampstead tube.',
  kind: 'landmark', piece: 'north', at: [51.5649, -0.1825], replaces: [22139], solid: [stairs], clear: [stairs],
};
export function build(k, detail) {
  const { box, put, wallWith, column, bar, hash, prism, paint, roof, ring, lathe, plate, THREE } = k, far = detail > 0, PI = Math.PI, P = { brick: [], stone: [], timber: [], leaf: [], roof: [] };
  const BRICK = 0x8b5b46, BRICK2 = 0x7c4e3c, DARK = 0x35271f, STONE = 0xc6bfad, STONE2 = 0xb5ae9c, OAK = 0x6b5b49, OAK2 = 0x5a4b3c, TILE = 0x8a4a35, GREEN = [0x4e6636, 0x5b743f, 0x44592f];
  const tuft = (r, hex, x, y, z, sy = .45, turn = 0, sx = 1) => put(paint(new THREE.IcosahedronGeometry(r, 0), hex), { at: [x, y, z], rot: [0, turn, 0], scale: [sx, sy, 1] });
  const post = (x, z, i = 0) => far ? box(.4, CH, .4, STONE, x, D + CH / 2, z) : put(column(CH, .2, i & 1 ? STONE : STONE2, 'doric', 8), { at: [x, D, z] });
  // where the dome and the summer house stand, the plain columns and beams are left out
  const DOME = on(RUNS[3], 2.9, 0), HOUSE = on(RUNS[0], 4.4, 0), CORNERS = [[RUNS[4][0], 6.2, 3], [RUNS[5][0], 5.6, 5], [RUNS[6][0], 5.2, 6]], away = (x, z) => Math.hypot(x - DOME[0], z - DOME[1]) > 3.1 && Math.hypot(x - HOUSE[0], z - HOUSE[1]) > 4.6 && CORNERS.every(([p, S]) => Math.hypot(x - p[0], z - p[1]) > S * .62);
  let id = 0;
  /** One straight stretch of the walk. first: 1 where the stretch before ends in the same pair of columns. gap: where the parapet on its right is left open, for the steps. */
  const run = ([a, b, W], first = 0, gap = null) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = { at: [a[0], 0, a[1]], rot: [0, Math.atan2(a[1] - b[1], b[0] - a[0]), 0] }, n = Math.max(1, Math.round(L / 3.3)), s = L / n, e = W / 2, c = e - .62, G = { brick: [], stone: [], timber: [], leaf: [] }, here = (x, z) => away(...on([a, b], x, z)), me = id++;
    if (far) G.brick.push(box(L, H, W, BRICK, L / 2, H / 2, 0));
    else { G.brick.push(box(L, H - .05, W - 1.1, DARK, L / 2, (H - .05) / 2, 0), box(L + .06, .35, W + .12, BRICK2, L / 2, .175, 0), box(.4, H, W - .1, BRICK2, .2, H / 2, 0), box(.4, H, W - .1, BRICK2, L - .2, H / 2, 0)); for (let i = 0; i < n; i++) for (const sd of [1, -1]) G.brick.push(put(wallWith(s, H, .4, (i + me) & 1 ? BRICK : BRICK2, [{ x: 0, y: 0, w: s - 1.15, h: H - .95 }]), { at: [(i + .5) * s, 0, sd * (e - .2)], rot: [0, sd > 0 ? 0 : PI, 0] })); }
    G.stone.push(box(L, .25, W + .44, STONE, L / 2, H + .125, 0)); for (const sd of [1, -1]) for (const [u0, u1] of sd > 0 && gap ? [[0, gap[0]], [gap[1], L]] : [[0, L]]) { G.brick.push(box(u1 - u0, .5, .26, BRICK, (u0 + u1) / 2, D + .25, sd * (e - .02))); if (!far) G.stone.push(box(u1 - u0, .1, .4, STONE2, (u0 + u1) / 2, D + .55, sd * (e - .02))); }
    const col = Array.from({ length: n + 1 }, (_, i) => here(i * s, 0)); for (let i = first; i <= n; i++) if (col[i]) for (const sd of [1, -1]) G.stone.push(post(i * s, sd * c, i + me));
    // oak: a beam along each row of columns, and the cross beams on them, as long as there are columns to carry them
    const span = []; for (let i = 0; i < n; i++) { const ok = col[i] && col[i + 1]; if (ok && span.length && span[span.length - 1][1] === i) span[span.length - 1][1] = i + 1; else if (ok) span.push([i, i + 1]); }
    for (const [i0, i1] of span) { const x0 = i0 * s - .25, x1 = i1 * s + .25, l = x1 - x0; for (const sd of [1, -1]) G.timber.push(box(l, .24, .2, OAK, (x0 + x1) / 2, TOP + .12, sd * c)); if (far) G.timber.push(box(l, .12, W + .9, OAK2, (x0 + x1) / 2, TOP + .3, 0)); else { const m = Math.round(l / .92); for (let j = 0; j <= m; j++) G.timber.push(box(.13, .2, W + .9, j & 1 ? OAK2 : OAK, x0 + j * l / m, TOP + .34, 0)); }
      // wisteria and vines lie over the beams and hang beside some of the columns
      const nl = Math.round(l / (far ? 5.5 : 1.3)); for (let j = 0; j < nl; j++) { const h1 = hash(me * 37 + j, 1), h2 = hash(me * 37 + j, 2), h3 = hash(me * 37 + j, 3), x = x0 + (j + .5) * l / nl; if (h1 < .22) continue; G.leaf.push(tuft(.7 + h2 * .6, GREEN[(j + (h1 > .6)) % 3], x, TOP + .5 + h3 * .12, (h3 - .5) * (W + .5), far ? .4 : .2 + h1 * .16, h2 * 6.3, 1.5)); if (!far && h2 > .55) G.leaf.push(tuft(.34, GREEN[(j + 1) % 3], x + .3, TOP - .5 - h1 * .6, (h3 > .5 ? 1 : -1) * (c + .12), 2.1, h1 * 6.3, .8)); } }
    for (const q in G) P[q].push(...put(G[q], T));
  };
  RUNS.forEach((r, i) => run(r, i === 1 || i === 2 || i === 6 ? 1 : 0, i ? null : [STEPS[0], STEPS[0] + LAND]));
  /** A square corner where the walk turns: the same brick and arches, and four columns of its own. */
  const corner = ([x, z], S, yaw) => {
    const T = { at: [x, 0, z], rot: [0, yaw, 0] }, e = S / 2, c = e - .62, G = { brick: [], stone: [], timber: [] }, side = (f, slot) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2; G[slot].push(put(f(), { at: [Math.sin(a) * (e - .2), 0, Math.cos(a) * (e - .2)], rot: [0, a, 0] })); } };
    if (far) G.brick.push(box(S, H, S, BRICK2, 0, H / 2, 0)); else { G.brick.push(box(S - .6, H - .05, S - .6, DARK, 0, (H - .05) / 2, 0)); side(() => wallWith(S, H, .4, BRICK2, [{ x: 0, y: 0, w: S * .44, h: H - .95 }]), 'brick'); }
    G.stone.push(box(S + .44, .25, S + .44, STONE, 0, H + .125, 0)); side(() => box(S, .5, .26, BRICK, 0, D + .25, .18), 'brick'); if (!far) side(() => box(S + .1, .1, .4, STONE2, 0, D + .55, .18), 'stone');
    for (const u of [-1, 1]) { for (const v of [-1, 1]) G.stone.push(post(u * c, v * c, u + v)); G.timber.push(box(S + .5, .24, .2, OAK, 0, TOP + .12, u * c), box(.2, .22, S + .5, OAK2, u * c, TOP + .35, 0)); }
    for (const q in G) P[q].push(...put(G[q], T));
  };
  const yaw = ([a, b]) => Math.atan2(a[1] - b[1], b[0] - a[0]); for (const [p, S, r] of CORNERS) corner(p, S, yaw(RUNS[r]));
  // the dome: eight columns in a ring, a stone beam on them and a trellis of oak ribs
  { const [x, z] = DOME, R = 2.15, n = 8, y = TOP + .34, m = far ? 2 : 5, at = (a, t, r = R) => [x + Math.sin(a) * Math.cos(t) * r, y + Math.sin(t) * r * .95, z + Math.cos(a) * Math.cos(t) * r];
    for (let i = 0; i < n; i++) P.stone.push(post(x + Math.sin((i + .5) / n * PI * 2) * R, z + Math.cos((i + .5) / n * PI * 2) * R, i)); P.stone.push(prism(ring(far ? 8 : 16, R + .32, x, z), TOP, y, STONE, [ring(far ? 8 : 16, R - .3, x, z)]));
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2; for (let j = 0; j < m; j++) P.timber.push(bar(at(a, j / m * PI / 2), at(a, (j + 1) / m * PI / 2), .06, OAK, 4)); if (!far) for (const t of [.38, .8, 1.15]) P.timber.push(bar(at(a, t), at(a + PI * 2 / n, t), .04, OAK2, 4)); }
    P.timber.push(lathe([[.03, 0], [.17, .12], [.07, .32], [.002, .62]], OAK2, 6, x, y + R * .95 - .06, z)); if (!far) for (let i = 0; i < 9; i++) { const a = hash(i, 11) * PI * 2, t = .25 + hash(i, 12) * .9; P.leaf.push(tuft(.5 + hash(i, 13) * .35, GREEN[i % 3], ...at(a, t, R + .12), .6)); } }
  // the summer house at the west end: stone piers and a tiled roof, open to the garden; and the steps down beside it
  { const r = RUNS[0], T = { at: [r[0][0], 0, r[0][1]], rot: [0, yaw(r), 0] }, G = { brick: [], stone: [], timber: [], roof: [] }, w = 7.2, d = r[2] - 1.3;
    for (const u of [-1, 1]) for (const v of [-1, 1]) G.stone.push(box(.55, 2.7, .55, STONE, 4.4 + u * (w / 2 - .3), D + 1.35, v * (d / 2 - .3))); G.brick.push(box(.34, 2.7, d - .6, BRICK, 4.4 - w / 2 + .3, D + 1.35, 0)); G.timber.push(box(w + .3, .24, d + .3, OAK2, 4.4, D + 2.82, 0)); G.roof.push(put(roof(w + .9, d + .9, 1.7, TILE, 'hip'), { at: [4.4, D + 2.94, 0] }));
    const [x0, x1, z0, z1] = STEPS, lx = x0 + LAND, ns = far ? 6 : 22, zs = (z0 + z1) / 2 - .15; G.stone.push(box(LAND, D, z1 - z0 - .3, STONE2, x0 + LAND / 2, D / 2, zs)); /* a landing at the head of the steps, level with the walk */
    for (let j = 0; j < ns; j++) { const y = D * (1 - (j + 1) / (ns + 1)); G.stone.push(box((x1 - lx) / ns, y, z1 - z0 - .3, STONE2, lx + (j + .5) * (x1 - lx) / ns, y / 2, zs)); } G.brick.push(put(plate([[x0, 0], [x1, 0], [x1, .9], [lx, D + .9], [x0, D + .9]], .3, BRICK), { at: [0, 0, z1 - .15] }), box(.3, D + .9, z1 - z0 - .3, BRICK, x0 - .15, (D + .9) / 2, zs));
    for (const q in G) P[q].push(...put(G[q], T)); }
  return { parts: P };
}
