/** Sametová noc: things that shine, fly and sleep. */
import * as THREE from 'three';
import { cone, place, rbox, ring, tube } from '../../kit/game/three/paint';
import { eye, flap, smile, stud } from '../animal';
import { circle, mould, moulded, oblong, patch, pill, rod, rounded, starry, worm, type P3 } from '../forms';
import { all, blush, c, cloud, d, dot, dyed, egg, flicker, HALF, hover, joint, leaf, many, nod, orbit, puffs, shrink, shut, spin, still, sway, TAU, tuft, wire, type Make, type Part } from './kit';

const GOLD = '#ffd04a';
const MIST = '#cfc6ff';
const twinkle = (r: number, at: P3, color = GOLD, k = 0): Part =>
  joint(at, (o, t) => { o.rotation.set(0, Math.sin(t * 1.1 + k) * 0.7, Math.sin(t * 0.8 + k * 2) * 0.2); const s = 1 + Math.sin(t * 2.6 + k * 3) * 0.12; o.scale.set(s, s, s); }, c(moulded(starry(5, r, r * 0.5, r * 0.14, 3), [[r * 0.12, -r * 0.25], [0, 0], [r * 0.12, r * 0.25], [0.45, r * 0.36, true]], 'both'), color, 'satin', { glow: 0.5 }));
/** A star that hangs on a thread. */
const hanging = (at: P3, long: number, r: number, k: number, color = GOLD): Part =>
  joint(at, sway(0.16, 1.2, k), c(rod([0, 0, 0], [0, -long, 0], 0.005, 0.005, 5), '#fff3cf', 'satin'), all([c(moulded(starry(5, r, r * 0.5, r * 0.14, 3), [[r * 0.12, -r * 0.25], [0, 0], [r * 0.12, r * 0.25], [0.45, r * 0.36, true]], 'both'), color, 'satin', { glow: 0.5 })], { y: -long - r * 0.8 }));

export const hvezdicka: Make = () => [
  still(cloud(0, 0.13, 0, 1.15, MIST), cloud(-0.28, 0.07, 0.17, 0.62, '#e6e0ff'), cloud(0.3, 0.06, 0.15, 0.55, '#e6e0ff')),
  joint(
    [0, 0.27, 0.04],
    (o, t) => { o.rotation.z = 0.08 + Math.sin(t * 1) * 0.07; const k = Math.sin(t * 2) * 0.012; o.scale.set(1 + k, 1 - k, 1); },
    c(place(moulded(starry(5, 0.4, 0.225, 0.11, 7), [[0.06, -0.1], [0.015, -0.06], [0, 0], [0.015, 0.06], [0.06, 0.1], [0.55, 0.15, true], [0.25, 0.165, true]], 'both'), { y: 0.33 }), GOLD, 'velvet', { glow: 0.22 }),
    shut(0.08, 0.33, 0.158, 0.034, '#8a4a1a'),
    smile(0, 0.265, 0.16, 0.034, 0.018, 0.009, '#8a4a1a'),
    blush(0.142, 0.285, 0.145, 0.03, '#ff9a5a'),
    // the corner of a blanket keeps it warm
    c(place(patch(rounded([[-0.26, -0.1], [0.24, -0.12], [0.25, 0.06], [0.02, 0.0], [-0.25, 0.07]], 0.04, 4), 0.05, 0.03), { y: 0.085, z: 0.1 }), '#4a6fd0', 'velvet', { print: 'stars', ink: '#cfe0ff', repeat: 0.22 }),
  ),
  twinkle(0.055, [-0.36, 0.66, 0.05], '#ffe9a8', 1),
  twinkle(0.045, [0.4, 0.78, 0], '#ffe9a8', 2.2),
  twinkle(0.04, [0.3, 0.42, 0.22], '#ffe9a8', 4),
];

