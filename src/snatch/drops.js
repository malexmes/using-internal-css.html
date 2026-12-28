// London Phone Snatcher: the fences, where a bag of phones turns into money. Each is a green beam on a street; the list is in copy.js.
import * as THREE from 'three';
import { region } from '../region.js';
import { project } from '../data.js';
import { FENCES } from './copy.js';
import { DROP } from './rules.js';

const VERT = 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FRAG = `varying vec3 p; uniform float t; uniform float shut; void main() { float a = exp(-p.y * .075) * (.55 + .25 * sin(p.y * 1.4 - t * 3.5)); vec3 c = mix(vec3(.35, 1., .3), vec3(1., .25, .2), shut); gl_FragColor = vec4(c * 1.5, a * .62); }`;

export class Drops {
  constructor(scene, streets) {
    this.scene = scene; this.streets = streets; this.at = FENCES.map(([name, lat, lon]) => { const [x, z] = project(lat, lon); return { name, x0: x, z0: z, x: 0, z: 0, there: false }; }).filter(d => !region.on || region.from(d.x0, d.z0) < region.reach + 90); /* on a phone: those the patch can hold; survey() drops the ones that land outside it */ this.u = { t: { value: 0 }, shut: { value: 0 } };
    const g = new THREE.CylinderGeometry(1.5, 1.5, DROP.beam, 20, 1, true).translate(0, DROP.beam / 2, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG });
    this.beam = new THREE.Mesh(g, m); this.beam.visible = false; this.beam.frustumCulled = false; this.beam.renderOrder = 8; scene.add(this.beam);
    const r = new THREE.Mesh(new THREE.RingGeometry(DROP.radius - .35, DROP.radius, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x66ff55, transparent: true, opacity: .5, depthWrite: false, fog: false })); r.position.y = .06; r.renderOrder = 8; this.ring = r; this.beam.add(r);
    this.near = null; this.wait = 0;
  }
  /** Finds the street door of every fence whose part of the map is there. Cheap enough to ask again now and then, as more of the map arrives. */
  survey() { for (const d of this.at) if (!d.there && !d.out) { const g = this.streets.nearest(d.x0, d.z0, 90, 6); if (g && region.on && region.from(g.x, g.z) > region.reach - 30) d.out = true; else if (g) { d.x = g.x; d.z = g.z; d.there = true; } } }
  /** The nearest fence to (x, z), and the beam on it. Returns { name, x, z, d } or null. */
  update(dt, x, z, on, shut) {
    this.u.t.value += dt; this.u.shut.value += ((shut ? 1 : 0) - this.u.shut.value) * Math.min(1, dt * 6); this.ring.material.color.setHex(shut ? 0xff5544 : 0x66ff55);
    if ((this.wait -= dt) < 0) { this.wait = 2; this.survey(); }
    let best = null, bd = 1e9; for (const d of this.at) if (d.there) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd) { bd = q; best = d; } }
    this.near = best && { name: best.name, x: best.x, z: best.z, d: bd }; this.beam.visible = !!(on && best); if (best) this.beam.position.set(best.x, 0, best.z);
    return this.near;
  }
  hide() { this.beam.visible = false; }
}
