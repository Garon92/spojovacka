/** Flanelový les: bark, moss and those who live there. */
import { cone, place, rbox, ring, slab, tube } from '../../kit/game/three/paint';
import { eye, flap, smile, stud } from '../animal';
import { circle, mould, moulded, patch, pill, rod, rounded, stitches, worm } from '../forms';
import { toy } from '../obstacles';
import { all, bloom, blush, c, d, dot, dyed, egg, flicker, HALF, joint, leaf, many, mark, nod, still, shrink, stone, sway, TAU, tuft, type Make } from './kit';

const MOSS = '#5d7f35';
const BARK = '#7b5134';
const fern = (x: number, z: number, s = 1) => tuft(x, z, MOSS, s);

const toadstool = (x: number, z: number, s: number, face: boolean) =>
  all([
    c(worm([[0, 0, 0], [0, 0.18, 0], [0, 0.4, 0]], [0.13, 0.105, 0.09], 12, 14), '#fbf1dc'),
    c(place(moulded(circle(0.15, 24), [[0, -0.03], [0.0, 0], [0.05, 0.035], [0.06, 0.05]]), { y: 0.35, rx: -HALF }), '#fff8ea', 'curls'),
    c(place(moulded(circle(0.36, 36), [[0.03, -0.04], [0, 0], [0.012, 0.07], [0.07, 0.16], [0.16, 0.235], [0.55, 0.275, true], [0.3, 0.285, true]], 'both'), { y: 0.42, rx: -HALF }), '#dc332c', 'velvet'),
    c(place(moulded(circle(0.31, 30), [[0, 0], [0.01, -0.012], [0.6, -0.02, true]].reverse() as [number, number][]), { y: 0.42, rx: -HALF }), '#f7e6c9', 'cord', { fine: 0.2 }),
    ([[0, 0.5, 0.85], [-0.75, 0.5, 0.5], [0.75, 0.55, 0.4], [0.35, 1, 0.45], [-0.35, 1.1, 0.35], [-0.1, 0.9, -0.6], [0.6, 0.6, -0.5]] as const).map((dir, i) => c(mark([0.35, 0.27, 0.35], [0, 0.43, 0], dir, 0.052 + (i % 3) * 0.01, 0.35), '#fffaf0')),
    face ? [eye(-0.045, 0.23, 0.103, 0.021), eye(0.045, 0.23, 0.103, 0.021), smile(0, 0.175, 0.116, 0.032, 0.016, 0.008), blush(0.08, 0.185, 0.095, 0.017)].flat() : [],
  ], { x, z, s });
export const muchomurka: Make = () => [
  still(toadstool(0.27, 0.16, 0.42, false), toadstool(-0.34, 0.2, 0.3, false), fern(-0.18, 0.32), fern(0.12, 0.34), stone(-0.32, -0.12, 0.08), leaf(0.1, 0.2, d('#c9742c'), { x: 0.36, y: 0.02, z: 0.38, rx: -1.4, rz: 0.6 })),
  joint([0, 0, -0.03], sway(0.03, 1.2), toadstool(0, 0, 1.18, true)),
];

/** One storey of a fir with a wavy hem. */
const storey = (r: number, h: number, y: number, color: string, stuff: 'felt' | 'knit' | 'cord' = 'felt') =>
  c(place(mould(cone(r, h, 40), (v) => { const a = Math.atan2(v.z, v.x); const low = Math.max(0, 0.5 - v.y / h); const k = 1 + 0.1 * Math.cos(a * 9) * low; v.x *= k; v.z *= k; v.y += (Math.cos(a * 9) * 0.03 - 0.02) * low; }), { y: y + h / 2 }), color, stuff);
