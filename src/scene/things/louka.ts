/** Plátěná louka: everything that grows, hums and grazes. */
import { place, rbox, ring, slab, tube } from '../../kit/game/three/paint';
import { eye, flap, smile, stud } from '../animal';
import { circle, moulded, patch, pill, rod, rounded, stitches, torn, worm } from '../forms';
import { all, bloom, blush, c, cloud, d, dot, dyed, egg, HALF, joint, leaf, many, mark, orbit, puffs, spin, still, sway, TAU, tuft, type Make } from './kit';

const GREEN = d('#5f9a3c');

export const slunecnice: Make = () => [
  still(
    c(worm([[0, 0, 0], [0.04, 0.32, 0.01], [0, 0.7, -0.03]], [0.034, 0.027], 16, 8), '#5f9a3c'),
    leaf(0.17, 0.33, GREEN, { x: 0.03, y: 0.24, rz: -1.05, rx: 0.2 }),
    leaf(0.17, 0.3, GREEN, { x: 0.02, y: 0.34, rz: 1.0, rx: 0.2 }),
    tuft(-0.2, 0.12),
    tuft(0.22, 0.05),
    bloom(-0.3, 0.02, '#ffffff', 0.14, 0.045),
    bloom(0.31, 0.16, '#ff8fa0', 0.12, 0.04),
  ),
  joint(
    [0, 0.72, 0.02],
    (o, t) => o.rotation.set(-0.12, Math.sin(t * 0.7) * 0.14, Math.sin(t * 1.2) * 0.07),
    many(14, (i) => { const a = ((i + 0.5) / 14) * TAU; return flap(0.13, 0.21, d('#ef9f14'), null, { x: Math.cos(a) * 0.14, y: Math.sin(a) * 0.14, z: -0.02, rz: a - HALF }, {}, 0.04); }).flat(),
    many(14, (i) => { const a = (i / 14) * TAU; return flap(0.125, 0.18, d('#ffc928'), null, { x: Math.cos(a) * 0.14, y: Math.sin(a) * 0.14, z: 0.02, rz: a - HALF }, {}, 0.04); }).flat(),
    c(moulded(circle(0.17, 28), [[0, 0], [0, 0.04], [0.03, 0.075], [0.6, 0.1, true], [0.3, 0.107, true]]), '#8a5326', 'curls', { fine: 0.35 }),
    eye(-0.055, 0.03, 0.105, 0.026),
    eye(0.055, 0.03, 0.105, 0.026),
    smile(0, -0.035, 0.112, 0.042, 0.022, 0.009, '#3d1f14'),
    blush(0.098, -0.022, 0.096, 0.022),
  ),
];

export const beruska: Make = () => {
  const [size, at] = [[0.31, 0.25, 0.34], [0, 0.17, -0.04]] as const;
  return [
    still(
      c(place(patch(rounded([[0.55, 0], [0.24, 0.34], [-0.2, 0.36], [-0.56, 0.1], [-0.5, -0.16], [-0.15, -0.36], [0.28, -0.32]], 0.2, 5), 0.05, 0.02), { rx: -HALF, ry: 0.0 }), '#6cab47'),
      c(place(stitches([[-0.5, 0, 0.062], [0.5, 0, 0.062]], { r: 0.009, long: 0.07, gap: 0.05 }), { rx: -HALF }), '#a9d27a', 'satin'),
    ),
    joint(
      [0, 0.04, 0],
      (o, t) => { o.position.x = Math.sin(t * 0.5) * 0.05; o.rotation.set(0, 0.35 + Math.sin(t * 0.5 + 1) * 0.12, Math.sin(t * 7) * 0.012); },
      c(place(egg(...size), { y: at[1], z: at[2] }), '#e0322c', 'velvet'),
      c(worm(many(13, (i) => { const a = -0.35 + (i / 12) * 2.9; return [0, at[1] + Math.sin(a) * 0.253, at[2] + Math.cos(a) * 0.345] as const; }), [0.014], 24, 6), '#33222c', 'velvet'),
      ([[0.6, 0.75, 0.55], [-0.6, 0.75, 0.55], [0.95, 0.5, 0], [-0.95, 0.5, 0], [0.5, 0.95, -0.15], [-0.5, 0.95, -0.15], [0.7, 0.55, -0.8], [-0.7, 0.55, -0.8]] as const).map((dir, i) => c(mark(size, at, dir, i < 2 ? 0.05 : 0.058), '#33222c', 'velvet')),
      c(place(egg(0.17, 0.15, 0.14), { y: 0.15, z: 0.29 }), '#33222c', 'velvet'),
      eye(-0.075, 0.2, 0.385, 0.036, { white: 1.5 }),
      eye(0.075, 0.2, 0.385, 0.036, { white: 1.5 }),
      smile(0, 0.105, 0.427, 0.05, 0.025, 0.009, '#ffd9c9'),
      blush(0.115, 0.125, 0.388, 0.022),
      [1, -1].map((s) => c(worm([[s * 0.06, 0.27, 0.32], [s * 0.11, 0.37, 0.36], [s * 0.17, 0.39, 0.37]], [0.01], 8, 5), '#33222c')),
      [1, -1].map((s) => c(dot(s * 0.17, 0.39, 0.37, 0.026), '#33222c', 'velvet')),
      [1, -1].flatMap((s) => [0.14, -0.05, -0.22].map((z) => c(place(egg(0.075, 0.035, 0.04, 2), { x: s * 0.28, y: 0.02, z }), '#33222c', 'velvet'))),
    ),
  ];
};

