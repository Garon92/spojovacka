/** Pletená zima: wool, snow and lights in the windows. */
import { cone, place, rbox, ring, tube } from '../../kit/game/three/paint';
import { eye, flap, smile, stud } from '../animal';
import { bare, circle, mould, moulded, oblong, patch, pill, rod, rounded, starry, stitches, worm, type P3 } from '../forms';
import { all, blush, c, d, dot, dyed, egg, HALF, joint, many, nod, puffs, shrink, still, sway, TAU, type Make } from './kit';

const SNOW = d('#ffffff', 'curls');
const WOOD = '#b0733f';
const heap = (x: number, z: number, r: number) => dyed(place(egg(r, r * 0.45, r * 0.8), { x, z, y: 0 }), SNOW);
/** A small fir under snow. */
const fir = (x: number, z: number, s: number) =>
  all([
    c(place(tube(0.04, 0.05, 0.12, 10), { y: 0.05 }), WOOD, 'cord', { fine: 0.2 }),
    [[0.22, 0.26, 0.2], [0.17, 0.24, 0.35], [0.11, 0.2, 0.49]].map(([r, h, y]) => [c(place(cone(r!, h!, 18), { y: y! }), '#3f7f6a', 'knit'), dyed(place(cone(r! * 0.72, h! * 0.62, 18), { y: y! + h! * 0.2 }), SNOW)]).flat(),
  ], { x, z, s });

export const rukavice: Make = () => {
  const mitten = (s: 1 | -1) => [
    c(moulded(rounded([[-0.15, -0.24], [0.15, -0.24], [0.17, 0.1], [0.08, 0.3], [-0.08, 0.3], [-0.17, 0.1]], [0.03, 0.03, 0.12, 0.12, 0.12, 0.12], 6), [[0.05, -0.095], [0.01, -0.06], [0, 0], [0.01, 0.06], [0.05, 0.095], [0.6, 0.115, true]], 'both'), '#d6404a', 'knit', { print: 'nordic', ink: '#fff6ea', repeat: 0.72, fine: 0.4, uv: (x, y) => [x + 0.36, y + 0.28] }),
    c(place(pill(0.066, 0.24, 10), { x: -s * 0.2, y: 0.0, rz: s * 0.6 }), '#d6404a', 'knit', { fine: 0.4 }),
    c(place(moulded(oblong(0.35, 0.13, 0.05, 5), [[0.03, -0.12], [0, -0.09], [0, 0.09], [0.03, 0.12], [0.6, 0.125, true]], 'both'), { y: -0.26 }), '#fff6ea', 'curls', { fine: 0.35 }),
  ];
  return [
    still(
      heap(-0.3, 0.2, 0.18), heap(0.34, 0.05, 0.2), heap(0.05, 0.34, 0.14), heap(0, -0.05, 0.36),
      c(worm([[-0.28, 0.08, 0.06], [-0.12, 0.03, 0.26], [0.06, 0.09, 0.3], [0.2, 0.04, 0.22], [0.3, 0.12, 0.03]], [0.017], 30, 7), '#fff6ea', 'satin'),
      fir(0.42, -0.24, 0.62),
    ),
    joint([-0.23, 0.42, 0.0], (o, t) => o.rotation.set(0, 0.25, 0.2 + Math.sin(t * 1.4) * 0.06), mitten(-1)),
    joint([0.2, 0.44, 0.03], (o, t) => o.rotation.set(0, -0.2, -0.17 + Math.sin(t * 1.4 + 0.8) * 0.06), mitten(1)),
  ];
};