export const smrk: Make = () => [
  still(c(place(tube(0.07, 0.09, 0.22, 14), { y: 0.1 }), BARK, 'cord', { fine: 0.3 }), fern(-0.28, 0.22), fern(0.3, 0.14), stone(0.24, 0.28, 0.07, '#a9a39c', 3), bloom(-0.14, 0.34, '#fff7ea', 0.1, 0.036), leaf(0.09, 0.17, d('#c9742c'), { x: -0.38, y: 0.02, z: 0.1, rx: -1.4, rz: -0.8 })),
  joint(
    [0, 0.16, 0],
    sway(0.025, 1),
    [[0.4, 0.38, 0, '#2c6b3f'], [0.335, 0.36, 0.2, '#357c49'], [0.26, 0.33, 0.4, '#408c54'], [0.18, 0.3, 0.58, '#4d9c60']].map(([r, h, y, col]) => storey(r as number, h as number, y as number, col as string)),
    ([[0.16, 0.05, 0.33], [-0.22, 0.03, 0.29], [0.02, 0.27, 0.27], [0.21, 0.25, 0.13], [-0.13, 0.45, 0.17]] as const).map(([x, y, z]) => c(place(egg(0.032, 0.055, 0.032), { x, y, z }), '#8a5326', 'wicker', { fine: 0.2 })),
    // a bird at the top
    dyed(place(egg(0.06, 0.055, 0.055), { x: 0, y: 0.91 }), d('#d9543f', 'curls', { fine: 0.3 })),
    dyed(place(egg(0.045, 0.045, 0.045), { x: 0.02, y: 0.97, z: 0.02 }), d('#8a6248', 'curls', { fine: 0.3 })),
    eye(0.005, 0.978, 0.062, 0.01),
    eye(0.043, 0.978, 0.058, 0.01),
    c(place(cone(0.012, 0.035, 6), { x: 0.026, y: 0.965, z: 0.075, rx: HALF }), '#f2a63c'),
  ),
];

export const snek: Make = () => {
  const skin = d('#f0cf9a');
  const coil: [number, number, number][] = many(30, (i) => { const k = i / 29; const a = k * TAU * 2.15 + 2.7; const r = 0.27 * (1 - k * 0.94); return [Math.cos(a) * r, Math.sin(a) * r, k * 0.085]; });
  return [
    still(
      c(place(patch(rounded([[0.56, 0.02], [0.2, 0.27], [-0.28, 0.27], [-0.58, 0.02], [-0.28, -0.24], [0.24, -0.25]], 0.2, 5), 0.04, 0.015), { rx: -HALF, z: 0.03 }), '#c9742c'),
      c(place(stitches([[-0.5, 0.01, 0.05], [0.5, 0.01, 0.05]], { r: 0.009, long: 0.07, gap: 0.05 }), { rx: -HALF, z: 0.03 }), '#f0c27a', 'satin'),
      fern(-0.36, 0.28),
      fern(0.42, -0.1),
    ),
    joint(
      [0, 0.05, 0],
      (o, t) => { const k = Math.sin(t * 1.1); o.scale.set(1 + k * 0.03, 1 - k * 0.015, 1); o.position.x = Math.sin(t * 0.25) * 0.04; },
      dyed(worm([[-0.46, 0.02, 0], [-0.25, 0.045, 0], [0.12, 0.06, 0], [0.3, 0.12, 0.01], [0.35, 0.32, 0.03], [0.36, 0.42, 0.05]], [0.015, 0.06, 0.09, 0.095, 0.075, 0.09], 28, 12), skin),
      dyed(place(egg(0.105, 0.1, 0.1), { x: 0.36, y: 0.44, z: 0.06 }), skin),
      eye(0.325, 0.6, 0.075, 0.03, { white: 1.45 }),
      eye(0.42, 0.59, 0.075, 0.03, { white: 1.45 }),
      dyed(worm([[0.33, 0.5, 0.05], [0.325, 0.58, 0.05]], [0.02], 5, 7), skin),
      dyed(worm([[0.4, 0.5, 0.05], [0.42, 0.57, 0.05]], [0.02], 5, 7), skin),
      smile(0.37, 0.415, 0.158, 0.04, 0.02, 0.009),
      c(place(egg(0.02, 0.015, 0.01), { x: 0.3, y: 0.43, z: 0.14 }), '#f59a94'),
      c(place(egg(0.02, 0.015, 0.01), { x: 0.44, y: 0.43, z: 0.145 }), '#f59a94'),
      // the shell is a knitted snail of its own
      all([c(worm(coil.map(([x, y, z]) => [x, y, z] as const), [0.095, 0.08, 0.06, 0.03], 74, 12), '#d8653a', 'knit', { fine: 0.42 }), c(worm(coil.slice(0, 24).map(([x, y, z], i) => { const a = Math.atan2(y, x); const r = Math.hypot(x, y) - 0.075 + i * 0.0014; return [Math.cos(a) * r, Math.sin(a) * r, z + 0.07] as const; }), [0.02, 0.016], 60, 6), '#ffe2a0', 'satin'), c(place(egg(0.2, 0.2, 0.09), { z: -0.02 }), '#a8452a', 'knit'), stud(0.045, d('#ffc93c', 'brass'), { z: 0.1 })], { x: -0.06, y: 0.33, z: 0.0 }),
    ),
  ];
};