export const netopyr: Make = () => {
  const fur = d('#6d5a9c', 'curls', { fine: 0.4 });
  const skin = d('#4b3a78', 'velvet');
  return [
    still(
      c(worm([[-0.4, 0, -0.02], [-0.36, 0.42, -0.02], [-0.4, 0.8, -0.02], [-0.3, 1.02, -0.02]], [0.09, 0.06, 0.055, 0.05], 20, 10), '#7b5134', 'cord', { fine: 0.32 }),
      c(worm([[-0.38, 0.84, -0.02], [-0.1, 0.97, 0], [0.2, 0.95, 0], [0.48, 1.0, -0.02]], [0.05, 0.042, 0.036, 0.018], 20, 9), '#7b5134', 'cord', { fine: 0.32 }),
      leaf(0.09, 0.16, d('#4f7f5a'), { x: 0.42, y: 0.98, rz: -0.6 }),
      leaf(0.09, 0.15, d('#5f9368'), { x: 0.3, y: 0.98, rz: 0.4 }),
      leaf(0.1, 0.16, d('#4f7f5a'), { x: -0.3, y: 1.02, rz: 0.7 }),
      tuft(-0.24, 0.16, '#4f7f5a'), tuft(0.3, 0.22, '#4f7f5a'),
      c(place(egg(0.05, 0.05, 0.05), { x: 0.18, y: 0.05, z: 0.3 }), '#ff9a3a', 'velvet'),
    ),
    joint(
      [0.1, 0.94, 0.03],
      (o, t) => void o.rotation.set(Math.sin(t * 1.1) * 0.08, Math.sin(t * 0.6) * 0.25, Math.sin(t * 1.3) * 0.07),
      [1, -1].map((s) => c(rod([s * 0.045, 0.0, 0], [s * 0.045, -0.1, 0], 0.012, 0.016, 6), '#4b3a78')),
      dyed(place(egg(0.15, 0.18, 0.14), { y: -0.24 }), fur),
      dyed(place(egg(0.165, 0.15, 0.15), { y: -0.47, z: 0.02 }), fur),
      // ears point down, he hangs with his head low
      [1, -1].map((s) => flap(0.13, 0.17, skin, d('#e59ac0', 'velvet'), { x: s * 0.11, y: -0.55, z: 0.02, rz: Math.PI + s * 0.4 }, {}, 0.05)).flat(),
      eye(-0.062, -0.45, 0.155, 0.032, { white: 1.45, look: [0.1, 0.2] }), eye(0.062, -0.45, 0.155, 0.032, { white: 1.45, look: [-0.1, 0.2] }),
      c(place(egg(0.02, 0.014, 0.014), { y: -0.4, z: 0.17 }), '#e59ac0', 'velvet'),
      // upside down his smile is a smile too
      smile(0, -0.36, 0.158, 0.034, -0.016, 0.008, '#2c1f4a'),
      [1, -1].map((s) => c(place(cone(0.009, 0.024, 5), { x: s * 0.018, y: -0.345, z: 0.16 }), '#ffffff', 'plastic')),
    ),
    ...([1, -1] as const).map((s) => joint([0.1 + s * 0.1, 0.8, 0.05], (o, t) => { const k = Math.max(0, Math.sin(t * 0.75)) ** 6; o.rotation.set(Math.sin(t * 1.1) * 0.08, s * (-0.55 + k * 0.75) , s * (0.1 + k * (0.35 + Math.sin(t * 16) * 0.22))); }, dyed(place(patch(rounded([[0, -0.3], [0.09, -0.24], [0.15, -0.28], [0.2, -0.18], [0.26, -0.16], [0.24, 0.02], [0.12, 0.12], [0, 0.08]].map(([x, y]) => [x! - 0.12, y! + 0.1] as const), 0.03, 3), 0.03, 0.012), { x: s * 0.12, y: -0.12, sx: s }), skin))),
    twinkle(0.05, [-0.1, 0.3, 0.2], '#ffe9a8', 2),
    twinkle(0.04, [0.44, 0.62, 0.05], '#ffe9a8', 0.5),
  ];
};

