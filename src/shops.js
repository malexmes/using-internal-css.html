// Local shops with their real names over the door, lettered plainly on the shop's own name board: the town leaves that board bare for them (src/facade/named.js).
// A house with no shop window at that spot gets a slate by the door instead, as src/startups.js does for offices, and by the same search for the wall.
// No logos and none of a shop's own colours or lettering: these are signposts, not adverts. Positions are the shops' points on OpenStreetMap.
import * as THREE from 'three';
import { lettering } from './lean.js';
import { project, U } from './data.js';
import { Startups } from './startups.js';
import { NAMED } from './facade/named.js';
export const SHOPS = [ // name, lat, lon, street, piece of the map ('' for the centre)
  ['Panzer’s', 51.533457, -.172283, 'Circus Road', 'north'],
  ['Natural Natural', 51.545915, -.179223, 'Goldhurst Terrace', 'north'],
];
const SPOTS = SHOPS.map(([, lat, lon]) => { const [x, z] = project(lat, lon), o = { x, z, sells: 'shelves', unit: null }; NAMED.push(o); return o; }); // told to the town before it is built
const PX = 2048, ROW = 128, D = .15, SLATE = 0x20262b, css = c => '#' + c.toString(16).padStart(6, '0'); // the picture of the names: one row each; and how far a board stands off the wall
export class Shops {
  /** props, streets: those of the piece, or of the centre, whose town has been built by now. src/pieces.js makes one for the centre and one for each piece as it opens. */
  constructor(scene, props, streets, piece = '') {
    const L = SHOPS.map((s, i) => [s, SPOTS[i]]).filter(([s]) => (s[4] || '') === piece); this.list = []; if (!L.length) return; // none in this part of the map
    const c = document.createElement('canvas'); c.width = PX; c.height = ROW * L.length; const g = c.getContext('2d'), P = [], N = [], T = [], ix = []; g.textBaseline = 'middle'; g.textAlign = 'center';
    const quad = (p, n, uv) => { const b = P.length / 3; for (let k = 0; k < 4; k++) { P.push(...p[k]); N.push(...n); T.push(...uv[k]); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    this.list = L.map(([[name, lat, lon, street], spot], i) => { const [f, stop] = Startups.prototype.wall(props, streets, spot.x, spot.z), u = spot.unit, y = i * ROW, o = { i, name, street, f, unit: u, stop, at: [spot.x, spot.z], x: stop.x, z: stop.z }; if (!u && !f) return o;
      // the board: the shop's own, in the paint the town gave the shopfront, or a slate 2.6 m long by the door
      const h = u ? u.fascia - .08 : .52, w = u ? Math.min(u.w - .5, h * 16) : Math.min(2.6, f.l - .4), yc = u ? u.top - u.fascia / 2 : 3.05, { x, z, nx, nz } = u || f, tx = nz, tz = -nx, paint = u ? u.paint : SLATE, dark = (paint >> 16) * .3 + (paint >> 8 & 255) * .59 + (paint & 255) * .11 < 140, wp = Math.min(PX, Math.round(ROW * w / h));
      g.fillStyle = css(paint); g.fillRect(0, y, PX, ROW); g.globalAlpha = .45; g.strokeStyle = dark ? '#f1ede2' : '#1d1f20'; g.lineWidth = 3; g.strokeRect(9.5, y + 9.5, wp - 19, ROW - 19); g.globalAlpha = 1; g.fillStyle = dark ? '#f1ede2' : '#1d1f20';
      let s = u ? 86 : 74; do g.font = `700 ${s -= 4}px Cabin, Gill Sans, sans-serif`; while (g.measureText(name).width > wp - 90 && s > 24); g.fillText(name, wp / 2, y + (u ? ROW / 2 + 4 : 50)); if (!u) { g.globalAlpha = .7; g.font = '500 22px Cabin, Gill Sans, sans-serif'; g.fillText(street, wp / 2, y + ROW - 26); g.globalAlpha = 1; }
      const at = (a, b, d) => [x + tx * a + nx * d, yc + b, z + tz * a + nz * d], a = w / 2, b = h / 2, u1 = wp / PX, v1 = 1 - y / c.height, v0 = v1 - ROW / c.height, e = Array(4).fill([3 / PX, v1 - 3 / c.height]); // seen from the street, tx runs from left to right
      quad([at(-a, -b, D), at(a, -b, D), at(a, b, D), at(-a, b, D)], [nx, 0, nz], [[0, v0], [u1, v0], [u1, v1], [0, v1]]); quad([at(-a, b, D), at(a, b, D), at(a, b, .02), at(-a, b, .02)], [0, 1, 0], e); quad([at(-a, -b, .02), at(a, -b, .02), at(a, -b, D), at(-a, -b, D)], [0, -1, 0], e); quad([at(a, -b, D), at(a, -b, .02), at(a, b, .02), at(a, b, D)], [tx, 0, tz], e); quad([at(-a, -b, .02), at(-a, -b, D), at(-a, b, D), at(-a, b, .02)], [-tx, 0, -tz], e);
      return Object.assign(o, { x, z, w, h, y: yc }); });
    if (!ix.length) return; const t = lettering(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setIndex(ix);
    this.mat = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffe2b4, emissiveIntensity: 0, roughness: .8 }); this.mesh = new THREE.Mesh(G, this.mat); this.mesh.name = 'shops'; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.onBeforeRender = () => { this.mat.emissiveIntensity = .45 * U.uNight.value; }; /* lit from the window below once it is dark */ scene.add(this.mesh);
  }
}
