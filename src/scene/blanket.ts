/**
 * Grandma's blanket on the table: five fabrics sewn together, ten holes in each, a path of stitches between them.
 * `u` runs along the blanket and `v` across it. On a wide screen it lies from the left to the right, on a tall one it
 * goes away from the viewer; whatever stands on it always turns to the camera.
 */
import * as THREE from 'three';
import { isBoss, LEVELS, PER_WORLD, WORLDS } from '../game/levels';
import type { PetId } from '../game/pets';
import { ball, cone, place, rbox, tube } from '../kit/game/three/paint';
import type { Stage } from '../kit/game/three/stage';
import { into, Script } from '../core/script';
import { BigMoth } from './bigmoth';
import { needle } from './buttons';
import { Copies, shine } from './copies';
import { Effects } from './effects';
import { clock, cloth, cut, sew, type G } from './fabric';
import { bare, circle, flat, moulded, patch, starry, stitches, thread, torn, type P3 } from './forms';
import { GLYPHS } from './glyphs';
import { pillow } from './logo';
import { QUILTS } from './looks';
import { moth } from './obstacles';
import { Pet } from './pets';
import type { Swatch } from './quilt';
import { lights, mirror } from './room';
import { Figure, ground } from './things';
import { bloom, cloud, stone, tuft } from './things/kit';
import { glasses, knitting, pincushion, scissors, spilled, spool, tapeMeasure, tea, thimble, workbox } from './tools';

/** length of one fabric and half of the width of the blanket */
export const LONG = 8.8;
const HALF = 3.05;
/** where the ten things of one fabric are */
const PLACES: readonly (readonly [u: number, v: number])[] = [[0.95, -1.55], [0.85, 0.3], [1.45, 1.95], [3.05, 1.3], [2.8, -0.55], [3.6, -2.05], [5.05, -1.2], [4.75, 0.65], [5.75, 1.95], [7.35, 0.05]];
const R = 0.62;
const BIG = 1.32;
export const COUNT = LEVELS.length;
const bigness = (id: number): number => (isBoss(id) ? BIG : 1);
export const placeOf = (id: number): readonly [number, number] => { const [u, v] = PLACES[id % PER_WORLD]!; const w = Math.floor(id / PER_WORLD); return [u + w * LONG, w % 2 ? -v : v]; };

/** The five fabrics as they lie on the table. */
const SHEETS: readonly { cloth: Swatch; line: string; path: string }[] = [
  { cloth: ['#c6dd96', 'canvas', { print: 'gingham', ink: '#dcebb6', repeat: 1.1, fine: 1.1 }], line: '#f7f6de', path: '#c5362e' },
  { cloth: ['#58753f', 'flannel', { print: 'tartan', ink: '#86a05a', repeat: 2.2, fine: 1.1 }], line: '#e7e2ae', path: '#f3c65a' },
  { cloth: ['#a9c9e0', 'knit', { print: 'nordic', ink: '#e8f2f9', repeat: 2.6, fine: 1.1 }], line: '#ffffff', path: '#c93f49' },
  { cloth: ['#44689a', 'denim', { ink: '#a6c0dc', fine: 1.2 }], line: '#f2b250', path: '#ffc95e' },
  { cloth: ['#43387a', 'velvet', { print: 'stars', ink: '#8576c8', repeat: 1.5, fine: 1.1 }], line: '#e9c66a', path: '#ffd87c' },
];
const rnd = (i: number, k = 0): number => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };

/** The blanket is stuffed: it bulges between its seams and rolls down at the edges. */
const bulge = (u: number, v: number): number => {
  const [a, b] = [(u * 4) / LONG, (v + HALF) / (HALF / 1.5)];
  return 0.075 * Math.abs(Math.sin(a * Math.PI)) ** 0.6 * Math.abs(Math.sin(b * Math.PI)) ** 0.6;
};
const drop = (v: number): number => -0.16 * Math.max(0, (Math.abs(v) - HALF + 0.35) / 0.35) ** 2.2;

/** A piece of cloth laid over the shape above, `up` over it. */
function laid(u0: number, u1: number, v0: number, v1: number, step: number, up = 0): G {
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / step)), Math.max(1, Math.round((v1 - v0) / step))];
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [u, v] = [u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * j) / m]; pos.push(u, bulge(u, v) + drop(v) + up, v); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Stitches that lie on the blanket, drawn from above: x = u, y = −v. */
const lying = (line: readonly (readonly [number, number])[], up: number, o: Parameters<typeof stitches>[1]): G => place(stitches(line.map(([u, v]): P3 => [u, -v, bulge(u, v) + drop(v) + up]), o), { rx: -Math.PI / 2 });

/** the way from hole to hole, a point every few centimetres */
const WAY = ((): { pts: THREE.Vector3[]; at: number[] } => {
  const c = new THREE.CatmullRomCurve3(Array.from({ length: COUNT }, (_, i) => { const [u, v] = placeOf(i); return new THREE.Vector3(u, 0, v); }), false, 'centripetal');
  const pts: THREE.Vector3[] = [];
  const at: number[] = [0];
  // a stitch now and then, leaving out what the round patches cover
  for (let i = 0; i < COUNT - 1; i++) {
    const n = 60;
    let last: THREE.Vector3 | null = null;
    const [a, b] = [placeOf(i), placeOf(i + 1)];
    for (let k = 0; k <= n; k++) {
      const p = c.getPoint((i + k / n) / (COUNT - 1));
      if (Math.hypot(p.x - a[0], p.z - a[1]) < R * bigness(i) + 0.11 || Math.hypot(p.x - b[0], p.z - b[1]) < R * bigness(i + 1) + 0.11) continue;
      if (last && p.distanceTo(last) < 0.215) continue;
      pts.push(p);
      last = p;
    }
    at.push(pts.length);
  }
  return { pts, at };
})();