export const snehulak: Make = () => [
  still(
    dyed(dot(0, 0.2, 0, 0.25), SNOW),
    dyed(dot(0, 0.52, 0, 0.18), SNOW),
    [0.46, 0.54, 0.61].map((y, i) => stud(0.024, d(['#d6404a', '#3d9bea', '#22a653'][i]!, 'enamel'), { y, z: 0.165 + (i === 1 ? 0.012 : 0), rx: (i - 1) * -0.3 })).flat(),
    c(worm([[0.14, 0.55, 0.03], [0.28, 0.62, 0.06], [0.38, 0.74, 0.08]], [0.018, 0.012], 8, 6), WOOD, 'wood'),
    c(worm([[0.32, 0.67, 0.07], [0.41, 0.68, 0.09]], [0.01, 0.006], 4, 5), WOOD, 'wood'),
    c(worm([[-0.14, 0.55, 0.03], [-0.29, 0.52, 0.09], [-0.36, 0.46, 0.13]], [0.018, 0.012], 8, 6), WOOD, 'wood'),
    // a broom
    c(rod([-0.39, 0.06, 0.16], [-0.34, 0.8, 0.12], 0.014, 0.014, 7), '#c98a4e', 'wood'),
    c(place(cone(0.085, 0.22, 14), { x: -0.394, y: 0.1, z: 0.16, rz: -0.06 }), '#e8b84c', 'satin', { fine: 0.7, turn: HALF }),
    c(place(ring(0.03, 0.013, 14, 6), { x: -0.384, y: 0.2, z: 0.156, rx: HALF }), '#d6404a', 'satin'),
    heap(0.3, 0.22, 0.17), heap(-0.12, 0.3, 0.13), heap(-0.3, -0.12, 0.2),
    fir(0.4, -0.22, 0.7),
  ),
  joint(
    [0, 0.67, 0],
    sway(0.07, 1.2),
    dyed(dot(0, 0.1, 0, 0.14), SNOW),
    c(place(cone(0.028, 0.17, 10), { y: 0.095, z: 0.2, rx: HALF + 0.05 }), '#ee7a1a'),
    [1, -1].map((s) => c(place(egg(0.021, 0.024, 0.014, 2), { x: s * 0.05, y: 0.135, z: 0.127 }), '#1d1620', 'plastic')),
    many(5, (i) => { const a = -0.62 + i * 0.31; return c(place(egg(0.0115, 0.0115, 0.009, 1), { x: Math.sin(a) * 0.075, y: 0.105 - Math.cos(a) * 0.06, z: 0.13 }), '#1d1620', 'plastic'); }),
    blush(0.09, 0.075, 0.105, 0.022),
    c(place(ring(0.125, 0.04, 26, 8), { y: -0.01, rx: HALF }), '#3d8fc9', 'knit', { fine: 0.35 }),
    c(place(patch(rounded([[-0.045, -0.2], [0.045, -0.2], [0.04, 0], [-0.04, 0]], 0.012, 3), 0.03, 0.01), { x: 0.09, y: -0.03, z: 0.12, rz: 0.12 }), '#3d8fc9', 'knit', { fine: 0.35 }),
    c(place(tube(0.1, 0.115, 0.15, 22), { y: 0.27, x: 0.012, rz: -0.12 }), '#3a3344', 'velvet'),
    c(place(egg(0.175, 0.016, 0.175), { y: 0.195, rz: -0.12 }), '#3a3344', 'velvet'),
    c(place(tube(0.119, 0.121, 0.035, 22), { y: 0.215, x: 0.004, rz: -0.12 }), '#d6404a', 'satin'),
  ),
];

export const sanky: Make = () => [
  still(
    [0.13, -0.13].flatMap((z) => [
      c(worm([[-0.44, 0.045, z], [-0.2, 0.03, z], [0.2, 0.03, z], [0.38, 0.06, z], [0.47, 0.18, z], [0.4, 0.29, z], [0.31, 0.25, z]], [0.024], 34, 8), '#d6404a', 'enamel'),
      ...[-0.3, 0, 0.22].map((x) => c(rod([x, 0.03, z], [x, 0.22, z], 0.02, 0.02, 7), WOOD, 'wood')),
    ]),
    [-0.12, -0.06, 0, 0.06, 0.12].map((z, i) => c(place(rbox(0.72, 0.028, 0.052, 0.012), { x: -0.06, y: 0.235, z: z * 1.15 }), i % 2 ? '#d9a066' : '#c98a4e', 'wood')),
    [-0.3, 0, 0.22].map((x) => c(place(rbox(0.05, 0.03, 0.33, 0.012), { x, y: 0.205 }), WOOD, 'wood')),
    c(worm([[0.42, 0.27, 0.13], [0.55, 0.12, 0.08], [0.5, 0.05, 0.3], [0.3, 0.06, 0.38], [0.2, 0.05, 0.3]], [0.013], 26, 6), '#fff6ea', 'satin'),
    // somebody is moving presents
    c(place(rbox(0.26, 0.2, 0.24, 0.02), { x: -0.2, y: 0.35 }), '#3f7f6a', 'flannel', { print: 'tartan', ink: '#f0dba6', repeat: 0.2 }),
    c(place(rbox(0.27, 0.205, 0.035, 0.01), { x: -0.2, y: 0.35 }), '#d6404a', 'satin'),
    c(place(rbox(0.035, 0.205, 0.25, 0.01), { x: -0.2, y: 0.35 }), '#d6404a', 'satin'),
    [1, -1].map((s) => c(place(egg(0.055, 0.03, 0.02), { x: -0.2 + s * 0.045, y: 0.475, rz: s * 0.5 }), '#d6404a', 'satin')),
    c(place(rbox(0.19, 0.13, 0.2, 0.02), { x: 0.06, y: 0.315, z: 0.02, ry: 0.3 }), '#ffc93c', 'felt', { print: 'dots', ink: '#ffffff', repeat: 0.1 }),
    c(place(rbox(0.2, 0.135, 0.03, 0.01), { x: 0.06, y: 0.315, z: 0.02, ry: 0.3 }), '#3d8fc9', 'satin'),
    c(dot(0.06, 0.395, 0.02, 0.032), '#3d8fc9', 'curls', { fine: 0.2 }),
    // tracks in the snow
    [0.13, -0.13].map((z) => c(place(rbox(0.18, 0.01, 0.035, 0.004), { x: -0.53, y: 0.004, z }), '#cfe4f2', 'curls')),
    heap(0.02, 0.36, 0.16), heap(-0.38, 0.32, 0.12), heap(0.3, -0.34, 0.2),
    fir(-0.36, -0.32, 0.7),
  ),
];