export const veverka: Make = () => {
  const fur = d('#d9632a');
  const cream = d('#fdf0dc');
  return [
    still(
      c(place(tube(0.24, 0.27, 0.14, 18), { x: 0.02, y: 0.07 }), BARK, 'cord', { fine: 0.3 }),
      c(place(moulded(circle(0.235, 26), [[0, 0], [0.01, 0.012], [0.5, 0.014, true]]), { x: 0.02, y: 0.14, rx: -HALF }), '#e0b884', 'wood'),
      [0.08, 0.14, 0.2].map((r) => c(place(ring(r, 0.005, 24, 5), { x: 0.02, y: 0.155, rx: HALF }), '#b98452')),
      c(place(egg(0.036, 0.045, 0.036), { x: 0.36, y: 0.04, z: 0.2 }), '#b06a2c', 'varnish'),
      c(place(egg(0.042, 0.022, 0.042), { x: 0.36, y: 0.075, z: 0.2 }), '#7a4a2a', 'wicker', { fine: 0.15 }),
      fern(-0.3, 0.24),
      fern(0.28, 0.32),
      leaf(0.1, 0.18, d('#e09a3a'), { x: -0.36, y: 0.02, z: 0.05, rx: -1.4, rz: 0.7 }),
    ),
    joint(
      [-0.06, 0.2, -0.1],
      (o, t) => o.rotation.set(Math.sin(t * 1.7) * 0.05, 0, 0.1 + Math.sin(t * 1.3) * 0.09),
      dyed(worm([[0.02, 0, 0], [-0.17, 0.06, -0.03], [-0.29, 0.28, -0.05], [-0.22, 0.54, -0.04], [-0.34, 0.68, -0.02], [-0.44, 0.6, 0]], [0.07, 0.12, 0.15, 0.15, 0.11, 0.035], 30, 14), d('#e2702f', 'fur', { fine: 0.55 })),
    ),
    joint(
      [0.03, 0.15, 0],
      (o, t) => { const k = Math.sin(t * 2.2) * 0.012; o.scale.set(1 - k, 1 + k, 1 - k); },
      dyed(place(egg(0.17, 0.21, 0.16), { y: 0.18 }), fur),
      dyed(place(egg(0.115, 0.155, 0.08), { y: 0.17, z: 0.1 }), cream),
      [1, -1].map((s) => dyed(place(egg(0.09, 0.055, 0.13), { x: s * 0.11, y: 0.045, z: 0.09 }), fur)),
      dyed(place(egg(0.155, 0.14, 0.14), { y: 0.46, z: 0.03 }), fur),
      [1, -1].map((s) => dyed(place(egg(0.075, 0.06, 0.06), { x: s * 0.055, y: 0.42, z: 0.125 }), cream)),
      [1, -1].map((s) => flap(0.08, 0.16, fur, cream, { x: s * 0.09, y: 0.56, z: 0.01, rz: -s * 0.25 }, {}, 0.045)).flat(),
      [1, -1].map((s) => c(place(cone(0.02, 0.08, 7), { x: s * 0.125, y: 0.74, z: 0.01, rz: -s * 0.25 }), '#a8431a', 'fur', { fine: 0.3 })),
      eye(-0.065, 0.485, 0.145, 0.026),
      eye(0.065, 0.485, 0.145, 0.026),
      c(place(egg(0.022, 0.016, 0.014), { y: 0.445, z: 0.185 }), '#5a2a2a', 'velvet'),
      c(place(rbox(0.032, 0.035, 0.01, 0.004), { y: 0.392, z: 0.178 }), '#ffffff', 'plastic'),
      [1, -1].map((s) => dyed(worm([[s * 0.14, 0.29, 0.06], [s * 0.13, 0.22, 0.17], [s * 0.05, 0.235, 0.2]], [0.045, 0.038, 0.034], 10, 9), fur)),
      c(place(egg(0.05, 0.062, 0.05), { y: 0.235, z: 0.215 }), '#b06a2c', 'varnish'),
      c(place(egg(0.058, 0.03, 0.058), { y: 0.285, z: 0.215 }), '#7a4a2a', 'wicker', { fine: 0.15 }),
    ),
  ];
};

