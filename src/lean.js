// Shapes and pictures live on the graphics card. Once they are there, the game's own copy is let go, or London would sit in memory twice.
import * as THREE from 'three';

export const lean = typeof location !== 'undefined' && !/[?&](film|keep)/.test(location.search);
if (import.meta.env?.DEV && typeof self !== 'undefined' && self.__three) self.__three(THREE); // the memory tools (development only) ask to see what is made

const queue = []; // painted pictures waiting to go to the card (sendPictures)
/** A painted picture, let go once it is on the card. Given a function, it is painted when a renderer first asks for it, and again for the album (viewer.js), which has a renderer of its own. */
export function lettering(from) {
  const paint = typeof from === 'function' ? from : () => null, texture = new THREE.CanvasTexture(); let canvas = paint === from ? null : from;
  Object.defineProperty(texture.source, 'data', { get: () => canvas ??= paint(), set: c => { canvas = c; } });
  if (lean) texture.onUpdate = () => { if (phone && canvas && 'width' in canvas) try { canvas.width = canvas.height = 0; } catch {} /* a phone counts every canvas against a small allowance until it is emptied */ canvas = null; };
  if (pocket && canvas) queue.push({ t: new WeakRef(texture), at: performance.now() }); // sent early, and its canvas emptied
  return texture;
}

/** Phones and tablets: the largest pictures come in half size there, where the difference is too small to see. */
export const phone = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || /[?&]phone/.test(location.search));
/** The pocket build: what a phone gets. Models come in their plain version only, and pictures are smaller. ?whole or ?rich turns it off, to compare. */
export const pocket = phone && lean && typeof location !== 'undefined' && !/[?&](whole|rich|ride|make|bake|classic)\b/.test(location.search);
/** On a phone a painted picture of more than a million dots goes to the graphics card at half size. The game is drawn under 600 dots wide there, so nothing that could be seen is lost, and each such picture takes a quarter of the memory.
 * Photographs that were loaded count too when they are colour pictures; pictures made of plain numbers and pictures that hold measurements are left alone. `texture.userData.whole = true` keeps one as it is. */
if (phone && lean && typeof document !== 'undefined' && !/[?&]whole\b/.test(location.search)) {
  const d = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'image'), half = new WeakMap(), canvas = im => im instanceof HTMLCanvasElement || (typeof OffscreenCanvas === 'function' && im instanceof OffscreenCanvas), photo = im => im instanceof HTMLImageElement || (typeof ImageBitmap === 'function' && im instanceof ImageBitmap);
  Object.defineProperty(THREE.Texture.prototype, 'image', { configurable: true, set(v) { d.set.call(this, v); used(v, this); }, get() {
    const im = d.get.call(this); if (!im || im.data || this.userData?.whole || this.isRenderTargetTexture || !(im.width * im.height > (pocket ? 3e4 : 1.2e5)) || !(canvas(im) || (photo(im) && this.colorSpace === THREE.SRGBColorSpace))) return im;
    let q = half.get(im); if (q && q.v === this.version && q.c.width) return q.c;
    const c = document.createElement('canvas'); const by = pocket && im.width * im.height > 7e5 ? 2 : 1; c.width = im.width >> by; c.height = im.height >> by; const g = c.getContext('2d'); if (!g) return im; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); half.set(im, q = { c, v: this.version });
    setTimeout(() => { if (half.get(im) === q) half.delete(im); c.width = c.height = 0; }, 0); /* it is on the card by then */ return c;
  } });
}
/** On a phone a picture's source is let go the moment the picture is on the graphics card: a canvas is emptied, a decoded photograph is closed. Until then the phone holds every picture twice.
 * Left alone: a picture the game paints again later (`texture.userData.live = true`), a source that more than one picture uses, and pictures made of plain numbers, whose makers decide (see drop).
 * A picture that was let go cannot be sent again: asking for it does nothing, and says so while the game is being developed. */
const uses = new WeakMap(), isCanvas = im => (typeof HTMLCanvasElement === 'function' && im instanceof HTMLCanvasElement) || (typeof OffscreenCanvas === 'function' && im instanceof OffscreenCanvas);
const used = (im, t) => { if (!im || typeof im !== 'object' || im.data || Array.isArray(im)) return; uses.set(im, (uses.get(im) || 0) + 1); if (t && phone && lean && isCanvas(im) && im.width * im.height >= (pocket ? 6e4 : 1e6)) queue.push({ t: new WeakRef(t), at: performance.now() }); };
/** On a phone a large painted picture goes to the graphics card soon after it is made, and not when its model first comes into view: until then its canvas would wait in memory, 16 MB or more each, for a van or a monument that may never be seen.
 * Call it between frames. `most` is how many to send this time; each takes a few thousandths of a second. */
