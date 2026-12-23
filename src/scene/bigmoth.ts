/** The five big moths. Two cells wide, they hover over the cloth, blink, sulk and in the end lose their balance. */
import * as THREE from 'three';
import type { BossId } from '../game/bosses';
import { ball, cone, place, ring, tube } from '../kit/game/three/paint';
import { dyed, egg, eye, smile, stud, type Dye } from './animal';
import { cloth, cut, sew, type G } from './fabric';
import { bare, circle, moulded, oblong, pair, patch, pill, rod, rounded, starry, worm } from './forms';
import { UNDER, WING } from './obstacles';

interface Costume {
  body: Dye;
  belly: Dye;
  wing: Dye;
  under: Dye;
  feeler: string;
  iris: string;
  /** heavy lids of somebody who is not amused */
  lid: Dye;
  extra: () => { body?: G[]; head?: G[]; wing?: (s: 1 | -1) => G[]; hands?: G[] };
  mouth: () => G[];
}
const teeth = (n = 2, w = 0.07, y = -0.16, z = 0.47): G => cut(bare(Array.from({ length: n }, (_, i) => place(moulded(oblong(w, w * 1.35, w * 0.25, 3), [[0, 0], [0, 0.03], [0.008, 0.045]]), { x: (i - (n - 1) / 2) * w * 1.08, y, z }))), '#fffdf2', 'plastic');
const snow: Dye = ['#ffffff', 'curls', { fine: 0.5 }];
const gold: Dye = ['#ffc93c', 'brass'];

