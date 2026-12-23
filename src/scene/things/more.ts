/** Džínové moře: what swims, what crawls and what shines over the waves. */
import * as THREE from 'three';
import { cone, place, rbox, ring, slab, tube } from '../../kit/game/three/paint';
import { eye, flap, smile, stud } from '../animal';
import { circle, mould, moulded, patch, rod, rounded, starry, worm, type Outline, type P3 } from '../forms';
import { all, blush, c, d, dot, dyed, egg, HALF, hover, joint, many, mark, puffs, shrink, spin, still, stone, sway, TAU, wire, type Make, type Part } from './kit';

const SEA = ['#3f8fc4', '#58a9d8', '#7cc3e6'] as const;
/** A strip of satin with waves on its upper edge, standing on the sand. */
const wave = (w: number, h: number, z: number, color: string, phase = 0): ReturnType<typeof c> => {
  const n = 40;
  const top = many(n, (i) => { const x = (w / 2) * Math.cos((i / (n - 1)) * Math.PI); const low = Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 4)); return [x, -h / 2 + 0.012 + low * h * (0.6 + 0.4 * Math.abs(Math.sin((x / 0.2) * HALF + phase)) ** 0.8)] as const; });
  const line: Outline = [[-w / 2, -h / 2], [w / 2, -h / 2], ...top];
  return c(place(slab(line, 0.035, 0.012), { y: h / 2, z }), color, 'satin', { fine: 1 });
};
const waves = (at: P3[]): Part[] => at.map(([y, z, k], i) => ({ at: [0, y, 0], move: (o, t) => void (o.position.x = Math.sin(t * 0.9 + k) * 0.045), parts: [wave(1.02 - Math.abs(z) * 0.7, 0.19, z, SEA[i % 3]!, k)] }));
const weed = (x: number, z: number, h: number, color = '#2f8f6a', lean = 0.06): Part => joint([x, 0, z], sway(0.09, 1.1, x * 9), c(worm([[0, 0, 0], [lean, h * 0.35, 0], [-lean, h * 0.7, 0], [lean * 0.6, h, 0]], [0.026, 0.024, 0.02, 0.006], 18, 7), color, 'velvet'));
const star = (x: number, z: number, r: number, color: string) => c(place(moulded(starry(5, r, r * 0.45, r * 0.12, 4), [[0, 0], [0, 0.012], [0.012, 0.028], [0.5, 0.036, true]]), { x, y: 0.0, z, rx: -HALF, ry: 0 }), color);
/** A scallop: ribs run out from the hinge in 0, 0 */
/** The other side of a thin shell. */
const inner = (solid: THREE.BufferGeometry): THREE.BufferGeometry => {
  const g = solid.index ? solid.toNonIndexed() : solid;
  for (const key of ['position', 'normal']) {
    const a = g.attributes[key] as THREE.BufferAttribute;
    const k = key === 'normal' ? -1 : 1;
    for (let i = 0; i < a.count; i += 3) {
      const [x, y, z] = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)];
      a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k);
      a.setXYZ(i + 1, a.getX(i + 2) * k, a.getY(i + 2) * k, a.getZ(i + 2) * k);
      a.setXYZ(i + 2, x * k, y * k, z * k);
    }
  }
  return g;
};
const scallop = (r: number, deep: number) =>
  mould(place(new THREE.SphereGeometry(1, 40, 14, 0, TAU, 0, HALF), { rx: HALF }), (v) => {
    const a = Math.atan2(v.x, v.y + 0.9);
    const rib = Math.cos(a * 22) * 0.5 + 0.5;
    const l = Math.hypot(v.x, v.y);
    const low = v.y < -0.4 ? 0.62 + (v.y + 1) * 0.6 : 1;
    v.set(v.x * r * low * (1 + rib * 0.035 * l), v.y * r * 0.92 + r * 0.72, v.z * deep * (0.82 + rib * 0.22));
  });

