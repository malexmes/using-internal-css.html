// The main entrance of London Zoo on the Outer Circle of Regent's Park: low brick pavilions round a gate hall, on the outline the map gives them.
// Built along the road: the hall faces it, a wing stands at each end and a covered way leads on into the gardens. Local x runs along the road, local z into the zoo.
const YAW = .3726;      // the Outer Circle here runs 21 degrees north of east
// the pavement under the canopy and round the flagpoles is kept free: local u along the road and v into the zoo, turned to east and south
const turn = (u, v) => [+(u * Math.cos(YAW) + v * Math.sin(YAW)).toFixed(2), +(-u * Math.sin(YAW) + v * Math.cos(YAW)).toFixed(2)], PORCH = [turn(-6, -12.7), turn(15.4, -12.7), turn(15.4, -10.3), turn(-6, -10.3)];
export const meta = {
  id: 'london_zoo_entrance', name: 'London Zoo entrance',
  about: 'The zoo opened in 1828 for fellows of the Zoological Society and their guests. The paying public was let in from 1847.',
  kind: 'landmark', piece: 'north', at: [51.535664, -0.155788], replaces: [1367], clear: [PORCH],
};
export function build(k, detail) {
  const { box, put, roof, bar, hash, card, decal, FONT } = k, far = detail > 0, G = { brick: [], stone: [], roof: [], window: [], paint: [], metal: [], matte: [], timber: [], cloth: [] };
  const BRICK = 0x86543f, BRICK2 = 0x7a4b39, STONE = 0xcbc5b5, SLATE = 0x545a60, GREEN = 0x26402f, GLASS = 0x26323a, DARK = 0x191b1c;
  /** A pavilion: brick on a stone plinth, a stone band under the eaves and a hipped slate roof. */
  const block = (u0, u1, v0, v1, h, hex = BRICK, top = 1.3) => { const w = u1 - u0, d = v1 - v0, x = (u0 + u1) / 2, z = (v0 + v1) / 2; G.brick.push(box(w, h, d, hex, x, h / 2, z)); G.stone.push(box(w + .12, .4, d + .12, STONE, x, .2, z), box(w + .3, .28, d + .3, STONE, x, h - .14, z)); G.roof.push(put(w < d ? roof(d + .7, w + .7, top, SLATE, 'hip') : roof(w + .7, d + .7, top, SLATE, 'hip'), { at: [x, h, z], rot: [0, w < d ? Math.PI / 2 : 0, 0] })); };
  /** A sash window on a wall: face 0 looks to the road (-z), 1 into the zoo (+z), 2 to -x, 3 to +x. */
  const win = (u, v, face, w = 1.1, h = 1.7, y = 1.3) => { const T = { at: [u, y, v], rot: [0, [Math.PI, 0, -Math.PI / 2, Math.PI / 2][face], 0] }; G.window.push(put(box(w, h, .06, GLASS, 0, h / 2, .02), T)); if (!far) G.stone.push(put(box(w + .3, .16, .16, STONE, 0, -.08, .05), T), put(box(w + .24, .2, .1, STONE, 0, h + .1, .04), T), put(box(.05, h, .05, 0xe3dfd3, 0, h / 2, .06), T), put(box(w, .05, .05, 0xe3dfd3, 0, h / 2, .06), T)); };
  // the gate hall: three openings to the road between brick piers, the way through dark behind them
  { const u0 = -3.2, u1 = 12.5, v0 = -10.3, v1 = -.15, h = 4.6, w = u1 - u0, x = (u0 + u1) / 2, bay = (w - 1.2) / 3;
    G.brick.push(box(w, h, v1 - v0 - 1, BRICK, x, h / 2, (v0 + v1) / 2 + .5), box(w, h - 3.3, 1, BRICK, x, 3.3 + (h - 3.3) / 2, v0 + .5)); for (let i = 0; i < 4; i++) G.brick.push(box(1.2, 3.3, 1, BRICK2, u0 + .6 + i * bay, 1.65, v0 + .5));
    G.matte.push(box(w - 1, 3.3, .1, DARK, x, 1.65, v0 + 1.02)); G.stone.push(box(w + .12, .4, 1.1, STONE, x, .2, v0 + .5), box(w + .3, .3, v1 - v0 + .3, STONE, x, h - .15, (v0 + v1) / 2)); G.roof.push(put(roof(w + .7, v1 - v0 + .7, 1.5, SLATE, 'hip'), { at: [x, h, (v0 + v1) / 2] }));
    // a canopy over the pavement, the gates under it and a ticket window in each pier between
    G.metal.push(box(w + 1, .16, 2.2, 0x3a4044, x, 3.24, v0 - 1.1)); G.paint.push(box(w + 1.04, .22, .06, GREEN, x, 3.24, v0 - 2.2), box(7.7, .74, .08, GREEN, x, 3.72, v0 - 2.16)); if (!far) for (let i = 0; i < 3; i++) { const c = u0 + 1.2 + (i + .5) * bay - .6; for (let j = -4; j <= 4; j++) G.paint.push(box(.05, 2.1, .05, GREEN, c + j * .4, 1.05, v0 + .35)); G.paint.push(box(bay - 1.2, .07, .07, GREEN, c, 2.1, v0 + .35), box(bay - 1.2, .07, .07, GREEN, c, .22, v0 + .35)); }
    if (!far) for (const i of [1, 2]) G.window.push(box(.7, .8, .06, 0x39464c, u0 + .6 + i * bay, 1.65, v0 - .02)); }
  // the wings at each end, the link to the west one, a kiosk behind the hall and the covered way into the gardens
  block(-16.7, -8.2, -4.05, 2.7, 4.2); block(-8.2, -3.2, -6.9, -.15, 3.7, BRICK2, 1); block(12.5, 17.1, -7.3, -2, 4.2); block(10.9, 15.3, -2, 7.7, 4, BRICK2, 1.2); block(5.1, 9.9, -.15, 3.1, 3.2, BRICK2, .8);
  for (const u of [-14.6, -12.4, -10.3]) { win(u, -4.05, 0); win(u, 2.7, 1); } win(-16.7, -.7, 2); win(17.1, -4.6, 3); for (const u of [13.8, 15.8]) win(u, -7.3, 0); for (const v of [1, 4.6]) win(15.3, v, 3); win(-5.7, -6.9, 0, 1.4, 1.5);
  { const u0 = -7.7, u1 = -3.3, v0 = -.15, v1 = 15.4, n = far ? 3 : 6; G.timber.push(box(u1 - u0 + .5, .2, v1 - v0 + .3, 0x4f4337, (u0 + u1) / 2, 3.1, (v0 + v1) / 2)); G.roof.push(box(u1 - u0 + .8, .08, v1 - v0 + .6, SLATE, (u0 + u1) / 2, 3.24, (v0 + v1) / 2)); for (let i = 0; i <= n; i++) for (const u of [u0 + .15, u1 - .15]) G.timber.push(box(.2, 3, .2, 0x3f352c, u, 1.5, v0 + .3 + i * (v1 - v0 - .6) / n)); }
  // two flagpoles by the road, with plain pennants
  for (const [u, hex, i] of [[-5.2, 0x2f6b46, 0], [14.6, 0xc9a227, 1]]) { G.metal.push(bar([u, 0, -11.6], [u, 9, -11.6], .07, 0xd9dbd8, 6, .04)); G.cloth.push(put(box(1.9, 1.1, .03, hex, .98, 0, 0), { at: [u, 8.3, -11.6], rot: [0, .4 + i * .3 + hash(i, 5) * .2, 0] })); }
  const parts = Object.fromEntries(Object.entries(G).map(([s, L]) => [s, put(L, { rot: [0, YAW, 0] })]));
  // the name over the gates, in plain letters
  const extra = far ? [] : [decal(put(card(7.4, .62), { at: [4.65, 3.72, -12.51], rot: [0, Math.PI, 0] }), 1184, 100, (c, w, h) => { c.fillStyle = '#20382b'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1eee4'; c.font = `700 70px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LONDON  ZOO', w / 2, h / 2 + 4, w - 80); }, { key: 'zoo-gate' })].map(e => ({ ...e, geo: put(e.geo, { rot: [0, YAW, 0] }) }));
  return { parts, extra };
}
