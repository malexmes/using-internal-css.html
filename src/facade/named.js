// Shops that carry their real name (src/shops.js). The town leaves the name board of such a shop bare and notes here where it is, so that the name can be lettered on it.
// Nothing here knows about the page, so the layout can still be worked out anywhere.
export const NAMED = []; // { x, z, sells, unit }: the shop's point on the map in metres, put here by src/shops.js before the town is built; unit is filled in below
/** Asked for every shop unit of every front: unit i of shop floor q of front f, s its shop. A unit that stands before a named shop gives up its invented name. */
export function named(f, q, i, s) {
  for (const p of NAMED) {
    if (Math.hypot(f.pts[0] - p.x, f.pts[1] - p.z) > f.W + 40) continue; // not this front
    const o = f.at(q.x0 + (i + .5) * q.bw), dx = p.x - o.x, dz = p.z - o.z, along = dx * o.tx + dz * o.tz, out = dx * o.nx + dz * o.nz;
    if (Math.abs(along) > q.bw / 2 || out > 2.5 || out < -6) continue; // the point lies a little way inside the shop, or just outside its door
    s.sign = -1; if (p.sells) s.sells = p.sells;
    if (!p.unit || Math.abs(out) < Math.abs(p.unit.out)) p.unit = { x: o.x, z: o.z, nx: o.nx, nz: o.nz, w: q.bw, top: q.y + s.top, fascia: s.fascia, paint: s.paint, out };
  }
}
