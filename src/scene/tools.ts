/** What lies in grandma's sewing box and on her table. Everything stands or lies on y = 0 unless it says otherwise. */
import * as THREE from 'three';
import { ball, box, cone, disc, place, rbox, ring, slab, tube, type Place } from '../kit/game/three/paint';
import { dyed, egg, type Dye } from './animal';
import { button, COLOR } from './buttons';
import { cloth, cut, sew, type G } from './fabric';
import { bare, circle, flat, moulded, pair, patch, pill, rod, rounded, starry, stitches, worm, type P2, type P3 } from './forms';

const TAU = Math.PI * 2;
const all = (list: (G | G[])[], at: Place): G[] => list.flat().map((g) => place(g, at));
const many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

/** Wooden reel with thread on it, standing; `full` 0 … 1. */
export function spool(color: string, full = 1): G[] {
  const r = 0.13 + 0.13 * full;
  return [
    ...[0.05, 0.75].map((y) => cut(place(tube(0.3, 0.3, 0.09, 28), { y }), '#dfae73', 'wood', { fine: 0.4 })),
    ...[0.12, 0.68].map((y, i) => cut(place(tube(i ? 0.28 : 0.16, i ? 0.16 : 0.28, 0.07, 28), { y }), '#d09a5e', 'wood', { fine: 0.4 })),
    cut(place(tube(r, r, 0.5, 28), { y: 0.4 }), color, 'satin', { shade: () => 0.6 }),
    ...many(11, (i) => cut(place(ring(r, 0.027, 30, 6), { rx: Math.PI / 2 + (i % 2 ? 0.05 : -0.05), y: 0.18 + i * 0.044 }), color, 'satin', { fine: 0.6 })),
    cut(place(disc(0.075, 16), { rx: -Math.PI / 2, y: 0.797 }), '#5b3a22', 'matt'),
    cut(worm([[r, 0.5, 0.02], [r + 0.12, 0.3, 0.1], [r + 0.1, 0.06, 0.25], [r + 0.32, 0.02, 0.36], [r + 0.55, 0.02, 0.24]], [0.022], 22, 6), color, 'satin'),
  ];
}

/** Tailor's scissors, lying open a little; look at them from above (+z). */
export function scissors(open = 0.32): G[] {
  const blade: P2[] = [[-0.06, 0], [0.07, 0], [0.085, 0.5], [0.0, 1.08], [-0.03, 0.6]];
  const half = (s: 1 | -1): G[] =>
    all([
      cut(moulded(rounded(blade.map(([x, y]) => [x, y - 0.4] as const), 0.02, 2), [[0.01, 0], [0, 0.02], [0.02, 0.045], [0.6, 0.05, true]], 'both').translate(0, 0.4, 0), '#dde5ee', 'metal'),
      cut(worm([[0, 0.02, 0.03], [0.05, -0.2, 0.03], [0.13, -0.36, 0.03]], [0.055, 0.05], 8, 8), '#e2453c', 'enamel'),
      cut(place(ring(0.19, 0.055, 30, 10), { x: 0.2, y: -0.56, z: 0.03, sx: 0.86, sy: 1.18, rz: 0.25 }), '#e2453c', 'enamel'),
    ], { sx: s, rz: s * open, z: s > 0 ? 0.045 : 0 });
  return [...half(1), ...half(-1), cut(place(egg(0.05, 0.05, 0.03, 2), { z: 0.11 }), '#f0c766', 'brass')];
}

/** Rolled tape with its end lying around: ticks and a bigger one at every fifth. */
export function tapeMeasure(): G[] {
  const r = 0.36;
  const strip = (n: number, at: (t: number) => { x: number; y: number; a: number }, wide = 0.3): G[] => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const { x, y } = at(i / n);
      pos.push(x, y, -wide / 2, x, y, wide / 2);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2, i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const flatOne = g.toNonIndexed();
    flatOne.computeVertexNormals();
    return [cut(flatOne, '#ffd23f', 'canvas', { fine: 0.4 })];
  };
  const spiral = (t: number): { x: number; y: number; a: number } => { const a = t * TAU * 4; const q = 0.1 + (r - 0.1) * t; return { x: Math.cos(-a) * q, y: Math.sin(-a) * q + r, a }; };
  return [
    ...strip(150, spiral),
    cut(place(tube(r, r, 0.3, 40, true), { rx: Math.PI / 2, y: r }), '#ffd23f', 'canvas', { fine: 0.4 }),
    cut(place(box(1.3, 0.02, 0.3), { x: 0.65, y: 0.012 }), '#ffd23f', 'canvas', { fine: 0.4 }),
    ...many(12, (i) => cut(place(box(0.016, 0.012, i % 5 ? 0.1 : 0.2), { x: 0.12 + i * 0.1, y: 0.025, z: i % 5 ? 0.1 : 0.05 }), '#3a2430', 'matt')),
    cut(place(box(0.07, 0.035, 0.31), { x: 1.31, y: 0.014 }), '#cfd6de', 'metal'),
  ];
}