export const lodka: Make = () => [
  ...waves([[0, -0.2, 0], [0, 0.24, 1.4]]),
  joint(
    [0, 0.13, 0.02],
    (o, t) => { o.position.y = 0.13 + Math.sin(t * 1.3) * 0.018; o.rotation.set(Math.sin(t * 0.9) * 0.04, -0.2, Math.sin(t * 1.3 + 0.8) * 0.075); },
    c(mould(place(new THREE.SphereGeometry(1, 36, 20), {}), (v) => { const k = 1 - 0.28 * v.x * v.x; v.y = v.y > 0 ? 0.02 : v.y; v.set(v.x * 0.42, v.y * 0.2 + v.x * v.x * 0.07 + 0.14, v.z * 0.2 * k); }), '#48699a', 'denim', { ink: '#c7d8ea' }),
    c(worm(many(28, (i): P3 => { const a = (i / 28) * TAU; const x = Math.cos(a); return [x * 0.42, 0.146 + x * x * 0.07, Math.sin(a) * 0.2 * (1 - 0.28 * x * x)]; }), [0.021], 60, 7, true), '#fff3df', 'satin', { fine: 0.7 }),
    c(rod([0.03, 0.1, 0], [0.03, 0.82, 0], 0.016, 0.013, 8), '#b8763a', 'wood'),
    c(rod([-0.27, 0.27, 0], [0.04, 0.24, 0], 0.012, 0.012, 7), '#b8763a', 'wood'),
    c(place(patch([[-0.17, -0.22], [0.14, -0.25], [0.14, 0.27], [0.06, 0.1]], 0.02, 0.022), { x: -0.125, y: 0.52, z: -0.012 }), '#fffaf0', 'canvas', { print: 'stripes', ink: '#e0504a', repeat: 0.15, turn: HALF }),
    c(place(patch([[-0.1, -0.2], [0.13, -0.17], [-0.1, 0.2]], 0.02, 0.018), { x: 0.16, y: 0.46, z: -0.01 }), '#ffd23f', 'canvas'),
    c(place(patch([[-0.06, -0.035], [0.075, 0], [-0.06, 0.035]], 0.012, 0.006), { x: -0.05, y: 0.8, z: -0.005, rz: Math.PI }), '#e0504a'),
    // a teddy bear at the helm
    c(dot(-0.17, 0.29, 0.02, 0.06), '#b98452', 'curls', { fine: 0.25 }),
    [1, -1].map((s) => c(dot(-0.17 + s * 0.045, 0.34, 0.01, 0.022), '#b98452', 'curls', { fine: 0.25 })),
    eye(-0.19, 0.3, 0.075, 0.009), eye(-0.15, 0.3, 0.075, 0.009),
    c(place(egg(0.022, 0.016, 0.014), { x: -0.17, y: 0.278, z: 0.076 }), '#f0dcc0'),
    c(place(ring(0.055, 0.02, 20, 7), { x: 0.24, y: 0.14, z: 0.155, ry: 0.25 }), '#ffffff', 'canvas', { print: 'stripes', ink: '#e0504a', repeat: 0.06 }),
  ),
  ...waves([[-0.05, 0.36, 0.7]]),
];

export const rybka: Make = () => [
  still(wire(0.42, -0.02, -0.05), star(0.32, 0.28, 0.1, '#ef7a5a'), stone(-0.36, 0.16, 0.08, '#b9b2a6', 2),
    // coral
    [[0.3, 0, -0.12, 0.34, 0.1], [0.3, 0.1, -0.12, 0.3, -0.12], [0.33, 0.14, -0.12, 0.42, 0.18]].map(([x, y, z, h, b]) => c(worm([[x!, y!, z!], [x! + b! * 0.7, y! + h! * 0.5, z!], [x! + b!, y! + h! * 0.95, z!]], [0.035, 0.028, 0.022], 10, 8), '#ff6f7d', 'velvet')),
    c(place(moulded(circle(0.07, 16), [[0, 0], [0, 0.02], [0.02, 0.04], [0.4, 0.05, true]]), { x: -0.1, z: 0.36, rx: -HALF }), '#ffd9b8', 'pearl')),
  weed(-0.32, -0.14, 0.52), weed(-0.42, -0.02, 0.38, '#58b083'), weed(0.42, 0.02, 0.3, '#58b083'),
  joint(
    [0, 0.48, 0],
    (o, t) => { o.position.y = 0.48 + Math.sin(t * 1.5) * 0.03; o.rotation.set(0, -0.42 + Math.sin(t * 0.8) * 0.2, Math.sin(t * 1.5 + 1) * 0.06); },
    c(place(egg(0.31, 0.22, 0.13), {}), '#ff8a2a', 'sequins', { fine: 0.55 }),
    [0.13, -0.09].map((x) => { const k = Math.sqrt(1 - (x / 0.31) ** 2); return c(place(mould(new THREE.TorusGeometry(1, 0.075, 8, 40), (v) => void v.set(v.z * 0.33 + 0, v.y * 0.219 * k, v.x * 0.131 * k)), { x }), '#fff6ea', 'satin'); }),
    eye(0.2, 0.06, 0.095, 0.036, { white: 1.5, ry: 0.55, look: [0.2, 0] }), eye(0.2, 0.06, -0.095, 0.036, { white: 1.5, ry: 2.6 }),
    smile(0.255, -0.05, 0.075, 0.03, 0.018, 0.009, '#a03c1c'),
    c(place(egg(0.03, 0.02, 0.012), { x: 0.17, y: -0.03, z: 0.115, ry: 0.5 }), '#ff5a4a'),
    flap(0.2, 0.2, d('#ffc24a', 'satin'), null, { x: 0.0, y: 0.16, rz: 0.5, rx: 0 }, {}, 0.03),
    [1, -1].map((s) => flap(0.12, 0.16, d('#ffc24a', 'satin'), null, { x: 0.03, y: -0.05, z: s * 0.11, rz: 2.2, rx: s * 0.7 }, {}, 0.025)).flat(),
  ),
  joint([0, 0.48, 0], (o, t) => { o.position.y = 0.48 + Math.sin(t * 1.5) * 0.03; o.rotation.set(0, -0.42 + Math.sin(t * 0.8) * 0.2 + Math.sin(t * 7) * 0.22, 0); }, flap(0.2, 0.25, d('#ffc24a', 'satin'), null, { x: -0.27, y: 0.0, rz: 0.95 }, {}, 0.035), flap(0.2, 0.25, d('#ffb02e', 'satin'), null, { x: -0.27, y: 0.0, rz: 2.2 }, {}, 0.035)),
  ...puffs([0.32, 0.52, 0.1], 4, { color: '#d8f2ff', stuff: 'glass', r: 0.034, high: 0.42, drift: 0.05, speed: 0.3 }),
];

