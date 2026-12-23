/**
 * Toy theatres behind the cloth, one for every world: layers of felt, clouds of wool and things that already
 * came back to the blanket. They are always seen out of focus, so shapes matter more than details.
 */
import * as THREE from 'three';
import { PER_WORLD, WORLDS, type WorldId } from '../game/levels';
import { ball, cone, place, rbox, tube } from '../kit/game/three/paint';
import type { Dye } from './animal';
import { cloth, cut, sew, type G } from './fabric';
import { bare, circle, patch, rod, stitches, worm, type P3 } from './forms';
import { mirror } from './room';
import { Figure } from './things';
import { bloom, cloud, many, stone, tuft } from './things/kit';

/** the ground rises to the back */
const groundAt = (z: number): number => -2.75 - z * 0.2;
type Tick = (t: number, dt: number) => void;

interface Set3 {
  still: (G | G[])[];
  ticks: Tick[];
  add: (parts: (G | G[])[], tick?: (o: THREE.Object3D, t: number) => void, at?: P3) => THREE.Object3D;
  scene: THREE.Scene;
}
interface Mood {
  sky: readonly string[];
  sun: string;
  power: number;
  from: P3;
  fill: number;
  skylight: string;
  floor: string;
  /** laid over the blurred picture, so the cloth in front stands out */
  haze: readonly [string, number];
  /** where the biggest thing of the world stands: x, y, z, size */
  hero: readonly [number, number, number, number];
}

export const MOODS: Record<WorldId, Mood> = {
  louka: { sky: ['#e8f6e2', '#bfe6f2', '#7cc6ea'], sun: '#fff0cf', power: 2.7, from: [-5, 8, 7], fill: 0.75, skylight: '#e2f3ff', floor: '#a9c879', haze: ['#e6f3e4', 0.16], hero: [3.6, 1.35, -14.6, 3.6] },
  les: { sky: ['#fdeeb6', '#dfe6a4', '#a9c88a'], sun: '#ffe9b0', power: 2.5, from: [-4, 8, 3], fill: 0.6, skylight: '#e9f0c0', floor: '#7d7a44', haze: ['#f0e8b8', 0.17], hero: [2.6, 0, -4.5, 2.2] },
  zima: { sky: ['#fbdcd6', '#c9d5ee', '#7fa9d6'], sun: '#ffe2cf', power: 2.1, from: [-6, 6, 6], fill: 0.95, skylight: '#cfe2ff', floor: '#cfe0f0', haze: ['#bcd3ea', 0.2], hero: [2.9, 0, -4, 2.2] },
  more: { sky: ['#fff0cc', '#ffd6a8', '#f7b48c'], sun: '#ffe3b8', power: 2.6, from: [-6, 6, 6], fill: 0.7, skylight: '#ffe9cf', floor: '#5f93b8', haze: ['#ffe2bd', 0.14], hero: [2.8, 0, -5.4, 2.3] },
  noc: { sky: ['#6a4f9e', '#3c2f78', '#191441'], sun: '#b9b4ff', power: 1.5, from: [4, 8, 6], fill: 0.62, skylight: '#9d8fe6', floor: '#2b2258', haze: ['#2c2260', 0.12], hero: [3.1, 3.1, -11, 2.4] },
};