export function sendPictures(renderer, most = Infinity) {
  for (let i = 0; i < queue.length && most > 0;) { const q = queue[i], t = q.t.deref(); if (t && performance.now() - q.at < 60) { i++; continue; } /* still being set up */ queue.splice(i, 1); const im = t?.source?.data; if (!t || t.userData?.live || !t.version || !isCanvas(im) || !im.width) continue; try { renderer.initTexture(t); most--; } catch (e) { console.warn(e); } }
}
if (phone && lean && typeof document !== 'undefined' && !/[?&]whole\b/.test(location.search)) {
  const P = THREE.Texture.prototype, mine = new WeakMap(), shared = new WeakMap(), gone = new WeakSet(), again = Object.getOwnPropertyDescriptor(P, 'needsUpdate'), copy = P.copy; let blank;
  const letGo = t => { const s = t.source; if (!s || gone.has(s) || t.userData?.live || t.isRenderTargetTexture || t.isVideoTexture || shared.get(s) > 1) return; const own = Object.getOwnPropertyDescriptor(s, 'data'); if (own?.get) return; /* painted when asked for (lettering), which lets go of its own */
    const im = s.data; if (!im || typeof im !== 'object' || uses.get(im) > 1) return;
    try { if (isCanvas(im)) im.width = im.height = 0; else if (typeof ImageBitmap === 'function' && im instanceof ImageBitmap) { s.data = blank ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); im.close(); } else if (im instanceof HTMLImageElement) { s.data = blank ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); im.removeAttribute('src'); } else return; } catch { return; } gone.add(s); };
  function after(t) { const f = mine.get(t); if (f) f(t); letGo(t); }
  Object.defineProperty(P, 'onUpdate', { configurable: true, get() { return after; }, set(f) { if (!mine.has(this)) used(this.source?.data, this); mine.set(this, f || null); } }); // three sets this to nothing as it makes each picture, which is where the picture's source is first counted
  Object.defineProperty(P, 'needsUpdate', { configurable: true, set(v) { if (v === true && gone.has(this.source)) { if (import.meta.env?.DEV) console.warn('picture asked for again after its source was let go (mark it userData.live): ' + (this.name || this.uuid), new Error().stack.split('\n').slice(2, 5).join(' < ')); return; } again.set.call(this, v); } });
  P.copy = function (from) { copy.call(this, from); const s = this.source; if (s) shared.set(s, (shared.get(s) || 1) + 1); return this; }; // copies share one source: it stays, in case a copy with other settings is sent later
}
/** A shadow map is read from its depth. The colour picture that must come with it is never looked at: keep it to one byte a dot. */
export const plainColour = rt => { rt.texture.format = THREE.RedFormat; rt.texture.generateMipmaps = false; return rt; };
export function sunMap(n) { const rt = plainColour(new THREE.WebGLRenderTarget(n, n)), d = rt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return rt; }
// three measures a shape corner by corner through several calls each; plain numbers go four times as fast and give the same answer
{ const P = THREE.BufferGeometry.prototype, box = P.computeBoundingBox, ball = P.computeBoundingSphere, plain = g => { const a = g.attributes.position; return a && !g.morphAttributes.position && a.isBufferAttribute && a.itemSize === 3 && !a.normalized && a.array instanceof Float32Array && a.count ? a : null; };
  const span = (a, b) => { const v = a.array, n = a.count * 3; let x0 = Infinity, y0 = x0, z0 = x0, x1 = -x0, y1 = x1, z1 = x1; for (let i = 0; i < n; i += 3) { const x = v[i], y = v[i + 1], z = v[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } b.min.set(x0, y0, z0); b.max.set(x1, y1, z1); return b; }, B = new THREE.Box3();
  P.computeBoundingBox = function () { const a = plain(this); if (!a) return box.call(this); span(a, this.boundingBox ??= new THREE.Box3()); };
  P.computeBoundingSphere = function () { const a = plain(this); if (!a) return ball.call(this); const s = this.boundingSphere ??= new THREE.Sphere(), c = span(a, B).getCenter(s.center), v = a.array, n = a.count * 3; let m = 0; for (let i = 0; i < n; i += 3) { const x = c.x - v[i], y = c.y - v[i + 1], z = c.z - v[i + 2], d = x * x + y * y + z * z; if (d > m) m = d; } s.radius = Math.sqrt(m); }; }
/** A stack of n square pictures (four numbers a dot) at half their width and height, for phones. */
export function halve(d, w, n = 1) { const h = w >> 1, o = new Uint8Array(h * h * 4 * n), r = w * 4; for (let k = 0, j = 0; k < n; k++) for (let y = 0; y < h; y++) for (let x = 0, i = (k * w + y * 2) * r; x < h; x++, i += 4) for (let c = 0; c < 4; c++, i++, j++) o[j] = d[i] + d[i + 4] + d[i + r] + d[i + r + 4] + 2 >> 2; return o; }
export function releaseArray() { this.array = null; }
/** On a phone, directions take one byte each and colours two, not four: what is drawn stays the same. Shapes that share a list go on sharing it. */
const packed = new WeakMap(); export const small = g => { for (const [k, C, m] of [['normal', Int8Array, 127], ['color', Uint16Array, 65535]]) { const a = g.attributes[k]; if (!a?.isBufferAttribute || a.isInstancedBufferAttribute || a.itemSize !== 3 || !(a.array instanceof Float32Array) || a.normalized || a.usage !== THREE.StaticDrawUsage || a.version) continue;
  let b = packed.get(a); if (!b) { const s = a.array, n = a.count; let ok = true; for (let i = 0; i < s.length; i++) if (s[i] > 1.001 || s[i] < (k === 'normal' ? -1.001 : 0)) { ok = false; break; } if (!ok) continue; /* brighter than white, or not a plain direction */ const o = new C(n * 4), lo = k === 'normal' ? -m : 0; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.max(lo, Math.min(m, Math.round(s[i * 3 + j] * m))); o[i * 4 + 3] = m; } packed.set(a, b = new THREE.BufferAttribute(o, 4, true)); } g.setAttribute(k, b); } };