export const budka: Make = () => [
  still(
    c(worm([[0, 0, 0], [0.01, 0.25, 0], [0, 0.5, 0]], [0.035], 8, 9), WOOD, 'cord', { fine: 0.22 }),
    c(place(rbox(0.4, 0.035, 0.36, 0.014), { y: 0.5 }), '#c98a4e', 'wood'),
    c(place(rbox(0.3, 0.3, 0.26, 0.02), { y: 0.67 }), '#d8483f', 'wood'),
    [1, -1].map((s) => c(place(rbox(0.3, 0.035, 0.38, 0.015), { x: s * 0.1, y: 0.87, rz: -s * 0.72 }), '#a5672f', 'wood')),
    c(place(moulded(rounded([[-0.15, 0], [0.15, 0], [0, 0.135]], 0.005, 2).map(([x, y]) => [x, y - 0.05] as const), [[0, 0], [0, 0.26]], 'both'), { y: 0.865, z: -0.13 }), '#d8483f', 'wood'),
    [1, -1].map((s) => dyed(place(egg(0.185, 0.05, 0.2), { x: s * 0.095, y: 0.905, rz: -s * 0.68 }), SNOW)),
    dyed(place(egg(0.06, 0.05, 0.2), { y: 1.0 }), SNOW),
    c(place(egg(0.066, 0.066, 0.012), { y: 0.72, z: 0.128 }), '#3a2430'),
    c(place(ring(0.068, 0.013, 22, 7), { y: 0.72, z: 0.132 }), '#f0d9a8', 'wood'),
    c(rod([0, 0.62, 0.12], [0, 0.62, 0.2], 0.012, 0.012, 7), '#f0d9a8', 'wood'),
    [-0.16, -0.08, 0.17].map((x, i) => c(place(cone(0.014, 0.07 + i * 0.015, 6), { x, y: 0.785 - (Math.abs(x) - 0.08) * 0.5 - i * 0.008, z: 0.19, rx: Math.PI }), '#d8f1ff', 'glass', { glow: 0.12 })),
    many(9, (i) => c(dot(-0.15 + i * 0.037, 0.525, 0.14 + Math.sin(i * 2.3) * 0.02, 0.011), ['#e0a83c', '#7a4a2a', '#f2dba0'][i % 3]!)),
    heap(0, 0, 0.3), heap(-0.32, 0.26, 0.14), heap(0.32, 0.24, 0.18),
    fir(-0.42, -0.18, 0.72),
    // rowan twigs
    c(worm([[0.34, 0, 0.0], [0.36, 0.28, 0], [0.45, 0.46, 0.02]], [0.018, 0.009], 10, 6), WOOD, 'wood'),
    [[0.44, 0.4, 0.03], [0.47, 0.37, 0.05], [0.49, 0.41, 0.02], [0.37, 0.24, 0.03], [0.4, 0.21, 0.04]].map(([x, y, z]) => c(dot(x!, y!, z!, 0.026), '#e2402f', 'enamel')),
  ),
  // a titmouse looks out, then has a snack
  joint(
    [0, 0.71, 0.06],
    (o, t) => { const k = Math.max(0, Math.sin(t * 0.8)) ** 0.5; o.position.z = 0.03 + k * 0.1; o.rotation.set(Math.max(0, Math.sin(t * 6)) * 0.3 * (k > 0.95 ? 1 : 0), Math.sin(t * 2.3) * 0.4, 0); },
    c(dot(0, 0, 0, 0.055), '#ffd23f', 'curls', { fine: 0.25 }),
    c(place(egg(0.05, 0.035, 0.05), { y: 0.028, z: -0.002 }), '#33415e', 'velvet'),
    [1, -1].map((s) => c(place(egg(0.018, 0.013, 0.008), { x: s * 0.03, y: 0.005, z: 0.045, ry: s * 0.6 }), '#ffffff')),
    eye(-0.02, 0.024, 0.05, 0.008),
    eye(0.02, 0.024, 0.05, 0.008),
    c(place(cone(0.01, 0.03, 6), { y: 0.008, z: 0.066, rx: HALF }), '#2a1a20'),
  ),
];