export const raketa: Make = () => [
  still(cloud(-0.2, 0.08, 0.1, 0.8, '#e6e0ff'), cloud(0.2, 0.07, 0.12, 0.75, MIST), cloud(0, 0.06, -0.16, 0.8, MIST), wire(0.26, 0, -0.02)),
  joint(
    [0, 0.26, 0],
    (o, t) => { o.position.y = 0.27 + Math.sin(t * 1.6) * 0.025; o.position.x = Math.sin(t * 19) * 0.0025; o.rotation.z = Math.sin(t * 0.9) * 0.05; },
    c(place(moulded(circle(0.17, 34), [[0.06, 0], [0.02, 0.03], [0, 0.16], [0.0, 0.3], [0.035, 0.46]], 'both'), { rx: -HALF }), '#fff6ea', 'canvas'),
    c(place(moulded(circle(0.136, 30), [[0, 0.0], [0.02, 0.06], [0.055, 0.14], [0.1, 0.2], [0.3, 0.225, true]]), { rx: -HALF, y: 0.455 }), '#e0443c', 'felt'),
    c(dot(0, 0.685, 0, 0.026), GOLD, 'brass'),
    [0.055, 0.44].map((y) => c(place(ring(y < 0.1 ? 0.158 : 0.14, 0.014, 34, 7), { y, rx: HALF }), '#e0443c', 'satin')),
    c(place(ring(0.066, 0.018, 26, 8), { y: 0.3, z: 0.166 }), GOLD, 'brass'),
    c(place(egg(0.06, 0.06, 0.02), { y: 0.3, z: 0.16 }), '#7cc4ee', 'glass'),
    // a mouse from the wheel is the pilot
    c(place(egg(0.033, 0.03, 0.012), { y: 0.292, z: 0.178 }), '#9c9ba6', 'velvet'), c(dot(-0.028, 0.32, 0.172, 0.014), '#9c9ba6', 'velvet'), c(dot(0.028, 0.32, 0.172, 0.014), '#9c9ba6', 'velvet'),
    eye(-0.012, 0.297, 0.19, 0.006), eye(0.012, 0.297, 0.19, 0.006), c(dot(0, 0.283, 0.191, 0.005), '#e2738a'),
    many(3, (i) => c(place(place(patch(rounded([[0, -0.09], [0.13, -0.13], [0.12, 0.02], [0, 0.15]].map(([x, y]) => [x! - 0.055, y!] as const), 0.03, 3), 0.035, 0.012), { x: 0.2, y: 0.1, z: -0.018 }), { ry: HALF + 0.52 + (i / 3) * TAU }), '#e0443c', 'felt')),
    c(place(tube(0.075, 0.1, 0.045, 20), { y: -0.012 }), '#8fa3b8', 'metal'),
    stud(0.02, d('#3d9bea', 'enamel'), { x: -0.05, y: 0.16, z: 0.162 }), stud(0.02, d('#ffc328', 'enamel'), { x: 0, y: 0.155, z: 0.17 }), stud(0.02, d('#22a653', 'enamel'), { x: 0.05, y: 0.16, z: 0.162 }),
  ),
  joint([0, 0.24, 0], (o, t) => { flicker(o, t * 1.6); o.position.y = 0.24 + Math.sin(t * 1.6) * 0.025; }, c(place(egg(0.075, 0.11, 0.07), { y: -0.07 }), '#ff5a14', 'felt', { glow: 0.45 }), c(place(cone(0.05, 0.13, 9), { y: -0.17, rx: Math.PI }), '#ff5a14', 'felt', { glow: 0.45 }), c(place(egg(0.045, 0.07, 0.05), { y: -0.05, z: 0.03 }), '#ffc21f', 'felt', { glow: 0.55 })),
  ...puffs([0.05, 0.08, 0.05], 3, { color: '#ffffff', r: 0.055, high: 0.05, drift: 0.42, speed: 0.4 }),
  ...puffs([-0.05, 0.08, 0.05], 3, { color: '#ffffff', r: 0.055, high: 0.05, drift: -0.42, speed: 0.4 }),
  twinkle(0.05, [0.38, 0.72, 0], '#ffe9a8', 1),
  twinkle(0.04, [-0.36, 0.56, 0.1], '#ffe9a8', 3),
];

export const balon: Make = () => {
  const cols = ['#e0443c', '#ffc93c', '#3d9bea', '#ffc93c'];
  return [
    still(cloud(-0.24, 0.08, 0.12, 0.8, '#e6e0ff'), cloud(0.24, 0.07, 0.06, 0.75, MIST), wire(0.2, 0, -0.04)),
    joint(
      [0, 0.2, 0],
      hover(0.035, 1, 0.045),
      many(12, (i) => { const g = new THREE.SphereGeometry(1, 5, 20, (i / 12) * TAU, TAU / 12); return c(mould(g, (v) => { const k = v.y < 0 ? 1 - 0.42 * v.y * v.y : 1; const a = Math.atan2(v.z, v.x); const bulge = 1 + 0.045 * Math.cos(((((a / TAU) * 12) % 1) + 1) % 1 * TAU + Math.PI); v.set(v.x * 0.33 * k * bulge, v.y * (v.y < 0 ? 0.4 : 0.32) + 0.62, v.z * 0.33 * k * bulge); }), cols[i % 4]!, 'satin', { fine: 0.9 }); }),
      c(place(ring(0.13, 0.02, 24, 7), { y: 0.26, rx: HALF }), '#fff3df', 'satin'),
      many(6, (i) => { const a = (i / 6) * TAU + 0.3; return c(rod([Math.cos(a) * 0.1, 0.09, Math.sin(a) * 0.1], [Math.cos(a) * 0.13, 0.27, Math.sin(a) * 0.13], 0.006, 0.006, 5), '#fff3df', 'satin'); }),
      c(place(tube(0.115, 0.095, 0.13, 22), { y: 0.03 }), '#c98a4e', 'wicker', { fine: 0.35 }),
      c(place(ring(0.112, 0.018, 24, 7), { y: 0.095, rx: HALF }), '#a5672f', 'satin'),
      c(dot(0, 0.15, 0.02, 0.055), '#f5b8bd', 'curls', { fine: 0.25 }), [1, -1].map((s) => flap(0.035, 0.09, d('#f5b8bd', 'velvet'), null, { x: s * 0.025, y: 0.19, z: 0.02, rz: -s * 0.2 }, {}, 0.018)).flat(),
      eye(-0.02, 0.158, 0.072, 0.008), eye(0.02, 0.158, 0.072, 0.008), c(dot(0, 0.142, 0.076, 0.007), '#e2738a'),
      [0.9, 2.4].map((a) => [c(rod([Math.cos(a) * 0.115, 0.09, Math.sin(a) * 0.115], [Math.cos(a) * 0.13, 0.0, Math.sin(a) * 0.13], 0.004, 0.004, 5), '#fff3df'), c(place(egg(0.028, 0.036, 0.028), { x: Math.cos(a) * 0.132, y: -0.02, z: Math.sin(a) * 0.132 }), '#e8c79a', 'canvas', { fine: 0.25 })]).flat(),
      stud(0.05, d(GOLD, 'brass'), { y: 0.62, z: 0.338 }),
    ),
    twinkle(0.045, [0.42, 0.52, 0.08], '#ffe9a8', 1),
    twinkle(0.05, [-0.42, 0.74, 0], '#ffe9a8', 2.6),
  ];
};

