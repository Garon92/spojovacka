/**
 * What the fifty things on the blanket share. A thing is a list of parts: the first ones stand still, others hang on
 * a joint and move by themselves. It stands on y = 0, looks to +z and fits into a circle of about half a unit.
 */
import * as THREE from 'three';
import { ball, lump, place, type Place } from '../../kit/game/three/paint';
import { dyed, egg, flap, smile, type Dye } from '../animal';
import { cut, type Cut, type G, type Stuff } from '../fabric';
import { bare, rod, worm, type P3 } from '../forms';

export type Move = (o: THREE.Object3D, t: number) => void;
export interface Part {
  parts: G[];
  /** the joint */
  at?: P3;
  move?: Move;
  /** see-through, 0 … 1 */
  see?: number;
  /** already one sewn piece */
  ready?: boolean;
}
export type Make = () => Part[];

export const TAU = Math.PI * 2;
export const HALF = Math.PI / 2;

export const still = (...p: (G | G[])[]): Part => ({ parts: p.flat() });
export const joint = (at: P3, move: Move, ...p: (G | G[])[]): Part => ({ at, move, parts: p.flat() });

/** The whole thing smaller and moved aside; joints move along. */
export const shrink = (k: number, x: number, parts: Part[]): Part[] =>
  parts.map((p) => ({ ...p, parts: p.parts.map((g) => place(g, p.at ? { s: k } : { s: k, x })), at: p.at && [p.at[0] * k + x, p.at[1] * k, p.at[2] * k] }));

/** Cloth for small things: threads are finer than on the board. */
export const c = (g: G, color: string, stuff: Stuff = 'felt', o: Cut = {}): G => cut(g, color, stuff, { fine: 0.45, ...o });
export const d = (color: string, stuff: Stuff = 'felt', o: Cut = {}): Dye => [color, stuff, { fine: 0.45, ...o }];
/** The same place for a whole group. */
export const all = (list: (G | G[])[], at: Place): G[] => list.flat().map((g) => place(g, at));
export const many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

// ---------------------------------------------------------------- how things move

export const sway = (k = 0.05, speed = 1.3, phase = 0): Move => (o, t) => void (o.rotation.z = Math.sin(t * speed + phase) * k);
export const nod = (k = 0.06, speed = 1.1, phase = 0): Move => (o, t) => void o.rotation.set(Math.sin(t * speed + phase) * k, Math.sin(t * speed * 0.57 + phase) * k * 2.2, Math.sin(t * speed * 0.8 + phase) * k * 0.8);
export const spin = (speed: number, axis: 'x' | 'y' | 'z' = 'z'): Move => (o, t) => void (o.rotation[axis] = t * speed);
/** Hovers around its place. */
export const hover = (k = 0.03, speed = 1.4, tilt = 0.05, phase = 0): Move => (o, t) => {
  o.position.y = o.userData.y + Math.sin(t * speed + phase) * k;
  o.rotation.z = Math.sin(t * speed * 0.7 + phase + 1) * tilt;
};
/** Circles around, nose first. */
export const orbit = (rx: number, rz: number, speed: number, phase: number, bob = 0.06): Move => (o, t) => {
  const a = t * speed + phase;
  const [x, , z] = o.userData.at as P3;
  o.position.set(x + Math.cos(a) * rx, o.userData.y + Math.sin(a * 2.3) * bob, z + Math.sin(a) * rz);
  o.rotation.y = -a - HALF * Math.sign(speed);
};
export const flicker: Move = (o, t) => {
  const k = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.05;
  o.scale.set(2 - k, k, 1);
  o.rotation.z = Math.sin(t * 5) * 0.06;
};

/** Smoke, steam or bubbles that rise and vanish. */
export const puffs = (at: P3, n = 3, o: { color?: string; stuff?: Stuff; r?: number; high?: number; drift?: number; speed?: number } = {}): Part[] =>
  many(n, (i) => ({
    at,
    parts: [c(ball(o.r ?? 0.06, 2), o.color ?? '#ffffff', o.stuff ?? 'curls', { fine: 0.35 })],
    move: (m: THREE.Object3D, t: number) => {
      const k = (t * (o.speed ?? 0.28) + i / n) % 1;
      m.position.set(at[0] + Math.sin(k * 5 + i * 2) * 0.03 + k * k * (o.drift ?? 0.12), at[1] + k * (o.high ?? 0.42), at[2]);
      m.scale.setScalar(0.001 + Math.min(1, k * 4) * (0.45 + 0.75 * k) * Math.min(1, (1 - k) * 4));
    },
  }));

