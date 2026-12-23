/**
 * Painted geometry: props and characters are built from simple solids, every solid is painted with a colour and
 * a finish, and the lot is welded into one mesh. One material draws them all, whatever they are made of.
 *
 *   const hut = weld([
 *     paint(rbox(2, 1.4, 1.6, 0.05), '#c9a16b'),
 *     paint(place(cone(1.6, 1, 4), { y: 1.2, ry: Math.PI / 4 }), '#a5402f', { rough: 0.9 }),
 *     paint(place(rbox(0.3, 0.3, 0.05), { y: 0.2, z: 0.81 }), '#ffd98a', { glow: 1.4 }),
 *   ]);
 *   scene.add(new THREE.Mesh(hut, painted()));
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface Finish {
  rough?: number;
  metal?: number;
  /** light the surface gives off, in multiples of its colour */
  glow?: number;
}

export interface Place {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  s?: number;
  sx?: number;
  sy?: number;
  sz?: number;
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const C = new THREE.Color();

export function matrixOf(p: Place, out = new THREE.Matrix4()): THREE.Matrix4 {
  const s = p.s ?? 1;
  return out.compose(P.set(p.x ?? 0, p.y ?? 0, p.z ?? 0), Q.setFromEuler(E.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), S.set(s * (p.sx ?? 1), s * (p.sy ?? 1), s * (p.sz ?? 1)));
}

/** Move a solid in place; mirrored scales keep their faces turned outwards. */
export function place<T extends THREE.BufferGeometry>(g: T, p: Place): T {
  g.applyMatrix4(matrixOf(p, M));
  if ((p.sx ?? 1) * (p.sy ?? 1) * (p.sz ?? 1) * (p.s ?? 1) < 0) flip(g);
  return g;
}

function flip(g: THREE.BufferGeometry): void {
  const i = g.index;
  if (i) {
    for (let k = 0; k < i.count; k += 3) {
      const a = i.getX(k);
      i.setX(k, i.getX(k + 2));
      i.setX(k + 2, a);
    }
    return;
  }
  for (const key of Object.keys(g.attributes)) {
    const at = g.attributes[key] as THREE.BufferAttribute;
    const n = at.itemSize;
    const arr = at.array as Float32Array;
    for (let k = 0; k < at.count; k += 3)
      for (let c = 0; c < n; c++) {
        const t = arr[k * n + c]!;
        arr[k * n + c] = arr[(k + 2) * n + c]!;
        arr[(k + 2) * n + c] = t;
      }
  }
}

/** Colour and finish for the whole solid; with `top`, the colour runs from the bottom up to that second colour. */
export function paint<T extends THREE.BufferGeometry>(g: T, color: THREE.ColorRepresentation, f: Finish & { top?: THREE.ColorRepresentation } = {}): T {
  const n = g.attributes.position!.count;
  const col = new Float32Array(n * 3);
  const fin = new Float32Array(n * 3);
  C.set(color);
  const a = C.clone();
  const b = f.top !== undefined ? new THREE.Color(f.top) : a;
  let lo = 0;
  let hi = 1;
  if (f.top !== undefined) {
    g.computeBoundingBox();
    lo = g.boundingBox!.min.y;
    hi = g.boundingBox!.max.y;
  }
  const pos = g.attributes.position!;
  for (let i = 0; i < n; i++) {
    if (f.top !== undefined) C.copy(a).lerp(b, (pos.getY(i) - lo) / (hi - lo || 1));
    col[i * 3] = C.r;
    col[i * 3 + 1] = C.g;
    col[i * 3 + 2] = C.b;
    fin[i * 3] = f.rough ?? 0.75;
    fin[i * 3 + 1] = f.metal ?? 0;
    fin[i * 3 + 2] = f.glow ?? 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('finish', new THREE.BufferAttribute(fin, 3));
  return g;
}

/** One geometry out of many painted solids (indexed or not). */
export function weld(parts: (THREE.BufferGeometry | THREE.BufferGeometry[])[]): THREE.BufferGeometry {
  const list = parts.flat().map((g) => {
    const flat = g.index ? g.toNonIndexed() : g;
    if (!flat.attributes.color) paint(flat, '#ffffff');
    for (const key of Object.keys(flat.attributes)) if (!['position', 'normal', 'color', 'finish'].includes(key)) flat.deleteAttribute(key);
    if (flat !== g) g.dispose();
    return flat;
  });
  const out = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  if (!out) throw new Error('weld: the parts do not fit together');
  return out;
}

export interface PaintedOptions extends THREE.MeshStandardMaterialParameters {
  /** extra GLSL for the vertex stage, working on `transformed` (wind, breathing) with `uTime` */
  sway?: string;
  /** share of light from the edges, in the sky's colour: lifts toys off their background */
  rim?: number;
  /** declarations and values for `sway` */
  defs?: string;
  uniforms?: Record<string, THREE.IUniform>;
  /** GLSL for the fragment stage that may change `diffuseColor` (paint jobs, dirt), with its declarations */
  coat?: string;
  coatDefs?: string;
}

/** Shared clock of all swaying materials; advance it once per frame. */
export const clock = { value: 0 };

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** The material of all painted geometry. Same options return the same material; `own` makes one for a single thing. */
export function painted(o: PaintedOptions = {}, own = false): THREE.MeshStandardMaterial {
  const { sway, rim, defs, uniforms, coat, coatDefs, ...rest } = o;
  const key = JSON.stringify([sway, rim, defs, coat, rest]);
  const hit = own ? undefined : cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...rest });
  m.userData.shared = !own;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock;
    s.uniforms.uRim = { value: rim ?? 0 };
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 finish;\nvarying vec3 vFinish;\nuniform float uTime;\n${defs ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFinish = finish;\n${sway ?? ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFinish;\nuniform float uRim;\n${coatDefs ?? ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${coat ?? ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vFinish.y;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * max(vFinish.z, 0.0);
        totalEmissiveRadiance += uRim * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0) * mix(vec3(1.0), diffuseColor.rgb, 0.5);`,
      );
  };
  m.customProgramCacheKey = () => `painted:${defs ?? ''}${sway ?? ''}${coatDefs ?? ''}${coat ?? ''}`;
  if (!own) cache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- solids

/** Box with soft edges. */
export const rbox = (w: number, h: number, d: number, r = 0.05, segments = 2): THREE.BufferGeometry =>
  new RoundedBoxGeometry(w, h, d, segments, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export const box = (w: number, h: number, d: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d);

/** Upright cylinder or cone (different radii). */
export const tube = (top: number, bottom: number, h: number, n = 20, open = false): THREE.BufferGeometry => new THREE.CylinderGeometry(top, bottom, h, n, 1, open);

export const cone = (r: number, h: number, n = 16): THREE.BufferGeometry => new THREE.ConeGeometry(r, h, n);

export const ball = (r: number, detail = 2): THREE.BufferGeometry => {
  // smooth normals even on a coarse ball
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  for (let i = 0; i < p.count; i++) n.setXYZ(i, p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r);
  return g;
};

export const ring = (r: number, thick: number, n = 28, m = 10, arc = Math.PI * 2): THREE.BufferGeometry => new THREE.TorusGeometry(r, thick, m, n, arc);

export const disc = (r: number, n = 18): THREE.BufferGeometry => new THREE.CircleGeometry(r, n);

/** Turned on a lathe: [radius, height] from the bottom up. */
export const lathe = (profile: readonly (readonly [number, number])[], n = 24): THREE.BufferGeometry => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), n);

/** Flat outline pulled into depth, centred in z. */
export function slab(outline: readonly (readonly [number, number])[], depth: number, bevel = 0.02): THREE.BufferGeometry {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Lumpy ball: bushes, rocks, clouds. `flat` keeps facets. */
export function lump(r: number, detail: number, rough: number, seed = 1, flat = false): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r;
    const y = p.getY(i) / r;
    const z = p.getZ(i) / r;
    // smooth pseudo-noise from a few waves: the same direction always moves the same way, so no cracks
    const k = 1 + rough * (Math.sin(x * 3.1 + seed * 7.7) * Math.cos(y * 2.7 + seed * 3.1) + 0.6 * Math.sin(z * 4.3 + y * 3.7 + seed * 1.9) + 0.4 * Math.sin(x * 6.1 - z * 5.3 + seed * 5.3));
    p.setXYZ(i, x * r * k, y * r * k, z * r * k);
  }
  if (flat) g.computeVertexNormals();
  else {
    const smooth = mergeSmooth(g);
    return smooth;
  }
  return g;
}

/** Average normals of points that share a place. */
function mergeSmooth(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.computeVertexNormals();
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const map = new Map<string, [number, number, number]>();
  const key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    const s = map.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i);
    s[1] += n.getY(i);
    s[2] += n.getZ(i);
    map.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = map.get(key(i))!;
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
  }
  return g;
}

/** Many copies of one geometry. */
export function instances(g: THREE.BufferGeometry, material: THREE.Material, places: readonly (Place & { tint?: THREE.ColorRepresentation })[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(g, material, Math.max(1, places.length));
  places.forEach((p, i) => {
    mesh.setMatrixAt(i, matrixOf(p, M));
    if (p.tint !== undefined) mesh.setColorAt(i, C.set(p.tint));
  });
  mesh.count = places.length;
  mesh.computeBoundingSphere();
  return mesh;
}