const bee = (phase: number, speed: number, y: number, rx = 0.46, rz = 0.36) =>
  joint(
    [0, y, 0.02],
    orbit(rx, rz, speed, phase),
    c(place(egg(0.045, 0.042, 0.062, 2), {}), '#ffc928', 'curls', { fine: 0.25 }),
    [-0.018, 0.022].map((z) => c(place(ring(0.041, 0.011, 14, 6), { z }), '#33222c')),
    c(dot(0, 0.005, 0.06, 0.03), '#33222c', 'velvet'),
    [1, -1].map((s) => c(place(egg(0.05, 0.008, 0.03, 2), { x: s * 0.055, y: 0.045, z: -0.005, rz: s * 0.4 }), '#ffffff', 'satin')),
  );

export const ul: Make = () => [
  still(
    [0.29, 0.325, 0.335, 0.325, 0.3, 0.255, 0.19, 0.11].map((r, i) => c(place(ring(r, 0.056, 34, 8), { y: 0.15 + i * 0.079, rx: HALF }), i % 2 ? '#dfa63a' : '#efbd55', 'satin', { fine: 1.1 })),
    c(place(egg(0.11, 0.06, 0.11), { y: 0.73 }), '#efbd55', 'satin'),
    c(place(ring(0.035, 0.014, 14, 6), { y: 0.81 }), '#c98a2e', 'satin'),
    c(place(egg(0.07, 0.085, 0.03), { y: 0.22, z: 0.37 }), '#3a2430'),
    c(place(ring(0.078, 0.018, 20, 7), { y: 0.22, z: 0.375, sy: 1.2 }), '#c98a2e', 'satin'),
    c(place(rbox(0.86, 0.05, 0.62, 0.02), { y: 0.075 }), '#c98a4e', 'wood'),
    [-0.32, 0.32].map((x) => c(place(rbox(0.07, 0.09, 0.5, 0.015), { x, y: 0.03 }), '#a5672f', 'wood')),
    bloom(-0.42, 0.34, '#ff8fa0', 0.16),
    bloom(0.4, 0.36, '#8fb4ff', 0.13),
    tuft(-0.3, 0.38),
    tuft(0.28, 0.4),
  ),
  bee(0, 0.9, 0.6),
  bee(2.2, -0.75, 0.42, 0.5, 0.42),
  bee(4.1, 1.1, 0.8, 0.36, 0.34),
];

