/** The eight who run in the wheel. Their body goes to +x, the head looks to +z and turns by itself. */
import * as THREE from 'three';
import type { PetId } from '../game/pets';
import { ball, cone, place, ring } from '../kit/game/three/paint';
import { dyed, egg, eye, flap, smile, stud, type Dye } from './animal';
import { cloth, cut, sew, type G } from './fabric';
import { bare, pair, patch, rounded, worm, type P3 } from './forms';
import { Rng } from '../game/rng';

interface Parts {
  body: G[];
  /** 0, 0, 0 is the neck */
  head: G[];
  /** closes when it blinks; in the space of the head */
  eyes: G[];
  /** hangs from the hip in 0, 0, 0 */
  leg: G[];
  tail: G[];
  neck: P3;
  /** hips: front and back, height, half of the width */
  hips: readonly [front: number, back: number, y: number, z: number];
  /** where the tail begins */
  rump: P3;
  /** how much the ears fly */
  size?: number;
}

/** Leg with a paw, down from the hip. */
const leg = (d: Dye, paw: Dye, r = 0.11, l = 0.34): G[] => [dyed(place(egg(r, l * 0.6, r, 2), { y: -l * 0.42 }), d), dyed(place(egg(r * 1.25, r * 0.72, r * 1.0, 2), { x: r * 0.35, y: -l * 0.93 }), paw)];
const eyes = (x: number, y: number, z: number, r = 0.075, look: readonly [number, number] = [0, 0], color?: string): G[] => [...eye(-x, y, z, r, { white: 1.5, look, color, ry: -0.25 }), ...eye(x, y, z, r, { white: 1.5, look, color, ry: 0.25 })];
const nose = (y: number, z: number, color = '#e2738a', r = 0.05): G => cut(place(egg(r, r * 0.75, r * 0.7, 2), { y, z }), color, 'velvet');
const whiskers = (y: number, z: number, color: string): G[] => pair((s) => bare([0.12, 0, -0.12].map((a) => worm([[s * 0.1, y, z], [s * 0.26, y + a * 0.4, z - 0.02], [s * 0.4, y + a, z - 0.08]], [0.007], 6, 4)))).map((g) => cut(g, color, 'matt'));
/** Around the neck, leaning like the neck does. */
const scarf = (r: number, x: number, y: number, d: Dye, thick = 0.055): G => dyed(place(place(ring(r, thick, 26, 8), { rx: Math.PI / 2 }), { x, y, rz: -0.75 }), d);
const cheeks = (x: number, y: number, z: number, r: number, color: string): G[] => pair((s) => cut(place(egg(r, r * 0.7, r * 0.3, 2), { x: s * x, y, z, ry: s * 0.5 }), color, 'felt'));