/** Everything that is sewn on around: nothing may stand in the way. */
function meadow(w: number, turn: number): (G | G[])[] {
  const out: (G | G[])[] = [];
  const u0 = w * LONG;
  const free = (u: number, v: number, r: number): boolean =>
    PLACES.every((_, i) => { const [a, b] = placeOf(w * PER_WORLD + i); return Math.hypot(a - u, b - v) > R * bigness(i) + r + 0.12 && Math.hypot(a - u, b + 0.5 - v) > R * bigness(i) + r - 0.1; }) &&
    WAY.pts.every((p) => Math.hypot(p.x - u, p.z - v) > r + 0.16);
  const put = (n: number, seed: number, r: number, make: (i: number) => G | G[]): void => {
    for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
      const [u, v] = [u0 + 0.35 + rnd(tries, seed) * (LONG - 0.7), (rnd(tries, seed + 1) * 2 - 1) * (HALF - 0.5)];
      if (!free(u, v, r)) continue;
      out.push([make(i++)].flat().map((g) => place(g, { x: u, y: bulge(u, v) + 0.005, z: v, ry: turn })));
    }
  };
  if (w === 0) {
    put(15, 1, 0.12, (i) => bloom(0, 0, ['#ffffff', '#f2839b', '#ffd23f', '#8fb7ff'][i % 4]!, 0.2 + rnd(i) * 0.1, 0.075));
    put(12, 5, 0.12, (i) => tuft(0, 0, i % 2 ? '#6da544' : '#82b653', 1.3));
  } else if (w === 1) {
    put(8, 11, 0.24, (i) => { const s = 0.75 + rnd(i, 3) * 0.5; return [cut(place(tube(0.05 * s, 0.06 * s, 0.2 * s, 8), { y: 0.1 * s }), '#8a5a35', 'cord', { fine: 0.4 }), ...[0, 1, 2].map((k) => cut(place(cone((0.27 - k * 0.065) * s, 0.27 * s, 12), { y: (0.3 + k * 0.17) * s }), ['#3f6b35', '#4a7a3c', '#578a45'][k]!, 'felt', { fine: 0.5 }))]; });
    put(8, 17, 0.12, (i) => stone(0, 0, 0.09 + rnd(i) * 0.05, '#a59f8c', i));
    put(10, 23, 0.1, () => tuft(0, 0, '#93b062', 1.2));
    put(6, 31, 0.1, (i) => [cut(place(tube(0.028, 0.035, 0.11, 8), { y: 0.055 }), '#fff3dc', 'felt', { fine: 0.4 }), cut(place(ball(0.075, 3), { y: 0.11, sy: 0.62 }), i % 2 ? '#c4643a' : '#d8a04a', 'felt', { fine: 0.4 })]);
  } else if (w === 2) {
    put(8, 41, 0.26, (i) => cut(place(ball(0.26 + rnd(i) * 0.1, 3), { y: -0.02, sy: 0.42 }), '#ffffff', 'curls', { fine: 0.6 }));
    put(6, 47, 0.2, (i) => { const s = 0.8 + rnd(i, 3) * 0.4; return [cut(place(tube(0.04 * s, 0.05 * s, 0.18 * s, 8), { y: 0.09 * s }), '#8a5a35', 'cord', { fine: 0.4 }), ...[0, 1, 2].map((k) => [cut(place(cone((0.25 - k * 0.06) * s, 0.24 * s, 12), { y: (0.26 + k * 0.15) * s }), '#4f8288', 'felt', { fine: 0.5 }), cut(place(cone((0.13 - k * 0.03) * s, 0.125 * s, 12), { y: (0.325 + k * 0.15) * s }), '#ffffff', 'curls', { fine: 0.4 })]).flat()]; });
    put(12, 53, 0.13, (i) => { const r = 0.1 + rnd(i) * 0.05; return cut(bare([0, 1, 2].map((k) => place(rbox(r * 2, 0.022, 0.032, 0.01, 1), { ry: (k * Math.PI) / 3, y: 0.012 }))), '#ffffff', 'felt', { fine: 0.4 }); });
  } else if (w === 3) {
    put(16, 61, 0.24, (i) => cut(place(stitches([[-0.24, 0, 0], [-0.12, 0.09, 0], [0, 0, 0], [0.12, 0.09, 0], [0.24, 0, 0]], { long: 0.13, gap: 0.004, r: 0.02, lift: 0.8 }), { rx: -Math.PI / 2, s: 0.9 }), i % 3 ? '#b9d0e6' : '#ffffff', 'satin'));
    put(6, 67, 0.12, (i) => stone(0, 0, 0.1 + rnd(i) * 0.05, '#c9bfae', i));
    put(6, 71, 0.13, (i) => cut(place(patch(starry(5, 0.13, 0.066, 0.03, 4), 0.05, 0.02), { rx: -Math.PI / 2, ry: i }), ['#ff8f6b', '#f7b538', '#ff7f9b'][i % 3]!, 'felt', { fine: 0.4 }));
  } else {
    put(16, 81, 0.13, (i) => cut(place(patch(starry(i % 2 ? 5 : 4, 0.1 + rnd(i) * 0.06, 0.045, 0.02, 3), 0.035, 0.02), { rx: -Math.PI / 2, ry: i * 1.3 }), i % 3 ? '#ffe08a' : '#ffffff', 'sequins', { fine: 0.4, glow: 0.18 }));
    put(5, 87, 0.4, (i) => place(cloud(0, 0.1, 0, 1.05 + rnd(i) * 0.4, '#7466bd'), { sz: 0.7 }));
  }
  return out;
}