const BELLY = { r: [0.155, 0.185, 0.1], y: 0.225, z: 0.118 } as const;
const onBelly = (x: number, y: number): number => BELLY.z + BELLY.r[2] * Math.sqrt(Math.max(0, 1 - (x / BELLY.r[0]) ** 2 - ((y - BELLY.y) / BELLY.r[1]) ** 2));
export const sova: Make = () => {
  const coat = d('#b0764a', 'flannel', { print: 'tartan', ink: '#e9c797', repeat: 0.34 });
  return [
    still(
      c(worm([[-0.56, 0.25, 0], [-0.2, 0.23, 0.01], [0.2, 0.25, 0], [0.55, 0.3, -0.02]], [0.04, 0.05, 0.05, 0.03], 20, 9), BARK, 'cord', { fine: 0.3 }),
      c(worm([[-0.42, 0, 0], [-0.4, 0.14, 0], [-0.44, 0.26, 0]], [0.085, 0.055, 0.05], 10, 10), BARK, 'cord', { fine: 0.3 }),
      leaf(0.11, 0.18, d('#7f9a3c'), { x: 0.46, y: 0.29, z: 0, rz: -0.8 }),
      leaf(0.1, 0.16, d('#c9742c'), { x: 0.36, y: 0.28, z: 0.02, rz: 0.4 }),
      leaf(0.1, 0.17, d('#e09a3a'), { x: -0.5, y: 0.26, z: 0.03, rz: 0.7 }),
      fern(0.2, 0.2),
      fern(-0.18, 0.28),
      stone(0.36, 0.14, 0.07),
      toadstool(0.05, 0.3, 0.22, false),
    ),
    joint(
      [0, 0.27, 0],
      (o, t) => { const k = Math.sin(t * 1.6) * 0.01; o.scale.set(1 + k, 1 - k, 1 + k); o.rotation.z = Math.sin(t * 0.8) * 0.03; },
      dyed(place(egg(0.24, 0.3, 0.2), { y: 0.3 }), coat),
      // a soft belly, feathers are stitched on it
      c(place(egg(...BELLY.r, 4), { y: BELLY.y, z: BELLY.z }), '#fbeccb', 'curls', { fine: 0.4 }),
      many(3, (row) => many(3 - (row % 2), (i) => { const [x, y] = [(i - (2 - (row % 2)) / 2) * 0.078, 0.27 - row * 0.056]; return smile(x, y, onBelly(x, y) + 0.004, 0.024, 0.02, 0.0085, '#b57a45'); })).flat(),
      [1, -1].map((s) => c(place(egg(0.105, 0.105, 0.035), { x: s * 0.095, y: 0.44, z: 0.165, ry: s * 0.25 }), '#fff6e2')),
      [1, -1].map((s) => [c(place(egg(0.068, 0.068, 0.022), { x: s * 0.093, y: 0.44, z: 0.186, ry: s * 0.25 }), '#ffb21f', 'enamel'), eye(s * 0.09, 0.44, 0.196, 0.042, { ry: s * 0.2 })]).flat(2),
      c(place(cone(0.032, 0.075, 8), { y: 0.385, z: 0.215, rx: 2.6 }), '#ef8a22'),
      [1, -1].map((s) => flap(0.09, 0.13, coat, null, { x: s * 0.13, y: 0.53, z: 0.02, rz: -s * 0.5 }, {}, 0.05)).flat(),
      [1, -1].map((s) => c(place(egg(0.045, 0.03, 0.05), { x: s * 0.08, y: 0.0, z: 0.09 }), '#ef8a22')),
    ),
    // the lids come down now and then
    joint([0, 0.71, 0.2], (o, t) => void (o.visible = t % 4.3 < 0.16), [1, -1].map((s) => c(place(egg(0.078, 0.078, 0.03), { x: s * 0.095, z: 0.012, ry: s * 0.25 }), '#c98a5a'))),
    ...([1, -1] as const).map((s) => joint([s * 0.2, 0.73, 0], (o, t) => void (o.rotation.z = s * (0.08 + Math.max(0, Math.sin(t * 0.9)) ** 8 * 0.9 + Math.sin(t * 1.6) * 0.03)), flap(0.17, 0.36, d('#94582f', 'flannel'), null, { x: s * 0.03, y: 0.03, rz: Math.PI, ry: s * 0.5 }, {}, 0.06))),
  ];
};