export class Backdrop {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.5, 90);
  private readonly ticks: Tick[] = [];
  private readonly things = new Map<number, Figure>();
  private readonly glide = new THREE.Vector2();
  private readonly aim = new THREE.Vector2();
  private squeeze = 1;
  private t = 40;

  constructor(
    renderer: THREE.WebGLRenderer,
    readonly world: WorldId,
  ) {
    const mood = MOODS[world];
    this.scene.environment = mirror(renderer);
    this.scene.environmentIntensity = 0.5;
    const sun = new THREE.DirectionalLight(mood.sun, mood.power);
    sun.position.set(...mood.from);
    this.scene.add(sun, new THREE.HemisphereLight(mood.skylight, mood.floor, mood.fill), sky(mood.sky));
    const set: Set3 = {
      still: [],
      ticks: this.ticks,
      scene: this.scene,
      add: (parts, tick, at = [0, 0, 0]) => {
        const m = new THREE.Mesh(sew(parts.flat()), cloth());
        m.position.set(...at);
        this.scene.add(m);
        if (tick) this.ticks.push((t) => tick(m, t));
        return m;
      },
    };
    BUILD[world](set);
    if (set.still.length) set.add(set.still);
  }

  /** Things that came back stand around, the biggest one has a place of its own. */
  stand(ids: readonly number[]): void {
    const first = WORLDS.findIndex((w) => w.id === this.world) * PER_WORLD;
    const mine = new Set(ids.filter((i) => i >= first && i < first + PER_WORLD));
    for (const [i, f] of this.things)
      if (!mine.has(i)) {
        f.dispose();
        this.things.delete(i);
      }
    for (const i of mine) {
      if (this.things.has(i)) continue;
      const f = new Figure(i);
      f.group.traverse((o) => (o.castShadow = o.receiveShadow = false));
      this.things.set(i, f);
      this.scene.add(f.group);
    }
    this.lay();
  }

  private lay(): void {
    const { hero } = MOODS[this.world];
    for (const [i, f] of this.things) {
      const n = i % PER_WORLD;
      if (n === PER_WORLD - 1) {
        const [x, y, z, s] = hero;
        const high = y > 0;
        f.group.position.set(x * Math.max(0.42, this.squeeze), high ? y : groundAt(z) - 0.15, z);
        f.group.scale.setScalar(s * (high ? 1 : 0.62 + 0.38 * this.squeeze));
        continue;
      }
      const [x, z] = SLOTS[n]!;
      f.group.position.set(x * this.squeeze, groundAt(z) - 0.02, z);
      f.group.scale.setScalar(1.1 + 0.42 * this.squeeze);
      f.group.rotation.y = -Math.atan2(x * this.squeeze, 13) * 0.8;
    }
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    // a tall picture sees more of the sky and of the meadow
    this.camera.fov = aspect < 0.8 ? 52 : aspect < 1.2 ? 46 : 40;
    this.camera.updateProjectionMatrix();
    const wide = 2 * 13 * Math.tan((this.camera.fov * Math.PI) / 360) * aspect;
    this.squeeze = Math.min(1.15, (wide - 1.3) / 15);
    this.lay();
  }

  /** −1 … 1: the theatre moves a little with the hand, layers slide over each other */
  look(x: number, y: number): void {
    this.aim.set(x, y);
  }

  update(dt: number): void {
    this.t += dt;
    this.glide.lerp(this.aim, 1 - Math.exp(-dt * 2.5));
    this.camera.position.set(this.glide.x * 0.55 + Math.sin(this.t * 0.13) * 0.1, 0.35 + this.glide.y * 0.25, 13);
    this.camera.lookAt(this.glide.x * 0.1, 0.1, 0);
    for (const k of this.ticks) k(this.t, dt);
    for (const [i, f] of this.things) f.update(this.t + i * 1.7);
  }

  dispose(): void {
    for (const f of this.things.values()) f.dispose();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      const m = o.material as THREE.Material;
      if (!m.userData.shared) m.dispose();
    });
  }
}

/** nine places on the meadow: x, z */
const SLOTS: readonly (readonly [number, number])[] = [[-5.6, 1.3], [5.3, 1.5], [-3.6, -1.1], [3.5, -0.9], [-7.2, -1.6], [6.9, -1.4], [-1.5, 1.7], [1.7, 1.9], [0.1, -1.6]];

// ---------------------------------------------------------------- pieces of scenery