export const ovecka: Make = () => {
  const wool = d('#fff7e8', 'curls');
  const dark = d('#5b4850', 'velvet');
  return [
    still(
      dyed(place(egg(0.28, 0.22, 0.2), { x: -0.05, y: 0.36 }), wool),
      many(16, (i) => { const a = i * 2.4; const z = 1 - (2 * (i + 0.5)) / 16; const s = Math.sqrt(1 - z * z); return dyed(dot(-0.05 + Math.cos(a) * s * 0.27, 0.37 + Math.sin(a) * s * 0.2, z * 0.18, 0.095), wool); }),
      [[0.1, 0.09], [0.1, -0.09], [-0.2, 0.09], [-0.2, -0.09]].map(([x, z]) => dyed(place(pill(0.038, 0.24, 9), { x: x!, y: 0.12, z: z! }), dark)),
      dyed(dot(-0.35, 0.42, 0, 0.055), wool),
      tuft(0.34, 0.16),
      tuft(-0.34, 0.2),
      bloom(-0.16, 0.3, '#ffffff', 0.13, 0.042),
      bloom(0.18, 0.32, '#ffd23f', 0.11, 0.038, '#ef9f14'),
    ),
    joint(
      [0.22, 0.5, 0.06],
      (o, t) => o.rotation.set(0.1 + Math.max(0, Math.sin(t * 0.6)) ** 6 * 0.35, 0.35, Math.sin(t * 1.1) * 0.06),
      dyed(place(egg(0.12, 0.15, 0.125), { x: 0.02, y: 0.03, z: 0.09 }), dark),
      [[0, 0.15, 0.04, 0.075], [-0.08, 0.13, 0.03, 0.06], [0.1, 0.13, 0.03, 0.06], [0.01, 0.12, 0.1, 0.055]].map(([x, y, z, r]) => dyed(dot(x!, y!, z!, r!), wool)),
      [1, -1].map((s) => flap(0.09, 0.16, dark, d('#f2aeb0', 'velvet'), { x: 0.02 + s * 0.11, y: 0.09, z: 0.06, rz: -s * 1.75 }, {}, 0.045)).flat(),
      eye(-0.035, 0.055, 0.2, 0.028, { white: 1.5 }),
      eye(0.075, 0.055, 0.2, 0.028, { white: 1.5 }),
      smile(0.02, -0.045, 0.212, 0.035, 0.018, 0.008, '#ffd9c9'),
      c(dot(0.02, -0.15, 0.13, 0.038), '#ffc93c', 'brass'),
    ),
  ];
};

export const domecek: Make = () => [
  still(
    c(place(rbox(0.6, 0.42, 0.44, 0.03), { y: 0.21 }), '#f7ead0', 'canvas'),
    c(place(slab([[-0.3, 0], [0.3, 0], [0, 0.27]], 0.42, 0.01), { y: 0.41 }), '#f7ead0', 'canvas'),
    [1, -1].map((s) => c(place(rbox(0.49, 0.06, 0.6, 0.028), { x: s * 0.17, y: 0.58, rz: -s * 0.733 }), '#d9443a', 'canvas', { print: 'gingham', ink: '#f7c9b8', repeat: 0.16 })),
    c(place(rbox(0.1, 0.2, 0.1, 0.02), { x: 0.19, y: 0.67, z: -0.08 }), '#c8643f', 'canvas'),
    c(place(patch(rounded([[-0.075, -0.12], [0.075, -0.12], [0.075, 0.07], [0, 0.13], [-0.075, 0.07]], 0.03, 4), 0.03, 0.01), { x: -0.12, y: 0.13, z: 0.22 }), '#3f7fb8'),
    stud(0.017, d('#ffc93c', 'brass'), { x: -0.075, y: 0.13, z: 0.25 }),
    c(place(patch(rounded([[-0.075, -0.065], [0.075, -0.065], [0.075, 0.065], [-0.075, 0.065]], 0.02, 3), 0.02, 0.008), { x: 0.13, y: 0.23, z: 0.22 }), '#ffe08a', 'felt', { glow: 0.35 }),
    c(place(stitches([[-0.07, 0, 0], [0.07, 0, 0]], { long: 0.13, r: 0.008 }), { x: 0.13, y: 0.23, z: 0.25 }), '#8a5326'),
    c(place(stitches([[0, -0.06, 0], [0, 0.06, 0]], { long: 0.11, r: 0.008 }), { x: 0.13, y: 0.23, z: 0.25 }), '#8a5326'),
    c(place(rbox(0.19, 0.045, 0.06, 0.015), { x: 0.13, y: 0.135, z: 0.25 }), '#a5672f', 'wood'),
    [0.075, 0.13, 0.185].map((x, i) => c(dot(x, 0.18, 0.262, 0.024), ['#ff6b78', '#ffc928', '#ff6b78'][i]!, 'curls', { fine: 0.2 })),
    c(place(patch(circle(0.045, 16), 0.02, 0.01), { y: 0.52, z: 0.21 }), '#ffe08a', 'felt', { glow: 0.35 }),
    many(5, (i) => c(place(rbox(0.045, 0.14, 0.02, 0.01), { x: 0.36 + (i % 2) * 0.004, y: 0.07, z: 0.3 - i * 0.09 }), '#fff7ea', 'wood')),
    bloom(-0.34, 0.26, '#ff8fa0', 0.18),
    bloom(-0.27, 0.34, '#ffffff', 0.12, 0.04),
    tuft(-0.4, 0.16),
    tuft(0.28, 0.33),
  ),
  ...puffs([0.19, 0.78, -0.08], 3, { r: 0.055, high: 0.36 }),
];