const BUILD: Record<PetId, () => Parts> = {
  myska() {
    const d: Dye = ['#9c9ba6', 'velvet'];
    const l: Dye = ['#f5b8bd', 'velvet'];
    return {
      body: [dyed(place(egg(0.44, 0.33, 0.33), {}), d), dyed(place(egg(0.3, 0.2, 0.22), { y: -0.16, x: 0.06 }), ['#e4e0e2', 'velvet']), scarf(0.25, 0.3, 0.19, ['#df453b', 'knit', { fine: 0.45 }]), dyed(place(patch(rounded([[-0.09, -0.26], [0.09, -0.26], [0.07, 0], [-0.07, 0]], 0.02, 3), 0.05, 0.01), { x: 0.36, y: 0.08, z: 0.24, ry: 0.4, rz: 0.12 }), ['#df453b', 'knit', { fine: 0.45 }])],
      head: [
        dyed(place(egg(0.31, 0.28, 0.29), { y: 0.2, z: 0.06 }), d),
        dyed(place(egg(0.17, 0.13, 0.17), { y: 0.11, z: 0.28 }), ['#c9c7ce', 'velvet']),
        nose(0.14, 0.45),
        smile(0, 0.05, 0.42, 0.055, 0.025),
        ...whiskers(0.1, 0.38, '#5a5664'),
        ...flap(0.38, 0.36, d, l, { x: 0.2, y: 0.36, z: 0, rz: -0.65, rx: -0.1 }),
        ...flap(0.38, 0.36, d, l, { x: -0.2, y: 0.36, z: 0, rz: 0.65, rx: -0.1 }),
      ],
      eyes: eyes(0.125, 0.25, 0.29, 0.06),
      leg: leg(d, l, 0.08, 0.26),
      tail: [cut(worm([[0, 0, 0], [-0.18, 0.02, 0], [-0.36, 0.18, 0.04], [-0.46, 0.4, 0], [-0.62, 0.46, -0.04]], [0.045, 0.035, 0.025, 0.016], 26, 8), '#f0a9b0', 'satin', { fine: 0.6 })],
      neck: [0.3, 0.14, 0],
      hips: [0.24, -0.24, -0.16, 0.18],
      rump: [-0.4, 0.02, 0],
    };
  },
  krecek() {
    const d: Dye = ['#e59a45', 'curls', { fine: 0.55 }];
    const w: Dye = ['#fff4e2', 'felt'];
    return {
      body: [dyed(egg(0.48, 0.4, 0.4), d), dyed(place(egg(0.4, 0.3, 0.35), { y: -0.13, x: 0.05 }), w), dyed(place(egg(0.2, 0.06, 0.12), { y: 0.36, x: -0.12 }), ['#b9702b', 'felt'])],
      head: [
        dyed(place(egg(0.35, 0.3, 0.31), { y: 0.17, z: 0.05 }), d),
        ...pair((s) => dyed(place(egg(0.2, 0.17, 0.17), { x: s * 0.2, y: 0.06, z: 0.17 }), w)),
        dyed(place(egg(0.12, 0.1, 0.1), { y: 0.1, z: 0.3 }), w),
        nose(0.14, 0.4, '#e2738a', 0.04),
        smile(0, 0.055, 0.395, 0.05, 0.02),
        cut(bare(pair((s) => place(ball(0.025, 1), { x: s * 0.02, y: 0.025, z: 0.39, sy: 1.5 }))), '#ffffff', 'plastic'),
        ...cheeks(0.285, 0.055, 0.31, 0.085, '#f7a5a0'),
        ...flap(0.2, 0.18, d, ['#f5b8bd', 'velvet'], { x: 0.21, y: 0.38, z: 0.02, rz: -0.6 }),
        ...flap(0.2, 0.18, d, ['#f5b8bd', 'velvet'], { x: -0.21, y: 0.38, z: 0.02, rz: 0.6 }),
      ],
      eyes: eyes(0.14, 0.24, 0.31, 0.058),
      leg: leg(d, ['#f5b8bd', 'velvet'], 0.085, 0.24),
      tail: [dyed(place(ball(0.08, 2), { x: -0.03 }), w)],
      neck: [0.3, 0.16, 0],
      hips: [0.24, -0.24, -0.24, 0.22],
      rump: [-0.47, 0.06, 0],
    };
  },
  jezek() {
    const rng = new Rng(9);
    const face: Dye = ['#f2d6ae', 'felt'];
    const spines: G[] = [];
    const n = 190;
    for (let i = 0; i < n; i++) {
      const z = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const s = Math.sqrt(1 - z * z);
      const v = new THREE.Vector3(Math.cos(a) * s, Math.sin(a) * s, z);
      if (v.x > 0.42 || v.y < -0.3 - v.x * 0.35) continue;
      const g = cone(0.055, 0.25 + rng.next() * 0.07, 5);
      const dir = v.clone().add(new THREE.Vector3(-0.45, 0.12, 0)).normalize();
      g.translate(0, 0.1, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      g.translate(v.x * 0.45, v.y * 0.39 + 0.02, v.z * 0.4);
      spines.push(g);
    }
    const spiky: G[] = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 13) * Math.PI - Math.PI * 0.02;
      const row = i < 13 ? 0 : 1;
      const g = cone(0.05, 0.2, 5);
      g.translate(0, 0.08, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), Math.sin(a) + 0.2, -0.7).normalize()));
      g.translate(Math.cos(a) * 0.27, 0.19 + Math.sin(a) * 0.25, -0.02 - row * 0.1);
      if (Math.sin(a) > 0.3) spiky.push(g);
      else g.dispose();
    }
    const brown: Dye = ['#8a5a3c', 'felt'];
    return {
      body: [dyed(egg(0.45, 0.38, 0.39), brown), dyed(place(egg(0.4, 0.28, 0.33), { y: -0.12, x: 0.09 }), face), dyed(bare(spines), brown, { shade: (x, y, z) => 0.55 + 0.75 * Math.min(1, Math.max(0, (Math.hypot(x / 0.45, y / 0.39, z / 0.4) - 1.05) / 0.5)) })],
      head: [
        dyed(place(egg(0.28, 0.27, 0.27), { y: 0.18, z: 0.05 }), face),
        dyed(place(egg(0.13, 0.11, 0.2), { y: 0.13, z: 0.3 }), face),
        dyed(place(egg(0.3, 0.28, 0.2), { y: 0.21, z: -0.08 }), brown),
        dyed(bare(spiky), brown),
        nose(0.16, 0.51, '#2a1a20', 0.055),
        smile(0.02, 0.06, 0.42, 0.05, 0.02),
        ...cheeks(0.19, 0.1, 0.24, 0.05, '#f0a08a'),
        ...flap(0.15, 0.15, brown, ['#f2c3a6', 'velvet'], { x: 0.2, y: 0.36, z: 0.06, rz: -0.6 }),
        ...flap(0.15, 0.15, brown, ['#f2c3a6', 'velvet'], { x: -0.2, y: 0.36, z: 0.06, rz: 0.6 }),
      ],
      eyes: eyes(0.115, 0.25, 0.27, 0.052),
      leg: leg(face, ['#c98a5a', 'felt'], 0.08, 0.24),
      tail: [dyed(place(cone(0.05, 0.14, 6), { rz: Math.PI / 2, x: -0.05 }), face)],
      neck: [0.32, 0.08, 0],
      hips: [0.24, -0.22, -0.24, 0.2],
      rump: [-0.44, -0.12, 0],
    };
  },
  zajic() {
    const d: Dye = ['#c9a27a', 'flannel', { fine: 0.7 }];
    const w: Dye = ['#fff7ea', 'felt'];
    const l: Dye = ['#f5b8bd', 'velvet'];
    return {
      body: [dyed(place(egg(0.42, 0.33, 0.31), { rz: 0.15 }), d), dyed(place(egg(0.3, 0.24, 0.25), { x: 0.08, y: -0.1 }), w), dyed(place(egg(0.24, 0.24, 0.35), { x: -0.2, y: -0.07 }), d)],
      head: [
        dyed(place(egg(0.27, 0.27, 0.26), { y: 0.22, z: 0.05 }), d),
        ...pair((s) => dyed(place(egg(0.1, 0.085, 0.09), { x: s * 0.075, y: 0.13, z: 0.26 }), w)),
        nose(0.2, 0.325, '#e2738a', 0.04),
        cut(bare(pair((s) => place(ball(0.03, 1), { x: s * 0.026, y: 0.055, z: 0.29, sy: 1.5 }))), '#ffffff', 'plastic'),
        ...flap(0.18, 0.62, d, l, { x: 0.1, y: 0.42, z: 0, rz: -0.16, rx: -0.2 }, { loose: (_, y) => Math.max(0, y - 0.45) * 1.4 }),
        ...flap(0.18, 0.62, d, l, { x: -0.1, y: 0.42, z: 0, rz: 0.3, rx: -0.12 }, { loose: (_, y) => Math.max(0, y - 0.45) * 1.4 }),
      ],
      eyes: eyes(0.13, 0.29, 0.25, 0.06),
      leg: leg(d, w, 0.09, 0.34),
      tail: [dyed(place(ball(0.13, 3), { x: -0.05 }), ['#fffaf0', 'curls', { fine: 0.5 }])],
      neck: [0.26, 0.16, 0],
      hips: [0.22, -0.24, -0.16, 0.18],
      rump: [-0.42, 0.02, 0],
      size: 0.92,
    };
  },
  kocka() {
    const d: Dye = ['#f0a24e', 'flannel', { print: 'stripes', ink: '#c96f22', repeat: 0.3, fine: 0.7 }];
    const w: Dye = ['#fff4e2', 'felt'];
    const ear = rounded([[-0.13, 0], [0.13, 0], [0.03, 0.25]], 0.04, 3);
    return {
      body: [dyed(egg(0.47, 0.31, 0.3), d), dyed(place(egg(0.3, 0.2, 0.22), { x: 0.13, y: -0.13 }), w), scarf(0.245, 0.31, 0.18, ['#2f7f93', 'velvet'], 0.036)],
      head: [
        dyed(place(egg(0.32, 0.27, 0.27), { y: 0.2, z: 0.05 }), d),
        ...pair((s) => dyed(place(egg(0.095, 0.075, 0.085), { x: s * 0.07, y: 0.11, z: 0.28 }), w)),
        nose(0.17, 0.35, '#e2738a', 0.036),
        smile(0, 0.055, 0.35, 0.05, 0.022),
        ...whiskers(0.11, 0.33, '#fff7ea'),
        ...pair((s) => dyed(place(patch(ear, 0.07, 0.03), { x: s * 0.2, y: 0.36, z: -0.02, rz: -s * 0.35 }), d)),
        ...pair((s) => cut(place(patch(ear.map(([x, y]) => [x * 0.6, y * 0.62 + 0.03] as const), 0.03, 0.01), { x: s * 0.2, y: 0.36, z: 0.055, rz: -s * 0.35 }), '#f5b8bd', 'velvet')),
      ],
      eyes: eyes(0.14, 0.25, 0.27, 0.062, [0, 0], '#26543a'),
      leg: leg(d, w, 0.085, 0.36),
      tail: [dyed(worm([[0, 0, 0], [-0.2, 0.05, 0], [-0.32, 0.28, 0.02], [-0.28, 0.52, 0], [-0.4, 0.68, 0]], [0.065, 0.06, 0.055, 0.05], 26, 9), d)],
      neck: [0.36, 0.15, 0],
      hips: [0.28, -0.3, -0.12, 0.17],
      rump: [-0.44, 0.08, 0],
    };
  },
  liska() {
    const d: Dye = ['#e8641f', 'felt'];
    const w: Dye = ['#fff6ea', 'felt'];
    const b: Dye = ['#4a2b2a', 'velvet'];
    const ear = rounded([[-0.13, 0], [0.13, 0], [0.02, 0.31]], 0.035, 3);
    return {
      body: [dyed(egg(0.48, 0.29, 0.28), d), dyed(place(egg(0.28, 0.21, 0.22), { x: 0.2, y: -0.09 }), w)],
      head: [
        dyed(place(egg(0.31, 0.26, 0.26), { y: 0.19, z: 0.04 }), d),
        ...pair((s) => dyed(place(egg(0.15, 0.12, 0.14), { x: s * 0.15, y: 0.09, z: 0.14, rz: s * 0.4 }), w)),
        dyed(place(egg(0.11, 0.09, 0.2), { y: 0.1, z: 0.28 }), d),
        dyed(place(egg(0.09, 0.06, 0.17), { y: 0.065, z: 0.3 }), w),
        nose(0.13, 0.48, '#2a1a20', 0.045),
        smile(0.0, 0.04, 0.43, 0.045, 0.02),
        ...pair((s) => dyed(place(patch(ear, 0.07, 0.03), { x: s * 0.19, y: 0.34, z: -0.02, rz: -s * 0.25 }), d)),
        ...pair((s) => dyed(place(patch(ear.map(([x, y]) => [x * 0.6, y * 0.6 + 0.03] as const), 0.03, 0.01), { x: s * 0.19, y: 0.34, z: 0.055, rz: -s * 0.25 }), b)),
      ],
      eyes: eyes(0.13, 0.235, 0.255, 0.058),
      leg: leg(d, b, 0.08, 0.36),
      tail: [dyed(worm([[0, 0, 0], [-0.2, 0.06, 0], [-0.42, 0.2, 0]], [0.06, 0.13, 0.17], 18, 12), ['#e8641f', 'fur', { turn: 1.2 }]), dyed(worm([[-0.38, 0.17, 0], [-0.54, 0.32, 0], [-0.66, 0.5, 0]], [0.172, 0.15, 0.03], 14, 12), ['#fff6ea', 'fur', { turn: 1 }])],
      neck: [0.38, 0.13, 0],
      hips: [0.28, -0.32, -0.1, 0.16],
      rump: [-0.44, 0.05, 0],
    };
  },
  pes() {
    const w: Dye = ['#fbf1df', 'curls', { fine: 0.55 }];
    const b: Dye = ['#9a5f38', 'curls', { fine: 0.55 }];
    const s = '#df453b';
    return {
      body: [dyed(egg(0.47, 0.33, 0.32), w), dyed(place(egg(0.25, 0.22, 0.3), { x: -0.16, y: 0.13 }), b), scarf(0.27, 0.29, 0.19, [s, 'canvas', { fine: 0.4 }], 0.04), ...stud(0.075, ['#ffd14f', 'brass'], { x: 0.5, y: -0.03, z: 0.12, ry: 0.9 })],
      head: [
        dyed(place(egg(0.31, 0.29, 0.28), { y: 0.2, z: 0.03 }), w),
        dyed(place(egg(0.17, 0.17, 0.13), { x: 0.13, y: 0.28, z: 0.17 }), b),
        dyed(place(egg(0.18, 0.13, 0.16), { y: 0.1, z: 0.26 }), ['#fff8ec', 'felt']),
        nose(0.18, 0.41, '#2a1a20', 0.065),
        cut(place(egg(0.05, 0.085, 0.02), { x: 0.02, y: -0.02, z: 0.405, rx: -0.15 }), '#ef7d86', 'velvet'),
        smile(0, 0.055, 0.42, 0.08, 0.035),
        ...pair((k) => dyed(worm([[k * 0.2, 0.42, -0.02], [k * 0.36, 0.36, 0.02], [k * 0.42, 0.14, 0.06], [k * 0.38, -0.02, 0.08]], [0.07, 0.11, 0.12, 0.08], 14, 10), b)),
      ],
      eyes: eyes(0.125, 0.29, 0.265, 0.06),
      leg: leg(w, b, 0.1, 0.34),
      tail: [dyed(worm([[0, 0, 0], [-0.14, 0.12, 0], [-0.2, 0.3, 0]], [0.06, 0.055, 0.03], 14, 9), b)],
      neck: [0.34, 0.16, 0],
      hips: [0.27, -0.28, -0.14, 0.19],
      rump: [-0.42, 0.12, 0],
    };
  },
  dino() {
    const d: Dye = ['#58ae63', 'knit', { fine: 0.6 }];
    const l: Dye = ['#e9efb0', 'knit', { fine: 0.6 }];
    const plate = rounded([[-0.09, 0], [0.09, 0], [0, 0.17]], 0.03, 3);
    const o: Dye = ['#f08a2c', 'felt'];
    return {
      body: [
        dyed(place(egg(0.45, 0.37, 0.33), { rz: 0.25 }), d),
        dyed(place(egg(0.33, 0.28, 0.27), { x: 0.13, y: -0.09, rz: 0.3 }), l),
        ...[-0.32, -0.14, 0.05].map((x, i) => dyed(place(place(patch(plate, 0.06, 0.02), { s: 1.05 + (i === 1 ? 0.25 : 0), z: -0.03 }), { x, y: 0.3 - Math.abs(x + 0.08) * 0.32, rz: 0.35 - x * 0.6 }), o)),
        ...pair((s) => dyed(worm([[0.36, 0.06, s * 0.2], [0.46, 0, s * 0.26], [0.52, 0.03, s * 0.26]], [0.05, 0.045, 0.05], 8, 8), d)),
      ],
      head: [
        dyed(place(egg(0.29, 0.25, 0.27), { y: 0.24, z: 0.03 }), d),
        dyed(place(egg(0.21, 0.15, 0.2), { y: 0.15, z: 0.22 }), d),
        ...pair((s) => cut(place(egg(0.02, 0.025, 0.02, 1), { x: s * 0.06, y: 0.21, z: 0.405 }), '#2d6b3a', 'matt')),
        smile(0, 0.075, 0.4, 0.1, 0.05, 0.013, '#2d5b34'),
        ...cheeks(0.18, 0.13, 0.32, 0.05, '#f7b07a'),
        ...[0.12, -0.04, -0.17].map((z, i) => dyed(place(place(patch(plate, 0.06, 0.02), { s: 0.85, z: -0.03 }), { y: [0.44, 0.46, 0.4][i]!, z, ry: Math.PI / 2, rx: [0.25, 0, -0.35][i]! }), o)),
      ],
      eyes: eyes(0.15, 0.32, 0.22, 0.062),
      leg: leg(d, d, 0.13, 0.32),
      tail: [dyed(worm([[0.08, 0, 0], [-0.2, -0.05, 0], [-0.42, 0.0, 0], [-0.6, 0.14, 0]], [0.22, 0.16, 0.09, 0.03], 20, 12), d), ...[-0.16, -0.34].map((x, i) => dyed(place(place(patch(plate, 0.05, 0.02), { s: 0.85 - i * 0.2, z: -0.025 }), { x, y: 0.09 - i * 0.02, rz: 0.2 }), o))],
      neck: [0.24, 0.24, 0],
      hips: [0.1, -0.16, -0.2, 0.2],
      rump: [-0.38, -0.08, 0],
      size: 0.94,
    };
  },
};