export const krab: Make = () => {
  const red = d('#e0442f', 'cord');
  const half = (s: number): Outline => rounded([[-0.02, -0.06], [0.06, -0.075], [0.09, 0.05], [0.03, 0.16], [-0.01, 0.14], [0.01, 0.03]].map(([x, y]) => [x! * s, y!] as const), 0.02, 3);
  const claw = (s: 1 | -1): Part[] => [
    joint([s * 0.33, 0.33, 0.12], (o, t) => void (o.rotation.z = -s * (0.15 + Math.max(0, Math.sin(t * 1.6 + s)) * 0.3)), dyed(worm([[0, 0, 0], [s * 0.1, 0.05, 0.02], [s * 0.12, 0.17, 0.03]], [0.04, 0.045, 0.05], 10, 9), red),
      all([dyed(place(patch(half(1), 0.09, 0.03), { z: -0.045 }), red)], { x: s * 0.13, y: 0.26, z: 0.03, sx: s, s: 1.25 })),
    joint([s * 0.33, 0.33, 0.12], (o, t) => void (o.rotation.z = -s * (0.15 + Math.max(0, Math.sin(t * 1.6 + s)) * 0.3) + s * Math.max(0, Math.sin(t * 5)) * 0.12),
      all([dyed(place(patch(rounded([[-0.05, -0.05], [0.0, -0.06], [0.0, 0.03], [-0.02, 0.14], [-0.06, 0.13], [-0.09, 0.04]], 0.02, 3), 0.08, 0.025), { z: -0.04 }), red)], { x: s * 0.13, y: 0.26, z: 0.03, sx: s, s: 1.2 })),
  ];
  return [
    still(
      star(-0.4, 0.3, 0.095, '#ffb347'),
      c(place(moulded(circle(0.06, 14), [[0, 0], [0, 0.02], [0.02, 0.035], [0.4, 0.045, true]]), { x: 0.4, z: 0.32, rx: -HALF }), '#ffe3cf', 'pearl'),
      stone(0.36, -0.24, 0.09, '#b9b2a6', 4),
    ),
    weed(-0.4, -0.24, 0.42), weed(-0.3, -0.3, 0.3, '#58b083'),
    joint(
      [0, 0, 0],
      (o, t) => { o.position.x = Math.sin(t * 0.8) * 0.045; o.position.y = Math.abs(Math.sin(t * 6)) * 0.008; },
      dyed(place(egg(0.31, 0.18, 0.21), { y: 0.25 }), red),
      c(place(egg(0.24, 0.09, 0.15), { y: 0.17, z: 0.08 }), '#ffd2b0', 'felt'),
      [1, -1].flatMap((s) => [-0.1, 0.0, 0.1].map((z, i) => dyed(worm([[s * 0.24, 0.2, z], [s * (0.36 + i * 0.01), 0.21, z + 0.02], [s * (0.42 - i * 0.01), 0.02, z + 0.05]], [0.032, 0.028, 0.014], 10, 7), red))),
      [1, -1].map((s) => dyed(worm([[s * 0.1, 0.36, 0.06], [s * 0.12, 0.47, 0.08]], [0.024], 5, 7), red)),
      eye(-0.12, 0.52, 0.09, 0.045, { white: 1.45, look: [0.3, 0] }), eye(0.12, 0.52, 0.09, 0.045, { white: 1.45, look: [-0.3, 0] }),
      smile(0, 0.23, 0.225, 0.075, 0.04, 0.012), blush(0.15, 0.26, 0.19, 0.032, '#ff9a86'),
      ([[0, 1, 0.3], [-0.6, 1, 0.1], [0.6, 1, 0.1], [0.2, 1, -0.5]] as const).map((dir) => c(mark([0.31, 0.18, 0.21], [0, 0.25, 0], dir, 0.032), '#ffb08a')),
    ),
    ...claw(1),
    ...claw(-1),
  ];
};