export const jablon: Make = () => {
  const [size, at] = [[0.4, 0.31, 0.34], [0, 0.3, 0]] as const;
  const apple = (x: number, y: number, z: number, r = 0.05) => [c(place(egg(r, r * 0.92, r, 2), { x, y, z }), '#e0322c', 'enamel'), c(rod([x, y + r * 0.7, z], [x + 0.008, y + r * 1.4, z], 0.006, 0.005, 5), '#6b4226')];
  return [
    still(
      c(worm([[0, 0, 0], [0.03, 0.22, 0], [-0.01, 0.46, 0]], [0.1, 0.066, 0.075], 14, 10), '#8a5a3c', 'cord', { fine: 0.35 }),
      c(worm([[0.01, 0.3, 0], [0.12, 0.42, 0.04], [0.2, 0.5, 0.05]], [0.04, 0.03], 8, 7), '#8a5a3c', 'cord', { fine: 0.35 }),
      c(place(tube(0.13, 0.1, 0.13, 20), { x: 0.3, y: 0.07, z: 0.22 }), '#d9a45c', 'wicker'),
      c(place(ring(0.125, 0.018, 22, 6), { x: 0.3, y: 0.135, z: 0.22, rx: HALF }), '#c08a45', 'satin'),
      [[0.25, 0.15, 0.24], [0.34, 0.15, 0.27], [0.3, 0.155, 0.16], [0.3, 0.19, 0.22]].map(([x, y, z]) => apple(x!, y!, z!, 0.047)).flat(),
      tuft(-0.24, 0.12),
      tuft(0.12, 0.22),
      bloom(-0.32, 0.24, '#ffffff', 0.13, 0.042),
    ),
    joint(
      [0, 0.44, 0],
      sway(0.035, 1.1),
      c(place(egg(...size), { y: at[1] }), '#67a845', 'curls', { fine: 0.7 }),
      [[-0.26, 0.2, 0.08, 0.17], [0.27, 0.22, 0.06, 0.18], [0.12, 0.5, 0, 0.17], [-0.13, 0.47, 0.03, 0.19], [0, 0.18, 0.22, 0.17]].map(([x, y, z, r], i) => c(dot(x!, y!, z!, r!), i % 2 ? '#7cba55' : '#5f9f3f', 'curls', { fine: 0.6 })),
      [[-0.2, 0.3, 0.3], [0.05, 0.4, 0.31], [0.24, 0.26, 0.26], [-0.33, 0.14, 0.18], [0.03, 0.14, 0.4], [-0.08, 0.57, 0.18], [0.32, 0.4, 0.12]].map(([x, y, z]) => apple(x!, y!, z!)).flat(),
    ),
  ];
};