export const stan: Make = () => {
  const side = d('#e59a3c', 'canvas', { print: 'stripes', ink: '#fff0d2', repeat: 0.16, turn: HALF });
  return [
    still(
      [1, -1].map((s) => dyed(place(rbox(0.03, 0.66, 0.66, 0.014), { x: s * 0.165 - 0.12, y: 0.27, z: -0.06, rz: s * 0.56 }), side)),
      c(place(slab([[-0.33, 0], [0.33, 0], [0, 0.54]], 0.02, 0.005), { x: -0.12, z: -0.36 }), '#c9742c', 'canvas'),
      // the dark inside and two flaps
      c(place(slab([[-0.3, 0], [0.3, 0], [0, 0.5]], 0.01, 0), { x: -0.12, z: 0.2 }), '#4a2f2c'),
      [1, -1].map((s) => dyed(place(patch(rounded([[-0.03, -0.24], [0.13, -0.24], [0.1, 0.0], [-0.03, 0.28]], 0.02, 3), 0.025, 0.01), { x: -0.12 + s * 0.2, y: 0.24, z: 0.26, sx: s, rz: s * 0.18 }), side)),
      [0.25, -0.38].flatMap((z) => [1, -1].map((s) => c(rod([-0.12 + s * 0.36, 0, z], [-0.12 - s * 0.06, 0.68, z], 0.017, 0.014, 7), BARK, 'wood'))),
      c(rod([-0.12, 0.575, 0.3], [-0.12, 0.575, -0.42], 0.016, 0.016, 7), BARK, 'wood'),
      c(place(patch(rounded([[-0.09, -0.05], [0.1, 0], [-0.09, 0.05]], 0.015, 3), 0.014, 0.006), { x: -0.03, y: 0.66, z: 0.25 }), '#dc332c'),
      // fire
      many(4, (i) => c(place(rod([-0.1, 0, 0], [0.1, 0, 0], 0.022, 0.022, 8), { x: 0.34, y: 0.03 + (i % 2) * 0.03, z: 0.22, ry: (i / 4) * Math.PI + 0.3 }), BARK, 'cord', { fine: 0.2 })),
      many(8, (i) => { const a = (i / 8) * TAU; return stone(0.34 + Math.cos(a) * 0.135, 0.22 + Math.sin(a) * 0.135, 0.036, '#b3ada6', i + 1); }),
      c(rod([0.5, 0, 0.36], [0.4, 0.24, 0.25], 0.008, 0.007, 5), '#a5672f', 'wood'),
      c(place(pill(0.03, 0.075, 8), { x: 0.395, y: 0.25, z: 0.245, rz: 0.5 }), '#ffffff'),
      fern(-0.44, 0.24),
      fern(0.14, 0.38, 0.8),
    ),
    joint([0.34, 0.05, 0.22], flicker, c(place(egg(0.075, 0.11, 0.07), { y: 0.09 }), '#ff5a14', 'felt', { glow: 0.45 }), c(place(cone(0.05, 0.17, 9), { y: 0.2 }), '#ff5a14', 'felt', { glow: 0.45 }), c(place(egg(0.045, 0.075, 0.05), { y: 0.07, z: 0.035 }), '#ffc21f', 'felt', { glow: 0.55 })),
  ];
};

export const houpacka: Make = () => [
  still(
    c(worm([[-0.36, 0, -0.05], [-0.33, 0.3, -0.05], [-0.36, 0.62, -0.05], [-0.3, 0.86, -0.05]], [0.1, 0.07, 0.065, 0.06], 18, 10), BARK, 'cord', { fine: 0.32 }),
    c(worm([[-0.34, 0.68, -0.05], [-0.1, 0.83, -0.04], [0.2, 0.84, -0.02], [0.46, 0.88, -0.02]], [0.055, 0.05, 0.042, 0.02], 18, 9), BARK, 'cord', { fine: 0.32 }),
    [[-0.32, 1.0, -0.06, 0.2], [-0.48, 0.88, -0.04, 0.14], [-0.14, 1.02, -0.06, 0.16], [0.04, 0.98, -0.06, 0.12], [0.46, 0.95, -0.03, 0.12], [0.33, 0.98, -0.06, 0.1]].map(([x, y, z, r], i) => c(dot(x!, y!, z!, r!), i % 2 ? '#8fa03c' : '#6f8a35', 'curls', { fine: 0.6 })),
    fern(-0.2, 0.16),
    fern(0.36, 0.2),
    bloom(-0.42, 0.28, '#ffffff', 0.12, 0.04),
    toadstool(0.42, -0.02, 0.22, false),
    leaf(0.1, 0.18, d('#e09a3a'), { x: -0.05, y: 0.02, z: 0.34, rx: -1.4, rz: 0.9 }),
  ),
  joint(
    [0.16, 0.8, -0.02],
    (o, t) => void o.rotation.set(Math.sin(t * 1.7) * 0.36, 0, Math.sin(t * 0.85) * 0.03),
    [1, -1].map((s) => c(rod([s * 0.15, 0.02, 0], [s * 0.15, -0.58, 0], 0.012, 0.012, 7), '#f0d9a8', 'satin')),
    c(place(rbox(0.38, 0.03, 0.15, 0.012), { y: -0.59 }), '#c98a4e', 'wood'),
  ),
  { at: [0.16, 0.8, -0.02], move: (o, t) => void o.rotation.set(Math.sin(t * 1.7) * 0.36, 0, Math.sin(t * 0.85) * 0.03), ready: true, parts: [place(toy('medved'), { s: 0.42, y: -0.39, z: 0.0 })] },
];