export const planeta: Make = () => [
  still(wire(0.42, 0, -0.04), cloud(-0.28, 0.06, 0.1, 0.6, MIST), cloud(0.26, 0.06, 0.16, 0.55, '#e6e0ff')),
  joint(
    [0, 0.6, 0],
    (o, t) => { o.position.y = 0.6 + Math.sin(t * 1.1) * 0.02; o.rotation.set(0.0, Math.sin(t * 0.5) * 0.25, 0.32 + Math.sin(t * 0.7) * 0.04); },
    c(place(egg(0.27, 0.27, 0.27, 5), {}), '#2f9fa8', 'velvet', { print: 'stripes', ink: '#7fd8d0', repeat: 0.2, turn: HALF, uv: (x, y) => [x, y] }),
    // the face is a little higher, or the ring would hide its smile
    eye(-0.075, 0.13, 0.226, 0.032, { white: 1.4 }), eye(0.075, 0.13, 0.226, 0.032, { white: 1.4 }), smile(0, 0.045, 0.268, 0.042, 0.022, 0.0105, '#0f4f58'), blush(0.138, 0.066, 0.222, 0.026, '#ff9ab0'),
    c(place(moulded(circle(0.47, 60), [[0, 0], [0.01, 0.014], [0.07, 0.02], [0.13, 0.014], [0.14, 0], [0.13, -0.014], [0.07, -0.02], [0.01, -0.014], [0, 0]], 'front').scale(1, 1, 1), { rx: HALF }).toNonIndexed(), GOLD, 'sequins', { fine: 0.45 }),
  ),
  joint([0, 0.62, 0], orbit(0.46, 0.4, 0.8, 0, 0.16), c(dot(0, 0, 0, 0.065), '#f2e3c4', 'felt'), c(place(egg(0.018, 0.018, 0.01), { x: 0.02, y: 0.02, z: 0.06 }), '#d9c49a'), c(place(egg(0.012, 0.012, 0.01), { x: -0.025, y: -0.01, z: 0.06 }), '#d9c49a')),
  twinkle(0.045, [-0.4, 0.88, 0], '#ffe9a8', 1),
  twinkle(0.04, [0.42, 0.3, 0.12], '#ffe9a8', 3),
];

