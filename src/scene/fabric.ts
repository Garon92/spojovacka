/**
 * Cutting and sewing. A thing is cut out of solids, every one from its own fabric, and sewn into one mesh:
 *
 *   const bear = sew([
 *     cut(ball(0.5), '#b98452', 'curls'),
 *     cut(place(ball(0.2), { z: 0.45 }), '#f0dcc0', 'felt'),
 *     cut(place(lathe(BUTTON), { y: 0.1 }), '#222', 'plastic'),
 *   ]);
 *   scene.add(new THREE.Mesh(bear, cloth()));
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PRINT_IDS, prints, WEAVES, weaves, type PrintId, type WeaveId } from './weave';

export type G = THREE.BufferGeometry;

interface Kind {
  weave: WeaveId;
  /** one tile of the fabric in units */
  tile: number;
  bump: number;
  rough: number;
  metal?: number;
  /** light caught by the hair on the edges */
  fuzz?: number;
  /** how dark it is between the threads */
  deep?: number;
  /** how much of the second thread shows */
  two?: number;
  /** mother of pearl: colours that change with the angle */
  pearl?: number;
  /** light that went through and comes out on the other side */
  jelly?: number;
}

/** What things are made of. */
const KINDS = {
  felt: { weave: 'felt', tile: 1.25, bump: 0.75, rough: 0.96, fuzz: 0.32, deep: 0.3 },
  canvas: { weave: 'canvas', tile: 0.9, bump: 0.8, rough: 0.92, fuzz: 0.1, deep: 0.42 },
  flannel: { weave: 'flannel', tile: 1.1, bump: 0.8, rough: 0.97, fuzz: 0.3, deep: 0.32 },
  cord: { weave: 'cord', tile: 1, bump: 0.9, rough: 0.95, fuzz: 0.36, deep: 0.55 },
  knit: { weave: 'knit', tile: 1.2, bump: 0.95, rough: 0.95, fuzz: 0.28, deep: 0.6 },
  denim: { weave: 'denim', tile: 1, bump: 0.8, rough: 0.9, fuzz: 0.08, deep: 0.35, two: 0.62 },
  velvet: { weave: 'velvet', tile: 1, bump: 0.6, rough: 0.82, fuzz: 0.85, deep: 0.3 },
  satin: { weave: 'satin', tile: 0.55, bump: 0.8, rough: 0.45, fuzz: 0.12, deep: 0.45 },
  curls: { weave: 'curls', tile: 1, bump: 1, rough: 0.96, fuzz: 0.35, deep: 0.55 },
  fur: { weave: 'fur', tile: 0.9, bump: 0.9, rough: 0.9, fuzz: 0.42, deep: 0.45 },
  sequins: { weave: 'sequins', tile: 0.8, bump: 1, rough: 0.24, metal: 0.42, deep: 0.3, jelly: 0.18 },
  wood: { weave: 'wood', tile: 1, bump: 0.35, rough: 0.55, deep: 0.35 },
  wicker: { weave: 'wicker', tile: 0.7, bump: 1, rough: 0.8, deep: 0.65 },
  plastic: { weave: 'smooth', tile: 1, bump: 0, rough: 0.22 },
  matt: { weave: 'smooth', tile: 1, bump: 0, rough: 0.7 },
  metal: { weave: 'smooth', tile: 1, bump: 0, rough: 0.24, metal: 1 },
  brass: { weave: 'smooth', tile: 1, bump: 0, rough: 0.26, metal: 0.62, jelly: 0.22 },
  enamel: { weave: 'smooth', tile: 1, bump: 0, rough: 0.13, jelly: 0.25 },
  pearl: { weave: 'smooth', tile: 1, bump: 0, rough: 0.18, pearl: 0.6, jelly: 0.2 },
  glass: { weave: 'smooth', tile: 1, bump: 0, rough: 0.06, jelly: 0.85 },
  crystal: { weave: 'smooth', tile: 1, bump: 0, rough: 0.05, metal: 0.3, jelly: 0.5 },
  varnish: { weave: 'wood', tile: 0.8, bump: 0.12, rough: 0.2, deep: 0.62, jelly: 0.12 },
} satisfies Record<string, Kind>;
export type Stuff = keyof typeof KINDS;
export const STUFFS = Object.keys(KINDS) as Stuff[];

export interface Cut {
  print?: PrintId;
  /** second colour: of the print or of the weft */
  ink?: THREE.ColorRepresentation;
  /** one tile of the print in units */
  repeat?: number;
  /** finer or coarser fabric than usual */
  fine?: number;
  /** turns the fabric, radians */
  turn?: number;
  /** 0 … 3, light of its own in multiples of its colour */
  glow?: number;
  /** where the fabric lies when the box is not good enough */
  uv?: (x: number, y: number, z: number) => readonly [number, number];
  /** lighter or darker places: 1 is the colour itself */
  shade?: (x: number, y: number, z: number) => number;
  /** 0 … 1: how much a point gives way when the thing sways */
  loose?: number | ((x: number, y: number, z: number) => number);
}