export const kacenka: Make = () => {
  const y1 = d('#ffd23f', 'curls');
  return [
    still(
      c(place(moulded(torn(circle(0.52, 40), 0.03, 2), [[0, 0], [0, 0.02], [0.03, 0.035], [0.9, 0.035, true], [0.4, 0.035, true]]), { rx: -HALF }), '#6db9e2', 'satin', { fine: 1.4 }),
      [[-0.36, -0.2], [-0.29, -0.27], [-0.42, -0.12]].map(([x, z], i) => [c(rod([x!, 0, z!], [x! + 0.02, 0.5 + i * 0.06, z!], 0.012, 0.01, 6), '#5f9a3c'), c(place(pill(0.035, 0.14, 8), { x: x! + 0.02, y: 0.5 + i * 0.06, z: z! }), '#7a4a2a', 'velvet')]).flat(),
      [[-0.33, -0.22, 0.35], [-0.38, -0.2, -0.3]].map(([x, z, b]) => leaf(0.06, 0.46, GREEN, { x: x!, z: z!, rz: b! })).flat(),
      c(place(moulded(rounded([[0.14, 0.02], [0.1, 0.13], [-0.09, 0.13], [-0.14, -0.05], [-0.02, -0.13], [0.09, -0.1]], 0.06, 4), [[0, 0], [0, 0.015], [0.02, 0.025], [0.5, 0.025, true]]), { x: 0.33, y: 0.03, z: 0.2, rx: -HALF }), '#6cab47'),
      c(place(egg(0.05, 0.035, 0.05), { x: 0.35, y: 0.08, z: 0.19 }), '#ff9db0', 'curls', { fine: 0.25 }),
      many(6, (i) => { const a = (i / 6) * TAU; return leaf(0.05, 0.08, d('#ffc4cf'), { x: 0.35 + Math.cos(a) * 0.03, y: 0.06, z: 0.19 + Math.sin(a) * 0.03, rx: 0.9 * Math.sin(a), rz: -0.9 * Math.cos(a) }); }).flat(),
    ),
    ...[0, 0.5].map((p) =>
      joint([0, 0.042, 0.02], (o, t) => { const k = (t * 0.35 + p) % 1; o.scale.set(0.7 + k * 0.75, Math.max(0.01, 1 - k), 0.7 + k * 0.75); }, c(place(ring(0.3, 0.012, 40, 6), { rx: HALF }), '#d3f0ff', 'satin')),
    ),
    joint(
      [0, 0.06, 0.02],
      (o, t) => { o.position.y = 0.06 + Math.sin(t * 1.7) * 0.012; o.rotation.set(0, -0.6 + Math.sin(t * 0.4) * 0.35, Math.sin(t * 1.7 + 1) * 0.05); },
      dyed(place(egg(0.27, 0.17, 0.19), { y: 0.11 }), y1),
      dyed(place(egg(0.13, 0.1, 0.1), { x: -0.23, y: 0.2, rz: -0.7 }), y1),
      dyed(place(egg(0.14, 0.135, 0.13), { x: 0.17, y: 0.36 }), y1),
      [1, -1].map((s) => flap(0.17, 0.25, d('#ffbf1f', 'curls'), null, { x: 0.08, y: 0.15, z: s * 0.18, rz: 1.75, rx: s * 0.12 })).flat(),
      c(place(egg(0.085, 0.022, 0.06), { x: 0.31, y: 0.335 }), '#f07f22'),
      c(place(egg(0.075, 0.018, 0.05), { x: 0.3, y: 0.305 }), '#d8641a'),
      eye(0.235, 0.4, 0.085, 0.026, { ry: 0.9 }),
      eye(0.235, 0.4, -0.085, 0.026, { ry: 2.2 }),
      c(worm([[0.16, 0.48, 0], [0.13, 0.54, 0.01], [0.17, 0.56, 0]], [0.012, 0.006], 6, 5), '#ffd23f'),
    ),
  ];
};