export const stromecek: Make = () => {
  const layers: [number, number, number][] = [[0.38, 0.4, 0.28], [0.31, 0.36, 0.49], [0.23, 0.32, 0.68], [0.14, 0.26, 0.86]];
  const at = (h: number): number => 0.4 * (1 - h / 1.02);
  const spots = many(26, (i): P3 => { const h = 0.14 + (i / 26) * 0.74; const a = i * 2.39996; const r = at(h) + 0.02; return [Math.cos(a) * r, h, Math.sin(a) * r]; });
  const box = (x: number, z: number, w: number, h: number, col: string, band: string) => [c(place(rbox(w, h, w, 0.012), { x, y: h / 2, z, ry: x * 2 }), col, 'felt'), c(place(rbox(w * 1.03, h * 1.02, 0.026, 0.006), { x, y: h / 2, z, ry: x * 2 }), band, 'satin'), c(place(rbox(0.026, h * 1.02, w * 1.03, 0.006), { x, y: h / 2, z, ry: x * 2 }), band, 'satin'), c(dot(x, h + 0.012, z, 0.026), band, 'curls', { fine: 0.2 })];
  const light = (k: number) => joint([0, 0, 0], (o, t) => void (o.visible = Math.sin(t * 2.6 + k * 2.1) > -0.35), spots.filter((_, i) => i % 3 === k).map(([x, y, z]) => c(dot(x * 1.03, y + 0.03, z * 1.03, 0.016), '#ffe27a', 'matt', { glow: 1.5 })));
  return [
    still(
      c(place(tube(0.06, 0.07, 0.16, 12), { y: 0.06 }), WOOD, 'cord', { fine: 0.22 }),
      layers.map(([r, h, y], i) => c(place(mould(cone(r, h, 40), (v) => { const a = Math.atan2(v.z, v.x); const low = Math.max(0, 0.5 - v.y / h); const k = 1 + 0.1 * Math.cos(a * 9 + i) * low; v.x *= k; v.z *= k; }), { y }), ['#2f7a55', '#358560', '#3b906a', '#429b74'][i]!, 'knit')),
      c(worm(many(60, (i): P3 => { const h = 0.13 + (i / 59) * 0.76; const a = (i / 59) * TAU * 4.2; const r = at(h) + 0.012; return [Math.cos(a) * r, h, Math.sin(a) * r]; }), [0.013], 150, 5), '#ffcf55', 'satin', { glow: 0.15 }),
      spots.filter((_, i) => i % 2 === 0).map(([x, y, z], i) => c(dot(x * 1.04, y - 0.02, z * 1.04, 0.037), ['#e2302c', '#3d9bea', '#ffc328', '#9445dc', '#ee7a1a', '#ff8fb0'][i % 6]!, i % 2 ? 'enamel' : 'pearl')),
      box(-0.33, 0.24, 0.17, 0.13, '#d6404a', '#fff6ea'),
      box(-0.17, 0.4, 0.13, 0.09, '#ffc93c', '#d6404a'),
      box(0.3, 0.3, 0.19, 0.16, '#3d8fc9', '#ffd97a'),
      heap(0.42, 0.02, 0.14), heap(-0.42, -0.05, 0.16),
    ),
    light(0),
    light(1),
    light(2),
    joint([0, 1.06, 0], (o, t) => { o.rotation.y = Math.sin(t * 0.8) * 0.5; const k = 1 + Math.sin(t * 3) * 0.05; o.scale.set(k, k, k); }, c(moulded(starry(5, 0.115, 0.055, 0.016, 3), [[0.012, -0.028], [0, 0], [0.012, 0.028], [0.4, 0.044, true]], 'both'), '#ffcf3f', 'brass', { glow: 0.55 })),
  ];
};