const mats = { still: null as THREE.Material | null, ears: null as THREE.Material | null };
/** ears and whiskers fly behind the head, uRush says how fast */
const rush = { value: 0 };
const flying = (): THREE.Material => (mats.ears ??= cloth({ defs: 'uniform float uRush;', uniforms: { uRush: rush }, sway: 'transformed.z -= loose * loose * uRush * (0.35 + 0.1 * sin(uTime * 14.0)); transformed.y -= loose * loose * uRush * 0.1;' }, true));
const still = (): THREE.Material => (mats.still ??= cloth());

export type Mood = 'run' | 'sit' | 'cheer' | 'sleep' | 'help';

export class Pet {
  readonly group = new THREE.Group();
  /** jumps and bows go here, `group` stays where it was put */
  readonly inner = new THREE.Group();
  readonly head = new THREE.Group();
  private readonly eyes: THREE.Mesh;
  private readonly body: THREE.Mesh;
  private readonly legs: THREE.Mesh[];
  private readonly tail: THREE.Mesh;
  private phase = 0;
  private blink = 2;
  private t = Math.random() * 10;
  /** steps per second */
  speed = 0;
  mood: Mood = 'sit';
  /** where it looks: 0 = to the viewer, 1 = where it runs */
  ahead = 0.5;
  private hop = 0;
  private hops = 0;