const tyre = (r: number, w: number, x: number, z: number) => [
  c(place(ring(r * 0.78, r * 0.26, 26, 9), { x, y: r, z, sz: w }), '#3b3440', 'cord', { fine: 0.25 }),
  ...stud(r * 0.52, d('#ffc928', 'enamel'), { x, y: r, z: z + 0.012 }),
];
export const traktor: Make = () => [
  still(
    tyre(0.2, 1.1, -0.2, 0.2),
    tyre(0.2, 1.1, -0.2, -0.24),
    tyre(0.12, 1.2, 0.26, 0.19),
    tyre(0.12, 1.2, 0.26, -0.22),
    c(place(rbox(0.75, 0.05, 0.06, 0.02), { x: 0, y: 0.17 }), '#4a4350'),
    tuft(0.42, 0.28),
    tuft(-0.42, 0.3),
    // a bale of hay
    c(place(tube(0.1, 0.1, 0.17, 18), { x: -0.46, y: 0.1, z: -0.05, rx: HALF }), '#e8b84c', 'satin', { fine: 0.8 }),
  ),
  joint(
    [0, 0, 0],
    (o, t) => { o.position.y = Math.abs(Math.sin(t * 11)) * 0.008; o.rotation.z = Math.sin(t * 9) * 0.006; },
    c(place(rbox(0.42, 0.2, 0.26, 0.05, 3), { x: 0.17, y: 0.31 }), '#e2402f', 'enamel'),
    c(place(rbox(0.32, 0.12, 0.3, 0.04, 3), { x: -0.18, y: 0.27 }), '#e2402f', 'enamel'),
    [1, -1].map((s) => c(place(rbox(0.3, 0.05, 0.13, 0.024), { x: -0.2, y: 0.43, z: s * 0.22 }), '#c9302a', 'enamel')),
    [[-0.32, 0.13], [-0.32, -0.13], [-0.05, 0.13], [-0.05, -0.13]].map(([x, z]) => c(rod([x!, 0.32, z!], [x!, 0.72, z!], 0.014, 0.014, 7), '#4a4350')),
    c(place(rbox(0.4, 0.05, 0.36, 0.025, 3), { x: -0.185, y: 0.735 }), '#ffc928', 'enamel'),
    c(place(rbox(0.13, 0.06, 0.2, 0.03), { x: -0.24, y: 0.36 }), '#3b3440'),
    c(place(ring(0.06, 0.012, 18, 6), { x: -0.03, y: 0.48, ry: HALF, rz: 0.5 }), '#3b3440'),
    c(rod([0.24, 0.4, 0.06], [0.24, 0.6, 0.06], 0.016, 0.02, 8), '#8b8f9a', 'metal'),
    [1, -1].map((s) => c(place(egg(0.03, 0.045, 0.045), { x: 0.38, y: 0.35, z: s * 0.075 }), '#fff0a8', 'enamel', { glow: 0.5 })),
    c(place(worm([[-0.07, 0.02, 0], [0, -0.02, 0.01], [0.07, 0.02, 0]], [0.012], 10, 6), { x: 0.385, y: 0.265, ry: HALF }), '#fff3df'),
    // a scarecrow would like to ride too
    c(dot(-0.21, 0.55, 0, 0.075), '#f2cfa2'),
    c(place(egg(0.13, 0.018, 0.13), { x: -0.21, y: 0.6 }), '#e8b84c', 'satin'),
    c(place(tube(0.05, 0.065, 0.07, 14), { x: -0.21, y: 0.64 }), '#e8b84c', 'satin'),
    eye(-0.145, 0.56, 0.03, 0.013, { ry: 1.2 }),
    c(place(egg(0.08, 0.1, 0.09), { x: -0.22, y: 0.43 }), '#4c86d8', 'denim'),
  ),
  ...puffs([0.24, 0.62, 0.06], 3, { color: '#e9e2d8', r: 0.04, high: 0.3, drift: -0.2, speed: 0.55 }),
];