export const majak: Make = () => [
  still(
    [[0, 0, 0.3], [-0.26, 0.12, 0.17], [0.27, 0.08, 0.19], [0.08, 0.28, 0.16], [-0.1, -0.24, 0.2]].map(([x, z, r], i) => stone(x!, z!, r!, ['#a8a29a', '#b9b2a6', '#9b958e'][i % 3]!, i + 3)),
    many(5, (i) => { const [y0, r0, r1] = [0.12 + i * 0.125, 0.185 - i * 0.017, 0.185 - (i + 1) * 0.017]; return c(place(tube(r1, r0, 0.125, 26), { y: y0 + 0.0625 }), i % 2 ? '#fffaf0' : '#d8433a', 'canvas'); }),
    c(place(tube(0.15, 0.13, 0.035, 26), { y: 0.76 }), '#5a6480', 'plastic'),
    c(place(ring(0.145, 0.009, 28, 6), { y: 0.83, rx: HALF }), '#5a6480', 'plastic'),
    many(10, (i) => { const a = (i / 10) * TAU; return c(rod([Math.cos(a) * 0.145, 0.77, Math.sin(a) * 0.145], [Math.cos(a) * 0.145, 0.83, Math.sin(a) * 0.145], 0.006, 0.006, 5), '#5a6480', 'plastic'); }),
    c(place(tube(0.075, 0.075, 0.13, 20), { y: 0.84 }), '#fff0b0', 'glass', { glow: 0.5 }),
    c(place(cone(0.125, 0.13, 22), { y: 0.965 }), '#d8433a'),
    c(dot(0, 1.04, 0, 0.024), '#ffc93c', 'brass'),
    c(place(patch(rounded([[-0.05, -0.08], [0.05, -0.08], [0.05, 0.05], [0, 0.09], [-0.05, 0.05]], 0.025, 4), 0.025, 0.01), { x: 0.0, y: 0.21, z: 0.165, rx: -0.13 }), '#8a5326', 'wood'),
    [0.42, 0.6].map((y, i) => c(place(egg(0.03, 0.036, 0.012), { x: i ? -0.04 : 0.05, y, z: 0.155 - i * 0.026, rx: -0.13 }), '#4a78a8', 'glass')),
    c(place(egg(0.05, 0.03, 0.03), { x: -0.3, y: 0.24, z: 0.12 }), '#ffffff', 'curls', { fine: 0.25 }),
    c(place(egg(0.026, 0.026, 0.026), { x: -0.265, y: 0.275, z: 0.13 }), '#ffffff', 'curls', { fine: 0.25 }),
    c(place(cone(0.009, 0.03, 6), { x: -0.24, y: 0.272, z: 0.14, rz: -HALF, ry: -0.5 }), '#f2a63c'),
    eye(-0.257, 0.283, 0.153, 0.006),
  ),
  // rays cut out of yellow felt
  joint([0, 0.84, 0], spin(0.7, 'y'), [0, Math.PI].map((ry) => c(place(moulded([[0.09, -0.022], [0.46, -0.085], [0.46, 0.085], [0.09, 0.022]].map(([x, y]) => [x! - 0.275, y!] as const), [[0.004, -0.012], [0, 0], [0.004, 0.012]], 'both'), { x: 0.275 }).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)), '#ffe27a', 'felt', { glow: 0.5 }))),
  ...waves([[-0.04, 0.4, 0.5]]),
];

export const musle: Make = () => [
  still(
    c(place(scallop(0.4, 0.17), { rx: HALF + 0.02, y: 0.17, z: -0.36 }), '#ff9f8f', 'velvet', { shade: (_, __, z) => 0.8 + 0.35 * Math.min(1, Math.max(0, (z + 0.36) / 0.7)) }),
    c(place(moulded(circle(0.33, 34), [[0, 0], [0.3, -0.03, true]].reverse() as [number, number, boolean?][]), { rx: -HALF, y: 0.165, z: 0.0 }), '#ffe3da', 'satin', { fine: 0.9 }),
    star(-0.44, 0.26, 0.1, '#ffb347'),
    stone(0.42, -0.2, 0.09, '#b9b2a6', 7),
    c(dot(0.38, 0.03, 0.32, 0.032), '#f7ecff', 'pearl'),
    c(dot(0.3, 0.026, 0.4, 0.026), '#f7ecff', 'pearl'),
  ),
  joint(
    [0, 0.19, -0.36],
    (o, t) => void (o.rotation.x = -0.3 + Math.sin(t * 0.9) * 0.1),
    c(place(scallop(0.4, 0.17), { ry: Math.PI, y: -0.02 }), '#ff9f8f', 'velvet'),
    c(inner(place(scallop(0.385, 0.15), { ry: Math.PI, y: -0.018 })), '#ffe3da', 'satin', { fine: 0.9 }),
  ),
  joint(
    [0, 0.31, 0.0],
    (o, t) => { o.rotation.set(-0.08, Math.sin(t * 0.7) * 0.25, Math.sin(t * 1.1) * 0.05); },
    c(dot(0, 0, 0, 0.15), '#f7ecff', 'pearl'),
    eye(-0.05, 0.02, 0.137, 0.02), eye(0.05, 0.02, 0.137, 0.02), smile(0, -0.035, 0.146, 0.03, 0.016, 0.008, '#8a5a7a'), blush(0.085, -0.018, 0.12, 0.018, '#ffb0c0'),
  ),
  weed(-0.42, -0.26, 0.5), weed(-0.34, -0.36, 0.38, '#58b083'), weed(0.36, -0.36, 0.44),
  ...puffs([0.12, 0.42, 0.1], 3, { color: '#d8f2ff', stuff: 'glass', r: 0.03, high: 0.4, drift: 0.04, speed: 0.24 }),
];