const COSTUMES: Record<BossId, Costume> = {
  zvejk: {
    body: ['#9b7750', 'curls', { fine: 0.6 }],
    belly: ['#ead2a6', 'felt'],
    wing: ['#c49a68', 'canvas', { print: 'gingham', ink: '#e8cfa4', repeat: 0.42, fine: 0.6 }],
    under: ['#8a6440', 'felt'],
    feeler: '#6b4a2d',
    iris: '#5b3a1c',
    lid: ['#7f5f3e', 'felt'],
    extra: () => ({
      // a napkin, ready to eat
      body: [dyed(place(patch(rounded([[0, -0.42], [0.36, 0.05], [0.2, 0.14], [-0.2, 0.14], [-0.36, 0.05]], 0.05, 4), 0.05, 0.03), { y: -0.2, z: 0.4, rx: -0.12 }), ['#d8433a', 'canvas', { print: 'gingham', ink: '#fff3e2', repeat: 0.2, fine: 0.5 }])],
      hands: [
        cut(place(rod([0, -0.2, 0], [0, 0.22, 0], 0.03, 0.024, 8), { x: 0.56, y: -0.27, z: 0.42, rz: -0.25 }), '#e8edf3', 'metal'),
        cut(place(bare([-1, 0, 1].map((k) => rod([k * 0.045, 0.2, 0], [k * 0.05, 0.4, 0], 0.014, 0.01, 6)).concat(place(pill(0.022, 0.14, 8), { rz: Math.PI / 2, y: 0.2 }))), { x: 0.56, y: -0.27, z: 0.42, rz: -0.25 }), '#e8edf3', 'metal'),
        cut(place(rod([0, -0.2, 0], [0, 0.12, 0], 0.03, 0.026, 8), { x: -0.56, y: -0.27, z: 0.42, rz: 0.25 }), '#8c4a2a', 'varnish'),
        cut(place(patch(rounded([[-0.05, 0], [0.05, 0], [0.05, 0.3], [-0.02, 0.33]], 0.03, 3), 0.03, 0.005), { x: -0.59, y: -0.16, z: 0.41, rz: 0.25 }), '#e8edf3', 'metal'),
      ],
    }),
    mouth: () => [cut(place(egg(0.15, 0.1, 0.04), { y: -0.13, z: 0.44 }), '#5a1f28', 'velvet'), teeth(2, 0.075, -0.09, 0.465)],
  },
  molchomurka: {
    body: ['#f1e4cc', 'curls', { fine: 0.6 }],
    belly: ['#fff8ec', 'felt'],
    wing: ['#d8352f', 'velvet', { print: 'dots', ink: '#fff7ea', repeat: 0.46 }],
    under: ['#f0a58f', 'felt'],
    feeler: '#a83a2e',
    iris: '#3d7a3a',
    lid: ['#7fae5a', 'velvet'],
    extra: () => ({
      head: [
        // the hat of a toadstool, with a skirt of lace
        ...[
          dyed(moulded(circle(0.53, 34), [[0.03, 0], [0, 0.05], [0.02, 0.13], [0.11, 0.24], [0.25, 0.32], [0.55, 0.36, true]], 'both'), ['#d8352f', 'velvet']),
          ...[[-0.34, -0.2, 0.22, 0.07], [0.0, -0.36, 0.25, 0.085], [0.35, -0.17, 0.22, 0.065], [-0.13, -0.05, 0.345, 0.07], [0.17, -0.08, 0.335, 0.055]].map(([x, y, z, r]) => dyed(place(egg(r!, r!, r! * 0.6), { x: x!, y: y!, z: z! }), ['#fffaf0', 'felt'])),
        ].map((g) => place(g, { rx: -Math.PI / 2 + 0.36, y: 0.4, z: 0.08 })),
      ],
      body: [
        // pearls
        cut(bare(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.08 + (0.84 * i) / 12); return place(ball(0.05, 2), { x: Math.cos(a) * 0.36, y: -0.16 + Math.sin(a) * 0.2, z: 0.36 + Math.abs(Math.sin(a)) * 0.1 }); })), '#f3ecff', 'pearl'),
      ],
      // long lashes
      hands: pair((s) => cut(bare([0, 1, 2].map((k) => worm([[s * (0.27 + k * 0.015), 0.26 - k * 0.055, 0.42], [s * (0.36 + k * 0.02), 0.31 - k * 0.075, 0.45]], [0.014, 0.008], 4, 5))), '#2a1a20', 'matt')),
    }),
    mouth: () => [cut(place(egg(0.075, 0.05, 0.03), { y: -0.12, z: 0.46 }), '#c9283a', 'enamel'), cut(place(egg(0.05, 0.035, 0.03), { x: -0.03, y: -0.105, z: 0.47 }), '#e24a58', 'enamel'), cut(place(egg(0.05, 0.035, 0.03), { x: 0.03, y: -0.105, z: 0.47 }), '#e24a58', 'enamel')],
  },
  mrazimol: {
    body: ['#a9d3ec', 'curls', { fine: 0.6 }],
    belly: ['#f4fbff', 'curls', { fine: 0.6 }],
    wing: ['#dcecf6', 'knit', { print: 'nordic', ink: '#5d93bd', repeat: 0.95, fine: 0.5 }],
    under: ['#7fb2d6', 'felt'],
    feeler: '#4f86ad',
    iris: '#2b6ea6',
    lid: ['#7fb2d6', 'felt'],
    extra: () => ({
      head: [
        dyed(place(egg(0.45, 0.28, 0.42), { y: 0.3, z: 0 }), ['#c8424a', 'knit', { fine: 0.6 }]),
        dyed(place(ring(0.42, 0.085, 30, 9), { y: 0.25, rx: Math.PI / 2 }), ['#fbf3e6', 'knit', { fine: 0.45 }]),
        dyed(place(ball(0.13, 3), { y: 0.62 }), snow),
        // icicles under the nose
        cut(bare([-0.09, -0.03, 0.03, 0.09].map((x, i) => place(cone(0.028, 0.13 + (i % 2) * 0.06, 7), { x, y: -0.07 - (i % 2) * 0.03, z: 0.47, rx: Math.PI }))), '#cfeeff', 'glass', { glow: 0.15 }),
        dyed(place(egg(0.075, 0.06, 0.07), { y: 0.03, z: 0.47 }), ['#e8787a', 'felt']),
      ],
      body: [
        dyed(place(ring(0.36, 0.1, 30, 9), { y: -0.27, z: 0.08, rx: Math.PI / 2 - 0.15 }), ['#c8424a', 'knit', { fine: 0.5 }]),
        dyed(place(patch(rounded([[-0.1, -0.42], [0.1, -0.42], [0.09, 0], [-0.09, 0]], 0.02, 3), 0.06, 0.02), { x: 0.2, y: -0.3, z: 0.46, rz: 0.12 }), ['#c8424a', 'knit', { fine: 0.5 }]),
      ],
    }),
    mouth: () => [smile(0, -0.13, 0.49, 0.09, -0.035, 0.015, '#3d6f94')],
  },
  molo: {
    body: ['#4e6d96', 'curls', { fine: 0.6 }],
    belly: ['#f3f0e6', 'canvas', { print: 'stripes', ink: '#3b5c8a', repeat: 0.16, turn: Math.PI / 2, fine: 0.5 }],
    wing: ['#3c5c8c', 'denim', { ink: '#c3d6ea', fine: 0.7 }],
    under: ['#e9d3a2', 'canvas'],
    feeler: '#2e4468',
    iris: '#2a5a4a',
    lid: ['#39557d', 'felt'],
    extra: () => ({
      head: [
        // the hat of an admiral
        dyed(place(moulded(rounded([[-0.56, -0.04], [0.56, -0.04], [0.34, 0.2], [0.14, 0.34], [0, 0.37], [-0.14, 0.34], [-0.34, 0.2]], 0.09, 4), [[0.02, -0.1], [0, -0.05], [0, 0.07], [0.03, 0.12], [0.6, 0.15, true]], 'both'), { y: 0.4, z: 0.26, rx: -0.12 }), ['#26406b', 'velvet']),
        dyed(place(worm([[-0.55, -0.02, 0], [-0.33, 0.19, 0], [-0.13, 0.33, 0], [0.13, 0.33, 0], [0.33, 0.19, 0], [0.55, -0.02, 0]], [0.028], 34, 7), { y: 0.4, z: 0.375, rx: -0.12 }), gold),
        ...anchor(0, 0.54, 0.41),
        dyed(place(egg(0.09, 0.07, 0.07), { y: 0.0, z: 0.47 }), ['#d88a7c', 'felt']),
        ...pair((s) => dyed(worm([[s * 0.02, -0.055, 0.49], [s * 0.14, -0.06, 0.48], [s * 0.26, -0.1, 0.42], [s * 0.33, -0.02, 0.39]], [0.055, 0.06, 0.045, 0.012], 14, 9), ['#fdf6e8', 'fur', { fine: 0.6, turn: 1.5 }])),
      ],
      body: pair((s) => dyed(place(moulded(oblong(0.26, 0.15, 0.06, 4), [[0, 0], [0, 0.04], [0.02, 0.06], [0.5, 0.075, true]], 'both'), { x: s * 0.36, y: -0.16, z: 0.2, ry: s * 0.6, rz: -s * 0.35 }), gold)),
    }),
    mouth: () => [],
  },
  kosmol: {
    body: ['#5b3f98', 'curls', { fine: 0.6 }],
    belly: ['#d7c4f4', 'velvet'],
    wing: ['#4a2f8a', 'velvet', { print: 'stars', ink: '#ffdf82', repeat: 0.62 }],
    under: ['#c23f8e', 'sequins', { fine: 0.7 }],
    feeler: '#ffcf55',
    iris: '#b0286e',
    lid: ['#7d57c9', 'velvet'],
    extra: () => ({
      head: [
        dyed(place(tube(0.3, 0.27, 0.13, 28), { y: 0.44, z: 0.0 }), gold),
        ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 + Math.PI / 2; return dyed(place(cone(0.075, 0.2, 8), { x: Math.cos(a) * 0.27, z: Math.sin(a) * 0.27, y: 0.58, rx: Math.sin(a) * 0.2, rz: -Math.cos(a) * 0.2 }), gold); }),
        ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2 + Math.PI / 2; return cut(place(ball(0.04, 2), { x: Math.cos(a) * 0.29, z: Math.sin(a) * 0.29, y: 0.7 }), ['#ff5a6e', '#5ad0ff', '#7dff9a'][i % 3]!, 'enamel', { glow: 0.3 }); }),
        cut(place(ball(0.055, 2), { y: 0.45, z: 0.29 }), '#ff4d6a', 'crystal', { glow: 0.4 }),
      ],
      body: [
        dyed(place(ring(0.37, 0.1, 34, 9), { y: -0.28, z: 0.06, rx: Math.PI / 2 - 0.1 }), snow),
        ...stud(0.085, gold, { y: -0.32, z: 0.53 }),
        dyed(place(moulded(starry(5, 0.13, 0.06, 0.02, 3), [[0.01, 0], [0, 0.02], [0.01, 0.04], [0.4, 0.05, true]]), { y: -0.52, z: 0.47, rx: 0.1 }), gold),
      ],
    }),
    mouth: () => [cut(place(egg(0.12, 0.07, 0.035), { y: -0.14, z: 0.45 }), '#3a1040', 'velvet'), teeth(2, 0.05, -0.1, 0.475)],
  },
};