export const kakao: Make = () => [
  still(
    c(place(tube(0.44, 0.44, 0.045, 40), { y: 0.022 }), '#c98a4e', 'wicker'),
    c(place(moulded(circle(0.235, 40), [[0.03, 0], [0, 0.03], [0, 0.4], [0.008, 0.44], [0.025, 0.445], [0.032, 0.43], [0.034, 0.36]], 'both'), { y: 0.045, rx: -HALF }), '#fff6ea', 'enamel'),
    // a mug in a sweater
    c(place(tube(0.247, 0.247, 0.25, 40, true), { y: 0.235 }), '#c9434b', 'knit', { print: 'nordic', ink: '#fff6ea', repeat: 0.62, fine: 0.4, uv: (x, y, z) => [Math.atan2(x, z) * 0.246, y + 0.03] }),
    [0.105, 0.365].map((y) => c(place(ring(0.246, 0.015, 44, 7), { y, rx: HALF }), '#fff6ea', 'knit', { fine: 0.25 })),
    c(place(ring(0.105, 0.032, 26, 9, Math.PI * 1.25), { x: 0.255, y: 0.25, rz: -Math.PI * 0.62 }), '#fff6ea', 'enamel'),
    c(place(moulded(circle(0.2, 30), [[0, 0], [0.5, 0.004, true]]), { y: 0.435, rx: -HALF }), '#7a4326', 'satin', { fine: 1.5 }),
    [[-0.07, 0.05, 0.3], [0.06, 0.07, 1.1], [0.0, -0.05, 0.7], [0.1, -0.03, 0.1]].map(([x, z, a], i) => c(place(rbox(0.082, 0.06, 0.082, 0.02, 3), { x: x!, y: 0.46, z: z!, ry: a!, rx: 0.12 }), i === 2 ? '#ffd0d6' : '#ffffff', 'matt')),
    // gingerbread friend
    all([
      c(moulded(rounded([[-0.06, -0.17], [-0.01, -0.1], [0.01, -0.1], [0.06, -0.17], [0.115, -0.14], [0.075, -0.02], [0.14, 0.0], [0.135, 0.06], [0.06, 0.055], [0.075, 0.12], [0, 0.18], [-0.075, 0.12], [-0.06, 0.055], [-0.135, 0.06], [-0.14, 0.0], [-0.075, -0.02], [-0.115, -0.14]], 0.03, 4), [[0.012, -0.02], [0, 0], [0.012, 0.02], [0.6, 0.026, true]], 'both'), '#b06a34'),
      c(bare([[-0.1, 0.03], [0.1, 0.03]].map(([x, y]) => place(ring(0.02, 0.006, 10, 5), { x: x!, y: y!, z: 0.022 }))), '#ffffff', 'satin'),
      [1, -1].map((s) => c(place(egg(0.01, 0.012, 0.007, 1), { x: s * 0.028, y: 0.125, z: 0.028 }), '#2a1a20', 'plastic')),
      smile(0, 0.092, 0.03, 0.026, 0.013, 0.006, '#ffffff'),
      [0.02, -0.03].map((y, i) => c(place(egg(0.013, 0.013, 0.009, 1), { y, z: 0.028 }), i ? '#3d9bea' : '#e2302c', 'enamel')),
    ], { x: -0.29, y: 0.2, z: 0.17, rx: -0.16, ry: 0.45, rz: 0.1, s: 1.08 }),
    c(rod([0.12, 0.42, 0.08], [0.24, 0.66, 0.1], 0.013, 0.013, 8), '#e2e8ee', 'metal'),
    c(place(egg(0.035, 0.05, 0.014), { x: 0.25, y: 0.69, z: 0.1, rz: -0.45 }), '#e2e8ee', 'metal'),
    c(place(pill(0.02, 0.24, 8), { x: 0.24, y: 0.07, z: 0.31, rz: HALF, ry: 0.5 }), '#fff6ea', 'enamel'),
    many(4, (i) => c(place(ring(0.02, 0.0075, 12, 5), { x: 0.16 + i * 0.05, y: 0.07, z: 0.355 - i * 0.028, ry: HALF + 0.5 + 0.5 }), '#e2302c', 'enamel')),
  ),
  ...puffs([0, 0.5, 0], 4, { r: 0.05, high: 0.4, drift: 0.05, speed: 0.22 }),
];