  constructor(readonly id: PetId) {
    const p = BUILD[id]();
    const mesh = (parts: G[], m = still()): THREE.Mesh => {
      const x = new THREE.Mesh(sew(parts), m);
      x.castShadow = x.receiveShadow = true;
      return x;
    };
    this.body = mesh(p.body);
    this.eyes = mesh(p.eyes);
    this.head.add(mesh(p.head, flying()), this.eyes);
    this.head.position.set(...p.neck);
    this.tail = mesh(p.tail);
    this.tail.position.set(...p.rump);
    const [front, back, y, z] = p.hips;
    const g = sew(p.leg);
    this.legs = ([[front, z], [front, -z], [back, z], [back, -z]] as const).map(([lx, lz]) => {
      const l = new THREE.Mesh(g, still());
      l.castShadow = true;
      l.position.set(lx, y, lz);
      return l;
    });
    this.inner.add(this.body, this.head, this.tail, ...this.legs);
    this.inner.scale.setScalar(p.size ?? 1);
    this.group.add(this.inner);
    // the eyes close towards their middle
    const box = new THREE.Box3().setFromBufferAttribute(this.eyes.geometry.attributes.position as THREE.BufferAttribute);
    this.lid = (box.min.y + box.max.y) / 2;
    this.eyes.geometry.translate(0, -this.lid, 0);
    this.eyes.position.y = this.lid;
  }
  private readonly lid: number;