/** From the bottom to the top. */
function sky(colors: readonly string[]): THREE.Mesh {
  const g = new THREE.PlaneGeometry(120, 44, 1, 24);
  const p = g.attributes.position!;
  const list = colors.map((c) => new THREE.Color(c));
  const out: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(0.9999, (p.getY(i) + 9) / 22)) * (list.length - 1);
    const k = Math.floor(t);
    c.copy(list[k]!).lerp(list[k + 1]!, t - k);
    out.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }));
  m.position.set(0, 0, -26);
  return m;
}

/** A sheet of felt; its upper edge runs along f. */
function hill(f: (x: number) => number, z: number, dye: Dye, seam: string | null = null, o: { from?: number; to?: number; foot?: number; step?: number } = {}): G[] {
  const { from = -26, to = 26, foot = -7, step = 0.5 } = o;
  const n = Math.round((to - from) / step);
  const pos: number[] = [];
  const idx: number[] = [];
  const line: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const x = from + ((to - from) * i) / n;
    const y = f(x);
    pos.push(x, foot, z, x, y - 0.5, z, x, y - 0.1, z - 0.03, x, y, z - 0.16);
    line.push([x, y - 0.26, z + 0.01]);
    if (!i) continue;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [(i - 1) * 4 + k, i * 4 + k];
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = [cut(g, dye[0], dye[1], { fine: 1.6, ...dye[2] })];
  if (seam) out.push(cut(stitches(line, { long: 0.32, gap: 0.24, r: 0.04, lift: 0.5 }), seam, 'satin'));
  return out;
}
const waves = (base: number, ...w: readonly (readonly [high: number, long: number, at: number])[]) => (x: number): number => base + w.reduce((s, [a, l, p]) => s + a * Math.sin(x / l + p), 0);

/** The floor in front, from the last hill to the edge of the table. */
function floor(dye: Dye, back = -7): G {
  const g = new THREE.PlaneGeometry(60, 16 - back, 30, 8);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + (16 + back) / 2;
    p.setXYZ(i, p.getX(i), groundAt(z) + Math.sin(p.getX(i) * 0.7 + z) * 0.05, z);
  }
  g.computeVertexNormals();
  return cut(g, dye[0], dye[1], { fine: 1.6, ...dye[2] });
}

const roundTree = (x: number, y: number, z: number, s: number, color: string): G[] => [
  cut(place(tube(0.05, 0.075, 0.5, 8), { x, y: y + 0.2 * s, z, s }), '#9a6b43', 'felt'),
  cut(bare([[0, 0.72, 0, 0.36], [-0.24, 0.55, 0.05, 0.24], [0.25, 0.56, 0.02, 0.25]].map(([dx, dy, dz, r]) => place(ball(r! * s, 2), { x: x + dx! * s, y: y + dy! * s, z: z + dz! * s }))), color, 'curls'),
];
const fir = (x: number, y: number, z: number, s: number, color: string, snow: string | null = null): G[] => {
  const tier = (i: number): number[] => [0.42 - i * 0.1, 0.52 - i * 0.05, 0.34 + i * 0.3];
  return [
    cut(place(tube(0.06, 0.08, 0.3, 8), { x, y: y + 0.08 * s, z, s }), '#8a5a3a', 'felt'),
    ...many(3, (i) => { const [r, h, at] = tier(i); return cut(place(cone(r!, h!, 12), { x, y: y + at! * s, z, s }), color, 'felt'); }),
    ...(snow ? many(3, (i) => { const [r, h, at] = tier(i); return cut(place(cone(r! * 0.72, h! * 0.72, 12), { x, y: y + (at! + 0.095) * s, z: z + 0.045 * s, s }), snow, 'curls'); }) : []),
  ];
};

/** Clouds sail over the whole sky and come back on the other side. */
function clouds(set: Set3, list: readonly (readonly [x: number, y: number, z: number, s: number])[], color: string, speed = 0.12): void {
  for (const [x, y, z, s] of list) set.add([cloud(0, 0, 0, s, color)], (o, t) => void (o.position.x = ((((x + t * speed * (1 + s * 0.05) + 17) % 34) + 34) % 34) - 17), [x, y, z]);
}