export const ufo: Make = () => [
  still(wire(0.5, 0, -0.18), tuft(-0.36, 0.2, '#4f7f5a'), tuft(0.36, 0.14, '#4f7f5a'), tuft(0.16, 0.38, '#4f7f5a', 0.8), c(place(moulded(circle(0.27, 30), [[0, 0], [0.01, 0.008], [0.5, 0.01, true]]), { rx: -HALF }), '#fff0a0', 'felt', { glow: 0.25 })),
  { at: [0, 0, 0], see: 0.3, move: (o, t) => { o.scale.x = o.scale.z = 1 + Math.sin(t * 5) * 0.02; }, parts: [c(place(tube(0.1, 0.27, 0.52, 34, true), { y: 0.27 }), '#fff6a0', 'matt', { glow: 0.5 })] },
  joint(
    [0, 0.64, 0],
    (o, t) => { o.position.y = 0.64 + Math.sin(t * 1.4) * 0.02; o.rotation.set(Math.sin(t * 1.1) * 0.05, 0, Math.sin(t * 0.9) * 0.08); },
    c(place(moulded(circle(0.42, 44), [[0.3, -0.09], [0.2, -0.085], [0.03, -0.02], [0, 0], [0.03, 0.02], [0.16, 0.07], [0.24, 0.1]], 'both'), { rx: -HALF }), '#a9b8d6', 'metal'),
    c(place(ring(0.41, 0.022, 48, 8), { rx: HALF }), '#e0443c', 'enamel'),
    c(place(ring(0.19, 0.02, 36, 8), { y: 0.095, rx: HALF }), GOLD, 'brass'),
    // the driver
    dyed(place(egg(0.09, 0.075, 0.08), { y: 0.1 }), d('#7fd06a', 'velvet')),
    dyed(place(egg(0.115, 0.1, 0.1), { y: 0.2 }), d('#7fd06a', 'velvet')),
    eye(-0.052, 0.21, 0.085, 0.03, { white: 1.4 }), eye(0.052, 0.21, 0.085, 0.03, { white: 1.4 }), smile(0, 0.155, 0.098, 0.03, 0.016, 0.008, '#2d6b3a'),
    [1, -1].map((s) => [c(worm([[s * 0.04, 0.28, 0], [s * 0.06, 0.35, 0.01]], [0.009], 5, 5), '#7fd06a'), c(dot(s * 0.062, 0.365, 0.01, 0.018), '#ff8fb0', 'enamel')]).flat(),
  ),
  joint([0, 0.64, 0], (o, t) => { o.position.y = 0.64 + Math.sin(t * 1.4) * 0.02; o.rotation.set(Math.sin(t * 1.1) * 0.05, t * 0.9, Math.sin(t * 0.9) * 0.08); }, many(8, (i) => { const a = (i / 8) * TAU; return c(place(egg(0.032, 0.026, 0.032), { x: Math.cos(a) * 0.31, y: 0.045, z: Math.sin(a) * 0.31 }), ['#ff6b78', '#ffe27a', '#7ddcff', '#a6ff9a'][i % 4]!, 'enamel', { glow: 0.6 }); })),
  // a sheep that did not ask for this
  joint([0, 0.27, 0], (o, t) => { o.position.y = 0.27 + Math.sin(t * 1.2) * 0.05; o.rotation.set(Math.sin(t * 0.9) * 0.25, t * 0.5, Math.sin(t * 0.7) * 0.3); }, many(9, (i) => { const a = i * 2.4; const z = 1 - (2 * (i + 0.5)) / 9; const s = Math.sqrt(1 - z * z); return c(dot(Math.cos(a) * s * 0.07, Math.sin(a) * s * 0.05, z * 0.045, 0.04), '#fff7e8', 'curls', { fine: 0.3 }); }), c(place(egg(0.034, 0.042, 0.034), { x: 0.09, y: 0.03 }), '#5b4850', 'velvet'), eye(0.11, 0.045, 0.024, 0.009), eye(0.11, 0.045, -0.024, 0.009), [[0.04, 0.03], [0.04, -0.03], [-0.05, 0.03], [-0.05, -0.03]].map(([x, z]) => c(place(pill(0.011, 0.07, 6), { x: x!, y: -0.065, z: z! }), '#5b4850', 'velvet'))),
];

export const lucerna: Make = () => {
  const iron = d('#4a4f78', 'enamel');
  const fly = (p: number, r: number, y: number, v: number): Part => ({ at: [0, y, 0], move: orbit(r, r * 0.8, v, p, 0.09), parts: [c(dot(0, 0, 0, 0.02), '#eaff8a', 'matt', { glow: 1.6 })] });
  return [
    still(
      tuft(-0.34, 0.2, '#4f7f5a'), tuft(0.34, 0.24, '#4f7f5a'), tuft(-0.16, 0.38, '#4f7f5a', 0.8),
      dyed(place(tube(0.22, 0.25, 0.06, 8), { y: 0.03 }), iron),
      dyed(place(tube(0.18, 0.21, 0.06, 8), { y: 0.085 }), iron),
      many(4, (i) => { const a = (i / 4) * TAU + 0.39; return dyed(rod([Math.cos(a) * 0.185, 0.1, Math.sin(a) * 0.185], [Math.cos(a) * 0.185, 0.6, Math.sin(a) * 0.185], 0.017, 0.017, 7), iron); }),
      [0.13, 0.58].map((y) => dyed(place(ring(0.19, 0.019, 34, 7), { y, rx: HALF }), iron)),
      dyed(place(cone(0.26, 0.17, 8), { y: 0.68 }), iron),
      dyed(place(tube(0.06, 0.09, 0.05, 8), { y: 0.77 }), iron),
      dyed(place(ring(0.075, 0.015, 26, 7), { y: 0.86 }), iron),
      c(place(tube(0.062, 0.066, 0.2, 18), { y: 0.21 }), '#fff3df', 'pearl'),
      c(worm([[0.05, 0.3, 0.03], [0.066, 0.24, 0.03], [0.066, 0.17, 0.03]], [0.014, 0.016], 6, 6), '#fff3df', 'pearl'),
      c(rod([0, 0.3, 0], [0, 0.34, 0], 0.006, 0.006, 5), '#2a1a20'),
      // ivy
      c(worm([[-0.24, 0, 0.1], [-0.21, 0.2, 0.12], [-0.13, 0.4, 0.18], [-0.05, 0.6, 0.2]], [0.01], 16, 5), '#4f7f5a'),
      [[-0.22, 0.12, 0.13, 0.9], [-0.18, 0.26, 0.15, -0.9], [-0.12, 0.42, 0.19, 0.8], [-0.07, 0.55, 0.205, -0.7]].map(([x, y, z, r]) => leaf(0.07, 0.1, d('#5f9368'), { x: x!, y: y!, z: z!, rz: r! })).flat(),
    ),
    { at: [0, 0.35, 0], see: 0.22, move: () => {}, parts: [c(place(tube(0.178, 0.178, 0.45, 34, true), {}), '#ffe9a0', 'plastic', { glow: 0.6 })] },
    joint([0, 0.33, 0], flicker, c(place(egg(0.035, 0.055, 0.035), { y: 0.045 }), '#ff7a1f', 'felt', { glow: 0.8 }), c(place(cone(0.026, 0.08, 8), { y: 0.105 }), '#ff7a1f', 'felt', { glow: 0.8 }), c(place(egg(0.02, 0.035, 0.022), { y: 0.04, z: 0.02 }), '#ffe07a', 'felt', { glow: 1.2 })),
    fly(0, 0.42, 0.5, 0.9), fly(1.7, 0.36, 0.72, -0.7), fly(3.2, 0.45, 0.3, 0.6), fly(4.6, 0.4, 0.62, 1.1), fly(5.6, 0.32, 0.42, -0.95),
  ];
};