export const medved: Make = () => {
  const fur = d('#8f5c38', 'curls', { fine: 0.6 });
  const light = d('#e8c79a');
  return [
    still(
      dyed(place(egg(0.27, 0.27, 0.23), { x: -0.06, y: 0.26, z: -0.04 }), fur),
      dyed(place(egg(0.17, 0.19, 0.1), { x: -0.06, y: 0.24, z: 0.12 }), light),
      [1, -1].map((s) => dyed(place(egg(0.1, 0.09, 0.17), { x: -0.06 + s * 0.2, y: 0.08, z: 0.14 }), fur)),
      [1, -1].map((s) => dyed(place(egg(0.07, 0.07, 0.03), { x: -0.06 + s * 0.2, y: 0.09, z: 0.3 }), light)),
      dyed(worm([[-0.27, 0.42, 0.02], [-0.34, 0.3, 0.14], [-0.2, 0.24, 0.24]], [0.085, 0.075, 0.07], 12, 10), fur),
      fern(-0.4, 0.2),
      fern(0.04, 0.42, 0.8),
      bloom(0.44, 0.02, '#ff8fa0', 0.14, 0.042),
      // the pot
      c(place(moulded(circle(0.165, 30), [[0.02, 0], [0, 0.03], [-0.02, 0.12], [0, 0.2], [0.025, 0.235], [0.01, 0.25], [0.01, 0.275], [0.035, 0.28], [0.045, 0.25], [0.6, 0.25, true]], 'both'), { x: 0.27, y: 0, z: 0.2, rx: -HALF }), '#4c86a8', 'enamel'),
      c(place(moulded(circle(0.125, 24), [[0, 0], [0.01, 0.012], [0.5, 0.018, true]]), { x: 0.27, y: 0.25, z: 0.2, rx: -HALF }), '#ffb21f', 'glass'),
      c(worm([[0.24, 0.262, 0.325], [0.24, 0.27, 0.36], [0.24, 0.2, 0.385], [0.24, 0.14, 0.39]], [0.026, 0.024, 0.02, 0.03], 12, 8), '#ffb21f', 'glass'),
      c(place(patch(rounded([[-0.075, -0.045], [0.075, -0.045], [0.075, 0.045], [-0.075, 0.045]], 0.02, 3), 0.012, 0.006), { x: 0.3, y: 0.09, z: 0.375, rx: -0.05, ry: 0.15 }), '#fff3d8'),
      c(place(egg(0.026, 0.02, 0.008), { x: 0.303, y: 0.09, z: 0.392 }), '#ffb21f'),
    ),
    joint(
      [-0.06, 0.52, 0],
      nod(0.06, 1.1),
      dyed(place(egg(0.21, 0.185, 0.18), { y: 0.1 }), fur),
      dyed(place(egg(0.1, 0.08, 0.085), { y: 0.055, z: 0.15 }), light),
      [1, -1].map((s) => flap(0.13, 0.12, fur, light, { x: s * 0.15, y: 0.2, rz: -s * 0.6 }, {}, 0.06)).flat(),
      eye(-0.075, 0.13, 0.165, 0.026),
      eye(0.075, 0.13, 0.165, 0.026),
      c(place(egg(0.036, 0.026, 0.02), { y: 0.085, z: 0.23 }), '#2a1a20', 'velvet'),
      smile(0, 0.02, 0.232, 0.045, 0.022, 0.009),
      blush(0.13, 0.07, 0.155, 0.028),
    ),
    joint([0.12, 0.44, 0.04], (o, t) => void (o.rotation.z = -0.25 + Math.max(0, Math.sin(t * 1.3)) * 0.35), dyed(worm([[0, 0, 0], [0.1, 0.05, 0.12], [0.16, -0.06, 0.17]], [0.085, 0.072, 0.066], 12, 10), fur), c(place(egg(0.05, 0.03, 0.045), { x: 0.17, y: -0.11, z: 0.18 }), '#ffb21f', 'glass')),
  ];
};