/** Copies of one small thing that fall, rise or twinkle. */
function swarm(set: Set3, g: G, n: number, f: (i: number, t: number, m: THREE.Object3D) => void): void {
  const mesh = new THREE.InstancedMesh(g, cloth(), n);
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  const tick = (t: number): void => {
    for (let i = 0; i < n; i++) {
      f(i, t, o);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  tick(0);
  set.scene.add(mesh);
  set.ticks.push(tick);
}
const rnd = (i: number, k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- the five theatres

const BUILD: Record<WorldId, (set: Set3) => void> = {
  louka(set) {
    const back = waves(1.0, [0.7, 4.2, 0.4], [0.25, 1.7, 2]);
    const mid = waves(-0.1, [0.6, 3.3, 2.2], [0.2, 1.4, 1]);
    const near = waves(-1.35, [0.35, 2.9, 4.1], [0.12, 1.1, 0]);
    set.still.push(
      hill(back, -15, ['#b9dfa6', 'felt'], '#e6f5d5'),
      hill(mid, -11, ['#a3d07c', 'cord', { fine: 2.4 }], '#e6f5cf'),
      hill(near, -7, ['#86bd58', 'felt'], '#dff0b8'),
      floor(['#7cb44c', 'felt']),
      ...[-9.5, -6.8, -2.6, 0.7, 5.6, 9.2, 12].map((x, i) => roundTree(x, mid(x) - 0.1, -11.3, 1.5 + (i % 3) * 0.4, ['#6fae4a', '#89b93f', '#5f9f52'][i % 3]!)),
      ...[-12, -4.4, 3.1, 8].map((x, i) => roundTree(x, back(x) - 0.1, -15.3, 1.9 + (i % 2) * 0.5, '#8cc070')),
      // a fence
      many(19, (i) => { const x = -9 + i; return cut(place(rbox(0.16, 0.85, 0.08, 0.05, 1), { x, y: near(x) + 0.12, z: -7.05, rz: Math.sin(i * 3) * 0.06 }), '#fbf3e2', 'wood'); }),
      cut(bare([0.0, 0.32].map((dy) => worm(many(20, (i): P3 => [-9.5 + i, near(-9.5 + i) + dy, -6.98]), [0.05], 60, 6))), '#fbf3e2', 'wood'),
      ...many(34, (i) => { const [x, z] = [(rnd(i, 1) - 0.5) * 19, -5 + rnd(i, 2) * 9.5]; return place2(bloom(0, 0, ['#ff8a80', '#ffffff', '#ffd23f', '#b98be8', '#ff9fc4'][i % 5]!, 0.3, 0.12), x, groundAt(z), z); }),
      ...many(26, (i) => { const [x, z] = [(rnd(i, 5) - 0.5) * 19, -5 + rnd(i, 6) * 9]; return place(tuft(0, 0, '#5f9a3c', 2.2), { x, y: groundAt(z), z }); }),
    );
    clouds(set, [[-11, 4.6, -17, 4.6], [-2.5, 5.4, -18, 3.4], [6, 4.3, -17, 5.2], [13, 5.6, -18, 3.8], [1, 3.2, -19, 2.8]], '#ffffff');
    // two butterflies
    for (const [i, color] of ['#ff9d5c', '#7fa8ff'].entries()) {
      const wing = (s: 1 | -1): THREE.Object3D => set.add([cut(place(patch(circle(0.2, 14), 0.03, 0.01), { x: s * 0.18, rx: -Math.PI / 2 }), color, 'felt')], (o, t) => {
        const a = t * (0.23 + i * 0.06) + i * 3;
        o.position.set(Math.sin(a) * 6.5, -0.4 + Math.sin(a * 2.7) * 0.8, 0.5 + Math.cos(a) * 2);
        o.rotation.set(0.5, 0, s * (0.25 + 0.85 * Math.abs(Math.sin(t * 9))));
      });
      wing(1);
      wing(-1);
    }
  },

  les(set) {
    const back = waves(0.6, [0.5, 4.8, 1], [0.2, 1.9, 0]);
    const near = waves(-1.25, [0.3, 3.3, 2.4], [0.1, 1.2, 0]);
    const trunk = (x: number, z: number, r: number, color: string): G[] => [
      cut(worm([[x, groundAt(z) - 0.4, z], [x + 0.08, -0.6, z], [x - 0.12, 2.4, z], [x + 0.05, 8, z]], [r * 1.55, r, r * 0.92, r * 0.9], 14, 12), color, 'cord', { fine: 1.6, turn: Math.PI / 2 }),
      ...many(3, (i) => cut(rod([x + (i - 1) * r, groundAt(z) + 0.25, z + r * 0.4], [x + (i - 1) * r * 2.6, groundAt(z + 0.6) - 0.05, z + 0.6], r * 0.42, r * 0.2, 7), color, 'cord')),
    ];
    set.still.push(
      hill(back, -16, ['#b9c98a', 'felt'], '#eef0c0'),
      ...many(13, (i) => fir(-13 + i * 2.15 + rnd(i, 1), back(-13 + i * 2.15) - 0.2, -15.5, 2.6 + rnd(i, 2) * 1.3, ['#8fae74', '#7fa46c', '#9ab87a'][i % 3]!)),
      hill(near, -8, ['#8c9c4e', 'felt'], '#e3dc9a'),
      ...many(9, (i) => fir(-10.4 + i * 2.6 + rnd(i, 3) * 0.8, near(-10.4 + i * 2.6) - 0.15, -8.5, 2 + rnd(i, 4) * 0.9, ['#5f8a4a', '#6d9650', '#547d48'][i % 3]!)),
      floor(['#9a8c45', 'felt'], -8),
      trunk(-7.6, -3.2, 0.62, '#9a6a44'),
      trunk(7.9, -3.6, 0.68, '#8f6140'),
      trunk(-3.4, -6.2, 0.36, '#a97a52'),
      trunk(4.4, -6.4, 0.4, '#a0714b'),
      // leaves hanging from above
      hang(waves(3.7, [0.35, 1.6, 0], [0.22, 0.7, 1]), -5.4, ['#7c9f45', 'felt'], '#dfe8a4'),
      hang(waves(4.35, [0.3, 1.3, 2], [0.2, 0.6, 0]), -2.6, ['#66893c', 'felt'], '#cfdc8c'),
      ...many(22, (i) => { const [x, z] = [(rnd(i, 5) - 0.5) * 18, -5 + rnd(i, 6) * 9]; return place(tuft(0, 0, '#6f9440', 2.6), { x, y: groundAt(z), z }); }),
      ...many(9, (i) => { const [x, z] = [(rnd(i, 7) - 0.5) * 17, -4 + rnd(i, 8) * 7]; const y = groundAt(z); return [cut(place(tube(0.07, 0.09, 0.3, 9), { x, y: y + 0.12, z }), '#fff3dc', 'felt'), cut(place(ball(0.22, 2), { x, y: y + 0.27, z, sy: 0.62 }), i % 2 ? '#d8493c' : '#d99a3c', 'felt')]; }),
      ...many(8, (i) => { const [x, z] = [(rnd(i, 9) - 0.5) * 18, -4 + rnd(i, 10) * 7]; return place(stone(0, 0, 0.25, '#9a9584', i), { x, y: groundAt(z), z }); }),
    );
    // sun between the trees
    const beam = new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0.17, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (const [i, x] of [-5.6, -1.6, 2.4, 6.6].entries()) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1 + (i % 2) * 0.7, 16), beam);
      m.position.set(x, 1.2, -4.8 + i * 0.3);
      m.rotation.z = -0.42;
      set.scene.add(m);
      set.ticks.push((t) => void (m.scale.x = 1 + Math.sin(t * 0.4 + i * 2) * 0.25));
    }
    // leaves on their way down
    swarm(set, sew([cut(patch(circle(0.13, 8), 0.02, 0.01), '#e0a23c', 'felt')]), 16, (i, t, o) => {
      const k = (rnd(i, 1) + t * (0.035 + rnd(i, 2) * 0.03)) % 1;
      o.position.set((rnd(i, 3) - 0.5) * 17 + Math.sin(t * 0.8 + i) * 0.6, 4.6 - k * 8, -4 + rnd(i, 4) * 6);
      o.rotation.set(t * (0.6 + rnd(i, 5)), t * 0.7 + i, i);
    });
  },

  zima(set) {
    const back = waves(1.1, [0.8, 4.4, 1.6], [0.25, 1.8, 0]);
    const mid = waves(-0.2, [0.5, 3.5, 0.2], [0.18, 1.5, 0]);
    const near = waves(-1.45, [0.3, 3.1, 3], [0.1, 1.2, 0]);
    set.still.push(
      hill(back, -16, ['#d5e2f3', 'felt'], '#ffffff'),
      ...many(11, (i) => fir(-13 + i * 2.6 + rnd(i, 1), back(-13 + i * 2.6) - 0.2, -15.6, 2.3 + rnd(i, 2), '#7ea6b4', '#f4f9ff')),
      hill(mid, -11, ['#e6eff9', 'felt'], '#a9c6e2'),
      ...many(8, (i) => fir(-11.2 + i * 3.1 + rnd(i, 3), mid(-11.2 + i * 3.1) - 0.2, -10.6, 2.2 + rnd(i, 4) * 0.9, '#4f8288', '#ffffff')),
      hill(near, -7, ['#f3f8fd', 'felt'], '#a9c6e2'),
      floor(['#e4eef9', 'felt', { fine: 1 }]),
      // a village far away
      ...[-7.2, -5.7, 6.3].map((x, i) => {
        const y = mid(x) + 0.15;
        return [
          cut(place(rbox(1.05, 0.8, 0.8, 0.05, 1), { x, y: y + 0.3, z: -10.4 }), ['#b5614e', '#c98a5a', '#9a5a6a'][i]!, 'felt'),
          cut(place(cone(0.98, 0.72, 4), { x, y: y + 1.02, z: -10.4, ry: Math.PI / 4 }), '#ffffff', 'curls'),
          cut(place(rbox(0.26, 0.3, 0.05, 0.02, 1), { x: x - 0.22, y: y + 0.34, z: -9.98 }), '#ffd98a', 'matt', { glow: 1.1 }),
          cut(place(rbox(0.26, 0.3, 0.05, 0.02, 1), { x: x + 0.22, y: y + 0.34, z: -9.98 }), '#ffd98a', 'matt', { glow: 1.1 }),
        ];
      }).flat(),
      ...many(14, (i) => { const [x, z] = [(rnd(i, 5) - 0.5) * 18, -5 + rnd(i, 6) * 9]; return cut(place(ball(0.5 + rnd(i, 7) * 0.5, 2), { x, y: groundAt(z) - 0.12, z, sy: 0.35 }), '#ffffff', 'curls'); }),
    );
    clouds(set, [[-9, 4.8, -18, 4.4], [3, 5.6, -19, 3.6], [11, 4.6, -18, 4.8]], '#f7eef6', 0.09);
    swarm(set, sew([cut(ball(0.07, 1), '#ffffff', 'matt', { glow: 0.25 })]), 90, (i, t, o) => {
      const k = (rnd(i, 1) + t * (0.03 + rnd(i, 2) * 0.025)) % 1;
      o.position.set((rnd(i, 3) - 0.5) * 20 + Math.sin(t * 0.6 + i) * 0.5, 5.6 - k * 9.5, -8 + rnd(i, 4) * 13);
      o.scale.setScalar(0.7 + rnd(i, 5) * 0.9);
    });
  },

  more(set) {
    // rows of waves on sticks, every other one goes the other way
    const row = (z: number, y: number, dye: Dye, seam: string, i: number): void => {
      const top = (x: number): number => y + 0.34 * Math.abs(Math.sin(x * 0.95)) ** 0.75;
      set.add(hill(top, 0, dye, seam, { from: -27, to: 27, foot: y - 5, step: 0.22 }), (o, t) => void o.position.set(Math.sin(t * 0.42 + i * 1.3) * 0.75 * (i % 2 ? -1 : 1), Math.sin(t * 0.8 + i * 1.9) * 0.09, z), [0, 0, z]);
    };
    row(-15, 0.05, ['#8fb7cf', 'canvas', { fine: 2.4 }], '#f4f0dc', 0);
    row(-12, -0.35, ['#6f9fc0', 'denim', { ink: '#bcd4e6', fine: 2.4 }], '#f4f0dc', 1);
    row(-8.6, -0.85, ['#5588b2', 'denim', { ink: '#a8c6de', fine: 2.4 }], '#ffd98f', 2);
    row(-4.6, -1.55, ['#457aa6', 'cord', { fine: 2 }], '#ffd98f', 3);
    row(-0.6, -2.5, ['#3b6b9a', 'denim', { ink: '#8fb2d2', fine: 2.4 }], '#ffd98f', 4);
    row(3.4, -3.55, ['#315d8b', 'denim', { ink: '#8fb2d2', fine: 2.4 }], '#ffd98f', 5);
    // the sun goes down
    set.still.push(cut(place(patch(circle(2.6, 48), 0.1, 0.05), { x: -3.4, y: 1.9, z: -17 }), '#ff9f5c', 'felt', { glow: 0.35 }));
    set.still.push(
      // an island with a palm
      cut(place(ball(2.2, 3), { x: 7.6, y: -1.0, z: -13.5, sy: 0.55 }), '#f0d79a', 'felt'),
      cut(worm([[7.4, 0, -13.2], [7.7, 1.2, -13.2], [8.3, 2.2, -13.2]], [0.14, 0.1], 12, 8), '#a9713f', 'cord'),
      cut(bare(many(6, (i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return worm([[8.3, 2.2, -13.2], [8.3 + Math.cos(a) * 0.6, 2.5, -13.2 + Math.sin(a) * 0.5], [8.3 + Math.cos(a) * 1.15, 2.1, -13.2 + Math.sin(a) * 0.9]], [0.16, 0.13, 0.03], 9, 6); })), '#4f9a52', 'felt'),
    );
    clouds(set, [[-10, 4.6, -18, 4.8], [-1, 5.7, -19, 3.4], [7, 4.4, -18, 5], [14, 5.5, -19, 4]], '#fff4e2', 0.1);
    // seagulls
    for (const i of [0, 1, 2]) {
      const wing = (s: 1 | -1): THREE.Object3D => set.add([cut(worm([[0, 0, 0], [s * 0.42, 0.16, 0], [s * 0.9, 0.02, 0]], [0.075, 0.06, 0.02], 10, 6), '#ffffff', 'felt')], (o, t) => {
        const a = t * (0.16 + i * 0.03) + i * 2.2;
        o.position.set(Math.sin(a) * 8, 3 + i * 0.6 + Math.sin(a * 3) * 0.4, -9 + Math.cos(a) * 3);
        o.rotation.z = s * Math.sin(t * 4 + i) * 0.4;
      });
      wing(1);
      wing(-1);
    }
  },

  noc(set) {
    const back = waves(0.4, [0.7, 4.6, 0.8], [0.25, 1.8, 0]);
    const near = waves(-1.3, [0.35, 3.2, 1.6], [0.12, 1.3, 0]);
    set.still.push(
      hill(back, -15, ['#4a3d8a', 'velvet'], '#a08fe0'),
      ...many(9, (i) => roundTree(-12.6 + i * 3 + rnd(i, 1), back(-12.6 + i * 3) - 0.15, -15.3, 1.8 + rnd(i, 2) * 0.8, '#403479')),
      hill(near, -8, ['#392e74', 'velvet'], '#f0cf7e'),
      floor(['#33296a', 'velvet'], -8),
      ...[-8.4, -6.2, -4.6, 5.1, 7.4, 9.3].map((x, i) => {
        const y = near(x) + 0.05;
        const [w, h] = [1 + (i % 2) * 0.3, 0.95 + (i % 3) * 0.35];
        return [
          cut(place(rbox(w, h, 0.8, 0.06, 1), { x, y: y + h / 2 - 0.15, z: -8.2 }), ['#5a4a9e', '#6a4c94', '#4c5298'][i % 3]!, 'felt'),
          cut(place(cone(w * 0.82, 0.8, 4), { x, y: y + h + 0.22, z: -8.2, ry: Math.PI / 4 }), ['#8a3f6c', '#3f5a94', '#7a4a8e'][i % 3]!, 'cord'),
          ...many(1 + (i % 3), (k) => cut(place(rbox(0.2, 0.26, 0.05, 0.03, 1), { x: x - w * 0.22 + (k % 2) * w * 0.44, y: y + 0.22 + Math.floor(k / 2) * 0.45, z: -7.78 }), '#ffd675', 'matt', { glow: 1.5 })),
        ];
      }).flat(),
      ...many(20, (i) => { const [x, z] = [(rnd(i, 5) - 0.5) * 18, -5 + rnd(i, 6) * 9]; return place(tuft(0, 0, '#54469c', 2.4), { x, y: groundAt(z), z }); }),
    );
    clouds(set, [[-9, 4.4, -17, 4.2], [2, 5.6, -18, 3.4], [10, 4.2, -17, 4.8]], '#5b4b9c', 0.08);
    swarm(set, sew([cut(patch(circle(0.09, 7), 0.02, 0.01), '#fff0c0', 'matt', { glow: 2.6 })]), 110, (i, t, o) => {
      o.position.set((rnd(i, 1) - 0.5) * 44, 1.2 + rnd(i, 2) * 10.5, -22);
      const k = 0.65 + 0.55 * Math.sin(t * (0.7 + rnd(i, 3) * 1.6) + i * 2.1);
      o.scale.setScalar(Math.max(0.2, k) * (0.8 + rnd(i, 4) * 1.5));
    });
    // fireflies over the meadow
    swarm(set, sew([cut(ball(0.055, 1), '#e8ff8a', 'matt', { glow: 2.4 })]), 14, (i, t, o) => {
      const a = t * (0.2 + rnd(i, 1) * 0.2) + i * 2;
      o.position.set((rnd(i, 2) - 0.5) * 15 + Math.sin(a) * 1.4, -1.9 + rnd(i, 3) * 1.6 + Math.sin(a * 1.7) * 0.3, -4 + rnd(i, 4) * 7 + Math.cos(a));
      o.scale.setScalar(0.35 + 0.9 * Math.max(0, Math.sin(t * 1.3 + i * 1.7)));
    });
  },
};

/** The same sheet of felt hanging from above. */
function hang(f: (x: number) => number, z: number, dye: Dye, seam: string): G[] {
  return hill((x) => -f(-x), 0, dye, seam, { foot: -12, step: 0.3 }).map((g) => place(g, { rz: Math.PI, z }));
}
const place2 = (list: G[], x: number, y: number, z: number): G[] => list.map((g) => place(g, { x, y, z }));