/** Lets go of a shape's numbers as soon as they are drawn for the first time. Not for shapes that change later, or that anything still measures. */
export function shed(g) {
  if (!g || g.userData.shed || Object.values(g.attributes).some(a => a.usage === THREE.DynamicDrawUsage)) return g; g.userData.shed = true; if (phone && lean) small(g); if (Object.values(g.attributes).some(a => !a.array) || (g.index && !g.index.array)) return g; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
  for (const a of [...Object.values(g.attributes), g.index]) if (a && a.isBufferAttribute && !a.isInstancedBufferAttribute && !a.isInterleavedBufferAttribute && a.usage === THREE.StaticDrawUsage) a.onUpload(releaseArray); return g;
}
/** The same for a picture made of plain numbers. It may be given new numbers later; those are let go too. */
export function drop(t) { t.onUpdate = () => { if (t.image?.data) t.image.data = null; if (t.mipmaps?.length) t.mipmaps = []; }; return t; }
/** Everything in the scene that stands still. */
export function shedAll(root) {
  root.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry?.attributes?.position || o.isSkinnedMesh || o.userData.keep) return;
    if (o.isBatchedMesh && o._geometryInfo?.length) { const s = new THREE.Sphere(); o._geometryInfo.forEach((q, i) => { if (q.active) { o.getBoundingSphereAt(i, s); } }); }
    shed(o.geometry);
    // Indexed BatchedMesh still reads array.BYTES_PER_ELEMENT for each draw offset.
    const index = o.geometry.index;
    if (o.isBatchedMesh && index?.onUploadCallback === releaseArray) index.onUpload(function () { this.array = new this.array.constructor(0); });
  });
}
let flat;
/** Sends shapes to the graphics card now, in one invisible draw, so that loading never holds all of them at once. */
export function send(renderer, scene, camera, roots) {
  const T = new THREE.WebGLRenderTarget(1, 1), t = renderer.getRenderTarget(), s = renderer.shadowMap.autoUpdate, vis = [], cull = [], keep = scene.children.map(o => [o, o.visible]); flat ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  for (const o of scene.children) if (!roots.includes(o)) o.visible = false; for (const r of roots) { shedAll(r); r.traverse(o => { vis.push([o, o.visible]); o.visible = true; if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } }); }
  renderer.shadowMap.autoUpdate = false; scene.overrideMaterial = flat; try { renderer.setRenderTarget(T); renderer.render(scene, camera); } finally { scene.overrideMaterial = null; renderer.setRenderTarget(t); renderer.shadowMap.autoUpdate = s; for (const o of cull) o.frustumCulled = true; for (const [o, v] of vis) o.visible = v; for (const [o, v] of keep) o.visible = v; T.dispose(); }
}