/** A tomato with pins. */
export function pincushion(): G[] {
  const lobes = 6;
  const g = ball(0.42, 4);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const k = 1 - 0.09 * Math.abs(Math.cos((a * lobes) / 2)) ** 7;
    p.setXYZ(i, x * k, (y * 0.72) * (1 - 0.18 * Math.exp(-(x * x + z * z) * 26)) + 0.29, z * k);
  }
  g.computeVertexNormals();
  return [
    cut(g, '#d8372f', 'velvet'),
    ...many(5, (i) => cut(place(place(patch(rounded([[0, -0.05], [0.24, 0], [0, 0.05]], 0.03, 3), 0.03, 0.01), { rx: -Math.PI / 2, y: 0.555, rz: 0 }), { ry: (i / 5) * TAU }), '#4c9a45', 'felt')),
    ...many(6, (i) => {
      const a = (i / 6) * TAU + 0.5;
      const d = [Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55] as const;
      const from: P3 = [d[0] * 0.45, 0.4 + 0.08, d[2] * 0.45];
      const to: P3 = [d[0] * 0.82, 0.86, d[2] * 0.82];
      return [cut(rod(from, to, 0.011, 0.011, 6), '#e7edf4', 'metal'), cut(place(ball(0.05, 2), { x: to[0], y: to[1], z: to[2] }), COLOR[i]!, 'pearl')];
    }).flat(),
  ];
}

/** Star that is sewn on; `on` false: only the place for it. Lies in the picture plane, faces +z. */
export function star(on = true, size = 0.5): G[] {
  const o = starry(5, size, size * 0.56, size * 0.17, 5);
  const seam = starry(5, size * 0.78, size * 0.42, size * 0.13, 4).map(([x, y]): P3 => [x, y, 0.115]);
  if (!on) return [cut(moulded(o, [[0, 0], [0, 0.02], [0.02, 0.03], [0.6, 0.03, true]]), '#cdb58d', 'felt', { shade: () => 0.9 }), cut(stitches(starry(5, size * 0.86, size * 0.46, size * 0.14, 4).map(([x, y]): P3 => [x, y, 0.034]), { closed: true, long: 0.07, gap: 0.055, r: 0.012 }), '#fff4dc', 'satin')];
  return [
    cut(moulded(o, [[0.01, 0], [0, 0.05], [0.02, 0.1], [0.05, 0.115], [0.72, 0.15, true], [0.4, 0.17, true]]), '#ffc62e', 'felt', { fine: 0.7 }),
    cut(stitches(seam, { closed: true, long: 0.07, gap: 0.05, r: 0.014, lift: 1.2 }), '#c5512a', 'satin', { fine: 0.5 }),
  ];
}

/** Hoop with stretched cloth, facing +z, inner radius r. */
export function hoop(r = 1): { ring: G[]; cloth: G } {
  return {
    ring: [
      cut(ring(r + 0.05, 0.055, 72, 10), '#d9a368', 'wood', { fine: 0.5 }),
      cut(place(ring(r + 0.15, 0.05, 72, 10), { z: 0.02 }), '#c98a4e', 'wood', { fine: 0.5 }),
      cut(place(rbox(0.12, 0.16, 0.14, 0.03, 1), { x: -0.09, y: r + 0.24, z: 0.02 }), '#f0c766', 'brass'),
      cut(place(rbox(0.12, 0.16, 0.14, 0.03, 1), { x: 0.09, y: r + 0.24, z: 0.02 }), '#f0c766', 'brass'),
      cut(rod([-0.24, r + 0.26, 0.02], [0.24, r + 0.26, 0.02], 0.03, 0.03, 8), '#e6bb55', 'brass'),
      cut(place(tube(0.07, 0.07, 0.08, 12), { x: 0.26, y: r + 0.26, z: 0.02, rz: Math.PI / 2 }), '#e6bb55', 'brass'),
    ],
    cloth: cut(place(flat(circle(r + 0.03, 64)), { z: -0.01 }), '#f8f1e0', 'canvas', { fine: 0.5 }),
  };
}