export const chobotnice: Make = () => {
  const skin = d('#8a4fc0', 'velvet');
  const arms = many(8, (i) => ({ a: (i / 8) * TAU + 0.39, up: i === 0 || i === 3 }));
  const arm = (a: number, k: number): P3[] => { const [cx, sz] = [Math.cos(a), Math.sin(a)]; return [[cx * 0.14, 0.24, sz * 0.12], [cx * 0.27, 0.1, sz * 0.24], [cx * 0.42, 0.045, sz * 0.36], [cx * 0.5 + sz * 0.05 * k, 0.07, sz * 0.43 - cx * 0.05 * k], [cx * 0.46 + sz * 0.09 * k, 0.14, sz * 0.4 - cx * 0.09 * k]]; };
  return [
    still(
      arms.filter((q) => !q.up).map(({ a }, i) => dyed(worm(arm(a, i % 2 ? 1 : -1), [0.075, 0.062, 0.05, 0.036, 0.02], 24, 10), skin)),
      arms.filter((q) => !q.up).flatMap(({ a }) => [0.3, 0.37, 0.43].map((r, i) => c(place(egg(0.02 - i * 0.003, 0.014, 0.02 - i * 0.003), { x: Math.cos(a + 0.09) * r, y: 0.09 - i * 0.012, z: Math.sin(a + 0.09) * r * 0.88 }), '#e6c9ff'))),
      star(0.42, 0.42, 0.075, '#ffb347'),
    ),
    ...arms.filter((q) => q.up).map(({ a }): Part => { const s = Math.cos(a) > 0 ? 1 : -1; return joint([s * 0.17, 0.3, 0.08], (o, t) => void (o.rotation.z = s * Math.sin(t * 2 + s) * 0.18), dyed(worm([[0, 0, 0], [s * 0.15, -0.04, 0.02], [s * 0.26, 0.09, 0.03], [s * 0.25, 0.26, 0.03], [s * 0.17, 0.32, 0.03]], [0.07, 0.056, 0.044, 0.034, 0.02], 22, 10), skin), c(place(moulded(circle(0.05, 14), [[0, 0], [0, 0.012], [0.012, 0.026], [0.4, 0.03, true]]), { x: s * 0.15, y: 0.36, z: 0.04 }), s > 0 ? '#ffd23f' : '#ff8fa0', 'pearl')); }),
    joint(
      [0, 0.28, 0],
      (o, t) => { const k = Math.sin(t * 1.4) * 0.025; o.scale.set(1 + k, 1 - k, 1 + k); o.rotation.z = Math.sin(t * 0.9) * 0.04; },
      dyed(place(egg(0.25, 0.27, 0.23), { y: 0.24 }), skin),
      dyed(place(egg(0.2, 0.12, 0.18), { y: 0.03 }), skin),
      eye(-0.09, 0.2, 0.2, 0.052, { white: 1.45, look: [0.2, 0] }), eye(0.09, 0.2, 0.2, 0.052, { white: 1.45, look: [-0.2, 0] }),
      smile(0, 0.085, 0.215, 0.05, 0.026, 0.011, '#4a2068'), blush(0.165, 0.12, 0.165, 0.03, '#ff9ac0'),
      ([[-0.5, 0.9, 0.4], [0.35, 1, 0.3], [0.6, 0.6, -0.3], [-0.3, 0.8, -0.5]] as const).map((dir, i) => c(mark([0.25, 0.27, 0.23], [0, 0.24, 0], dir, 0.03 + (i % 2) * 0.012), '#b27ee0')),
      // a sailor's cap
      c(place(tube(0.13, 0.12, 0.06, 24), { x: 0.07, y: 0.51, rz: -0.25 }), '#ffffff', 'canvas'),
      c(place(tube(0.123, 0.123, 0.025, 24), { x: 0.06, y: 0.485, rz: -0.25 }), '#2f5d96', 'satin'),
      c(place(egg(0.115, 0.045, 0.115), { x: 0.08, y: 0.54, rz: -0.25 }), '#ffffff', 'canvas'),
      c(dot(0.095, 0.59, 0, 0.032), '#e0504a', 'curls', { fine: 0.2 }),
    ),
  ];
};