/** The blanket from below in a few strips: nobody sees it, but it throws the shadow of the whole sheet. */
function under(u0: number, u1: number): G {
  const rows = [HALF, HALF - 0.08, HALF - 0.17, HALF - 0.35];
  const v = [...rows.map((r) => -r), ...rows.reverse()];
  const pos: number[] = [];
  for (let i = 1; i < v.length; i++) {
    const [a, b] = [v[i - 1]!, v[i]!];
    const [ya, yb] = [drop(a) - 0.03, drop(b) - 0.03];
    pos.push(u0, ya, a, u1, ya, a, u0, yb, b, u1, ya, a, u1, yb, b, u0, yb, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** One fabric with its seams, borders and what grows on it. */
function sheet(w: number): THREE.Group {
  const { cloth: [color, stuff, more], line } = SHEETS[w]!;
  const g = new THREE.Group();
  const [u0, u1] = [w * LONG, (w + 1) * LONG];
  const parts: (G | G[])[] = [cut(laid(u0, u1, -HALF, HALF, 0.147), color, stuff, more)];
  // quilting seams
  const run = (n: number, f: (k: number) => readonly [number, number]): (readonly [number, number])[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  for (let i = 1; i < 4; i++) parts.push(cut(lying(run(16, (k) => [u0 + (i * LONG) / 4, -HALF + 0.42 + k * (HALF * 2 - 0.84)]), 0.004, { long: 0.12, gap: 0.09, r: 0.014, lift: 0.6 }), line, 'satin'));
  for (const v of [-HALF / 3, HALF / 3]) parts.push(cut(lying(run(24, (k) => [u0 + 0.3 + k * (LONG - 0.6), v]), 0.004, { long: 0.12, gap: 0.09, r: 0.014, lift: 0.6 }), line, 'satin'));
  // binding along both sides
  const [hem, stuff2, more2] = QUILTS[WORLDS[w]!.id].hem;
  for (const s of [-1, 1]) {
    parts.push(cut(laid(u0, u1, s > 0 ? HALF - 0.3 : -HALF - 0.02, s > 0 ? HALF + 0.02 : -HALF + 0.3, 0.11, 0.035), hem, stuff2, { ...more2, fine: 0.6 }));
    parts.push(cut(lying(run(30, (k) => [u0 + k * LONG, s * (HALF - 0.36)]), 0.01, { long: 0.12, gap: 0.08, r: 0.017, lift: 0.8 }), line, 'satin'));
  }
  // the strip where it meets the next one
  if (w) {
    parts.push(cut(laid(u0 - 0.17, u0 + 0.17, -HALF, HALF, 0.11, 0.03), '#f3e6c8', 'canvas', { print: 'stripes', ink: ['', '#c98a4e', '#c94a4f', '#3f6fb5', '#8e4aa6'][w]!, repeat: 0.2, fine: 0.5, turn: Math.PI / 2 }));
    for (const s of [-1, 1]) parts.push(cut(lying(run(24, (k) => [u0 + s * 0.12, -HALF + 0.05 + k * (HALF * 2 - 0.1)]), 0.036, { long: 0.1, gap: 0.08, r: 0.014, lift: 0.8 }), '#c5362e', 'satin'));
  }
  const m = new THREE.Mesh(sew(parts.map((p) => [p].flat()).flat()), cloth());
  m.name = `sheet ${w}`;
  m.receiveShadow = true;
  const lining = new THREE.Mesh(sew([cut(under(u0, u1), hem, 'felt')]), cloth());
  lining.name = `lining ${w}`;
  lining.castShadow = true;
  g.add(m, lining);
  return g;
}

const grown = (w: number, turn: number): THREE.Mesh => {
  const m = new THREE.Mesh(sew(meadow(w, turn).flat()), cloth());
  m.name = `meadow ${w}`;
  m.castShadow = m.receiveShadow = true;
  return m;
};

/** What the moths left: seen from above, facing +z. */
function hole(): G {
  const line = torn(circle(0.55, 40), 0.055, 5);
  const frays: G[] = [];
  for (let i = 0; i < 40; i += 1) {
    const [x, y] = line[i]!;
    const k = 0.72 + rnd(i, 4) * 0.2;
    frays.push(thread([x * 1.04, y * 1.04, 0.012], [x * k + (rnd(i, 5) - 0.5) * 0.09, y * k + (rnd(i, 6) - 0.5) * 0.09, 0.016], 0.0085, 1, 4));
  }
  return sew([cut(flat(line), '#33202f', 'felt', { fine: 0.6 }), cut(bare(frays), '#fbf0d8', 'satin', { fine: 0.5 })]).translate(0, 0, 0.012);
}
/** Dashes of tailor's chalk around it. */
const chalk = (r: number): G => sew([cut(stitches(circle(r, 48).map(([x, y]): P3 => [x, y, 0.01]), { closed: true, long: 0.11, gap: 0.09, r: 0.016, lift: 0.5 }), '#ffffff', 'matt', { glow: 0.15 })]);
const starlet = (on: boolean): G => {
  const o = starry(5, 0.15, 0.078, 0.02, 3);
  return on ? sew([cut(moulded(o, [[0, 0], [0, 0.03], [0.014, 0.05], [0.6, 0.075, true]]), '#ffc62e', 'felt', { fine: 0.4, glow: 0.08 })]) : sew([cut(moulded(o, [[0, 0], [0, 0.012], [0.01, 0.018], [0.6, 0.018, true]]), '#ffffff', 'felt', { fine: 0.4 })]);
};
/** Half a circle where the number stands. */
const tag = (): G => sew([cut(moulded(circle(0.2, 30), [[0, 0], [0, 0.03], [0.015, 0.055], [0.04, 0.062], [0.5, 0.062, true]]), '#fff6e2', 'felt', { fine: 0.5 }), cut(stitches(circle(0.158, 30).map(([x, y]): P3 => [x, y, 0.06]), { closed: true, long: 0.05, gap: 0.04, r: 0.0085 }), '#c5362e', 'satin', { fine: 0.4 })]);

const M = new THREE.Matrix4();
const M2 = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();

/** three stars for every finished level, 0 = never won */
export type Done = readonly number[];
type Kind = 'hole' | 'chalk' | 'tag' | 'on' | 'off' | 'dash' | 'sewn' | 'moth' | 'stitch' | `ground${number}` | `d${string}` | `n${string}`;

export interface View {
  /** place in the picture that nothing covers, CSS pixels */
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Blanket {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(28, 1, 2, 90);
  readonly effects = new Effects(260);
  readonly script = new Script();
  readonly pet: Pet;
  private readonly root = new THREE.Group();
  private readonly copies = new Map<Kind, Copies>();
  private readonly glowing = shine();
  private readonly flapping = shine(true);
  private readonly figures = new Map<number, Figure>();
  private readonly bosses = new Map<number, BigMoth>();
  private readonly sun: THREE.DirectionalLight;
  private readonly tool: THREE.Mesh;
  private plants: THREE.Mesh[] = [];
  /** 0 = lies across the picture, 1 = goes away */
  tall = false;
  /** where the camera looks: a place on the blanket and how near it is */
  readonly eye = { u: 2.5, v: 0, near: 0 };
  private readonly want = { u: 2.5, v: 0, near: 0 };
  /** the first level that has not been won */
  now = 0;
  private done: number[] = [];
  /** steps of the path that are already sewn */
  private sewn = 0;
  private petAt = 0;
  private petUp = 0;
  /** sizes of things that are just growing back */
  private readonly grow = new Map<number, number>();
  /** stitches of the round patch while it is being sewn on, and stars that already fell */
  private mending: { id: number; stitches: number; stars: number; y: number; squash: number } | null = null;
  private guests: { u: number; v: number; y: number; size: number; turn: number }[] = [];
  private eaten = new Set<number>();
  private t = 0;
  private w = 1;
  private h = 1;
  private free: View = { x: 0, y: 0, w: 1, h: 1 };
  /** units per half of the picture */
  private reach = 3;
  /** the part of the blanket that is in the picture */
  private readonly shown = { from: 0, to: 10 };
  hover = -1;

  constructor(stage: Stage, pet: PetId) {
    const { scene, root } = this;
    scene.background = new THREE.Color('#6d4a33');
    scene.environment = mirror(stage.renderer);
    scene.environmentIntensity = 0.6;
    const l = lights({ sun: '#fff0d8', power: 2.55, sky: '#e9f0ff', ground: '#c99c78', fill: 0.62, reach: 9.5, from: [-5, 11, 7] });
    this.sun = l.sun;
    scene.add(l.all, root, this.effects.group);
    // the table
    const total = LONG * WORLDS.length;
    const planks: G[] = [];
    for (let i = 0; i < 12; i++) planks.push(cut(place(rbox(total + 40, 0.3, 1.96, 0.05, 1), { x: total / 2, y: -0.42, z: (i - 5.5) * 2 }), ['#b67b4a', '#ae7343', '#bd8352', '#a96d3f'][i % 4]!, 'wood', { fine: 2.6 }));
    const table = new THREE.Mesh(sew(planks), cloth());
    table.receiveShadow = true;
    root.add(table);
    WORLDS.forEach((_, i) => root.add(sheet(i)));
    root.add(...this.clutter(total));
    root.add(...this.fringe());
    this.tool = new THREE.Mesh(needle(), cloth());
    this.tool.castShadow = true;
    this.tool.visible = false;
    root.add(this.tool);
    this.pet = new Pet(pet);
    this.pet.group.scale.setScalar(0.52);
    this.pet.ahead = 0.1;
    root.add(this.pet.group);
  }

  /** Every fabric has its own, so only what is in the picture gets drawn. */
  private fringe(): THREE.Object3D[] {
    const one = this.tassel();
    const [step, n] = [0.23, Math.ceil(LONG / 0.23)];
    return WORLDS.map((_, w) => {
      const c = new Copies(w ? one.clone() : one, cloth(), n * 2);
      for (let i = 0; i < n; i++) {
        const u = w * LONG + (i + 0.5) * step;
        if (u > (w + 1) * LONG) break;
        const k = w * 100 + i;
        for (const s of [-1, 1]) c.add(M.compose(P.set(u, -0.13, s * (HALF + 0.02)), Q.setFromEuler(E.set(0, (s > 0 ? 0 : Math.PI) + (rnd(k, s) - 0.5) * 0.5, 0)), S.setScalar(0.9 + rnd(k, 8) * 0.25)), 0);
      }
      c.done();
      c.mesh.name = 'fringe';
      c.mesh.computeBoundingSphere();
      c.mesh.frustumCulled = true;
      return c.mesh;
    });
  }

  /** A knot with strands, as few triangles as it takes: there are hundreds of them. */
  private tassel(): G {
    const pos: number[] = [];
    const strand = (x: number, r: number, long: number): void => {
      const rings = [[x * 0.4, 0.012, -0.02], [x, -0.02, 0.09], [x * 2.7, -0.1, long]] as const;
      const at = (k: number, i: number): P3 => { const [cx, cy, cz] = rings[k]!; const a = (i / 3) * Math.PI * 2 + Math.PI / 2; const q = r * (k === 2 ? 0.75 : 1); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, cz]; };
      for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const [a, b, c, d] = [at(k, i), at(k, i + 1), at(k + 1, i), at(k + 1, i + 1)]; pos.push(...a, ...b, ...c, ...b, ...d, ...c); }
    };
    [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((x, i) => strand(x * 0.0125, 0.0145, 0.25 + rnd(i, 9) * 0.05));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return sew([cut(g, '#f8edd6', 'satin'), cut(place(ball(0.045, 1), { z: 0.06, y: -0.01, sx: 0.9 }), '#f8edd6', 'satin')]);
  }

  /** What grandma left on the table, in small heaps: only those in the picture get drawn. */
  private clutter(total: number): THREE.Mesh[] {
    let list: G[] = [];
    const out: THREE.Mesh[] = [];
    const done = (): void => {
      const m = new THREE.Mesh(join(list), cloth());
      m.name = 'clutter';
      m.castShadow = m.receiveShadow = true;
      out.push(m);
      list = [];
    };
    const put = (parts: G[], u: number, v: number, o: { s?: number; ry?: number; flat?: boolean } = {}): void => {
      const g = sew(parts);
      if (o.flat) g.rotateX(-Math.PI / 2);
      list.push(g.scale(o.s ?? 1, o.s ?? 1, o.s ?? 1).rotateY(o.ry ?? 0).translate(u, -0.27, v));
    };
    const row = HALF + 1.15;
    put(workbox(), -2.0, -1.3, { s: 1.5, ry: 0.35 });
    put(knitting(), -1.7, 1.5, { s: 1.5 });
    done();
    put(tea(), total + 1.7, -1.5, { s: 1.6, ry: 0.5 });
    put(glasses(), total + 1.7, 1.1, { s: 1.5, ry: -0.4 });
    done();
    for (let w = 0; w < WORLDS.length; w++) {
      const u = w * LONG;
      const pick = (k: number): string => ['#e2453c', '#3d9bea', '#ffc328', '#22a653', '#9445dc', '#ee7a1a'][(w * 2 + k) % 6]!;
      put(spool(pick(0)), u + 1.2, -row, { s: 1.25, ry: w });
      put(spool(pick(1), 0.6), u + 1.95, -row - 0.35, { s: 1.1, ry: w + 2 });
      put(scissors(), u + 3.7, -row - 0.2, { s: 1.15, ry: 0.9 + w * 0.7, flat: true });
      done();
      put(w % 2 ? tapeMeasure() : pincushion(), u + 5.7, -row, { s: 1.25, ry: 0.3 });
      put([thimble().translate(0, 0.22, 0)], u + 7.2, -row - 0.1, { s: 1.4 });
      done();
      put(w % 2 ? pincushion() : tapeMeasure(), u + 2.0, row + 0.1, { s: 1.2, ry: -0.2 });
      list.push(spilled(w + 1, 9, 0.75).translate(u + 3.6, -0.265, row + 0.05));
      done();
      put(knitting(['#d8648f', '#e0a24a', '#5fa6a8', '#c94a4f', '#7a6bb8'][w]), u + 5.0, row + 0.15, { s: 1.1, ry: w });
      put(spool(pick(2)), u + 7.9, row, { s: 1.2, ry: w * 1.4 });
      list.push(spilled(w + 7, 6, 0.55).translate(u + 6.6, -0.265, row));
      done();
    }
    return out;
  }

  private copy(kind: Kind): Copies {
    let c = this.copies.get(kind);
    if (c) return c;
    const digit = (ch: string, color: string): G => pillow(ch, 1, color, 'felt', null, {}, 0.062).geometry;
    const g =
      kind === 'hole' ? hole()
      : kind === 'chalk' ? chalk(R + 0.02)
      : kind === 'tag' ? tag()
      : kind === 'on' ? starlet(true)
      : kind === 'off' ? starlet(false)
      : kind === 'moth' ? moth()
      : kind === 'dash' ? sew([cut(place(rbox(0.1, 0.03, 0.04, 0.012, 1), {}), '#ffffff', 'matt')])
      : kind === 'sewn' ? sew([cut(thread([-0.07, 0, 0], [0.07, 0, 0], 0.032, 1, 6), '#ffffff', 'satin')])
      : kind === 'stitch' ? sew([cut(thread([-0.06, 0, 0], [0.06, 0, 0], 0.017, 1, 5), '#ffffff', 'satin')])
      : kind.startsWith('ground') ? ground(WORLDS[Number(kind.slice(6))]!.id, Number(kind.slice(6)) + 1, R)
      : digit(kind.slice(1), kind[0] === 'd' ? '#c5362e' : '#fff6e2');
    const max = kind === 'dash' || kind === 'sewn' ? WAY.pts.length : kind === 'on' || kind === 'off' ? COUNT * 3 : kind === 'stitch' ? 40 : COUNT * 2;
    c = new Copies(g, kind === 'moth' ? this.flapping : this.glowing, max, !['hole', 'chalk', 'dash', 'off', 'stitch'].includes(kind));
    c.mesh.name = kind;
    this.copies.set(kind, c);
    this.root.add(c.mesh);
    return c;
  }

  // ---------------------------------------------------------------- what is on it

  /** Everything as it is: stars of every level, the pet waits at the first hole. */
  set(done: Done): void {
    this.done = Array.from({ length: COUNT }, (_, i) => done[i] ?? 0);
    const first = this.done.findIndex((n) => !n);
    this.now = first < 0 ? COUNT : first;
    this.sewn = WAY.at[Math.min(COUNT - 1, this.now)]!;
    this.petAt = Math.min(COUNT - 1, this.now);
    this.mending = null;
    this.grow.clear();
    this.eaten.clear();
    this.guests = [];
    this.tool.visible = false;
    this.script.clear();
    for (const [id, b] of this.bosses) if (this.done[id]) (b.dispose(), this.bosses.delete(id));
    this.pet.mood = this.now >= COUNT ? 'sleep' : 'sit';
  }

  /** The pet still stands here, the way to the next hole is not sewn yet. */
  stay(id: number): void {
    this.now = this.petAt = id;
    this.sewn = WAY.at[id]!;
    this.pet.mood = 'sit';
  }
  /** Look at a level or anywhere. */
  look(u: number, v = 0, near = 0, cut2 = false): void {
    Object.assign(this.want, { u, v, near });
    if (cut2) Object.assign(this.eye, this.want);
  }
  lookAt(id: number, near = 0, cut2 = false): void {
    const [u, v] = placeOf(Math.max(0, Math.min(COUNT - 1, id)));
    this.look(u, near ? v : 0, near, cut2);
  }
  /** The scroller hands over where it is, 0 … 1. */
  scroll(k: number): void {
    this.want.u = this.eye.u = this.from + (this.to - this.from) * k;
    this.want.v = this.want.near = 0;
  }
  /** what the camera may look at when it is not near */
  get from(): number {
    return Math.min(LONG * 2.5, this.tall ? 3.2 : this.reach * 0.86);
  }
  get to(): number {
    return LONG * WORLDS.length - (this.tall ? 2.2 : this.reach * 0.86);
  }
  share(u: number): number {
    return Math.max(0, Math.min(1, (u - this.from) / (this.to - this.from)));
  }
  /** units on the blanket for one pixel of scrolling */
  get unit(): number {
    return this.tall ? (this.h / this.free.w) * 7 / this.h : (this.reach * 2) / this.w;
  }

  // ---------------------------------------------------------------- the good part

  /** The thing comes back. `tell` hears of every stitch, `thud`, `grow` and `star`. Returns the length in seconds. */
  mend(id: number, stars: number, again: boolean, tell: (what: 'patch' | 'stitch' | 'grow' | 'star', n: number) => void): number {
    const s = this.script;
    s.clear();
    const k0 = bigness(id);
    if (again) {
      this.mending = { id, stitches: 99, stars: 0, y: 0, squash: 0 };
      s.at(0.35, () => tell('grow', 0));
      s.tween(0.35, 0.7, (k) => this.grow.set(id, 1 + Math.sin(k * Math.PI * 3) * 0.12 * (1 - k)));
    } else {
      const m = (this.mending = { id, stitches: 0, stars: 0, y: 3, squash: 0 });
      this.grow.set(id, 0);
      s.tween(0.25, 0.3, (k) => (m.y = 3 * (1 - k)), into);
      s.at(0.55, () => {
        tell('patch', 0);
        this.puff(id, 14);
      });
      s.tween(0.55, 0.3, (k) => (m.squash = Math.sin(k * Math.PI) * 0.12 * (1 - k)));
      const n = 18;
      const [t0, long] = [0.72, 1.25];
      s.tween(t0 - 0.2, 0.2, (k) => this.sewAt(id, 0, 1 - k));
      s.tween(t0, long, (k) => {
        const now = Math.floor(k * n);
        if (now > m.stitches) tell('stitch', now);
        m.stitches = now;
        this.sewAt(id, k, 0);
      });
      s.tween(t0 + long, 0.25, (k) => {
        this.sewAt(id, 1, k);
        if (k === 1) this.tool.visible = false;
      }, into);
      const up = t0 + long + 0.08;
      s.at(up, () => {
        tell('grow', 0);
        const [x, y, z] = this.spot(id);
        this.effects.sparks(x, y + 0.6 * k0, z + 0.3, '#fff0b0', 16, 4);
        this.effects.joy(x, y + 0.5 * k0, z + 0.4, undefined, 22);
        this.puff(id, 10);
      });
      s.tween(up, 0.75, (k) => this.grow.set(id, k < 1 ? Math.max(0.01, spring(k)) : 1));
    }
    const first = again ? 0.9 : 2.75;
    for (let i = 0; i < stars; i++) s.at(first + i * 0.32, () => {
      this.mending!.stars = i + 1;
      this.pop.set(i, s.time);
      tell('star', i + 1);
      const [x, y, z] = this.starAt(id, i);
      this.effects.sparks(x, y + 0.1, z, '#ffe48a', 7, 1.8);
    });
    return first + stars * 0.32 + 0.4;
  }
  private readonly pop = new Map<number, number>();

  private puff(id: number, n: number): void {
    const [x, y, z] = this.spot(id);
    const r = R * bigness(id);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.effects.bits.add({ x: x + Math.cos(a) * r, y: y + 0.06, z: z + Math.sin(a) * r, vx: Math.cos(a) * 1.1, vy: 0.5 + rnd(i) * 0.6, vz: Math.sin(a) * 1.1, size: 0.1 + rnd(i, 2) * 0.12, life: 0.5 + rnd(i, 3) * 0.3, colors: ['#fff6e6'], gravity: 0.25, drag: 3, spin: 2, rise: 0.05 });
    }
  }

  /** Needle on its way around the patch; `away` 0 … 1 flies off. */
  private sewAt(id: number, k: number, away: number): void {
    const [u, v] = placeOf(id);
    const r = R * bigness(id) * 0.96;
    const a = k * Math.PI * 2 + 0.5;
    const n = 18;
    const dip = Math.sin(((k * n) % 1) * Math.PI);
    this.tool.visible = true;
    this.tool.position.set(u + Math.cos(a) * r, 0.1 + 0.26 * dip + away * 2.6, v + Math.sin(a) * r);
    // the point goes ahead and down into the cloth
    this.tool.rotation.set(0, -a - Math.PI / 2, 0);
    this.tool.rotateZ(-0.75 + dip * 0.7);
    this.tool.scale.setScalar(1.05);
  }

  /** The pet hops to the next hole and the seam follows it. */
  go(id: number, tell?: (n: number) => void): number {
    const s = this.script;
    s.cursor = Math.max(s.time, s.cursor);
    const [a, b] = [this.petAt, Math.min(COUNT - 1, id)];
    if (a === b) return 0;
    const t = s.cursor;
    const from = this.sewn;
    const to = WAY.at[b]!;
    const hops = 3;
    const long = 1.05;
    this.now = id;
    this.pet.mood = 'cheer';
    s.tween(t, long, (k) => {
      this.sewn = Math.round(from + (to - from) * k);
      this.petAt = a + (b - a) * k;
      this.petUp = Math.abs(Math.sin(k * Math.PI * hops)) * 0.42;
      if (k === 1) {
        this.petAt = b;
        this.petUp = 0;
        this.pet.mood = 'sit';
      }
    });
    if (tell) for (let i = 0; i < hops; i++) s.at(t + (long * (i + 1)) / hops, () => tell(i));
    s.cursor = t + long;
    return long;
  }

  // ---------------------------------------------------------------- moths, for the story

  /** `list` in blanket coordinates, `size` 0 hides one. */
  visit(list: { u: number; v: number; y: number; size: number; turn: number }[]): void {
    this.guests = list;
  }
  /** That thing is gone: only for the picture. */
  eat(id: number): void {
    this.eaten.add(id);
    this.puff(id, 12);
  }

  // ---------------------------------------------------------------- where things are

  /** on the blanket → in the world */
  private spot(id: number): P3 {
    const [u, v] = placeOf(id);
    return this.world(u, bulge(u, v), v);
  }
  world(u: number, y: number, v: number): P3 {
    return this.tall ? [v, y, -u] : [u, y, v];
  }
  private starAt(id: number, i: number): P3 {
    const [x, y, z] = this.spot(id);
    const k = bigness(id);
    const a = (i - 1) * 0.42;
    const r = (R + 0.17) * k;
    return [x + Math.sin(a) * r, y + 0.02, z + Math.cos(a) * r];
  }
  /** Middle of a level in the picture and its radius, CSS pixels; null when it is out. */
  screen(id: number): { x: number; y: number; r: number } | null {
    const [x, y, z] = this.spot(id);
    P.set(x, y + 0.25, z).project(this.camera);
    if (P.z > 1 || Math.abs(P.x) > 1.25 || Math.abs(P.y) > 1.25) return null;
    const [px, py] = [((P.x + 1) / 2) * this.w, ((1 - P.y) / 2) * this.h];
    S.set(x + (R + 0.1) * bigness(id), y + 0.25, z).project(this.camera);
    return { x: px, y: py, r: ((S.x + 1) / 2) * this.w - px };
  }

  arrange(w: number, h: number, free: View): void {
    const tall = h > w * 1.05;
    if (!this.plants.length || tall !== this.tall) {
      for (const m of this.plants) (m.geometry.dispose(), m.removeFromParent());
      this.plants = WORLDS.map((_, i) => grown(i, tall ? -Math.PI / 2 : 0));
      this.root.add(...this.plants);
    }
    Object.assign(this, { w, h, free, tall });
    this.root.rotation.y = tall ? Math.PI / 2 : 0;
    this.camera.aspect = w / h;
    this.aim(0);
  }

  private aim(dt: number): void {
    const { eye, want, camera, tall, w, h, free } = this;
    const k = 1 - Math.exp(-dt * 3.4);
    eye.u += (want.u - eye.u) * k;
    eye.v += (want.v - eye.v) * k;
    eye.near += (want.near - eye.near) * k;
    // how many units fit: the whole width of the blanket, or a third of it when near
    const f = Math.tan((camera.fov * Math.PI) / 360);
    const pitch = (tall ? 0.94 : 0.83) - eye.near * 0.2;
    const far = tall ? (6.5 * (h / free.w)) / 2 / f : (6.35 * (h / free.h)) / 2 / f;
    const close = (3.1 * (h / Math.min(free.h, free.w * 1.1))) / 2 / f;
    const dist = far + (close - far) * eye.near;
    this.reach = (dist * f * w) / h;
    const [x, , z] = this.world(eye.u, 0, eye.v);
    // the free part of the picture is not in its middle
    const px = (dist * f * 2) / h;
    const ox = (free.x + free.w / 2 - w / 2) * px;
    const oy = (free.y + free.h / 2 - h / 2) * px;
    const up = eye.near * 0.42;
    camera.position.set(x - ox, up + Math.sin(pitch) * dist + Math.cos(pitch) * oy, z + Math.cos(pitch) * dist - Math.sin(pitch) * oy);
    camera.rotation.set(-pitch, 0, 0);
    camera.near = Math.max(1, dist - 16);
    camera.far = dist + 34;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const { shown } = this;
    if (tall) {
      const half = (camera.fov * Math.PI) / 360;
      const { y: cy, z: cz } = camera.position;
      // things stand up to a unit high in front of the lower edge
      shown.from = -(cz - (cy - 1) / Math.tan(pitch + half)) - 0.9;
      shown.to = -(cz - cy / Math.tan(pitch - half)) + 0.9;
    } else {
      shown.from = eye.u - this.reach - 1.6 - eye.near * 5;
      shown.to = eye.u + this.reach + 1.6 + eye.near * 5;
    }
    // shadows wander with the picture in whole steps, so their edges do not swim
    const c = this.sun.shadow.camera;
    const reach = Math.max(4, Math.min(11, this.reach * 1.25 + 1.5)) * (1 - eye.near * 0.35);
    if (Math.abs(c.right - reach) > 0.2) {
      c.left = c.bottom = -reach;
      c.right = c.top = reach;
      c.updateProjectionMatrix();
    }
    const grid = (reach * 2) / this.sun.shadow.mapSize.x;
    const [sx, sz] = [Math.round(x / grid) * grid, Math.round((z - (tall ? 1.6 : 0)) / grid) * grid];
    this.sun.target.position.set(sx, 0, sz);
    this.sun.position.set(sx - 5, 11, sz + 7);
  }

  // ---------------------------------------------------------------- every frame

  private put(kind: Kind, x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number, glow = 0, sy = 1, tint?: THREE.Color): void {
    this.copy(kind).add(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(s, s * sy, s)), glow, tint);
  }

  /** `id` in front of the viewer: dx to the right, dz to the viewer. */
  private near(id: number, dx: number, dy: number, dz: number): P3 {
    const [u, v] = placeOf(id);
    const y = bulge(u, v) + dy;
    return this.tall ? [u - dz, y, v + dx] : [u + dx, y, v + dz];
  }

  update(dt: number): void {
    this.t += dt;
    clock.value += dt;
    this.script.advance(dt);
    this.aim(dt);
    const { t, tall, done, now, mending } = this;
    // figures turn to the viewer although the blanket is turned
    const back = tall ? -Math.PI / 2 : 0;
    const flatX = -Math.PI / 2;
    const seen = (u: number): boolean => u > this.shown.from && u < this.shown.to;

    let built = false;
    for (let id = 0; id < COUNT; id++) {
      const [u] = placeOf(id);
      const k = bigness(id);
      const here = seen(u);
      const won = !!done[id] || mending?.id === id;
      const gone = this.eaten.has(id);
      // ---- the thing itself
      let f = this.figures.get(id);
      if (won && !f && here && !built) {
        this.figures.set(id, (f = new Figure(id)));
        f.group.name = `figure ${id}`;
        this.root.add(f.group);
        built = true;
      } else if (f && (!won || Math.abs(u - this.eye.u) > 26)) {
        f.dispose();
        this.figures.delete(id);
        f = undefined;
      }
      if (f) {
        const size = this.grow.get(id) ?? 1;
        const lift = this.hover === id ? 0.05 + 0.03 * Math.sin(t * 7) : 0;
        f.group.visible = here && !gone && size > 0.005;
        f.group.position.set(...this.near(id, 0, 0.075 * k + lift, 0));
        f.group.rotation.y = back;
        f.group.scale.set(k * Math.min(size, 0.25 + size * 0.75), k * size, k * Math.min(size, 0.25 + size * 0.75));
        if (f.group.visible) f.update(t + id * 1.7);
      }
      if (!here) continue;
      const w = Math.floor(id / PER_WORLD);
      const [x, y, z] = this.near(id, 0, 0, 0);
      if (!won || gone || (mending?.id === id && mending.y > 0.02)) {
        const next = id === now;
        this.put('hole', x, y + 0.012, z, flatX, back, 0, k * (next ? 1 + 0.025 * Math.sin(t * 3) : 1));
        if (!gone) this.put('chalk', x, y + 0.02, z, flatX, back + (next ? t * 0.25 : 0), 0, k, next ? 0.9 : 0);
      }
      if (won && !gone) {
        const m = mending?.id === id ? mending : null;
        const lift = m?.y ?? 0;
        this.put(`ground${w}`, x, y + 0.07 * k + lift, z, 0, back + id, 0, k * (1 + (m?.squash ?? 0)), this.hover === id ? 0.2 : 0);
        // the round patch is held by stitches of the path
        const n = 18;
        const count = m ? Math.min(n, m.stitches) : n;
        if (m) for (let i = 0; i < count; i++) { const a = (i / n) * Math.PI * 2 + 0.5; this.copy('stitch').add(M.compose(P.set(x + Math.cos(a) * R * k * 0.96, y + 0.075 * k, z + Math.sin(a) * R * k * 0.96), Q.setFromEuler(E.set(flatX, -a, Math.PI / 2, 'YXZ')), S.setScalar(1.3)), 0.2, TINT[w]); }
        // number and stars
        const text = String(id + 1);
        const [nx, ny, nz] = this.near(id, 0, 0.1 * k, 0.6 * k);
        if (!m || m.stitches >= n) {
          this.put('tag', nx, ny, nz, -0.95, back, 0, 1 + (k - 1) * 0.5);
          this.digits('d', text, id, 0.6 * k, 0.1 * k, 0.24 * (1 + (k - 1) * 0.5), -0.95, 0.062);
          const stars = m ? m.stars : done[id]!;
          for (let i = 0; i < 3; i++) {
            const on = i < stars;
            const a = (i - 1) * 0.42;
            const r = (R + 0.17) * k;
            const [sx, sy, sz] = this.near(id, Math.sin(a) * r, 0.02, Math.cos(a) * r);
            const age = m && on ? (this.script.time || 9) - (this.pop.get(i) ?? 0) : 9;
            const big = age < 0.45 ? 1 + 1.6 * (1 - age / 0.45) ** 2 : 1;
            this.put(on ? 'on' : 'off', sx, sy + (big - 1) * 0.35, sz, -1.25, back, (i - 1) * -0.3, (1 + (k - 1) * 0.4) * big, on && age < 0.6 ? 0.6 : 0, 1, on ? undefined : EMPTY[w]);
          }
        }
      } else if (!this.bosses.has(id) || gone) {
        this.digits('n', String(id + 1), id, 0, 0.03, 0.5 * k * (id === now ? 1.12 : 0.92), -1.05, 0, id === now ? 0.35 + 0.3 * Math.sin(t * 4) : 0);
      }
      // ---- somebody sits in the last hole of every fabric
      if (isBoss(id) && !won && !gone) {
        let b = this.bosses.get(id);
        if (!b && !built) {
          this.bosses.set(id, (b = new BigMoth(LEVELS[id]!.boss!)));
          this.root.add(b.group);
          built = true;
        }
        if (b) {
          b.group.position.set(...this.near(id, 0, 0.55, 0.1));
          b.group.rotation.set(-0.62, 0, 0, 'YXZ');
          b.group.rotation.y = back;
          b.group.scale.setScalar(0.82);
          b.anger = id === now ? 0.5 : 0;
          b.update(dt);
        }
      }
    }

    // ---- the path
    for (let i = 0; i < WAY.pts.length; i++) {
      const p = WAY.pts[i]!;
      if (!seen(p.x)) continue;
      const q = WAY.pts[Math.min(WAY.pts.length - 1, i + 1)]!;
      const o = WAY.pts[Math.max(0, i - 1)]!;
      const [a, b] = [q.distanceTo(p) < 0.5 ? q : p, o.distanceTo(p) < 0.5 ? o : p];
      const dir = Math.atan2(-(a.z - b.z), a.x - b.x);
      const w = Math.min(4, Math.floor(p.x / LONG));
      const on = i < this.sewn;
      M.compose(P.set(p.x, bulge(p.x, p.z) + (on ? 0.012 : 0.006), p.z), Q.setFromEuler(E.set(on ? flatX : 0, dir, 0, 'YXZ')), S.setScalar(1));
      this.copy(on ? 'sewn' : 'dash').add(M, 0, on ? TINT[w] : FAINT[w]);
    }

    for (const g of this.guests) {
      if (g.size <= 0) continue;
      const turn = back;
      M.compose(P.set(g.u, g.y, g.v), Q.setFromEuler(E.set(-0.7, turn, g.turn, 'YXZ')), S.setScalar(g.size));
      this.copy('moth').add(M, 1);
    }
    for (const c of this.copies.values()) c.done();

    // ---- the pet beside the next hole
    const { pet } = this;
    const at = Math.max(0, Math.min(COUNT - 1, this.petAt));
    const i = Math.min(COUNT - 2, Math.floor(at));
    const [p, q] = [this.petSpot(i), this.petSpot(i + 1)];
    const f = at - i;
    pet.group.position.set(p[0] + (q[0] - p[0]) * f, p[1] + this.petUp, p[2] + (q[2] - p[2]) * f);
    pet.group.rotation.y = back + (now >= COUNT ? 0.4 : 0);
    if (this.petUp > 0) pet.group.rotation.y += Math.sin(at * 9) * 0.2;
    pet.update(dt);
    this.effects.update(dt);
  }

  private petSpot(id: number): P3 {
    const k = bigness(id);
    // on the side that has more room
    const [, v] = placeOf(id);
    const side = this.tall ? (v > 0.8 ? -1 : 1) : 1;
    return this.near(id, side * 0.86 * k, 0.31, 0.34 * k);
  }

  /** A number out of pillows, `size` high; it lies back by `tilt`. */
  private digits(set: 'd' | 'n', text: string, id: number, dz: number, dy: number, size: number, tilt: number, up: number, glow = 0): void {
    const back = this.tall ? -Math.PI / 2 : 0;
    const wide = [...text].map((ch) => (GLYPHS[ch]!.adv / 1000) * size * 0.94);
    let dx = -wide.reduce((a, b) => a + b, 0) / 2;
    [...text].forEach((ch, i) => {
      dx += wide[i]! / 2 + (i ? wide[i - 1]! / 2 : 0);
      const [x, y, z] = this.near(id, dx, dy, dz);
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(tilt, back, 0, 'YXZ')), S.setScalar(size));
      M2.makeTranslation(0, 0, up / size);
      this.copy(`${set}${ch}`).add(M.multiply(M2), glow);
    });
  }

  dispose(): void {
    for (const f of this.figures.values()) f.dispose();
    for (const b of this.bosses.values()) b.dispose();
    this.pet.dispose();
    this.effects.dispose();
    this.glowing.dispose();
    this.flapping.dispose();
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.sun.shadow.map?.dispose();
    this.sun.dispose();
  }
}
const TINT = SHEETS.map((s) => new THREE.Color(s.path));
const EMPTY = ['#8fa95e', '#36502a', '#7ea3c0', '#2b4871', '#2a2156'].map((c) => new THREE.Color(c));
const FAINT = ['#eef3cf', '#8fa46c', '#d7e6f2', '#86a4c8', '#7a6cb8'].map((c) => new THREE.Color(c));
/** grows, goes too far and swings back */
const spring = (k: number): number => 1 - Math.cos(k * Math.PI * 2.6) * Math.exp(-k * 4.6) * (1 - k * 0.2);
/** Already sewn pieces into one, without asking what they are made of. */
function join(list: G[]): G {
  const outG = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'uv', 'tint', 'ink', 'more']) {
    const first = list[0]!.attributes[key] as THREE.BufferAttribute;
    const arr = new (first.array.constructor as new (n: number) => Float32Array)(list.reduce((s, g) => s + g.attributes[key]!.count * first.itemSize, 0));
    let at = 0;
    for (const g of list) {
      arr.set((g.attributes[key] as THREE.BufferAttribute).array as Float32Array, at);
      at += g.attributes[key]!.count * first.itemSize;
    }
    outG.setAttribute(key, new THREE.BufferAttribute(arr, first.itemSize, first.normalized));
  }
  for (const g of list) g.dispose();
  return outG;
}