export const mlyn: Make = () => [
  still(
    c(place(tube(0.17, 0.27, 0.6, 12), { y: 0.3 }), '#f7ead0', 'canvas'),
    [0.13, 0.33, 0.52].map((y) => c(place(ring(0.27 - y * 0.165, 0.015, 30, 6), { y, rx: HALF }), '#c98a4e', 'satin')),
    c(place(moulded(circle(0.235, 26), [[0.02, 0], [0, 0.03], [0.03, 0.12], [0.1, 0.2], [0.4, 0.25, true]], 'both'), { y: 0.58, rx: -HALF }), '#c9483a', 'felt'),
    c(place(patch(rounded([[-0.07, -0.11], [0.07, -0.11], [0.07, 0.06], [0, 0.12], [-0.07, 0.06]], 0.03, 4), 0.03, 0.01), { y: 0.11, z: 0.25, rx: -0.15 }), '#8a5326', 'wood'),
    c(place(patch(circle(0.04, 14), 0.02, 0.01), { y: 0.36, z: 0.205, rx: -0.15 }), '#ffe08a', 'felt', { glow: 0.35 }),
    c(rod([0, 0.67, 0.1], [0, 0.67, 0.3], 0.025, 0.025, 8), '#8a5326', 'wood'),
    c(place(egg(0.1, 0.12, 0.08), { x: 0.31, y: 0.1, z: 0.18 }), '#efe2c4', 'canvas'),
    c(place(ring(0.035, 0.012, 14, 6), { x: 0.31, y: 0.21, z: 0.18, rx: HALF }), '#c9483a', 'satin'),
    c(place(egg(0.05, 0.03, 0.05), { x: 0.31, y: 0.235, z: 0.18 }), '#efe2c4', 'canvas'),
    bloom(-0.3, 0.24, '#8fb4ff', 0.15),
    bloom(-0.38, 0.12, '#ffffff', 0.12, 0.04),
    tuft(-0.22, 0.32),
    tuft(0.2, 0.33),
  ),
  joint(
    [0, 0.67, 0.31],
    spin(-0.8),
    many(4, (i) => all([
      c(rod([0, 0, 0], [0, 0.46, 0], 0.014, 0.011, 6), '#8a5326', 'wood'),
      c(place(patch(rounded([[-0.05, -0.16], [0.055, -0.16], [0.075, 0.16], [-0.05, 0.16]], 0.02, 3), 0.018, 0.012), { x: 0.055, y: 0.28, z: 0.004 }), i % 2 ? '#ffffff' : '#e2574c', 'canvas', { print: 'gingham', ink: i % 2 ? '#f0b7ac' : '#ffd9ce', repeat: 0.11 }),
      [0.14, 0.28, 0.42].map((y) => c(rod([0, y, 0.022], [0.115, y, 0.022], 0.006, 0.006, 5), '#8a5326')),
    ], { rz: (i / 4) * TAU })).flat(),
    stud(0.045, d('#ffc93c', 'brass'), { z: 0.01 }),
  ),
];

export const slunicko: Make = () => [
  still(
    c(place(egg(0.42, 0.3, 0.26), { x: -0.24, y: -0.02, z: 0.02 }), '#7cba55'),
    c(place(egg(0.38, 0.24, 0.3), { x: 0.28, y: -0.02, z: 0.12 }), '#5f9f3f'),
    cloud(-0.36, 0.42, 0.14, 0.62),
    cloud(0.4, 0.33, 0.24, 0.5),
    bloom(-0.3, 0.3, '#ffffff', 0.13, 0.042),
    bloom(0.02, 0.38, '#ff8fa0', 0.12, 0.042),
    bloom(0.2, 0.42, '#ffd23f', 0.09, 0.036, '#ef9f14'),
    tuft(-0.12, 0.34),
  ),
  joint(
    [0, 0.64, -0.06],
    spin(0.22),
    many(16, (i) => { const a = (i / 16) * TAU; const l = i % 2 ? 0.17 : 0.23; return c(place(patch(rounded([[-0.055, 0], [0.055, 0], [0.012, l], [-0.012, l]], 0.012, 3).map(([x, y]) => [x, y - l * 0.45] as const), 0.04, 0.015), { x: Math.cos(a) * (0.31 + l * 0.45), y: Math.sin(a) * (0.31 + l * 0.45), rz: a - HALF }), i % 2 ? '#ff9d2e' : '#ffc928', 'felt', { glow: 0.25 }); }),
  ),
  joint(
    [0, 0.64, -0.04],
    (o, t) => { o.rotation.z = Math.sin(t * 0.9) * 0.06; const k = 1 + Math.sin(t * 1.8) * 0.012; o.scale.set(k, k, 1); },
    c(moulded(circle(0.32, 40), [[0.03, -0.05], [0, 0], [0.005, 0.06], [0.05, 0.13], [0.12, 0.17], [0.6, 0.2, true], [0.3, 0.205, true]], 'both'), '#ffd23f', 'velvet', { glow: 0.28 }),
    eye(-0.1, 0.05, 0.185, 0.036),
    eye(0.1, 0.05, 0.185, 0.036),
    smile(0, -0.045, 0.2, 0.085, 0.045, 0.014, '#a03c1c'),
    blush(0.18, -0.03, 0.165, 0.045, '#ff9152'),
  ),
];