function anchor(x: number, y: number, z: number): G[] {
  return [dyed(bare([place(rod([0, -0.09, 0], [0, 0.07, 0], 0.016, 0.016, 8), { x, y, z }), place(ring(0.028, 0.012, 14, 6), { x, y: y + 0.09, z }), place(rod([-0.05, 0.03, 0], [0.05, 0.03, 0], 0.013, 0.013, 7), { x, y, z }), worm([[x - 0.09, y - 0.03, z], [x - 0.06, y - 0.085, z], [x, y - 0.1, z], [x + 0.06, y - 0.085, z], [x + 0.09, y - 0.03, z]], [0.015], 14, 6)]), gold)];
}

const mat = (): THREE.Material => cloth();

export class BigMoth {
  readonly group = new THREE.Group();
  private readonly inner = new THREE.Group();
  private readonly body: THREE.Group;
  private readonly wings: THREE.Group[] = [];
  private readonly eyes: THREE.Mesh;
  private readonly lids: THREE.Mesh;
  private t = 0;
  private hurtFor = 0;
  private side = 1;
  private blink = 2;
  /** 0 … 1: how soon it is his turn; he frowns and shakes */
  anger = 0;
  /** 0 … 1 while he acts */
  act = 0;
  /** seconds since he was beaten, −1 as long as he holds on */
  beaten = -1;