export const vlacek: Make = () => {
  const wheels = (x: number, z: number, r = 0.062): Part => joint([x, r + 0.035, z], spin(-3.2), stud(r, d('#ffc93c', 'enamel'), {}), c(place(ring(r * 0.95, 0.012, 22, 6), {}), '#3a3f6a', 'plastic'));
  const back = (x: number, z: number, r = 0.062): G => c(place(tube(r, r, 0.03, 18), { x, y: r + 0.035, z, rx: HALF }), '#3a3f6a', 'plastic');
  type G = ReturnType<typeof c>;
  return [
    still(
      [0.1, -0.1].map((z) => c(rod([-0.6, 0.03, z], [0.6, 0.03, z], 0.012, 0.012, 7), '#aab6cc', 'metal')),
      many(11, (i) => c(place(rbox(0.045, 0.02, 0.32, 0.008), { x: -0.55 + i * 0.11, y: 0.012 }), '#7b5134', 'wood')),
      [0.36, 0.2, 0.08, -0.22, -0.42].map((x) => back(x, -0.1)),
      tuft(-0.44, 0.32, '#4f7f5a'), tuft(0.42, 0.32, '#4f7f5a'),
    ),
    joint(
      [0, 0, 0],
      (o, t) => { o.position.y = Math.abs(Math.sin(t * 6.4)) * 0.007; o.rotation.z = Math.sin(t * 6.4) * 0.006; },
      // the engine
      c(place(rbox(0.42, 0.05, 0.24, 0.02), { x: 0.24, y: 0.15 }), '#3a3f6a', 'plastic'),
      c(place(tube(0.1, 0.1, 0.26, 26), { x: 0.31, y: 0.265, rz: HALF }), '#e0443c', 'enamel'),
      [0.22, 0.4].map((x) => c(place(ring(0.101, 0.011, 28, 6), { x, y: 0.265, ry: HALF }), GOLD, 'brass')),
      c(place(egg(0.02, 0.095, 0.095), { x: 0.44, y: 0.265 }), '#fff3df', 'felt'),
      eye(0.46, 0.29, 0.035, 0.016, { ry: HALF }), eye(0.46, 0.29, -0.035, 0.016, { ry: HALF }),
      c(place(worm([[-0.04, 0.02, 0], [0, 0, 0.004], [0.04, 0.02, 0]], [0.007], 8, 5), { x: 0.461, y: 0.225, ry: HALF }), '#a03c1c'),
      c(place(tube(0.05, 0.03, 0.12, 16), { x: 0.36, y: 0.41 }), '#3a3f6a', 'plastic'), c(place(ring(0.048, 0.012, 20, 6), { x: 0.36, y: 0.47, rx: HALF }), GOLD, 'brass'),
      c(place(egg(0.035, 0.04, 0.035), { x: 0.25, y: 0.375 }), GOLD, 'brass'),
      c(place(rbox(0.15, 0.25, 0.23, 0.02), { x: 0.09, y: 0.3 }), '#4a6fd0', 'enamel'),
      c(place(rbox(0.2, 0.035, 0.28, 0.016), { x: 0.09, y: 0.44 }), '#e0443c', 'enamel'),
      c(place(patch(oblong(0.08, 0.09, 0.015, 3), 0.01, 0.005), { x: 0.09, y: 0.345, z: 0.113 }), '#ffe08a', 'felt', { glow: 0.7 }),
      c(place(egg(0.024, 0.022, 0.01), { x: 0.09, y: 0.33, z: 0.127 }), '#9c6a45'), c(dot(0.074, 0.35, 0.125, 0.009), '#9c6a45'), c(dot(0.106, 0.35, 0.125, 0.009), '#9c6a45'),
      c(place(cone(0.05, 0.09, 4), { x: 0.47, y: 0.1, rz: -1.9 }), GOLD, 'brass'),
      // a sleeping car
      c(rod([0.02, 0.14, 0], [-0.1, 0.14, 0], 0.014, 0.014, 7), '#3a3f6a', 'plastic'),
      c(place(rbox(0.4, 0.05, 0.24, 0.02), { x: -0.32, y: 0.15 }), '#3a3f6a', 'plastic'),
      c(place(rbox(0.38, 0.17, 0.23, 0.03, 3), { x: -0.32, y: 0.25 }), '#8e5fd0', 'velvet', { print: 'stars', ink: '#ffdf82', repeat: 0.2 }),
      c(place(egg(0.2, 0.05, 0.125), { x: -0.32, y: 0.335 }), '#4a6fd0', 'felt'),
      [-0.43, -0.32, -0.21].map((x) => c(place(patch(oblong(0.065, 0.075, 0.015, 3), 0.012, 0.005), { x, y: 0.27, z: 0.112 }), '#ffe08a', 'felt', { glow: 0.7 })),
    ),
    wheels(0.36, 0.12), wheels(0.2, 0.12), wheels(0.08, 0.12), wheels(-0.22, 0.12), wheels(-0.42, 0.12),
    ...puffs([0.36, 0.5, 0], 5, { color: '#e6e0ff', r: 0.05, high: 0.32, drift: -0.5, speed: 0.4 }),
    twinkle(0.045, [-0.36, 0.68, -0.1], '#ffe9a8', 2),
  ];
};