export const brusle: Make = () => {
  const boot = (col: string, lace: string) => [
    c(place(moulded(rounded([[-0.17, -0.2], [0.2, -0.2], [0.24, -0.1], [0.08, -0.01], [0.06, 0.22], [-0.17, 0.22], [-0.2, -0.05]], [0.05, 0.08, 0.08, 0.07, 0.03, 0.03, 0.08], 5), [[0.045, -0.085], [0.01, -0.06], [0, 0], [0.01, 0.06], [0.045, 0.085], [0.6, 0.1, true]], 'both'), {}), col, 'velvet'),
    c(place(moulded(oblong(0.27, 0.075, 0.035, 5), [[0.02, -0.1], [0, -0.08], [0, 0.08], [0.02, 0.1], [0.6, 0.105, true]], 'both'), { x: -0.055, y: 0.225 }), '#ffffff', 'curls', { fine: 0.3 }),
    c(place(moulded(oblong(0.41, 0.05, 0.02, 4), [[0.01, -0.08], [0, -0.065], [0, 0.065], [0.01, 0.08], [0.6, 0.082, true]], 'both'), { x: 0.02, y: -0.205 }), '#5a3a34', 'plastic'),
    c(rod([-0.12, -0.33, 0], [-0.12, -0.22, 0], 0.022, 0.034, 9), '#cfd6de', 'metal'),
    c(rod([0.14, -0.33, 0], [0.14, -0.22, 0], 0.022, 0.034, 9), '#cfd6de', 'metal'),
    c(place(moulded(rounded([[-0.24, -0.02], [0.22, -0.025], [0.3, 0.04], [0.23, 0.03], [-0.24, 0.02]], 0.02, 4), [[0.003, -0.012], [0, 0], [0.003, 0.012]], 'both'), { y: -0.335 }), '#e4eaf0', 'metal'),
    [0.13, 0.07, 0.01, -0.05].map((y, i) => c(worm([[0.065 + i * 0.016, y, -0.06], [0.088 + i * 0.022, y - 0.012, 0], [0.065 + i * 0.016, y - 0.02, 0.06]], [0.009], 8, 5), lace, 'satin')),
    [1, -1].map((s) => c(place(ring(0.04, 0.009, 16, 5), { x: 0.09, y: 0.17, z: s * 0.045, sy: 0.65, rx: s * 0.5 }), lace, 'satin')),
    c(dot(0.08, 0.13, 0.085, 0.034), lace, 'curls', { fine: 0.2 }),
  ];
  return [
    still(
      c(place(moulded(circle(0.5, 40), [[0, 0], [0, 0.015], [0.03, 0.03], [0.9, 0.03, true]]), { rx: -HALF, sy: 1 }), '#cfe9f8', 'glass'),
      c(worm(many(24, (i): P3 => { const a = (i / 23) * TAU; return [Math.sin(a) * 0.36, 0.034, Math.sin(a * 2) * 0.15 + 0.22]; }), [0.005], 60, 4), '#ffffff', 'satin'),
      heap(-0.46, 0.1, 0.14), heap(0.46, -0.14, 0.17), heap(-0.3, -0.36, 0.2),
      fir(0.32, -0.4, 0.62),
    ),
    joint([-0.12, 0.39, -0.12], sway(0.05, 1.1), all(boot('#f08fa4', '#ffffff'), { ry: -0.15 })),
    joint([0.14, 0.39, 0.13], sway(0.05, 1.1, 1.4), all(boot('#f08fa4', '#ffffff'), { ry: -0.32 })),
  ];
};

export const tucnak: Make = () => {
  const coat = d('#39415e', 'velvet');
  const body = [0.24, 0.32, 0.22] as const;
  return [
    still(
      c(place(moulded(rounded([[0.5, -0.1], [0.3, 0.36], [-0.25, 0.4], [-0.5, 0.05], [-0.3, -0.38], [0.2, -0.42]], 0.1, 4), [[0.03, -0.0], [0, 0.02], [0, 0.07], [0.04, 0.09], [0.6, 0.09, true]]), { rx: -HALF }), '#d3ecfa', 'glass'),
      heap(-0.32, -0.1, 0.14), heap(0.34, 0.14, 0.12),
      // a fish for later
      all([c(egg(0.07, 0.035, 0.03), '#8fb7d8', 'sequins', { fine: 0.2 }), flap(0.05, 0.05, d('#8fb7d8', 'satin'), null, { x: -0.06, rz: HALF }, {}, 0.012), eye(0.045, 0.008, 0.024, 0.008)], { x: -0.28, y: 0.12, z: 0.26, ry: 0.5 }),
    ),
    joint(
      [0, 0.09, 0],
      (o, t) => { o.rotation.set(0, Math.sin(t * 0.7) * 0.18, Math.sin(t * 2.4) * 0.075); o.position.y = 0.09 + Math.abs(Math.sin(t * 2.4)) * 0.012; },
      dyed(place(egg(...body), { y: 0.32 }), coat),
      c(place(egg(0.185, 0.255, 0.1), { y: 0.29, z: 0.135 }), '#ffffff', 'felt'),
      dyed(place(egg(0.19, 0.17, 0.175), { y: 0.68 }), coat),
      [1, -1].map((s) => c(place(egg(0.085, 0.1, 0.05), { x: s * 0.058, y: 0.665, z: 0.135, ry: s * 0.35 }), '#ffffff', 'felt')),
      eye(-0.065, 0.705, 0.172, 0.026),
      eye(0.065, 0.705, 0.172, 0.026),
      c(place(cone(0.04, 0.1, 10), { y: 0.65, z: 0.22, rx: HALF, sx: 1.3 }), '#ee8a1a'),
      blush(0.105, 0.64, 0.165, 0.024),
      [1, -1].map((s) => c(place(egg(0.095, 0.03, 0.12), { x: s * 0.1, y: 0.02, z: 0.1, ry: s * 0.3 }), '#ee8a1a')),
      // muffs against the cold
      c(worm([[-0.185, 0.7, 0], [-0.12, 0.85, 0], [0, 0.88, 0], [0.12, 0.85, 0], [0.185, 0.7, 0]], [0.017], 18, 7), '#d6404a', 'satin'),
      [1, -1].map((s) => c(place(egg(0.045, 0.08, 0.08), { x: s * 0.195, y: 0.69 }), '#d6404a', 'curls', { fine: 0.28 })),
      c(place(ring(0.165, 0.045, 28, 8), { y: 0.535, z: 0.01, rx: HALF }), '#ffc93c', 'knit', { fine: 0.35 }),
      c(place(patch(rounded([[-0.05, -0.2], [0.05, -0.2], [0.045, 0], [-0.045, 0]], 0.012, 3), 0.03, 0.01), { x: 0.1, y: 0.52, z: 0.18, rz: 0.1, rx: -0.1 }), '#ffc93c', 'knit', { fine: 0.35 }),
    ),
    ...([1, -1] as const).map((s) => joint([s * 0.205, 0.55, 0], (o, t) => { const k = Math.sin(t * 2.4); o.rotation.z = s * (0.35 + Math.max(0, Math.sin(t * 0.7)) ** 4 * (0.8 + Math.sin(t * 13) * 0.25)) + k * 0.075; o.position.x = s * 0.205 - k * 0.035; }, dyed(place(egg(0.04, 0.17, 0.085), { x: s * 0.01, y: -0.14 }), coat))),
  ];
};

