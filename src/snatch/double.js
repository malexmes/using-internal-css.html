// London Phone Snatcher: who you ride as. The city's own rider is one sculpted woman, and everything she does is worked out on her skeleton: pedalling, reaching, falling, running after the bike, getting back on.
// Somebody from the crowd can take her place. She goes unseen and, once a picture, the other body is bent to follow her bones: the same hips on the saddle, the same hands on the grips, the same feet on the pedals.
// So nothing else in the game needs to know who is riding. The choices are RIDERS in copy.js; any body in src/people/cast.js will do.
import * as THREE from 'three';
import { loadBody, unpack } from '../people/crowd.js';
import { palette } from '../people/cast.js';
import { REST, SIDE, turn } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { DYE } from '../hero/skin.js';

// The crowd's 22 bones, in their order (src/people/pose.js), and the lead's bone for each. She has one spine bone where they have two.
const limb = s => ['clav', 'arm', 'fore', 'hand'].map(n => n + s), leg = s => ['thigh', 'shin', 'foot', 'toe'].map(n => n + s);
const HERS = ['hips', 'spine', 'spine', 'chest', 'neck', 'head', ...limb('L'), ...limb('R'), ...leg('L'), ...leg('R')].map(n => INDEX[n]);
const UP = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20], NB = 30, SLOT = ['fix', 'skin', 'hair', 'top', 'jacket', 'bottom', 'shoes', 'acc', 'acc2', 'held', 'held2'];
const X = new THREE.Vector3(1, 0, 0), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp;
const a = V(), c = V(), d = V(), e = V(), u = V(), k1 = Q(), k2 = Q(), M4 = new THREE.Matrix4();
/** The lead's own hand picture on average, red green blue: another rider's hands are hers, multiplied until they have his colour. */
const HAND = [.67, .35, .25];
/** From the saddle only this much of the rider is drawn, as with the lead (parts() in src/hero.js): hips, back and legs. The head would be in the way, and the arms over the bars are the bike's own. */
const LOW = new Set([0, 1, 2, 3, 14, 15, 16, 17, 18, 19, 20, 21]);
const sheet = (data, srgb) => { const t = new THREE.DataTexture(data, 512, 512); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

export class Double {
  /** bike: the game's bike. Its rider (bike.hero) arrives a little after the game starts. prepare: has the graphics card make ready what it is given, without holding up the picture. */
  constructor(bike, prepare) { this.bike = bike; this.prepare = prepare; this.who = null; this.on = false; this.R = Array.from({ length: NB }, Q); this.P = Array.from({ length: NB }, V); this.k = new Float32Array(NB).fill(1); this.M = new Float32Array(NB * 12); }
  /** The lead, once she is there. Her own show() and lap() are followed from now on, so that whoever stands in is seen exactly when she would be. */
  async lead() {
    while (!this.bike.hero?.ready) await new Promise(r => setTimeout(r, 120)); const H = this.bike.hero; if (this.hero === H) return H; this.hero = H;
    const show = this.show0 = H.show.bind(H), lap = H.lap.bind(H); H.show = on => { show(on); this.sync(); }; H.lap = on => { lap(on); this.sync(); }; return H;
  }
  /** who: one of RIDERS. With a `body` that body rides; without, the lead herself. */
  async set(who) {
    this.who = who; const H = await this.lead(); if (this.who !== who) return; let on = !!who.body; if (on && this.id !== who.body + who.pal) { const made = await this.make(who).catch(e => { console.error(e); return null; }); if (this.who !== who) return; on = !!made; /* if he cannot be had, she rides */ }
    this.on = on; DYE.uSleeve.value.set(...(on ? [...this.cloth, 1] : [1, 1, 1, 0])); DYE.uHand.value.setRGB(...(on ? this.flesh : [1, 1, 1])); if (!on) this.show0(H.on); this.sync();
  }
  /** One body from the crowd, as a mesh of its own whose points are moved here and not on the graphics card. */
  async make(who) {
    const b = await loadBody(who.body), n = b.n, G = { p: new Float32Array(n * 3), n: new Int8Array(n * 4), uv: new Uint16Array(n * 2), b: new Uint8Array(n * 4), w: new Uint8Array(n * 4) }; unpack(b, G, 0);
    // two pictures: colour with what is see-through, and relief with how much of each place takes the colour of its cloth
    const N = 512 * 512, relief = new Uint8Array(N * 4), colour = new Uint8Array(b.a); for (let i = 0; i < N; i++) { const u = b.x[i * 4] / 127.5 - 1, v = b.x[i * 4 + 1] / 127.5 - 1; relief[i * 4] = b.x[i * 4]; relief[i * 4 + 1] = b.x[i * 4 + 1]; relief[i * 4 + 2] = Math.sqrt(Math.max(.05, 1 - u * u - v * v)) * 127.5 + 127.5; relief[i * 4 + 3] = b.x[i * 4 + 3]; colour[i * 4 + 3] = b.x[i * 4 + 2]; }
    const mat = new THREE.MeshStandardMaterial({ map: sheet(colour, true), normalMap: sheet(relief), vertexColors: true, roughness: .8, side: THREE.DoubleSide, alphaTest: .5 }); mat.name = 'double'; mat.userData.first = true; /* the game keeps back what its opening did not look at (warm() in src/main.js); the rider cannot wait */ mat.customProgramCacheKey = () => 'double'; mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, texture2D(normalMap, vMapUv).a);'); };
    // cloth is painted pale and takes its colour from here: the body's own set, then what this rider wears instead
    const pal = palette(who.body, who.pal || 0, 0), tint = new THREE.Color(); for (const [slot, hex] of Object.entries(who.tone || {})) { const s = SLOT.indexOf(slot); if (s < 0) continue; tint.set(hex); pal[s * 4] = tint.r; pal[s * 4 + 1] = tint.g; pal[s * 4 + 2] = tint.b; }
    // from the saddle only the bike's own arms are seen (src/rider.js): they take the colour this body really has on its forearms and on its hands, which is its picture there times what the palette gives that cloth
    const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, seen = bones => { const sum = [0, 0, 0]; let k = 0; for (let i = 0; i < n; i++) { let w = 0; for (let j = 1; j < 4; j++) if (G.w[i * 4 + j] > G.w[i * 4 + w]) w = j; if (!bones.includes(G.b[i * 4 + w])) continue; const o = (Math.min(511, G.uv[i * 2 + 1] / 65535 * 512 | 0) * 512 + Math.min(511, G.uv[i * 2] / 65535 * 512 | 0)) * 4, take = b.x[o + 3] / 255, slot = G.n[i * 4 + 3]; for (let r = 0; r < 3; r++) sum[r] += lin(b.a[o + r]) * (1 + (pal[slot * 4 + r] - 1) * take); k++; } return sum.map(v => v / (k || 1)); };
    const cloth = seen([8, 12]), flesh = seen([9, 13, 24, 25, 26, 27]).map((v, r) => v / HAND[r]);
    const uv = new Float32Array(n * 2), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { uv[i * 2] = G.uv[i * 2] / 65535; uv[i * 2 + 1] = G.uv[i * 2 + 1] / 65535; const s = G.n[i * 4 + 3]; for (let r = 0; r < 3; r++) col[i * 3 + r] = pal[s * 4 + r]; }
    const g = new THREE.BufferGeometry(), moving = () => new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); /* rewritten every picture: the game lets go of the numbers of any shape that does not say so (src/lean.js) */ g.setAttribute('position', moving()); g.setAttribute('normal', moving()); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(b.i.slice(0, b.idx[0]), 1));
    const m = new THREE.Mesh(g, mat); m.name = 'double'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false;
    // seen from the saddle: the whole of him is drawn by nobody and still throws the shadow, and his lap is drawn when the game looks down
    const unseen = new THREE.MeshBasicMaterial({ map: mat.map, alphaTest: .5, colorWrite: false, depthWrite: false, fog: false }); unseen.name = 'doubleUnseen'; unseen.userData.first = true;
    const all = g.index.array, keep = new Uint8Array(n), lap = []; for (let v = 0; v < n; v++) { let k = 0; for (let j = 0; j < 4; j++) if (LOW.has(G.b[v * 4 + j])) k += G.w[v * 4 + j]; keep[v] = k > 127; } for (let i = 0; i < all.length; i += 3) if (keep[all[i]] && keep[all[i + 1]] && keep[all[i + 2]]) lap.push(all[i], all[i + 1], all[i + 2]);
    const gl = new THREE.BufferGeometry(); Object.assign(gl.attributes, g.attributes); gl.setIndex(new THREE.BufferAttribute(new all.constructor(lap), 1)); const low = new THREE.Mesh(gl, mat); low.name = 'doubleLap'; low.receiveShadow = true; low.frustumCulled = false; low.visible = false;
    // made ready on the graphics card before anybody sees him, so that the picture does not stop for it
    const twin = new THREE.Mesh(g, unseen), drop = () => { g.dispose(); gl.dispose(); mat.map.dispose(); mat.normalMap.dispose(); mat.dispose(); unseen.dispose(); }; await this.prepare?.({ traverse: f => [m, twin].forEach(f), traverseVisible() {} })?.catch?.(() => {}); if (this.who !== who) { drop(); return null; } // somebody else was chosen meanwhile
    if (this.mesh) { this.mesh.removeFromParent(); this.low.removeFromParent(); this.drop(); }
    this.mesh = m; this.low = low; this.mat = mat; this.unseen = unseen; this.drop = drop; this.cloth = cloth; this.flesh = flesh; this.G = G; this.n = n; this.id = who.body + who.pal; this.fit(b); this.hero.root.add(m, low); return m;
  }
  /** Measures the body against the lead: how much smaller or larger it must be for its legs to be as long as hers, and how each limb must be turned at rest to lie along hers. Its arms hang down; she was modelled with hers held out. */
  fit(b) {
    const J = this.J = b.J.map(j => V().fromArray(j)), L = SIDE.L, to = (i, j) => J[j].clone().sub(J[i]); this.s = clamp((L.lt + L.ls) / (J[14].distanceTo(J[15]) + J[15].distanceTo(J[16])), .86, 1.12);
    this.A = Array.from({ length: 22 }, Q); this.dir = J.map((p, i) => { const kid = UP.indexOf(i); return kid < 0 ? V(0, 1, 0) : to(i, [7, 8, 11, 12, 14, 15, 18, 19].includes(i) ? i + 1 : kid).normalize(); }); this.len = J.map((p, i) => i < 21 ? p.distanceTo(J[i + 1]) : 0);
    for (const [side, arm, thigh, m] of [['L', 7, 14, -1], ['R', 11, 18, 1]]) { const H = SIDE[side]; turn(to(arm, arm + 1), X, H.arm, H.armN, this.A[arm]); turn(to(arm + 1, arm + 2), X, H.fore, H.armN, this.A[arm + 1]); turn(to(arm + 1, arm + 2), V(-m, 0, 0), H.d, H.n, this.A[arm + 2]); turn(to(thigh, thigh + 1), X, H.thigh, X, this.A[thigh]); turn(to(thigh + 1, thigh + 2), X, H.shin, X, this.A[thigh + 1]); }
    this.mid = J[14].clone().add(J[18]).multiplyScalar(.5); this.fing = (b.fing || []).map(f => f && [V().fromArray(f[0]), V().fromArray(f[1]), V().fromArray(f[2]).normalize()]); this.eyes = (b.eyes || []).map(e => e && V().fromArray(e)); this.rest = [...J]; for (let k = 0; k < 2; k++) { const h = k ? 13 : 9, F = this.fing[k]; this.rest[24 + k * 2] = F ? F[0] : J[h]; this.rest[25 + k * 2] = F ? F[1] : J[h]; this.rest[28 + k] = this.eyes[k] || J[5]; } this.rest[22] = this.rest[23] = V();
  }
  /** Who is seen: the stand-in wherever the lead would be, and only his shadow while the game looks through his eyes. */
  sync() {
    const H = this.hero; if (!H) return; const on = this.on && !!this.mesh; if (on) { for (const q in H.L) for (const m of H.L[q]) m.visible = false; if (H.hat) H.hat.visible = false; } for (const m of H.below || []) m.layers.set(on ? 31 : 0);
    if (this.mesh) { this.mesh.visible = on && (H.on || !!H.own); this.wear(); this.low.visible = false; }
  }
  /** From the saddle the unseen material, otherwise his own. Anything else on him is a plain stand-in the game has lent while the graphics card is busy (standIn() in src/main.js), and is left alone. */
  wear() { const m = this.mesh, own = !!this.hero.own; if (own ? m.material !== this.unseen : m.material === this.unseen) m.material = own ? this.unseen : this.mat; }
  /** Bone i from where it is to the place T: turned to point there, and stretched to reach. */
  aim(i, T) { const R = this.R[i], P = this.P[i]; a.copy(this.dir[i]).applyQuaternion(R); c.subVectors(T, P); const l = c.length(); if (l < 1e-5) return; c.divideScalar(l); R.premultiply(k1.setFromUnitVectors(a, c)); this.k[i] = clamp(l / (this.s * this.len[i]), .75, 1.35); }
  /** Two bones from joint i to the place T, each as long as this body has it, with the joint between them on the side where hers is (pole). Only when T is out of reach are they stretched, both alike. */
  reach(i, T, pole) {
    const P = this.P[i], l1 = this.s * this.len[i], l2 = this.s * this.len[i + 1]; u.subVectors(T, P); const L = u.length(); if (L < 1e-5) return; u.divideScalar(L); const far = Math.max(1, L / ((l1 + l2) * .998)), b1 = l1 * far, b2 = l2 * far, x = (b1 * b1 - b2 * b2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, b1 * b1 - x * x));
    e.subVectors(pole, P); e.addScaledVector(u, -e.dot(u)); if (e.lengthSq() < 1e-8) e.set(u.y, -u.x, 0); e.normalize().multiplyScalar(h).addScaledVector(u, x).add(P); this.aim(i, e); this.P[i + 1].copy(e); this.aim(i + 1, T);
  }
  /** The next joint down the bone, where the body's own measure puts it. */
  hang(i, j, from = this.J[i]) { return this.P[j].copy(this.rest[j]).sub(from).multiplyScalar(this.s).applyQuaternion(this.R[i]).add(this.P[i]); }
  /** Once a picture, after the lead has been posed. */
  update() {
    const m = this.mesh, H = this.hero; if (!m || !m.visible || !H) return; const B = H.body, q = B.q, p = B.p, { R, P, J, A, s } = this; this.k.fill(1); this.wear(); this.low.visible = !!H.own && !!H.below?.[0]?.visible; /* his lap, whenever hers would be in the picture */
    for (let i = 0; i < 22; i++) R[i].multiplyQuaternions(q[HERS[i]], A[i]);
    // the hips where hers are, then his own back, neck and shoulders on top of them
    P[0].copy(p[INDEX.thighL]).add(p[INDEX.thighR]).multiplyScalar(.5).sub(a.copy(this.mid).sub(J[0]).multiplyScalar(s).applyQuaternion(R[0])); for (const i of [1, 2, 3, 4, 5, 6, 10]) this.hang(UP[i], i);
    for (const [arm, side] of [[7, 'L'], [11, 'R']]) { // the hand is where hers is; the elbow bends her way, as far as his own arm needs
      this.hang(arm - 1, arm); d.subVectors(P[arm], p[INDEX['arm' + side]]).multiplyScalar(.5).add(p[INDEX['fore' + side]]); this.reach(arm, p[INDEX['hand' + side]], d); P[arm + 2].copy(p[INDEX['hand' + side]]);
      // fingers: as far closed as her middle finger is
      const k = side === 'L' ? 0 : 1, h = arm + 2, f = 24 + k * 2, F = this.fing[k]; if (!F) { for (const e of [f, f + 1]) { R[e].copy(R[h]); P[e].copy(P[h]); } continue; } const ax = SIDE[side].fingers.middle.ax, bend = (from, to) => { k2.copy(from).invert().multiply(to); const w = 2 * Math.atan2(k2.x * ax.x + k2.y * ax.y + k2.z * ax.z, k2.w); return clamp(Math.atan2(Math.sin(w), Math.cos(w)), -.1, 1.5); }, m1 = q[INDEX['middle1' + side]], m2 = q[INDEX['middle2' + side]];
      R[f].copy(R[h]).multiply(k1.setFromAxisAngle(F[2], bend(q[INDEX['hand' + side]], m1) * .8)); this.hang(h, f); R[f + 1].copy(R[f]).multiply(k1.setFromAxisAngle(F[2], bend(m1, m2) * .8)); this.hang(f, f + 1, F[0]);
    }
    for (const [thigh, side] of [[14, 'L'], [18, 'R']]) { // soles where her soles are, whatever the height of his ankle
      const foot = INDEX['foot' + side]; this.hang(0, thigh); d.set(0, s * J[thigh + 2].y - REST[foot].y, 0).applyQuaternion(q[foot]).add(p[foot]); this.reach(thigh, d, p[INDEX['shin' + side]]); P[thigh + 2].copy(d); this.hang(thigh + 2, thigh + 3); }
    for (let k = 0; k < 2; k++) { const e = 28 + k; R[e].copy(R[5]); this.hang(5, e); R[22 + k].copy(R[k ? 9 : 13]); P[22 + k].copy(P[k ? 9 : 13]); }
    // 12 numbers a bone: its turn, its size and its stretch along itself, and where that leaves its joint
    const M = this.M; for (let i = 0; i < NB; i++) { const e = M4.makeRotationFromQuaternion(R[i]).elements, o = i * 12, j = this.rest[i], g = i < 22 ? this.dir[i] : X, st = this.k[i] - 1, rx = e[0] * g.x + e[4] * g.y + e[8] * g.z, ry = e[1] * g.x + e[5] * g.y + e[9] * g.z, rz = e[2] * g.x + e[6] * g.y + e[10] * g.z, rd = [rx, ry, rz], Pi = P[i].toArray(); for (let r = 0; r < 3; r++) { const x = s * (e[r] + st * rd[r] * g.x), y = s * (e[4 + r] + st * rd[r] * g.y), z = s * (e[8 + r] + st * rd[r] * g.z); M[o + r * 4] = x; M[o + r * 4 + 1] = y; M[o + r * 4 + 2] = z; M[o + r * 4 + 3] = Pi[r] - (x * j.x + y * j.y + z * j.z); } }
    this.skin();
  }
  /** Bends the body to its bones. */
  skin() {
    const g = this.mesh.geometry, Pn = g.attributes.position.array, Nn = g.attributes.normal.array, { p, n, w, b } = this.G, M = this.M; for (let i = 0; i < this.n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], u = n[i * 4], v = n[i * 4 + 1], t = n[i * 4 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 4; k++) { const f = w[i * 4 + k] / 255; if (!f) continue; const m = b[i * 4 + k] * 12; px += (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]) * f; py += (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]) * f; pz += (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]) * f; nx += (M[m] * u + M[m + 1] * v + M[m + 2] * t) * f; ny += (M[m + 4] * u + M[m + 5] * v + M[m + 6] * t) * f; nz += (M[m + 8] * u + M[m + 9] * v + M[m + 10] * t) * f; }
      const l = Math.hypot(nx, ny, nz) || 1; Pn[i * 3] = px; Pn[i * 3 + 1] = py; Pn[i * 3 + 2] = pz; Nn[i * 3] = nx / l; Nn[i * 3 + 1] = ny / l; Nn[i * 3 + 2] = nz / l; } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}
