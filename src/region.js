// A phone cannot hold the whole of London at once: the shapes and pictures of the centre alone come to more than two gigabytes.
// On a phone only the part round the ride is built: as far as the rider may go (`reach`) and as far as can be seen from there (`sight`).
// Nothing that is left out could have been reached or seen. Computers build everything, as before. See docs/MEMORY.md.
import { phone, pocket } from './lean.js';

const Q = typeof location !== 'undefined' ? location.search : '';
/** Whether this page builds a part only. `?small` asks for it on a computer, `?whole` refuses it on a phone. The map tools and the plain city always build everything. */
export const SMALL = !/[?&](whole|ride|make|film|bake|classic|keep)\b/.test(Q) && (phone || /[?&]small\b/.test(Q));
/** How far the rider may go from the middle of the patch, and how far can be seen, in metres. `tight` is the smaller part tried after a load that failed. */
export const SIZES = { full: { reach: 340, sight: 180 }, tight: { reach: 300, sight: 150 } };

/** Landmarks that stand above the roofs, with their height in metres. A phone keeps these on the skyline when they are too far off to be built for any other reason. */
const TALL = { shard: 310, city_towers: 281, cheesegrater: 225, bt_tower: 191, gherkin: 180, walkie_talkie: 161, millbank_tower: 133, barbican: 125, westminster_palace: 120, st_pauls: 111, battersea_power_station: 103, tate_modern: 99, elizabeth_tower: 96, lloyds: 93, queens_tower: 88, london_eye: 70, christ_church_spitalfields: 69, st_brides: 69, westminster_abbey: 69, royal_courts: 66, st_mary_le_bow: 66, oxo_tower: 64, old_bailey: 62, brompton_oratory: 61, tower_bridge: 60 };

/** The packed ground with only the tiles that are built: the rest of London's paving is let go. Every other list is copied out, so that nothing holds on to the whole file. */
export function trim(gp) {
  if (!pocket || !region.on) return gp; const T = gp.head.tile, V = gp.get('v'), I = gp.get('i'), own = {}; let nv = 0, ni = 0;
  const keep = gp.head.tiles.filter(q => region.box(q[0] * T, q[1] * T, (q[0] + 1) * T, (q[1] + 1) * T)); for (const t of keep) for (let k = 0; k < 4; k++) { nv += t[3 + k * 4]; ni += t[5 + k * 4]; }
  const v = own.v = new V.constructor(nv * 2), ix = own.i = new I.constructor(ni); nv = ni = 0;
  const tiles = keep.map(t => { const o = [...t]; for (let k = 0; k < 4; k++) { const [vo, vn, io, n] = t.slice(2 + k * 4, 6 + k * 4); v.set(V.subarray(vo * 2, (vo + vn) * 2), nv * 2); ix.set(I.subarray(io, io + n), ni); o[2 + k * 4] = nv; o[4 + k * 4] = ni; nv += vn; ni += n; } return o; });
  for (const k of Object.keys(gp.head.sections)) if (k !== 'v' && k !== 'i') own[k] = gp.get(k).slice();
  return packOf({ ...gp.head, tiles }, own);
}
// made out here, so that the small pack does not keep the whole one alive with it
const packOf = (head, own) => ({ head, get: k => own[k], lines: k => { const at = own[k + '.at'], xy = own[k + '.xy']; return { n: at.length - 1, at, xy, of: i => xy.subarray(at[i] * 2, at[i + 1] * 2) }; } });

export const region = {
  on: false, id: '', x: 0, z: 0, reach: Infinity, sight: Infinity, tight: false, discs: [], been: false,
  /** The ride is round x, z. `more` keeps a little standing elsewhere ([x, z, radius] each), so that no piece of the map is left with nothing in it. */
  set(id, x, z, size, more = []) { Object.assign(this, { on: true, id, x, z, reach: size.reach, sight: size.sight, tight: size === SIZES.tight, discs: [[x, z, size.reach + size.sight], ...more], been: false }); },
  /** Is this spot built? pad: how much further out still counts, for something large or tall. */
  has(x, z, pad = 0) { if (!this.on) return true; for (const d of this.discs) { const dx = x - d[0], dz = z - d[1], r = d[2] + pad; if (dx * dx + dz * dz <= r * r) return true; } return false; },
  /** Is this landmark built? Those in the part that is built, the towers that show above it from 2.6 km further, and the six tallest from anywhere. Matches what src/buildings.js keeps of the plain houses. */
  mark(id, x, z) { if (!this.on) return true; const h = TALL[id] || 0; if (pocket) return h >= 180 || this.has(x, z, h >= 60 ? 350 : 20); return h >= 150 || this.has(x, z, h >= 60 ? 2600 : 280); },
  /** Is any of this box built? */
  box(x0, z0, x1, z1, pad = 0) { if (!this.on) return true; for (const d of this.discs) { const dx = d[0] < x0 ? x0 - d[0] : d[0] > x1 ? d[0] - x1 : 0, dz = d[1] < z0 ? z0 - d[1] : d[1] > z1 ? d[1] - z1 : 0, r = d[2] + pad; if (dx * dx + dz * dz <= r * r) return true; } return false; },
  /** Is any of this line built? p: x, z, x, z ... */
  line(p, pad = 0) { if (!this.on) return true; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { const x = p[i], z = p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return this.box(x0, z0, x1, z1, pad); },
  /** The built part of these bounds, [x0, z0, x1, z1], for the maps that are sized by the ground they cover. Never empty. */
  clip(b, pad = 0) {
    if (!this.on) return b; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const d of this.discs) { const r = d[2] + pad; if (d[0] + r < b[0] || d[0] - r > b[2] || d[1] + r < b[1] || d[1] - r > b[3]) continue; x0 = Math.min(x0, d[0] - r); z0 = Math.min(z0, d[1] - r); x1 = Math.max(x1, d[0] + r); z1 = Math.max(z1, d[1] + r); }
    const o = [Math.max(b[0], x0), Math.max(b[1], z0), Math.min(b[2], x1), Math.min(b[3], z1)];
    return o[2] - o[0] >= 60 && o[3] - o[1] >= 60 ? o : [b[0], b[1], Math.min(b[2], b[0] + 120), Math.min(b[3], b[1] + 120)];
  },
  /** How far this spot is from the middle of the ride. */
  from(x, z) { return Math.hypot(x - this.x, z - this.z); },
  /** Keeps a rider who has been in the patch inside it: p is moved back to the rim. Says how far beyond they were, 0 if they were inside. */
  keep(p) {
    if (!this.on) return 0; const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
    if (d <= this.reach) { this.been = true; return 0; } if (!this.been) return 0;
    p.x = this.x + dx / d * this.reach; p.z = this.z + dz / d * this.reach; return d - this.reach;
  },
};