export const chaloupka: Make = () => [
  still(
    many(6, (i) => [0.21, -0.21].map((z) => c(place(rod([-0.36, 0, 0], [0.36, 0, 0], 0.037, 0.037, 9), { y: 0.05 + i * 0.066, z }), i % 2 ? '#a5672f' : '#b8763a', 'wood'))).flat(),
    many(6, (i) => [0.31, -0.31].map((x) => c(place(rod([0, 0, -0.27], [0, 0, 0.27], 0.037, 0.037, 9), { y: 0.083 + i * 0.066, x }), i % 2 ? '#a5672f' : '#b8763a', 'wood'))).flat(),
    c(place(moulded(rounded([[-0.33, 0], [0.33, 0], [0, 0.27]], 0.004, 2).map(([x, y]) => [x, y - 0.1] as const), [[0, 0], [0, 0.4]], 'both'), { y: 0.53, z: -0.2 }), '#b8763a', 'wood'),
    [1, -1].map((s) => dyed(place(rbox(0.52, 0.11, 0.62, 0.054, 4), { x: s * 0.19, y: 0.62, rz: -s * 0.69 }), SNOW)),
    dyed(place(egg(0.09, 0.065, 0.31), { y: 0.77 }), SNOW),
    [-0.3, -0.22, 0.24, 0.31].map((x, i) => c(place(cone(0.015, 0.07 + (i % 2) * 0.04, 6), { x: x * 1.13, y: 0.41 - (i % 2) * 0.02, z: 0.29, rx: Math.PI }), '#d8f1ff', 'glass', { glow: 0.12 })),
    c(place(rbox(0.12, 0.2, 0.12, 0.015), { x: -0.2, y: 0.76, z: -0.1 }), '#b9604a', 'canvas'),
    dyed(place(egg(0.08, 0.035, 0.08), { x: -0.2, y: 0.87, z: -0.1 }), SNOW),
    c(place(patch(rounded([[-0.075, -0.125], [0.075, -0.125], [0.075, 0.09], [0, 0.13], [-0.075, 0.09]], 0.03, 4), 0.03, 0.01), { x: 0.15, y: 0.15, z: 0.235 }), '#c9434b'),
    // wreath on the door
    many(9, (i) => { const a = (i / 9) * TAU; return c(dot(0.15 + Math.cos(a) * 0.036, 0.2 + Math.sin(a) * 0.036, 0.275, 0.014), i % 3 ? '#3f8f5a' : '#e2302c', 'curls', { fine: 0.15 }); }),
    c(place(patch(oblong(0.21, 0.17, 0.02, 3), 0.02, 0.008), { x: -0.14, y: 0.24, z: 0.235 }), '#ffd97a', 'felt', { glow: 0.65 }),
    c(place(stitches([[-0.1, 0, 0], [0.1, 0, 0]], { long: 0.19, r: 0.009 }), { x: -0.14, y: 0.24, z: 0.27 }), '#7a4a2a'),
    c(place(stitches([[0, -0.08, 0], [0, 0.08, 0]], { long: 0.15, r: 0.009 }), { x: -0.14, y: 0.24, z: 0.27 }), '#7a4a2a'),
    c(place(egg(0.045, 0.045, 0.02), { x: 0, y: 0.55, z: 0.21 }), '#ffd97a', 'felt', { glow: 0.65 }),
    dyed(place(egg(0.13, 0.025, 0.04), { x: -0.14, y: 0.145, z: 0.265 }), SNOW),
    heap(-0.36, 0.3, 0.16), heap(0.06, 0.4, 0.12), heap(0.4, 0.02, 0.17), heap(-0.45, -0.06, 0.15),
    fir(0.45, 0.24, 0.62),
    fir(-0.44, 0.12, 0.48),
  ),
  ...puffs([-0.2, 0.9, -0.1], 4, { r: 0.055, high: 0.42 }),
];