export const ostrov: Make = () => {
  const leaf = (a: number, l: number, tilt: number) => c(place(mould(patch(rounded([[0, -0.02], [l * 0.35, -0.075], [l * 0.75, -0.055], [l, 0], [l * 0.75, 0.055], [l * 0.35, 0.075], [0, 0.02]].map(([x, y]) => [x! - l / 2, y!] as const), 0.03, 4), 0.018, 0.008), (v) => { const k = (v.x + l / 2) / l; v.z -= k * k * l * 0.62; }), {}).applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(tilt)).multiply(new THREE.Matrix4().makeRotationX(-HALF)).multiply(new THREE.Matrix4().makeTranslation(l / 2, 0, 0))), '#3f9f52');
  return [
    still(
      c(place(egg(0.47, 0.17, 0.4), { y: 0 }), '#f2d594', 'felt'),
      c(worm([[-0.06, 0.12, -0.05], [-0.09, 0.32, -0.05], [-0.03, 0.55, -0.04], [0.06, 0.75, -0.03]], [0.055, 0.045, 0.038, 0.035], 22, 10), '#a5672f', 'wicker', { fine: 0.35 }),
      // a chest full of buttons
      all([
        c(place(rbox(0.24, 0.12, 0.16, 0.015), { y: 0.06 }), '#a5672f', 'wood'),
        [-0.085, 0.085].map((x) => c(place(rbox(0.025, 0.125, 0.166, 0.006), { x, y: 0.06 }), '#ffc93c', 'brass')),
        c(place(rbox(0.05, 0.05, 0.012, 0.01), { y: 0.085, z: 0.083 }), '#ffc93c', 'brass'),
        many(9, (i) => stud(0.032, d(['#e2302c', '#3d9bea', '#ffc328', '#22a653', '#9445dc', '#ee7a1a'][i % 6]!, 'enamel'), { x: -0.085 + (i % 3) * 0.085, y: 0.125 + (i % 2) * 0.012, z: -0.045 + Math.floor(i / 3) * 0.045, rx: -1.1 + (i % 4) * 0.2, rz: i })).flat(),
        c(place(rbox(0.24, 0.05, 0.17, 0.02), { y: 0.185, z: -0.1, rx: -1.0 }), '#b8763a', 'wood'),
        c(place(rbox(0.025, 0.054, 0.174, 0.006), { x: -0.085, y: 0.185, z: -0.1, rx: -1.0 }), '#ffc93c', 'brass'),
        c(place(rbox(0.025, 0.054, 0.174, 0.006), { x: 0.085, y: 0.185, z: -0.1, rx: -1.0 }), '#ffc93c', 'brass'),
      ], { x: 0.2, y: 0.12, z: 0.13, ry: -0.35 }),
      star(-0.24, 0.27, 0.07, '#ef7a5a').translate(0, 0.095, 0),
      c(place(patch(rounded([[-0.02, -0.07], [0.02, -0.07], [0.02, 0.07], [-0.02, 0.07]], 0.008, 2), 0.012, 0.004), { x: -0.2, y: 0.155, z: 0.06, rx: -1.25, rz: 0.7 }), '#d8433a'),
      c(place(patch(rounded([[-0.02, -0.07], [0.02, -0.07], [0.02, 0.07], [-0.02, 0.07]], 0.008, 2), 0.012, 0.004), { x: -0.2, y: 0.158, z: 0.06, rx: -1.25, rz: -0.7 }), '#d8433a'),
    ),
    joint([0.06, 0.77, -0.03], sway(0.06, 1.1), [0, 0.9, 1.75, 2.6, 3.55, 4.5, 5.4].map((a, i) => leaf(a, 0.38 + (i % 2) * 0.05, 0.42 + (i % 3) * 0.08)), [[0.04, -0.045, 0.045], [-0.045, -0.05, 0.03], [0.0, -0.05, -0.05]].map(([x, y, z]) => c(dot(x!, y!, z!, 0.048), '#7a4a2a', 'curls', { fine: 0.25 }))),
    ...waves([[-0.05, 0.43, 0.9], [-0.05, -0.42, 0.2]]),
  ];
};