const C = new THREE.Color();
const byte = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 255);
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const D = new THREE.Vector3();

/**
 * Give a solid its colour and fabric. The threads run along the axes of the thing: every triangle looks at the box
 * around it, so nothing needs its own coordinates.
 */
export function cut(solid: G, color: THREE.ColorRepresentation, stuff: Stuff = 'felt', o: Cut = {}): G {
  const g = solid.index ? solid.toNonIndexed() : solid;
  if (g !== solid) solid.dispose();
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = p.count;
  const kind: Kind = KINDS[stuff];
  const uv = new Float32Array(n * 2);
  const [c, s] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)];
  const size = kind.tile * (o.fine ?? 1);
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(p, i);
    B.fromBufferAttribute(p, i + 1).sub(A);
    D.fromBufferAttribute(p, i + 2).sub(A);
    D.crossVectors(B, D);
    const [x, y, z] = [Math.abs(D.x), Math.abs(D.y), Math.abs(D.z)];
    for (let k = i; k < i + 3; k++) {
      const [px, py, pz] = [p.getX(k), p.getY(k), p.getZ(k)];
      const [u, v] = o.uv ? o.uv(px, py, pz) : z >= x && z >= y ? [px, py] : x >= y ? [pz, py] : [px, pz];
      uv[k * 2] = (u * c - v * s) / size;
      uv[k * 2 + 1] = (u * s + v * c) / size;
    }
  }
  const tint = new Uint8Array(n * 4);
  const ink = new Uint8Array(n * 4);
  const more = new Uint8Array(n * 4);
  C.set(color);
  const one = [byte(Math.sqrt(C.r)), byte(Math.sqrt(C.g)), byte(Math.sqrt(C.b)), STUFFS.indexOf(stuff)];
  C.set(o.ink ?? '#ffffff');
  const two = [byte(Math.sqrt(C.r)), byte(Math.sqrt(C.g)), byte(Math.sqrt(C.b)), o.print ? PRINT_IDS.indexOf(o.print) + 1 : 0];
  const repeat = byte(size / (o.repeat ?? 1) / 8);
  for (let i = 0; i < n; i++) {
    if (o.shade) {
      const k = Math.sqrt(Math.max(0, o.shade(p.getX(i), p.getY(i), p.getZ(i))));
      tint.set([Math.min(255, one[0]! * k), Math.min(255, one[1]! * k), Math.min(255, one[2]! * k), one[3]!], i * 4);
    } else tint.set(one, i * 4);
    ink.set(two, i * 4);
    const loose = typeof o.loose === 'function' ? o.loose(p.getX(i), p.getY(i), p.getZ(i)) : (o.loose ?? 0);
    more.set([byte((o.glow ?? 0) / 3), repeat, byte(loose), 0], i * 4);
  }
  for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal') g.deleteAttribute(key);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 4));
  g.setAttribute('ink', new THREE.BufferAttribute(ink, 4));
  g.setAttribute('more', new THREE.BufferAttribute(more, 4, true));
  g.userData.cut = true;
  return g;
}

/** One geometry out of many pieces. */
export function sew(parts: readonly (G | readonly G[] | null)[]): G {
  const list = parts.flat().filter((g): g is G => !!g);
  const out = mergeGeometries(list, false);
  if (!out) throw new Error('sew: a piece was not cut');
  for (const g of list) g.dispose();
  // slopes do not need more than this
  const n = out.attributes.normal as THREE.BufferAttribute;
  const small = new Int8Array(n.count * 4);
  for (let i = 0; i < n.count; i++) {
    small[i * 4] = n.getX(i) * 127;
    small[i * 4 + 1] = n.getY(i) * 127;
    small[i * 4 + 2] = n.getZ(i) * 127;
  }
  out.setAttribute('normal', new THREE.BufferAttribute(small, 4, true));
  return out;
}

const table = <T>(f: (k: Kind) => T): T[] => STUFFS.map((s) => f(KINDS[s]));
const U = {
  uWeave: { value: null as THREE.Texture | null },
  uPrint: { value: null as THREE.Texture | null },
  uLook: { value: table((k) => new THREE.Vector4(WEAVES.indexOf(k.weave), k.bump, k.rough, k.metal ?? 0)) },
  uHair: { value: table((k) => new THREE.Vector3(k.fuzz ?? 0, k.deep ?? 0, k.two ?? 0)) },
  uGem: { value: table((k) => new THREE.Vector2(k.pearl ?? 0, k.jelly ?? 0)) },
};

