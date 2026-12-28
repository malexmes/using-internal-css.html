// Kenwood House, at the top of Hampstead Heath: the white villa that Robert Adam made of an older house for Lord Mansfield between 1764 and 1779.
// Kept simple: the middle block with its pediment to the garden and its portico to the court, the orangery to the west of it, the library to the east,
// two wings round the court and the brick service wing beyond. Local x runs along the garden front from west to east, local z out into the garden.
const YAW = .3889;      // the garden front looks 22 degrees east of south
export const meta = {
  id: 'kenwood_house', name: 'Kenwood House',
  about: 'Robert Adam remodelled it for Lord Mansfield from 1764. Lord Iveagh left it to the nation in 1927, with a Rembrandt and a Vermeer.',
  kind: 'landmark', piece: 'north', at: [51.571435, -0.167538], replaces: [10, 21267], // 21267: the small building at the east end of the garden front, which the map makes a tower 13 metres high
};
export function build(k, detail) {
  const { box, put, roof, column, pediment, plate, archPts, prism } = k, far = detail > 0, PI = Math.PI, G = { plain: [], roof: [], window: [], brick: [], paint: [] };
  const CREAM = 0xe4dfd0, CREAM2 = 0xd9d3c3, WHITE = 0xeeebe2, SLATE = 0x565c62, GLASS = 0x27313a, STOCK = 0x8c7b62, seg = far ? 4 : 8;
  /** A stuccoed block with a cornice and a parapet, and a low slate roof behind it. */
  const block = (u0, u1, f0, f1, h, hex = CREAM, top = 1.6) => { const w = u1 - u0, d = f1 - f0, x = (u0 + u1) / 2, z = (f0 + f1) / 2; G.plain.push(box(w, h, d, hex, x, h / 2, z), box(w + .5, .35, d + .5, WHITE, x, h - .9, z), box(w + .1, .5, d + .1, CREAM2, x, .25, z)); if (top) G.roof.push(put(w < d ? roof(d - .6, w - .6, top, SLATE, 'hip') : roof(w - .6, d - .6, top, SLATE, 'hip'), { at: [x, h - .1, z], rot: [0, w < d ? PI / 2 : 0, 0] })); };
  /** n windows on a wall that looks to the garden (side 1) or to the court (side -1): dark glass, white bars and a sill. */
  const wins = (u0, u1, f, y, w, h, n, side = 1, round = false) => { for (let i = 0; i < n; i++) { const T = { at: [u0 + (i + .5) * (u1 - u0) / n, y, f + side * .04], rot: [0, side > 0 ? 0 : PI, 0] }; G.window.push(put(plate(archPts(w, h, round ? 'round' : 'flat', seg), .06, GLASS), T)); if (!far) G.paint.push(put(box(.06, h - (round ? w / 2 : 0), .05, WHITE, 0, (h - (round ? w / 2 : 0)) / 2, .04), T), put(box(w, .06, .05, WHITE, 0, h * .45, .04), T), put(box(w + .3, .14, .22, WHITE, 0, -.07, .08), T)); } };
  // the middle block: three storeys and nine windows wide, with pilasters and a pediment over the middle of the garden front
  block(-27, -1, -1.3, 16, 12.6, CREAM, 2); wins(-27, -1, 16, 1.1, 1.35, 3, 9); wins(-27, -1, 16, 5.6, 1.35, 2.7, 9); wins(-27, -1, 16, 9.5, 1.25, 1.3, 9);
  for (let i = 0; i < 6; i++) G.plain.push(box(.56, 10.4, .26, WHITE, -21.22 + i * 26 / 9, 5.7, 16.1)); G.plain.push(put(pediment(15.4, 2.7, .7, WHITE, CREAM), { at: [-14, 12.6, 15.9] }), box(15.6, .5, .5, WHITE, -14, 11.2, 16.05));
  // the orangery and the library, each one tall storey with five arched windows; the short link at the east end, and the low building that stands beyond it
  block(-47.8, -27, 8, 16, 7.6, CREAM2); wins(-47, -27.8, 16, .5, 2.3, 5.4, 5, 1, true); block(-1, 20.5, 8, 16, 7.6, CREAM2); wins(-.2, 19.7, 16, .5, 2.3, 5.4, 5, 1, true); block(20.5, 25.85, 6.3, 16, 6.2, CREAM, 1.2); wins(20.5, 25.85, 16, 1.1, 1.3, 2.8, 2); block(27.6, 33.4, 9.9, 16, 4.2, CREAM2, 1); wins(27.6, 33.4, 16, .9, 1.1, 2.2, 2);
  // the court on the north side: two wings, and the portico of four columns between them
  block(-38.2, -26.3, -13.3, 8, 9.2); block(-1.6, 8.5, -13.3, 8, 9.2); for (const [u0, u1] of [[-38.2, -26.3], [-1.6, 8.5]]) { wins(u0, u1, -13.3, 1.1, 1.3, 2.8, 3, -1); wins(u0, u1, -13.3, 5.4, 1.3, 2.2, 3, -1); }
  wins(-26.3, -20.6, -1.3, 1.1, 1.3, 3, 2, -1); wins(-7.3, -1.6, -1.3, 1.1, 1.3, 3, 2, -1); wins(-26.3, -20.6, -1.3, 5.6, 1.3, 2.7, 2, -1); wins(-7.3, -1.6, -1.3, 5.6, 1.3, 2.7, 2, -1);
  for (const u of [-19.1, -15.7, -12.3, -8.9]) G.plain.push(put(column(8.4, .44, WHITE, 'ionic', far ? 6 : 12), { at: [u, .3, -4.7] })); G.plain.push(box(12.6, .3, 4.2, CREAM2, -14, .15, -3.2), box(12.2, 1, 3.9, WHITE, -14, 9.2, -3.2), put(pediment(12.2, 2.5, .7, WHITE, CREAM), { at: [-14, 9.7, -4.8], rot: [0, PI, 0] })); G.roof.push(box(12, .12, 3.6, SLATE, -14, 9.9, -3)); G.paint.push(box(1.5, 3, .1, 0x2b2f31, -14, 1.8, -1.36));
  // the service wing: stock brick, lower, round its own yard
  G.brick.push(prism([[26.9, -11.3], [43.6, -23.9], [53.5, -23.7], [65.6, -33.3], [69.9, -33.3], [70.4, .4], [30.9, .4], [31, 6.2], [25.85, 6.3], [25.85, -11.3]], 0, 6, STOCK)); G.roof.push(prism([[27.3, -10.9], [43.7, -23.4], [53.6, -23.2], [65.7, -32.8], [69.5, -32.8], [70, 0], [30.5, 0], [30.6, 5.8], [26.2, 5.9]], 6, 6.5, SLATE));
  return { parts: Object.fromEntries(Object.entries(G).map(([s, L]) => [s, put(L, { rot: [0, YAW, 0] })])) };
}