export const ledni: Make = () => {
  const fur = d('#fbfaf6', 'curls', { fine: 0.55 });
  const pad = d('#d9d4d2', 'velvet');
  return shrink(0.95, 0, [
    still(
      c(place(moulded(rounded([[0.58, -0.05], [0.36, 0.36], [-0.2, 0.42], [-0.58, 0.1], [-0.4, -0.38], [0.24, -0.42]], 0.12, 5), [[0.04, 0], [0, 0.02], [0, 0.09], [0.05, 0.12], [0.6, 0.12, true]]), { rx: -HALF }), '#cbe8f9', 'glass'),
      heap(0.36, 0.24, 0.13),
      dyed(place(egg(0.32, 0.23, 0.22), { x: -0.08, y: 0.42 }), fur),
      [[0.12, 0.12], [0.12, -0.12], [-0.28, 0.12], [-0.28, -0.12]].flatMap(([x, z]) => [dyed(place(pill(0.09, 0.32, 12), { x: x!, y: 0.26, z: z! }), fur), dyed(place(egg(0.115, 0.055, 0.1), { x: x! + 0.03, y: 0.15, z: z! }), fur), ...[-0.035, 0, 0.035].map((dz) => dyed(dot(x! + 0.13, 0.15, z! + dz, 0.016), pad))]),
      dyed(dot(-0.39, 0.5, 0, 0.055), fur),
      dyed(place(egg(0.2, 0.18, 0.17), { x: 0.17, y: 0.54, z: 0.04 }), fur),
      c(place(ring(0.17, 0.05, 28, 8), { x: 0.23, y: 0.6, z: 0.05, rx: HALF, ry: -0.6 }), '#c9434b', 'knit', { print: 'stripes', ink: '#fff6ea', repeat: 0.14, fine: 0.35 }),
      c(place(patch(rounded([[-0.055, -0.22], [0.055, -0.22], [0.05, 0], [-0.05, 0]], 0.012, 3), 0.035, 0.01), { x: 0.24, y: 0.53, z: 0.21, rz: 0.1, rx: -0.05 }), '#c9434b', 'knit', { print: 'stripes', ink: '#fff6ea', repeat: 0.14, fine: 0.35, turn: HALF }),
      // the little one hides behind the leg
      all([
        dyed(place(egg(0.13, 0.13, 0.11), { y: 0.13 }), fur),
        dyed(place(egg(0.115, 0.1, 0.1), { y: 0.3, z: 0.03 }), fur),
        dyed(place(egg(0.05, 0.04, 0.05), { y: 0.275, z: 0.12 }), fur),
        [1, -1].map((s) => dyed(dot(s * 0.08, 0.385, 0.01, 0.034), fur)),
        eye(-0.042, 0.32, 0.115, 0.016), eye(0.042, 0.32, 0.115, 0.016),
        c(place(egg(0.018, 0.013, 0.01), { y: 0.29, z: 0.168 }), '#2a1a20', 'velvet'),
        [1, -1].map((s) => dyed(place(egg(0.045, 0.035, 0.06), { x: s * 0.07, y: 0.035, z: 0.09 }), fur)),
        c(place(ring(0.085, 0.02, 20, 6), { y: 0.22, z: 0.015, rx: HALF }), '#3d8fc9', 'knit', { fine: 0.25 }),
      ], { x: -0.3, y: 0.12, z: 0.27, ry: 0.35 }),
    ),
    joint(
      [0.27, 0.68, 0.07],
      nod(0.055, 0.9),
      dyed(place(egg(0.17, 0.155, 0.155), { y: 0.05 }), fur),
      dyed(place(egg(0.09, 0.075, 0.095), { y: 0.015, z: 0.14 }), fur),
      [1, -1].map((s) => flap(0.1, 0.09, fur, d('#f0d3d0', 'velvet'), { x: s * 0.12, y: 0.14, rz: -s * 0.6 }, {}, 0.05)).flat(),
      eye(-0.065, 0.085, 0.142, 0.023), eye(0.065, 0.085, 0.142, 0.023),
      c(place(egg(0.035, 0.026, 0.02), { y: 0.045, z: 0.228 }), '#2a1a20', 'velvet'),
      smile(0, -0.012, 0.225, 0.034, 0.016, 0.008),
      blush(0.1, 0.03, 0.13, 0.022),
    ),
  ]);
};