export interface ClothOptions {
  /** GLSL that moves `transformed` (`loose` says how much a point gives way), with its declarations and values */
  sway?: string;
  /** GLSL that leans `objectNormal` accordingly */
  lean?: string;
  defs?: string;
  uniforms?: Record<string, THREE.IUniform>;
  /** GLSL that may change `diffuseColor` */
  coat?: string;
  coatDefs?: string;
  /** both sides of a thin piece */
  double?: boolean;
  /** see-through, 0 … 1 */
  opacity?: number;
}

/** Shared clock of everything that sways by itself. */
export const clock = { value: 0 };
const cache = new Map<string, THREE.MeshStandardMaterial>();

/** The one material of everything sewn. Same options give the same one, `own` a new one. */
export function cloth(o: ClothOptions = {}, own = false): THREE.MeshStandardMaterial {
  U.uWeave.value ??= weaves();
  U.uPrint.value ??= prints();
  const key = JSON.stringify([o.sway, o.lean, o.defs, o.coat, o.coatDefs, o.double, o.opacity]);
  const hit = own || o.uniforms ? undefined : cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1 });
  m.userData.shared = !own && !o.uniforms;
  // three knows only its own maps, this makes it pass uv along
  m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uTime: clock }, o.uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 tint; attribute vec4 ink; attribute vec4 more;
        varying vec3 vTint; varying vec3 vInk; flat varying ivec2 vKind; varying vec3 vMore;
        uniform float uTime;
        ${o.defs ?? ''}`,
      )
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.lean ?? ''}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTint = tint.rgb * tint.rgb / 65025.0; vInk = ink.rgb * ink.rgb / 65025.0;
        vKind = ivec2(int(tint.a + 0.5), int(ink.a + 0.5));
        vMore = vec3(more.x * 3.0, more.y * 8.0, more.z);
        float loose = more.z;
        ${o.sway ?? ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        precision highp sampler2DArray;
        varying vec3 vTint; varying vec3 vInk; flat varying ivec2 vKind; varying vec3 vMore;
        uniform sampler2DArray uWeave; uniform sampler2DArray uPrint;
        uniform vec4 uLook[${STUFFS.length}]; uniform vec3 uHair[${STUFFS.length}]; uniform vec2 uGem[${STUFFS.length}];
        ${o.coatDefs ?? ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `vec3 paint = vec3(1.0);
        #ifdef USE_COLOR
          paint = vColor.rgb;
        #endif
        vec4 look = uLook[vKind.x];
        vec3 hair = uHair[vKind.x];
        vec4 weave = texture(uWeave, vec3(vUv, look.x));
        // copies have a colour of their own, but what is printed on them stays
        vec3 dye = vTint * paint;
        if (vKind.y > 0) dye = mix(dye, vInk, texture(uPrint, vec3(vUv * vMore.y, float(vKind.y - 1))).r);
        dye = mix(dye, vInk, weave.a * hair.z * (vKind.y > 0 ? 0.0 : 1.0));
        diffuseColor.rgb *= dye * mix(1.0 - hair.y, 1.0 + hair.y * 0.3, weave.z);
        ${o.coat ?? ''}`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = look.z;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = look.w;')
      .replace(
        '#include <normal_fragment_maps>',
        `if (look.y > 0.0) {
          vec2 slope = (weave.xy * 2.0 - 1.0) * look.y;
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
          vec2 st0 = dFdx(vUv), st1 = dFdy(vUv);
          vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
          vec3 T = q1p * st0.x + q0p * st1.x, Bt = q1p * st0.y + q0p * st1.y;
          float det = max(dot(T, T), dot(Bt, Bt));
          float k = det == 0.0 ? 0.0 : faceDirection * inversesqrt(det);
          normal = normalize(T * (slope.x * k) + Bt * (slope.y * k) + normal);
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.5);
        totalEmissiveRadiance += diffuseColor.rgb * vMore.x + (diffuseColor.rgb * 0.75 + 0.1) * rim * hair.x;
        vec2 gem = uGem[vKind.x];
        if (gem.x + gem.y > 0.0) {
          // the sun stands on the upper left, so what goes through lights the lower right
          float through = smoothstep(0.05, 0.95, dot(normal, normalize(vec3(0.5, -0.72, 0.32))));
          totalEmissiveRadiance += gem.y * diffuseColor.rgb * (0.12 + 1.1 * through);
          vec3 film = 0.5 + 0.5 * cos(6.2832 * (facing * 1.15 + vec3(0.02, 0.36, 0.68)) + normal.x * 2.4 + normal.y * 1.7);
          totalEmissiveRadiance += gem.x * (film - 0.4) * 0.3;
        }`,
      );
  };
  m.customProgramCacheKey = () => `cloth:${key}`;
  if (!own && !o.uniforms) cache.set(key, m);
  return m;
}