  /** Jump for joy, several times. */
  jump(times = 1): void {
    this.hops = Math.max(this.hops, times);
  }

  update(dt: number): void {
    this.t += dt;
    const run = this.mood === 'run' || this.mood === 'help' ? this.speed : 0;
    this.phase += dt * run * Math.PI * 2;
    const k = Math.min(1, run / 2.2);
    const { phase, t } = this;
    rush.value += (k - rush.value) * Math.min(1, dt * 4);
    this.legs.forEach((l, i) => {
      // a gallop: front ones together, back ones together, a little apart
      const f = phase + (i < 2 ? 0 : Math.PI * 0.85) + (i % 2) * 0.55;
      l.rotation.z = Math.sin(f) * 1.0 * k;
      l.position.y = l.userData.y ??= l.position.y;
      l.position.y = l.userData.y + Math.max(0, Math.cos(f)) * 0.06 * k;
    });
    if (this.hops > 0) {
      this.hop += dt / 0.42;
      if (this.hop >= 1) {
        this.hop = 0;
        this.hops--;
      }
    }
    const up = this.hop > 0 ? Math.sin(this.hop * Math.PI) : 0;
    const breath = Math.sin(t * 2.4);
    this.inner.position.y = up * 0.42 + Math.abs(Math.sin(phase)) * 0.055 * k;
    this.inner.rotation.z = Math.sin(phase + 0.6) * 0.07 * k + up * 0.12;
    this.body.scale.set(1 + 0.012 * breath, 1 - 0.012 * breath + up * 0.06, 1 + 0.012 * breath);
    const asleep = this.mood === 'sleep';
    this.head.rotation.set(asleep ? 0.45 : Math.sin(phase * 0.5) * 0.04 - k * 0.05 - up * 0.2, this.ahead * (Math.PI / 2) + Math.sin(t * 0.7) * 0.06 * (1 - k), asleep ? -0.2 : Math.sin(t * 1.1) * 0.035 + Math.sin(phase) * 0.04 * k);
    this.tail.rotation.set(Math.sin(t * (4 + k * 8)) * 0.16, Math.sin(t * (3 + k * 9)) * 0.32, Math.sin(phase + 1) * 0.18 * k);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.4;
    const shut = asleep ? 0.12 : this.blink < 0 ? Math.max(0.1, Math.abs(this.blink + 0.065) / 0.065) : 1;
    this.eyes.scale.y = shut;
  }

  dispose(): void {
    this.group.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.group.removeFromParent();
  }
}
