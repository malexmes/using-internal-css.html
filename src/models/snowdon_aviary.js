// The Snowdon Aviary at London Zoo, on the north bank of the Regent's Canal: Lord Snowdon, Cedric Price and Frank Newby, opened in 1965.
// A net hung from four tetrahedra of aluminium tube, two at each end on a pair of sheer legs, and held in shape by cables alone. Since 2022 it is Monkey Valley.
// The plan is a Z: a bay to the south at the west end and one to the north at the east end, so one half is the other turned half a circle about the middle.
const C = [-2.2, 1.5], U = [.996, -.091], W = [.091, .996];                       // the middle, the long axis and the short one, on the map (x east, z south)
const at = ([u, y, v]) => [+(C[0] + U[0] * u + W[0] * v).toFixed(2), y, +(C[1] + U[1] * u + W[1] * v).toFixed(2)], turn = ([u, y, v]) => [-u, y, -v];
// the west half: where the net meets the ground, the feet and the top of the sheer legs, and the two tetrahedra (top, side and inner corner of each)
const G0 = [-28, 0, -5], G1 = [-29.5, 0, 5], G2 = [-17.5, 0, 16], G3 = [3, 0, 9], F1 = [-20, 0, -3.5], F2 = [-19, 0, 12.5], A = [-25, 14, 4.5], N1 = [-29.5, 24, .5], N2 = [-23, 17, -6], N3 = [-17, 19.5, 1.5], S1 = [-27, 21.5, 9], S2 = [-21, 15, 15], S3 = [-15.5, 18, 8.5];
const RING = [G0, G1, G2, G3, ...[G0, G1, G2, G3].map(turn)].map(p => { const q = at(p); return [q[0], q[2]]; });
export const meta = {
  id: 'snowdon_aviary', name: 'Snowdon Aviary',
  about: 'Lord Snowdon, Cedric Price and Frank Newby designed it, and it opened in 1965. Colobus monkeys have lived in it since 2022.',
  kind: 'landmark', piece: 'north', at: [51.53649, -0.157472], solid: [RING], clear: [RING],
};
export function build(k, detail) {
  const { bar, box, put, tris, hash, paint, prism, THREE } = k, far = detail > 0, P = { metal: [], matte: [], clear: [], plain: [], leaf: [], timber: [] }, ALU = 0xb7bdc0, ALU2 = 0xa3aaae, WIRE = 0x34393c, NET = 0x59605f, CONC = 0xa9a79f;
  const both = f => { f(p => at(p)); f(p => at(turn(p))); };
  // the frames: sheer legs, then the tetrahedra they carry
  both(m => { for (const f of [F1, F2]) { P.metal.push(bar(m(f), m(A), .3, ALU, far ? 5 : 10, .22)); P.plain.push(put(box(1.5, .5, 1.5, CONC), { at: [m(f)[0], .25, m(f)[2]] })); } for (const [a, b, c] of [[N1, N2, N3], [S1, S2, S3]]) for (const [p, q] of [[A, a], [A, b], [A, c], [a, b], [a, c], [b, c]]) P.metal.push(bar(m(p), m(q), .17, ALU2, far ? 4 : 8)); });
  // the net, panel by panel; each half borrows two corners of the other where they meet over the middle
  const N3e = turn(N3), N2e = turn(N2), G4 = turn(G0), SKIN = [[G0, G1, N1], [G1, S1, N1], [G1, G2, S2], [G1, S2, S1], [G2, G3, S2], [G3, S3, S2], [S3, G3, N3e], [G3, N2e, N3e], [G3, G4, N2e], [G0, N1, N2], [N1, S1, S3], [N1, S3, N3], [N1, N3, N2], [S1, S2, S3], [N3, S3, N3e]];
  both(m => { for (const [a, b, c] of SKIN) { const p = m(a), q = m(b), r = m(c); P.clear.push(tris([...p, ...q, ...r], NET), tris([...p, ...r, ...q], NET)); for (const [s, t] of [[p, q], [q, r], [r, p]]) if (s[1] + t[1] > 0) P.matte.push(bar(s, t, .045, WIRE, 4));
    // the seams of the net fan out from the highest corner of each panel
    if (!far) { const [top, e0, e1] = [[p, q, r], [q, r, p], [r, p, q]].sort((x, y) => y[0][1] - x[0][1])[0], n = Math.max(3, Math.round(Math.hypot(e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]) / 2.4)); for (let i = 1; i < n; i++) { const f = i / n; P.matte.push(bar(top, [e0[0] + (e1[0] - e0[0]) * f, e0[1] + (e1[1] - e0[1]) * f, e0[2] + (e1[2] - e0[2]) * f], .018, WIRE, 3)); } } } });
  // a low concrete kerb where the net comes down
  { const R = RING; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; P.plain.push(bar([a[0], .25, a[1]], [b[0], .25, b[1]], .28, CONC, 4)); } }
  // the visitors' bridge through the cage, in two straight flights, with a lobby at each end
  { const way = [[-25.5, 3, -2.5], [-1, 3.4, 3.4], [23, 3, -6]].map(at); for (let i = 0; i < 2; i++) { const a = way[i], b = way[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), T = { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [0, Math.atan2(a[2] - b[2], b[0] - a[0]), Math.atan2(b[1] - a[1], L)] }; P.plain.push(put(box(L + .6, .32, 2.4, CONC), T)); if (!far) for (const s of [-1, 1]) P.metal.push(put(box(L, .06, .06, ALU2, 0, 1.25, s * 1.12), T), put(box(L, .04, .04, ALU2, 0, .75, s * 1.12), T)); }
    for (const [u, v] of [[-17, -1.3], [-8, 1.3], [7, .4], [16, -3.6]]) { const q = at([u, 0, v]); P.plain.push(bar([q[0], 0, q[2]], [q[0], 3, q[2]], .32, CONC, far ? 4 : 8, .22)); } for (const e of [way[0], way[2]]) P.timber.push(put(box(3.4, 5.4, 3.4, 0x4b4238), { at: [e[0], 2.7, e[2]], rot: [0, Math.atan2(-U[1], U[0]), 0] })); }
  // trees and bushes inside, which is what the monkeys came for
  if (!far) [[-18, 7, 5.5], [-9, -2, 4.2], [-12, 11, 3.6], [3, 2.5, 4.8], [11, -6, 5.2], [17, -11, 3.8], [20, 1, 4.4], [-22, 1, 3.2]].forEach(([u, v, h], i) => { const q = at([u, 0, v]), r = h * .42; P.timber.push(bar([q[0], 0, q[2]], [q[0] + (hash(i, 3) - .5), h * .8, q[2] + (hash(i, 4) - .5)], .16, 0x4a3f33, 5, .08)); for (let j = 0; j < 3; j++) P.leaf.push(put(paint(new THREE.IcosahedronGeometry(r * (1 - j * .18), 0), [0x4d6a37, 0x5a7840, 0x41592f][(i + j) % 3]), { at: [q[0] + (hash(i, j) - .5) * r, h * (.72 + j * .16), q[2] + (hash(j, i) - .5) * r], scale: [1, .8, 1] })); });
  return { parts: P };
}