export const drak: Make = () => {
  const skin = d('#5b7fe0', 'knit', { fine: 0.38 });
  const belly = d('#ffe2a8', 'cord', { fine: 0.24, turn: HALF });
  const horn = d(GOLD, 'satin');
  const spike = (x: number, y: number, z: number, s: number, rx = 0) => c(place(cone(0.035 * s, 0.09 * s, 7), { x, y, z, rx }), GOLD, 'satin');
  return shrink(0.95, 0.02, [
    still(
      dyed(place(egg(0.21, 0.26, 0.2), { y: 0.27 }), skin), dyed(place(egg(0.15, 0.2, 0.1), { y: 0.25, z: 0.12 }), belly),
      [1, -1].map((s) => dyed(place(egg(0.1, 0.09, 0.15), { x: s * 0.17, y: 0.08, z: 0.1 }), skin)),
      [1, -1].flatMap((s) => [-0.035, 0, 0.035].map((dx) => c(place(cone(0.016, 0.045, 6), { x: s * 0.17 + dx, y: 0.05, z: 0.245, rx: HALF }), '#fff3df', 'plastic'))),
      dyed(worm([[0.02, 0.12, -0.14], [-0.24, 0.07, -0.12], [-0.44, 0.07, 0.06], [-0.4, 0.12, 0.28], [-0.24, 0.16, 0.34]], [0.13, 0.095, 0.065, 0.045, 0.024], 34, 11), skin),
      c(place(patch(rounded([[-0.06, -0.04], [0, -0.02], [0.06, -0.04], [0, 0.09]], 0.012, 3), 0.03, 0.01), { x: -0.2, y: 0.185, z: 0.35, rz: -1.2 }), GOLD, 'satin'),
      [[0, 0.4, -0.18, 1.1, -0.9], [0, 0.26, -0.21, 1.2, -1.3], [-0.12, 0.19, -0.17, 1, -0.6], [-0.3, 0.16, -0.08, 0.9, 0], [-0.43, 0.15, 0.08, 0.75, 0], [-0.4, 0.18, 0.26, 0.6, 0]].map(([x, y, z, s, rx]) => spike(x!, y!, z!, s!, rx!)),
      [1, -1].map((s) => dyed(worm([[s * 0.17, 0.38, 0.05], [s * 0.21, 0.29, 0.16], [s * 0.1, 0.27, 0.235]], [0.055, 0.045, 0.04], 10, 9), skin)),
      // he guards a star
      all([c(moulded(starry(5, 0.1, 0.05, 0.014, 3), [[0.012, -0.022], [0, 0], [0.012, 0.022], [0.45, 0.034, true]], 'both'), GOLD, 'satin', { glow: 0.55 })], { y: 0.28, z: 0.275 }),
    ),
    ...([1, -1] as const).map((s) => joint([s * 0.12, 0.44, -0.12], (o, t) => void o.rotation.set(0, s * (0.35 + Math.sin(t * 1.8) * 0.22), s * 0.1), c(place(patch(rounded([[0, -0.08], [0.1, -0.04], [0.17, -0.12], [0.24, -0.03], [0.36, -0.06], [0.33, 0.14], [0.16, 0.24], [0, 0.06]].map(([x, y]) => [x! - 0.17, y! - 0.04] as const), 0.03, 3), 0.035, 0.014), { x: s * 0.18, y: 0.08, sx: s }), '#9a6fe8', 'velvet'))),
    joint(
      [0, 0.52, 0.03],
      nod(0.06, 1),
      dyed(place(egg(0.185, 0.165, 0.165), { y: 0.11 }), skin), dyed(place(egg(0.125, 0.085, 0.11), { y: 0.055, z: 0.14 }), skin),
      [1, -1].map((s) => c(place(egg(0.014, 0.017, 0.01), { x: s * 0.042, y: 0.104, z: 0.224 }), '#22356f')),
      eye(-0.085, 0.16, 0.135, 0.04, { white: 1.42, look: [0.15, -0.1] }), eye(0.085, 0.16, 0.135, 0.04, { white: 1.42, look: [-0.15, -0.1] }),
      smile(0, 0.05, 0.251, 0.056, 0.022, 0.0115, '#1b2a5e'), blush(0.14, 0.06, 0.15, 0.028, '#ff9ab0'),
      [1, -1].map((s) => dyed(worm([[s * 0.09, 0.24, -0.02], [s * 0.13, 0.33, -0.05], [s * 0.1, 0.39, -0.04]], [0.032, 0.022, 0.008], 10, 8), horn)),
      [1, -1].map((s) => flap(0.1, 0.16, d('#9a6fe8', 'velvet'), null, { x: s * 0.165, y: 0.12, z: -0.01, rz: -s * 1.15 }, {}, 0.035)).flat(),
      spike(0, 0.29, 0.02, 0.9), spike(0, 0.26, -0.08, 0.9, -0.5),
    ),
    ...puffs([0.1, 0.6, 0.27], 3, { color: '#e6e0ff', r: 0.028, high: 0.2, drift: 0.34, speed: 0.3 }),
  ]);
};