export const ponorka: Make = () => [
  still(wire(0.4, 0, -0.03), stone(0.36, 0.22, 0.08, '#b9b2a6', 5), star(-0.34, 0.32, 0.085, '#ef7a5a')),
  weed(-0.42, -0.1, 0.46), weed(0.44, -0.1, 0.36, '#58b083'), weed(0.36, -0.2, 0.5),
  joint(
    [0, 0.45, 0],
    hover(0.028, 1.2, 0.05),
    c(place(egg(0.4, 0.21, 0.2), {}), '#ffc928', 'enamel'),
    c(place(tube(0.1, 0.125, 0.15, 24), { x: 0.02, y: 0.24 }), '#ffc928', 'enamel'),
    c(place(egg(0.1, 0.035, 0.1), { x: 0.02, y: 0.315 }), '#e0504a', 'enamel'),
    c(worm([[0.02, 0.3, 0], [0.02, 0.46, 0], [0.03, 0.5, 0], [0.1, 0.505, 0]], [0.02], 16, 8), '#e0504a', 'enamel'),
    c(place(tube(0.034, 0.026, 0.03, 14), { x: 0.115, y: 0.505, rz: -HALF }), '#a8dcf4', 'glass'),
    [-0.17, 0.02, 0.21].flatMap((x, i) => { const z = 0.2 * Math.sqrt(1 - (x / 0.4) ** 2) - 0.004; const ry = x * 0.9; return [c(place(ring(0.062, 0.017, 24, 8), { x, y: 0.03, z, ry }), '#e0504a', 'enamel'), c(place(egg(0.058, 0.058, 0.02), { x, y: 0.03, z: z - 0.004, ry }), '#8fd0ee', 'glass'), ...(i === 1 ? [c(place(egg(0.034, 0.034, 0.012), { x, y: 0.022, z: z + 0.012 }), '#b98452', 'curls', { fine: 0.15 }), ...eye(x - 0.013, 0.027, z + 0.024, 0.006), ...eye(x + 0.013, 0.027, z + 0.024, 0.006), c(dot(x - 0.026, 0.05, z + 0.01, 0.011), '#b98452'), c(dot(x + 0.026, 0.05, z + 0.01, 0.011), '#b98452')] : [])]; }),
    smile(0.33, -0.05, 0.1, 0.03, 0.02, 0.009, '#a04a1a'),
    c(place(ring(1, 0.012, 60, 6), { sx: 0.4, sy: 0.2, rx: HALF, s: 1.0 }), '#e0504a', 'satin'),
    [1, -1].map((s) => c(place(patch(rounded([[-0.09, -0.06], [0.08, -0.03], [0.04, 0.07], [-0.09, 0.06]], 0.025, 3), 0.025, 0.01), { x: -0.33, y: 0.0 + s * 0.13, z: -0.012, rz: s * 0.3, sy: s }), '#e0504a', 'enamel')),
    stud(0.02, d('#e0504a', 'enamel'), { x: -0.05, y: -0.12, z: 0.16, rx: 0.6 }), stud(0.02, d('#e0504a', 'enamel'), { x: 0.1, y: -0.12, z: 0.155, rx: 0.6 }),
  ),
  joint([-0.42, 0.45, 0], (o, t) => { o.position.y = 0.45 + Math.sin(t * 1.2) * 0.028; o.rotation.x = t * 6; }, many(3, (i) => c(place(egg(0.014, 0.07, 0.032), { y: 0.075, ry: 0.5 }).applyMatrix4(new THREE.Matrix4().makeRotationX((i / 3) * TAU)), '#8fa3b8', 'metal')), c(dot(0, 0, 0, 0.03), '#e0504a', 'enamel')),
  ...puffs([-0.46, 0.46, 0], 5, { color: '#d8f2ff', stuff: 'glass', r: 0.03, high: 0.4, drift: -0.12, speed: 0.4 }),
];

export const konik: Make = () => {
  const skin = d('#3cc0b4', 'knit', { fine: 0.32 });
  const curl = many(22, (i): P3 => { const k = i / 21; const a = -0.4 - k * TAU * 1.15; const r = 0.115 * (1 - k * 0.72); return [0.05 + Math.cos(a) * r, 0.17 + Math.sin(a) * r, 0]; });
  return [
    still(wire(0.3, 0.02, -0.06), star(0.36, 0.26, 0.09, '#ef7a5a'), stone(-0.34, 0.24, 0.075, '#b9b2a6', 9),
      [[-0.36, -0.12, 0.36, 0.1], [-0.36, -0.12, 0.28, -0.1]].map(([x, z, h, b]) => c(worm([[x!, 0, z!], [x! + b! * 0.6, h! * 0.5, z!], [x! + b!, h!, z!]], [0.035, 0.028, 0.02], 10, 8), '#ff6f7d', 'velvet'))),
    weed(0.38, -0.14, 0.5), weed(0.46, 0, 0.34, '#58b083'),
    joint(
      [0, 0.06, 0],
      (o, t) => { o.position.y = 0.06 + Math.sin(t * 1.3) * 0.03; o.rotation.set(0, -0.55 + Math.sin(t * 0.6) * 0.2, Math.sin(t * 1.3 + 1) * 0.05); },
      dyed(worm([...curl.slice().reverse(), [0.1, 0.22, 0], [0.02, 0.32, 0], [-0.03, 0.46, 0], [0.0, 0.6, 0], [0.05, 0.72, 0]], [0.012, 0.024, 0.034, 0.045, 0.07, 0.115, 0.12, 0.08, 0.075], 90, 12), skin),
      c(place(egg(0.08, 0.15, 0.09), { x: 0.05, y: 0.45, z: 0 }), '#ffe2a8', 'cord', { fine: 0.24, turn: HALF }),
      dyed(place(egg(0.115, 0.105, 0.1), { x: 0.07, y: 0.77 }), skin),
      dyed(worm([[0.13, 0.75, 0], [0.24, 0.715, 0], [0.285, 0.71, 0]], [0.055, 0.034, 0.042], 10, 10), skin),
      c(place(egg(0.012, 0.028, 0.026), { x: 0.325, y: 0.71 }), '#1f6f6a'),
      eye(0.115, 0.8, 0.075, 0.03, { white: 1.45, ry: 0.6 }), eye(0.115, 0.8, -0.075, 0.03, { white: 1.45, ry: 2.5 }),
      c(place(egg(0.022, 0.016, 0.01), { x: 0.13, y: 0.735, z: 0.085, ry: 0.5 }), '#ff9ab0'),
      many(5, (i) => { const a = 1.0 + i * 0.36; return c(place(cone(0.022, 0.075, 7), { x: 0.055 + Math.cos(a) * 0.115, y: 0.775 + Math.sin(a) * 0.115, rz: a - HALF }), '#ffc93c', 'satin'); }),
      many(5, (i) => c(place(egg(0.028, 0.018, 0.018), { x: -0.125 + Math.abs(i - 2) * 0.012, y: 0.36 + i * 0.055 }), '#ffc93c', 'satin')),
    ),
    joint([-0.12, 0.52, 0], (o, t) => { o.position.y = 0.52 + Math.sin(t * 1.3) * 0.03; o.rotation.set(0, -0.55 + Math.sin(t * 11) * 0.35, 0.2); }, flap(0.15, 0.17, d('#ffc93c', 'satin'), null, { rz: 1.35 }, {}, 0.02)),
    ...puffs([0.33, 0.78, 0.04], 3, { color: '#d8f2ff', stuff: 'glass', r: 0.028, high: 0.3, drift: 0.05, speed: 0.3 }),
  ];
};