  constructor(readonly id: BossId) {
    const c = COSTUMES[id];
    const x = c.extra();
    const mesh = (parts: G[]): THREE.Mesh => {
      const m = new THREE.Mesh(sew(parts), mat());
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    for (const s of [1, -1] as const) {
      const w = new THREE.Group();
      const m = mesh([
        dyed(place(patch(UNDER, 0.05, 0.03), { sx: 1.28, sy: 1.2, y: -0.02, z: 0 }), c.under),
        dyed(place(patch(WING, 0.07, 0.05), { sx: 1.4, sy: 1.45, y: -0.02, z: 0.05 }), c.wing),
        ...(x.wing?.(s) ?? []),
      ]);
      m.scale.x = s;
      w.position.set(s * 0.14, 0, 0.12);
      w.add(m);
      this.wings.push(w);
    }
    // a wing that is only turned over has its faces inside out
    const left = this.wings[1]!.children[0] as THREE.Mesh;
    left.geometry = place(left.geometry, { sx: -1 });
    left.scale.x = 1;
    this.body = new THREE.Group();
    const main = mesh([
      dyed(place(egg(0.38, 0.48, 0.34), { y: -0.36, z: 0.12 }), c.body),
      dyed(place(egg(0.27, 0.35, 0.16), { y: -0.38, z: 0.33 }), c.belly),
      dyed(place(egg(0.47, 0.41, 0.4), { y: 0.12, z: 0.1 }), c.body),
      ...pair((s) => dyed(place(egg(0.09, 0.075, 0.09), { x: s * 0.47, y: -0.28, z: 0.36 }), c.belly)),
      ...pair((s) => dyed(place(egg(0.12, 0.08, 0.1), { x: s * 0.17, y: -0.82, z: 0.2 }), c.belly)),
      ...pair((s) => cut(worm([[s * 0.16, 0.42, 0.1], [s * 0.3, 0.68, 0.14], [s * 0.52, 0.76, 0.16]], [0.024, 0.034], 14, 7), c.feeler, 'satin')),
      ...pair((s) => cut(bare([0.35, 0.5, 0.65, 0.8, 0.95].flatMap((k) => [1, -1].map((d) => { const [px, py] = [0.16 + k * 0.34, 0.42 + Math.sin(k * 1.6) * 0.34]; return rod([s * px, py, 0.14], [s * (px + d * 0.02), py + d * 0.085, 0.13], 0.01, 0.014, 5); }))), c.feeler, 'felt')),
      ...pair((s) => cut(place(egg(0.075, 0.05, 0.03), { x: s * 0.3, y: -0.05, z: 0.39, ry: s * 0.6 }), '#ef8f8c', 'felt')),
      ...c.mouth(),
      ...(x.body ?? []),
      ...(x.head ?? []),
      ...(x.hands ?? []),
    ]);
    this.eyes = mesh([...eye(-0.17, 0.15, 0.42, 0.1, { white: 1.5, look: [0.3, -0.15], color: c.iris }), ...eye(0.17, 0.15, 0.42, 0.1, { white: 1.5, look: [-0.3, -0.15], color: c.iris })]);
    this.eyes.geometry.translate(0, -0.15, 0);
    this.eyes.position.y = 0.15;
    this.lids = mesh(pair((s) => dyed(place(egg(0.165, 0.09, 0.11), { x: s * 0.17, y: 0, z: 0.44, rz: s * 0.32 }), c.lid)));
    this.lids.position.y = 0.3;
    this.body.add(main, this.eyes, this.lids);
    this.inner.add(...this.wings, this.body);
    this.inner.scale.setScalar(0.94);
    this.group.add(this.inner);
  }

  hurt(): void {
    this.hurtFor = 0.45;
    this.side = -this.side;
  }

  update(dt: number): void {
    this.t += dt;
    const { t } = this;
    this.hurtFor = Math.max(0, this.hurtFor - dt);
    const ouch = this.hurtFor / 0.45;
    const beat = 3.2 + this.anger * 5 + this.act * 9 + ouch * 10;
    const flap = Math.sin(t * beat * 2);
    this.wings.forEach((w, i) => {
      const s = i ? -1 : 1;
      w.rotation.y = s * (0.22 + flap * 0.36);
      w.rotation.z = s * (0.05 + 0.05 * Math.sin(t * 2.1));
    });
    this.inner.position.set(Math.sin(t * 1.3) * 0.03 + (this.anger > 0.9 ? Math.sin(t * 41) * 0.012 : 0), Math.sin(t * 2) * 0.05 + this.act * 0.15, 0.08 + 0.04 * Math.sin(t * 2.4) + this.act * 0.4);
    this.inner.rotation.z = Math.sin(t * 1.1) * 0.04 + ouch * this.side * 0.22;
    const squash = Math.sin(ouch * Math.PI) * 0.16;
    this.body.scale.set(1 + squash, 1 - squash, 1);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.8 + Math.random() * 3;
    this.eyes.scale.y = ouch > 0.1 ? 0.25 : this.blink < 0 ? 0.15 : 1;
    this.lids.position.y = 0.335 - this.anger * 0.055 - ouch * 0.04;
    if (this.beaten >= 0) {
      this.beaten += dt;
      const k = this.beaten;
      this.inner.rotation.z = Math.sin(k * 9) * 0.5 * Math.min(1, k * 2);
      this.inner.position.y += Math.max(0, k - 0.7) ** 2 * 5.5;
      this.inner.position.x += Math.max(0, k - 0.7) * 1.6;
      this.inner.position.z += k * 0.8;
    }
  }

  dispose(): void {
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.group.removeFromParent();
  }
}