export const mesic: Make = () => {
  // a crescent, thick in the middle
  const arc = many(17, (i): P3 => { const a = 1.18 + (i / 16) * 3.92; return [Math.cos(a) * 0.35 + 0.1, Math.sin(a) * 0.35 + 0.62, 0]; });
  return [
    still(cloud(-0.18, 0.12, 0.05, 1, MIST), cloud(0.22, 0.09, 0.08, 0.95, '#e6e0ff'), cloud(0.0, 0.06, 0.26, 0.6, '#f3f0ff')),
    joint(
      [0, 0, 0],
      (o, t) => { o.rotation.z = Math.sin(t * 0.8) * 0.035; o.position.y = Math.sin(t * 1.1) * 0.012; },
      c(worm(arc, [0.012, 0.09, 0.135, 0.16, 0.168, 0.16, 0.135, 0.09, 0.012], 60, 20), '#ffdc6e', 'velvet', { glow: 0.24 }),
      // face looks to the right, asleep
      c(place(egg(0.05, 0.04, 0.045), { x: -0.045, y: 0.62, z: 0.045 }), '#ffdc6e', 'velvet', { glow: 0.24 }),
      smile(-0.17, 0.69, 0.157, 0.042, 0.024, 0.011, '#8a4a1a'), smile(-0.085, 0.545, 0.155, 0.036, 0.02, 0.01, '#8a4a1a'),
      c(place(egg(0.04, 0.03, 0.016), { x: -0.2, y: 0.59, z: 0.15, ry: -0.2 }), '#ff9a5a'),
      // the cap
      c(place(ring(0.13, 0.045, 28, 9), { x: 0.055, y: 0.9, rz: -0.62, ry: 0.1, rx: HALF }), '#ffffff', 'curls', { fine: 0.35 }),
      c(worm([[0.04, 0.9, 0], [0.1, 1.02, 0], [0.24, 1.08, 0.01], [0.38, 1.0, 0.03], [0.42, 0.88, 0.05]], [0.135, 0.12, 0.085, 0.05, 0.02], 26, 16), '#4a6fd0', 'velvet', { print: 'stars', ink: '#ffe9a8', repeat: 0.24 }),
      c(dot(0.425, 0.83, 0.055, 0.052), '#ffffff', 'curls', { fine: 0.3 }),
    ),
    hanging([0.2, 0.36, 0.05], 0.0, 0.055, 0, '#ffe9a8'),
    hanging([0.23, 0.95, 0.02], 0.24, 0.06, 0.6),
    hanging([0.1, 0.8, 0.02], 0.16, 0.045, 2, '#ffe9a8'),
    twinkle(0.05, [-0.42, 0.95, 0], '#ffe9a8', 1),
    twinkle(0.04, [0.45, 0.52, 0.05], '#ffe9a8', 3),
  ];
};