export function thimble(): G {
  const dots: G[] = [];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++) {
      const a = ((i + (j % 2) / 2) / 12) * TAU;
      const [ra, h] = [0.2 + j * 0.013, 0.34 - j * 0.085];
      dots.push(place(disc(0.021, 7), { x: Math.sin(a) * (ra + 0.006), z: Math.cos(a) * (ra + 0.006), y: h, ry: a }));
    }
  return sew([
    cut(moulded(circle(0.26, 26), [[0.0, 0], [0.02, 0.05], [0.028, 0.08], [0.045, 0.3], [0.075, 0.42], [0.13, 0.47], [0.5, 0.485, true]]).rotateX(-Math.PI / 2), '#dfe6ee', 'metal'),
    cut(place(ring(0.25, 0.022, 26, 7), { rx: Math.PI / 2, y: 0.02 }), '#f0c766', 'brass'),
    cut(bare(dots), '#7f8b9b', 'metal'),
  ]).translate(0, -0.22, 0);
}

/** Tea with a saucer and a biscuit. */
export function tea(): G[] {
  const cup = new THREE.LatheGeometry([[0.0, 0.07], [0.2, 0.07], [0.33, 0.2], [0.38, 0.42], [0.4, 0.5], [0.375, 0.5], [0.35, 0.42], [0.3, 0.22], [0.0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  const plate = new THREE.LatheGeometry([[0, 0.02], [0.3, 0.02], [0.6, 0.09], [0.62, 0.075], [0.32, 0.0], [0, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40);
  return [
    cut(plate, '#fffaf0', 'enamel'),
    cut(place(ring(0.57, 0.014, 44, 6), { rx: Math.PI / 2, y: 0.09 }), '#3d7fc4', 'enamel'),
    cut(cup, '#fffaf0', 'enamel'),
    cut(place(ring(0.392, 0.013, 40, 6), { rx: Math.PI / 2, y: 0.43 }), '#3d7fc4', 'enamel'),
    ...many(8, (i) => cut(place(place(disc(0.05, 10), { z: 0.345, y: 0.28, rx: -0.28 }), { ry: (i / 8) * TAU }), i % 2 ? '#3d7fc4' : '#e2453c', 'enamel')),
    cut(place(disc(0.345, 32), { rx: -Math.PI / 2, y: 0.41 }), '#a8541c', 'glass'),
    cut(worm([[0.36, 0.42, 0], [0.54, 0.42, 0], [0.55, 0.25, 0], [0.3, 0.2, 0]], [0.042], 16, 8), '#fffaf0', 'enamel'),
    // half of a biscuit on the saucer
    cut(place(slab(rounded([[-0.17, -0.12], [0.17, -0.12], [0.17, 0.12], [-0.17, 0.12]], 0.03, 3) as [number, number][], 0.07, 0.02), { rx: -Math.PI / 2 + 0.25, x: -0.38, y: 0.13, z: 0.28, ry: 0.6 }), '#e0a85c', 'curls', { fine: 0.35 }),
  ];
}

/** Grandma's glasses, folded out on the table. */
export function glasses(): G[] {
  return [
    ...pair((s) => cut(place(ring(0.27, 0.032, 36, 8), { x: s * 0.33, y: 0.27 }), '#8a3f55', 'varnish')),
    cut(worm([[-0.075, 0.33, 0], [0, 0.38, 0.02], [0.075, 0.33, 0]], [0.03], 8, 7), '#8a3f55', 'varnish'),
    ...pair((s) => cut(worm([[s * 0.6, 0.33, 0], [s * 0.63, 0.32, -0.3], [s * 0.6, 0.3, -0.75], [s * 0.6, 0.06, -0.95]], [0.028, 0.026, 0.04], 18, 7), '#8a3f55', 'varnish')),
  ];
}

/** Buttons spilled out of the box, lying on the table. */
export function spilled(seed = 1, n = 9, reach = 0.8): G {
  const list: G[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const r = reach * Math.sqrt((i + 0.4) / n);
    list.push(place(place(button((i * 5 + seed) % 6), { s: 0.62, rz: i * 1.7 }), { rx: -Math.PI / 2, x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.005 }));
  }
  return bare2(list);
}
const bare2 = (list: G[]): G => {
  const out = new THREE.BufferGeometry();
  const names = Object.keys(list[0]!.attributes);
  for (const k of names) {
    const first = list[0]!.attributes[k] as THREE.BufferAttribute;
    const size = first.itemSize;
    const Type = first.array.constructor as new (n: number) => THREE.TypedArray;
    const arr = new Type(list.reduce((s, g) => s + g.attributes[k]!.count * size, 0));
    let at = 0;
    for (const g of list) {
      arr.set((g.attributes[k] as THREE.BufferAttribute).array as never, at);
      at += g.attributes[k]!.count * size;
    }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size, first.normalized));
  }
  return out;
};

const DOTS: Dye = ['#2f8f8a', 'varnish'];
/** Old sewing machine with a wheel; `work` turns it. Its needle is at x −0.98. */
export class Machine {
  readonly group = new THREE.Group();
  private readonly wheel: THREE.Mesh;
  private readonly bar: THREE.Mesh;
  private readonly reel: THREE.Mesh;
  private phase = 0;
  /** stitches in a second */
  speed = 0;

  constructor(color = DOTS[0]) {
    const mesh = (parts: G[]): THREE.Mesh => {
      const m = new THREE.Mesh(sew(parts), cloth());
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    const d: Dye = [color, 'varnish'];
    const gold = (g: G): G => cut(g, '#f0c766', 'brass');
    this.group.add(
      mesh([
        cut(place(rbox(3.2, 0.2, 1.1, 0.07, 2), { y: 0.1 }), '#c58d55', 'wood', { fine: 0.6 }),
        dyed(place(rbox(2.9, 0.16, 0.82, 0.06, 2), { y: 0.27 }), d),
        // arm: up on the right, over to the left and down to the needle
        dyed(worm([[0.98, 0.3, 0], [0.98, 0.95, 0], [0.86, 1.42, 0], [0.4, 1.56, 0], [-0.4, 1.54, 0], [-0.98, 1.5, 0]], [0.36, 0.3, 0.29, 0.24, 0.23, 0.3], 44, 18), d),
        dyed(place(rbox(0.52, 0.98, 0.5, 0.14, 3), { x: -0.98, y: 1.2 }), d),
        gold(place(tube(0.1, 0.1, 0.1, 16), { x: -0.98, y: 0.68 })),
        // a flower and a line of gold
        gold(worm([[-0.62, 1.5, 0.25], [-0.2, 1.58, 0.25], [0.3, 1.58, 0.26], [0.72, 1.46, 0.3], [0.94, 1.15, 0.31], [0.98, 0.7, 0.33]], [0.017], 30, 5)),
        ...many(5, (i) => { const a = (i / 5) * TAU + 0.3; return cut(place(egg(0.052, 0.052, 0.02, 2), { x: 0.05 + Math.cos(a) * 0.07, y: 1.44 + Math.sin(a) * 0.07, z: 0.235 }), '#ff8f8a', 'enamel'); }),
        cut(place(egg(0.035, 0.035, 0.025, 2), { x: 0.05, y: 1.44, z: 0.25 }), '#ffd23f', 'enamel'),
        // plate with the feed
        cut(place(rbox(0.52, 0.035, 0.56, 0.015, 1), { x: -0.98, y: 0.36 }), '#dbe3ec', 'metal'),
        // rod for the thread
        gold(rod([-0.1, 1.75, 0], [-0.1, 2.32, 0], 0.03, 0.03, 8)),
        cut(worm([[-0.24, 2.0, 0.1], [-0.55, 1.86, 0.26], [-0.8, 1.7, 0.3], [-0.98, 1.2, 0.29], [-0.98, 0.8, 0.1]], [0.014], 26, 5), '#e2453c', 'satin'),
      ]),
    );
    this.wheel = mesh([
      gold(place(ring(0.4, 0.065, 36, 10), { ry: Math.PI / 2 })),
      ...many(4, (i) => gold(rod([0, 0, 0], [0, Math.cos((i / 4) * TAU) * 0.4, Math.sin((i / 4) * TAU) * 0.4], 0.032, 0.026, 7))),
      dyed(place(tube(0.13, 0.13, 0.16, 18), { rz: Math.PI / 2 }), d),
      cut(rod([0.02, 0, 0.36], [0.26, 0, 0.36], 0.045, 0.05, 9), '#c58d55', 'wood'),
    ]);
    this.wheel.position.set(1.42, 1.24, 0);
    this.bar = mesh([cut(place(tube(0.045, 0.045, 0.5, 10), { y: 0.15 }), '#dbe3ec', 'metal'), cut(place(tube(0.006, 0.02, 0.34, 8), { y: -0.24, rx: Math.PI }), '#eef3f8', 'metal'), cut(place(rbox(0.2, 0.05, 0.26, 0.02, 1), { y: -0.05 }), '#dbe3ec', 'metal')]);
    this.bar.position.set(-0.98, 0.7, 0);
    this.reel = mesh(spool('#e2453c').map((g) => place(g, { s: 0.62 })));
    this.reel.position.set(-0.1, 1.74, 0);
    this.group.add(this.wheel, this.bar, this.reel);
  }

  update(dt: number): void {
    this.phase += dt * this.speed * TAU;
    this.wheel.rotation.x = this.phase;
    this.bar.position.y = 0.72 + Math.cos(this.phase) * 0.12;
    this.reel.rotation.y = this.phase * 0.3;
    this.group.position.y = this.speed > 0.5 ? Math.abs(Math.sin(this.phase)) * 0.012 : 0;
  }

  dispose(): void {
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.group.removeFromParent();
  }
}

/** Sewing box with a padded lid, open; spools and a bit of lace inside. */
export function workbox(): G[] {
  return [
    cut(place(rbox(1.5, 0.62, 1.0, 0.08, 2), { y: 0.31 }), '#c94a4f', 'canvas', { print: 'dots', ink: '#ffe9d6', repeat: 0.3, fine: 0.5 }),
    cut(place(rbox(1.36, 0.1, 0.86, 0.03, 1), { y: 0.6 }), '#7a2c35', 'felt'),
    cut(place(place(rbox(1.5, 0.16, 1.0, 0.07, 2), { y: 0.08, z: 0.5 }), { rx: -1.85, y: 0.6, z: -0.5 }), '#c94a4f', 'canvas', { print: 'dots', ink: '#ffe9d6', repeat: 0.3, fine: 0.5 }),
    cut(place(place(rbox(1.34, 0.05, 0.84, 0.024, 1), { y: -0.01, z: 0.5 }), { rx: -1.85, y: 0.6, z: -0.5 }), '#ffe9d6', 'satin'),
    ...pair((k) => cut(rod([k * 0.62, 0.6, 0.1], [k * 0.62, 1.12, -0.6], 0.016, 0.016, 6), '#f0c766', 'brass')),
    ...many(3, (i) => all(spool(['#3d9bea', '#ffc328', '#22a653'][i]!), { s: 0.5, x: -0.42 + i * 0.4, y: 0.62, z: 0.05 })).flat(),
    cut(worm([[-0.62, 0.64, 0.3], [-0.2, 0.7, 0.42], [0.2, 0.66, 0.34], [0.6, 0.7, 0.4]], [0.05], 18, 8), '#fff6e6', 'knit'),
    cut(place(rbox(0.22, 0.2, 0.06, 0.03, 1), { y: 0.5, z: 0.51 }), '#f0c766', 'brass'),
  ];
}

/** Knitting: a ball with two needles through it. */
export function knitting(color = '#5fa6a8'): G[] {
  return [
    cut(place(ball(0.42, 3), { y: 0.4 }), color, 'knit', { fine: 0.8 }),
    ...many(7, (i) => cut(place(place(ring(0.425, 0.026, 40, 5), { rx: i * 0.5, ry: i * 1.1 }), { y: 0.4 }), color, 'satin', { shade: () => 1.1 })),
    ...pair((s) => cut(rod([s * 0.55, 0.12, 0.4 * s], [-s * 0.5, 0.92, -0.35 * s], 0.032, 0.026, 8), '#e0b070', 'varnish')),
    ...pair((s) => cut(place(ball(0.075, 2), { x: -s * 0.51, y: 0.93, z: -0.36 * s }), '#e2453c', 'enamel')),
    cut(worm([[0.3, 0.12, 0.25], [0.6, 0.03, 0.45], [0.95, 0.03, 0.3], [1.2, 0.03, 0.5]], [0.03], 18, 6), color, 'satin'),
  ];
}
export { cone, pill };