export const most: Make = () => {
  const arch = (x: number): number => 0.13 + 0.17 * Math.cos((x / 0.56) * HALF);
  return [
    still(
      c(place(moulded(rounded([[0.15, -0.6], [0.2, 0], [0.12, 0.6], [-0.14, 0.6], [-0.2, 0.05], [-0.12, -0.6]], 0.2, 5), [[0, 0], [0, 0.015], [0.02, 0.028], [0.6, 0.028, true]]), { rx: -HALF }), '#6db9e2', 'satin', { fine: 1.3, turn: HALF }),
      many(13, (i) => { const x = ((i - 6) / 6) * 0.53; return c(place(rbox(0.078, 0.035, 0.34, 0.012), { x, y: arch(x), rz: -Math.atan(0.17 * Math.sin((x / 0.56) * HALF) * (HALF / 0.56)) }), i % 2 ? '#c98a4e' : '#d9a066', 'wood', { turn: HALF }); }),
      [0.17, -0.17].flatMap((z) => [
        c(worm(many(11, (i) => { const x = ((i - 5) / 5) * 0.54; return [x, arch(x) - 0.035, z] as const; }), [0.028], 30, 8), '#a5672f', 'wood'),
        c(worm(many(11, (i) => { const x = ((i - 5) / 5) * 0.52; return [x, arch(x) + 0.17, z] as const; }), [0.022], 30, 8), '#a5672f', 'wood'),
        ...[-0.5, -0.26, 0, 0.26, 0.5].map((x) => c(rod([x, arch(x) - 0.02, z], [x, arch(x) + 0.2, z], 0.02, 0.018, 8), '#a5672f', 'wood')),
        ...[-0.5, 0.5].map((x) => c(dot(x, arch(x) + 0.22, z, 0.03), '#dc332c', 'enamel')),
      ]),
      stone(-0.26, 0.34, 0.085, '#b3ada6', 2),
      stone(0.27, 0.4, 0.07, '#a9a39c', 4),
      stone(0.3, -0.36, 0.09, '#b3ada6', 5),
      fern(-0.42, 0.34),
      fern(0.42, 0.3),
      bloom(-0.36, 0.42, '#ffd23f', 0.11, 0.038, '#ef9f14'),
    ),
    // a trout jumps under the bridge
    joint(
      [0, 0, 0.36],
      (o, t) => { const k = (t * 0.32) % 1; const u = Math.min(1, k / 0.34); o.position.set(-0.1 + u * 0.2, Math.sin(u * Math.PI) * 0.24 - 0.08, 0.36); o.rotation.z = (0.5 - u) * 2.4; o.visible = k < 0.34; },
      c(place(egg(0.075, 0.036, 0.024), {}), '#ff9a5a', 'sequins', { fine: 0.25 }),
      flap(0.06, 0.06, d('#ffb98a', 'satin'), null, { x: -0.06, rz: HALF }, {}, 0.014),
      eye(0.05, 0.01, 0.018, 0.009),
    ),
    ...[0, 0.4, 0.75].map((p) => joint([0, 0.034, 0], (o, t) => { const k = (t * 0.16 + p) % 1; o.position.set(Math.sin(k * 7 + p) * 0.05, 0.034, -0.5 + k * 1.05); o.scale.x = Math.sin(k * Math.PI); }, c(place(rbox(0.16, 0.006, 0.016, 0.003), {}), '#d8f2ff', 'satin'))),
  ];
};