// ---------------------------------------------------------------- small things around

export const tuft = (x: number, z: number, color = '#5f9a3c', s = 1): G =>
  c(bare([[-0.05, 0.1, -0.5], [-0.015, 0.15, -0.1], [0.02, 0.13, 0.25], [0.055, 0.09, 0.6]].map(([dx, h, b]) => worm([[x + dx! * s, 0, z], [x + dx! * s * 1.2, h! * s * 0.6, z + 0.01], [x + dx! * s * 1.5 + b! * 0.05 * s, h! * s, z + 0.015]], [0.016 * s, 0.004], 5, 5))), color);

export function bloom(x: number, z: number, color: string, h = 0.17, r = 0.05, middle = '#ffd23f'): G[] {
  return [
    c(worm([[x, 0, z], [x + 0.015, h * 0.5, z], [x, h, z]], [0.011], 6, 5), '#5f9a3c'),
    c(bare(many(5, (i) => { const a = (i / 5) * TAU + 0.3; return place(egg(r * 0.62, r * 0.62, r * 0.3, 2), { x: x + Math.cos(a) * r * 0.78, y: h + Math.sin(a) * r * 0.78, z: z + 0.01 }); })), color),
    c(place(egg(r * 0.45, r * 0.45, r * 0.4, 2), { x, y: h, z: z + 0.025 }), middle, 'enamel'),
  ];
}

export const stone = (x: number, z: number, r: number, color = '#a9a39c', seed = 1): G => c(place(lump(r, 2, 0.16, seed), { x, y: r * 0.45, z, sy: 0.75 }), color);

/** Heap of wool: a cloud, snow, smoke that stays. */
export const cloud = (x: number, y: number, z: number, s = 1, color = '#ffffff'): G =>
  c(bare([[0, 0, 0, 0.16], [0.17, -0.03, 0.01, 0.12], [-0.17, -0.02, 0.01, 0.125], [0.29, -0.06, 0, 0.075], [-0.29, -0.06, 0, 0.08], [0.08, 0.07, -0.03, 0.12], [-0.09, 0.08, -0.03, 0.105]].map(([dx, dy, dz, r]) => place(ball(r! * s, 3), { x: x + dx! * s, y: y + dy! * s, z: z + dz! * s, sy: 0.92 }))), color, 'curls');

/** What flies stands on a wire. */
export const wire = (h: number, x = 0, z = 0): G[] => [c(rod([x, 0, z], [x, h, z], 0.012, 0.012, 7), '#cfd6de', 'metal'), c(place(egg(0.05, 0.02, 0.05, 2), { x, y: 0.01, z }), '#cfd6de', 'metal')];

export const dot = (x: number, y: number, z: number, r: number): G => place(ball(r, 2), { x, y, z });

/** A flat spot that lies on an egg, in the direction `dir` from its middle. */
export function mark(size: P3, at: P3, dir: P3, r: number, flat = 0.3): G {
  const l = 1 / Math.hypot(dir[0] / size[0], dir[1] / size[1], dir[2] / size[2]);
  const p = [dir[0] * l, dir[1] * l, dir[2] * l] as const;
  const n = [p[0] / size[0] ** 2, p[1] / size[1] ** 2, p[2] / size[2] ** 2] as const;
  const k = Math.hypot(...n);
  const [nx, ny, nz] = [n[0] / k, n[1] / k, n[2] / k];
  return place(egg(r, r, r * flat, 2), { x: at[0] + p[0], y: at[1] + p[1], z: at[2] + p[2], rx: -Math.asin(ny), ry: 0 }).applyMatrix4(yaw(Math.atan2(nx, nz), at[0] + p[0], at[1] + p[1], at[2] + p[2]));
}
const yaw = (a: number, x: number, y: number, z: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));

/** Eyes shut, asleep and happy. */
export const shut = (x: number, y: number, z: number, w = 0.04, color = '#4a2a3a'): G[] => [smile(-x, y, z, w, w * 0.55, 0.009, color), smile(x, y, z, w, w * 0.55, 0.009, color)];
export const blush = (x: number, y: number, z: number, r = 0.035, color = '#f59a94'): G => c(bare([1, -1].map((s) => place(egg(r, r * 0.7, r * 0.35, 2), { x: s * x, y, z }))), color);

export const leaf = (w: number, h: number, dye: Dye, at: Place): G[] => flap(w, h, dye, null, at, {}, 0.035);
export { dyed, egg };