export const velryba: Make = () => shrink(0.97, -0.02, [
  ...waves([[0, -0.32, 0.3]]),
  joint(
    [0, 0.05, 0],
    (o, t) => { o.position.y = 0.05 + Math.sin(t * 1.1) * 0.025; o.rotation.set(0, -0.62, Math.sin(t * 1.1 + 0.8) * 0.04); },
    c(place(egg(0.42, 0.3, 0.29), { x: 0.06, y: 0.27 }), '#4a6fa6', 'denim', { ink: '#c7d8ea' }),
    c(place(egg(0.38, 0.23, 0.265), { x: 0.09, y: 0.19 }), '#fff6e6', 'cord', { fine: 0.4, uv: (x, y, z) => [Math.atan2(y - 0.3, z) * 0.3, x] }),
    c(worm([[-0.2, 0.28, 0], [-0.42, 0.32, 0], [-0.53, 0.46, 0], [-0.55, 0.6, 0]], [0.2, 0.12, 0.065, 0.045], 22, 14), '#4a6fa6', 'denim', { ink: '#c7d8ea' }),
    [1, -1].map((s) => flap(0.13, 0.27, d('#4a6fa6', 'denim', { ink: '#c7d8ea' }), null, { x: -0.55, y: 0.6, z: 0, rx: s * 1.12, rz: 0.25 }, {}, 0.05)).flat(),
    [1, -1].map((s) => flap(0.15, 0.28, d('#3f6194', 'denim', { ink: '#aac2dd' }), null, { x: 0.12, y: 0.18, z: s * 0.25, rx: s * 1.95, rz: 0.55 }, {}, 0.05)).flat(),
    eye(0.33, 0.29, 0.205, 0.036, { ry: 0.85, white: 1.4, look: [0.1, 0] }), eye(0.33, 0.29, -0.205, 0.036, { ry: 2.3, white: 1.4 }),
    c(worm([[0.27, 0.19, 0.27], [0.36, 0.165, 0.22], [0.43, 0.175, 0.13], [0.455, 0.2, 0.05]], [0.011], 16, 6), '#2f4a74', 'satin'),
    c(place(egg(0.035, 0.022, 0.014), { x: 0.29, y: 0.225, z: 0.25, ry: 0.7 }), '#ff9a9a'),
    // darned in two places
    c(place(patch(rounded([[-0.06, -0.05], [0.06, -0.05], [0.06, 0.05], [-0.06, 0.05]], 0.015, 3), 0.014, 0.006), { x: -0.06, y: 0.42, z: 0.225, rx: -0.75, ry: -0.1, rz: 0.2 }), '#e0504a', 'canvas', { print: 'dots', ink: '#ffffff', repeat: 0.06 }),
    c(place(egg(0.05, 0.02, 0.05), { x: 0.08, y: 0.565 }), '#2f4a74', 'denim'),
  ),
  joint(
    [0.07, 0.62, -0.03],
    (o, t) => { const k = Math.max(0, Math.sin(t * 1.1 + 0.4)); o.scale.set(0.6 + k * 0.4, 0.15 + k * 0.85, 0.6 + k * 0.4); o.position.y = 0.6 + Math.sin(t * 1.1) * 0.025; },
    many(7, (i) => { const a = (i / 7) * TAU; const r = 0.17; return [c(worm([[0, 0, 0], [Math.cos(a) * r * 0.3, 0.22, Math.sin(a) * r * 0.3], [Math.cos(a) * r * 0.85, 0.27, Math.sin(a) * r * 0.85], [Math.cos(a) * r * 1.15, 0.15, Math.sin(a) * r * 1.15]], [0.016, 0.013], 16, 6), i % 2 ? '#8fd0f2' : '#c9ecff', 'satin'), c(dot(Math.cos(a) * r * 1.16, 0.12, Math.sin(a) * r * 1.16, 0.027), '#c9ecff', 'glass')]; }).flat(),
  ),
  ...waves([[-0.02, 0.36, 1.2], [-0.07, 0.45, 0.1]]),
]);