export const jelen: Make = () => {
  const coat = d('#b9753f', 'flannel');
  const light = d('#f6dfb8');
  const horn = (s: 1 | -1) => c(worm([[s * 0.05, 0, 0], [s * 0.13, 0.12, 0], [s * 0.26, 0.2, 0.01], [s * 0.29, 0.36, 0.02]], [0.024, 0.022, 0.019, 0.01], 16, 7), '#e2c08d', 'wood');
  const tine = (s: 1 | -1, a: readonly [number, number, number], b: readonly [number, number, number]) => c(worm([[s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]]], [0.018, 0.008], 6, 6), '#e2c08d', 'wood');
  return shrink(0.84, -0.09, [
    still(
      dyed(place(egg(0.3, 0.17, 0.155), { x: -0.06, y: 0.5 }), coat),
      dyed(place(egg(0.2, 0.1, 0.12), { x: -0.02, y: 0.42 }), light),
      [[0.14, 0.085], [0.14, -0.085], [-0.26, 0.085], [-0.26, -0.085]].flatMap(([x, z]) => [dyed(worm([[x!, 0.46, z!], [x! + 0.015, 0.24, z!], [x!, 0.05, z!]], [0.062, 0.035, 0.03], 10, 9), coat), c(place(egg(0.045, 0.035, 0.045), { x: x! + 0.008, y: 0.03, z: z! }), '#5a3a2c', 'velvet')]),
      dyed(place(egg(0.06, 0.05, 0.05), { x: -0.37, y: 0.56 }), d('#fff6e6', 'curls')),
      ([[-0.3, 1, 0.55], [0.15, 1, 0.6], [-0.7, 0.9, 0.5], [-0.1, 0.75, 0.9], [0.45, 0.7, 0.7]] as const).map((dir) => c(mark([0.3, 0.17, 0.155], [-0.06, 0.5, 0], dir, 0.024), '#fff0d2')),
      dyed(worm([[0.14, 0.52, 0], [0.22, 0.66, 0.02], [0.24, 0.8, 0.05]], [0.115, 0.085, 0.075], 12, 11), coat),
      c(place(ring(0.088, 0.026, 22, 7), { x: 0.22, y: 0.68, z: 0.03, rx: HALF - 0.2, ry: -0.25 }), '#c5362e', 'knit', { fine: 0.3 }),
      c(place(patch(rounded([[-0.035, -0.18], [0.035, -0.18], [0.03, 0], [-0.03, 0]], 0.01, 3), 0.025, 0.006), { x: 0.24, y: 0.68, z: 0.1 }), '#c5362e', 'knit', { fine: 0.3 }),
      fern(-0.08, 0.32),
      fern(0.36, 0.26),
      fern(-0.42, 0.14),
      toadstool(-0.34, 0.32, 0.22, false),
      stone(0.38, -0.12, 0.08),
    ),
    joint(
      [0.25, 0.84, 0.06],
      nod(0.05, 0.9),
      dyed(place(egg(0.115, 0.115, 0.12), { y: 0.02, z: 0.03 }), coat),
      dyed(place(egg(0.072, 0.065, 0.105), { y: -0.025, z: 0.12 }), light),
      c(place(egg(0.034, 0.026, 0.02), { y: -0.005, z: 0.22 }), '#2a1a20', 'velvet'),
      smile(0, -0.05, 0.205, 0.032, 0.016, 0.008),
      eye(-0.062, 0.05, 0.125, 0.024),
      eye(0.062, 0.05, 0.125, 0.024),
      blush(0.082, 0.0, 0.112, 0.02),
      ([1, -1] as const).map((s) => [flap(0.075, 0.15, coat, light, { x: s * 0.095, y: 0.07, z: 0.01, rz: -s * 1.35 }, {}, 0.035), all([horn(s), tine(s, [0.13, 0.12, 0], [0.11, 0.27, 0.04]), tine(s, [0.22, 0.18, 0], [0.2, 0.33, 0.05]), tine(s, [0.28, 0.27, 0.01], [0.38, 0.35, 0.03])], { y: 0.12, z: 0 })]).flat(2),
      // a small bird rides along
      c(dot(-0.2, 0.385, 0.02, 0.045), '#5fa6d8', 'curls', { fine: 0.25 }),
      c(place(egg(0.028, 0.03, 0.02), { x: -0.2, y: 0.375, z: 0.05 }), '#fff0d2', 'curls', { fine: 0.25 }),
      eye(-0.212, 0.4, 0.06, 0.007),
      eye(-0.185, 0.4, 0.06, 0.007),
      c(place(cone(0.009, 0.026, 6), { x: -0.198, y: 0.391, z: 0.07, rx: HALF }), '#f2a63c'),
    ),
  ]);
};
