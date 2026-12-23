/** What stands in the way on the cloth: balls of yarn, safety pins, little moths, zippers and the toys that want home. */
import { ball, place, ring } from '../kit/game/three/paint';
import { dyed, egg, eye, flap, seamed, smile, stud, type Dye } from './animal';
import { cut, sew, type G } from './fabric';
import { moulded, oblong, pair, patch, rounded, stitches, worm, wound, type Outline, type P3 } from './forms';

/** Balls of yarn, one, two and three layers thick. */
export const YARN = ['#e08a9b', '#5fa6a8', '#7a6bb8'] as const;
const YARN2 = ['#f6cdd3', '#c5e4e0', '#c9c0ec'] as const;
export function yarn(layers: 1 | 2 | 3): G {
  const r = [0.3, 0.36, 0.42][layers - 1]!;
  const [a, b] = [YARN[layers - 1]!, YARN2[layers - 1]!];
  const n = 13;
  return sew([
    cut(ball(r * 0.93, 2), a, 'felt', { shade: () => 0.5 }),
    ...Array.from({ length: n }, (_, i) => cut(wound(r * 0.95, 0.034, i, n, 5, 5, 22), i % 5 === 2 ? b : a, 'satin', { fine: 0.7, shade: () => 0.86 + 0.07 * ((i * 3) % 5) })),
    cut(worm([[r * 0.5, -r * 0.8, 0], [r * 1.0, -r * 1.02, -r * 0.55], [r * 1.12, -r * 1.12, -r * 0.8], [r * 0.6, -r * 1.2, -r * 0.8], [r * 0.2, -r * 1.12, -r * 0.8]], [0.034], 18, 6), a, 'satin', { fine: 0.7 }),
  ].map((g) => place(g, { z: r * 0.82 })));
}

/** Safety pin lying aslant over the button. */
export function pin(): G {
  const steel = '#f3d37a';
  const wire: P3[] = [[0.43, 0.1, 0.03], [0.1, 0.12, 0.07], [-0.3, 0.11, 0.03]];
  const back: P3[] = [[-0.3, -0.12, 0], [0, -0.13, 0.02], [0.43, -0.1, 0]];
  return sew([
    cut(worm(wire, [0.028, 0.03], 16, 7), '#eef2f6', 'metal'),
    cut(worm(back, [0.034], 14, 7), steel, 'brass'),
    // the spring
    ...[0, 1, 2].map((i) => cut(place(ring(0.118, 0.03, 22, 7), { x: -0.33 - (i % 2) * 0.01, z: (i - 1) * 0.045 + 0.02, y: 0 }), steel, 'brass')),
    // the cap
    cut(place(moulded(rounded([[-0.1, -0.17], [0.1, -0.15], [0.1, 0.17], [-0.1, 0.19]], 0.07, 4), [[0.03, -0.055], [0, -0.02], [0, 0.05], [0.03, 0.085], [0.6, 0.095, true]], 'both'), { x: 0.46 }), steel, 'brass'),
  ]);
}

// ---------------------------------------------------------------- moths

export interface MothDress {
  body: Dye;
  wing: Dye;
  /** inner, smaller wings */
  under: Dye;
  belly: string;
  eyes: string;
}
const SMALL: MothDress = {
  body: ['#a98a6b', 'curls', { fine: 0.55 }],
  wing: ['#c9a67c', 'velvet', { print: 'dots', ink: '#7d5a3d', repeat: 0.34 }],
  under: ['#e6cfa8', 'felt'],
  belly: '#e9d6b6',
  eyes: '#1d1620',
};

/** Wing of a moth: from its root at 0, 0 to the right. */
export const WING: Outline = rounded([[0, -0.1], [0.36, -0.34], [0.6, -0.12], [0.62, 0.3], [0.44, 0.44], [0.12, 0.3], [0, 0.12]], 0.13, 4);
export const UNDER: Outline = rounded([[0.08, -0.34], [0.3, -0.5], [0.46, -0.3], [0.3, -0.02], [0, 0.05]], 0.12, 4);

/** Little fat moth, sits on the cloth and looks at you. |x| of the wings is loose. */
export function moth(d: MothDress = SMALL): G {
  const loose = (x: number): number => Math.min(1, Math.max(0, Math.abs(x) - 0.06) / 0.42);
  return sew([
    ...pair((s) => dyed(place(patch(UNDER, 0.04, 0.02), { sx: s * 0.76, sy: 0.76, x: s * 0.04, y: -0.02, z: 0.03 }), d.under, { loose })),
    ...pair((s) => dyed(place(patch(WING, 0.05, 0.03), { sx: s * 0.78, sy: 0.78, x: s * 0.05, y: 0.02, z: 0.06 }), d.wing, { loose })),
    dyed(place(egg(0.17, 0.25, 0.17), { y: -0.12, z: 0.17 }), d.body),
    cut(place(egg(0.11, 0.17, 0.08), { y: -0.13, z: 0.28 }), d.belly, 'felt'),
    dyed(place(egg(0.21, 0.18, 0.18), { y: 0.14, z: 0.22 }), d.body),
    ...eye(0.085, 0.16, 0.37, 0.055, { white: 1.45, look: [-0.35, -0.25], color: d.eyes }),
    ...eye(-0.085, 0.16, 0.37, 0.055, { white: 1.45, look: [0.35, -0.25], color: d.eyes }),
    smile(0, 0.05, 0.4, 0.045, 0.02, 0.01),
    ...pair((s) => cut(worm([[s * 0.07, 0.28, 0.24], [s * 0.14, 0.4, 0.28], [s * 0.26, 0.46, 0.3]], [0.014, 0.02], 10, 5), '#7d5a3d', 'satin', { loose: 0 })),
    ...pair((s) => cut(place(egg(0.035, 0.035, 0.035, 1), { x: s * 0.27, y: 0.465, z: 0.3 }), '#7d5a3d', 'felt')),
    ...pair((s) => cut(place(egg(0.05, 0.035, 0.045, 1), { x: s * 0.13, y: -0.02, z: 0.33 }), d.belly, 'felt')),
  ]);
}

// ---------------------------------------------------------------- zippers

/** One cell of the closed zipper along x: tape, teeth of both sides in each other. */
export function teeth(tape: Dye): G {
  const parts: G[] = [];
  parts.push(...pair((s) => dyed(place(moulded(oblong(1.002, 0.31, 0.02, 2), [[0, 0], [0, 0.035], [0.012, 0.05], [0.7, 0.052, true]]), { y: s * 0.156 }), tape)));
  parts.push(...pair((s) => cut(place(stitches([[-0.5, 0, 0], [0.5, 0, 0]], { long: 0.1, gap: 0.067, r: 0.014, lift: 0.6 }), { y: s * 0.27, z: 0.05 }), '#fdf0d2', 'satin')));
  const n = 7;
  for (let i = 0; i < n; i++)
    for (const s of [1, -1] as const) {
      const x = (i + (s > 0 ? 0.25 : 0.75)) / n - 0.5;
      parts.push(cut(place(tooth(), { x, y: s * 0.035, sy: s, z: 0.05 }), '#f0c766', 'brass'));
    }
  return sew(parts);
}
const tooth = (): G => moulded(rounded([[0.03, -0.045], [0.034, 0.08], [-0.034, 0.08], [-0.03, -0.045]], 0.018, 2), [[0.004, 0], [0, 0.04], [0.008, 0.06], [0.5, 0.066, true]]);

/** The slider with its tongue; goes to +x. */
export function slider(): G {
  const o = rounded([[-0.24, -0.12], [0.12, -0.22], [0.24, -0.15], [0.17, 0], [0.24, 0.15], [0.12, 0.22], [-0.24, 0.12]], 0.06, 4);
  return sew([
    cut(moulded(o, [[0.02, 0.05], [0, 0.08], [0, 0.16], [0.03, 0.2], [0.6, 0.215, true]]), '#ffd977', 'brass'),
    // the bridge that holds the tongue
    cut(worm([[0.11, 0, 0.2], [0.09, 0, 0.29], [-0.08, 0, 0.29], [-0.13, 0, 0.2]], [0.035], 14, 7), '#ffd977', 'brass'),
    cut(place(ring(0.075, 0.02, 16, 6), { x: -0.1, z: 0.26, sx: 1.2 }), '#ffd977', 'brass'),
    cut(place(moulded(rounded([[-0.24, -0.06], [0.18, -0.1], [0.18, 0.1], [-0.24, 0.06]], 0.055, 4), [[0.01, 0], [0, 0.02], [0.012, 0.045], [0.6, 0.05, true]], 'both'), { x: -0.33, z: 0.24, ry: -0.08 }), '#e5463c', 'enamel'),
  ]);
}

// ---------------------------------------------------------------- toys

/** Five friends who fell out of the pocket. All as big as a button, they look at you. */
export const TOYS = ['medved', 'kralik', 'slon', 'kacenka', 'kotatko'] as const;
export type ToyId = (typeof TOYS)[number];

export function toy(id: ToyId): G {
  const parts: G[] = [];
  const body = (d: Dye, belly: Dye): void => {
    parts.push(dyed(place(egg(0.25, 0.24, 0.19), { y: -0.2, z: 0.2 }), d), dyed(place(egg(0.16, 0.16, 0.1), { y: -0.21, z: 0.32 }), belly));
    parts.push(...seamed([[0, -0.1, 0.415], [0, -0.17, 0.422], [0, -0.24, 0.42], [0, -0.31, 0.4]], '#6b4a34', 0.009));
    parts.push(...pair((s) => dyed(place(egg(0.085, 0.13, 0.085, 2), { x: s * 0.26, y: -0.13, z: 0.24, rz: s * 0.7 }), d)));
    parts.push(...pair((s) => dyed(place(egg(0.1, 0.08, 0.12, 2), { x: s * 0.17, y: -0.4, z: 0.27 }), d)));
    parts.push(...pair((s) => dyed(place(egg(0.06, 0.05, 0.03, 2), { x: s * 0.17, y: -0.4, z: 0.375 }), belly)));
  };
  const face = (y: number, z: number, wide = 0.1, r = 0.034): void => void parts.push(...eye(-wide, y, z, r), ...eye(wide, y, z, r));
  switch (id) {
    case 'medved': {
      const [d, l]: Dye[] = [['#b77a45', 'curls', { fine: 0.6 }], ['#efd7ae', 'felt']];
      body(d!, l!);
      parts.push(dyed(place(egg(0.27, 0.24, 0.22), { y: 0.15, z: 0.24 }), d!));
      parts.push(...pair((s) => dyed(place(egg(0.095, 0.095, 0.06, 2), { x: s * 0.21, y: 0.33, z: 0.22 }), d!)), ...pair((s) => dyed(place(egg(0.055, 0.055, 0.03, 2), { x: s * 0.21, y: 0.33, z: 0.27 }), l!)));
      parts.push(dyed(place(egg(0.12, 0.09, 0.08, 2), { y: 0.08, z: 0.44 }), l!), cut(place(egg(0.042, 0.03, 0.025, 2), { y: 0.115, z: 0.515 }), '#3a2018', 'velvet'));
      face(0.2, 0.43);
      parts.push(smile(0, 0.05, 0.515, 0.04, 0.018, 0.009));
      break;
    }
    case 'kralik': {
      const [d, l]: Dye[] = [['#e9e2ee', 'velvet'], ['#f3b9c4', 'velvet']];
      body(d!, ['#ffffff', 'felt']);
      parts.push(dyed(place(egg(0.24, 0.21, 0.2), { y: 0.08, z: 0.24 }), d!));
      for (const s of [1, -1]) parts.push(...flap(0.15, 0.36, d!, l!, { x: s * 0.1, y: 0.2, z: 0.24, rz: -s * (s > 0 ? 0.35 : 0.12), rx: 0.1 }));
      face(0.13, 0.42, 0.095);
      parts.push(dyed(place(egg(0.09, 0.06, 0.05, 2), { y: 0.035, z: 0.44 }), ['#ffffff', 'felt']), cut(place(egg(0.03, 0.022, 0.02, 2), { y: 0.07, z: 0.485 }), '#e2738a', 'velvet'), smile(0, 0.02, 0.485, 0.035, 0.015, 0.009));
      break;
    }
    case 'slon': {
      const [d, l]: Dye[] = [['#8fb0c4', 'cord', { fine: 0.45 }], ['#f2c8b8', 'felt', { print: 'dots', ink: '#fff5e8', repeat: 0.14 }]];
      body(d!, ['#cfe0e8', 'felt']);
      parts.push(dyed(place(egg(0.23, 0.22, 0.21), { y: 0.13, z: 0.24 }), d!));
      for (const s of [1, -1]) parts.push(...flap(0.27, 0.32, d!, l!, { x: s * 0.17, y: 0.13, z: 0.2, rz: -s * 1.5, rx: 0 }));
      parts.push(dyed(worm([[0, 0.1, 0.42], [0, 0.0, 0.53], [0.02, -0.1, 0.55], [0.09, -0.14, 0.58], [0.14, -0.1, 0.6]], [0.085, 0.07, 0.055, 0.05], 16, 9), d!));
      face(0.18, 0.425, 0.11);
      break;
    }
    case 'kacenka': {
      const d: Dye = ['#f7cf45', 'felt'];
      parts.push(dyed(place(egg(0.31, 0.26, 0.24), { y: -0.16, z: 0.24 }), d), dyed(place(egg(0.22, 0.21, 0.21), { y: 0.16, z: 0.27 }), d));
      parts.push(...pair((s) => dyed(place(egg(0.07, 0.17, 0.12, 2), { x: s * 0.29, y: -0.13, z: 0.27, rz: s * 0.35 }), ['#f2bb2c', 'felt'])));
      parts.push(cut(place(moulded(rounded([[0.13, -0.02], [0.1, 0.05], [-0.1, 0.05], [-0.13, -0.02], [0, -0.075]], 0.04, 4), [[0.02, 0], [0, 0.05], [0.02, 0.1], [0.5, 0.115, true]]), { y: 0.1, z: 0.42 }), '#f0812c', 'felt'));
      parts.push(...pair((s) => cut(place(egg(0.09, 0.05, 0.1, 2), { x: s * 0.13, y: -0.4, z: 0.3 }), '#f0812c', 'felt')));
      parts.push(...[-1, 0, 1].map((k) => cut(worm([[k * 0.03, 0.34, 0.27], [k * 0.07, 0.42, 0.28]], [0.022, 0.012], 5, 5), '#f7cf45', 'felt')));
      face(0.2, 0.445, 0.1);
      break;
    }
    case 'kotatko': {
      const [d, l]: Dye[] = [['#6f6a78', 'velvet'], ['#fbf0e2', 'felt']];
      body(d!, l!);
      parts.push(dyed(place(egg(0.27, 0.22, 0.21), { y: 0.13, z: 0.24 }), d!));
      const ear = rounded([[-0.09, 0], [0.09, 0], [0.02, 0.17]], 0.03, 3);
      parts.push(...pair((s) => dyed(place(patch(ear, 0.05, 0.02), { x: s * 0.17, y: 0.28, z: 0.22, rz: -s * 0.35 }), d!)), ...pair((s) => cut(place(patch(ear.map(([x, y]) => [x * 0.55, y * 0.6 + 0.02] as const), 0.02, 0.01), { x: s * 0.17, y: 0.28, z: 0.27, rz: -s * 0.35 }), '#f2a7b2', 'felt')));
      parts.push(dyed(place(egg(0.1, 0.07, 0.06, 2), { y: 0.05, z: 0.43 }), l!), cut(place(egg(0.028, 0.02, 0.02, 2), { y: 0.085, z: 0.485 }), '#e2738a', 'velvet'), smile(0, 0.03, 0.487, 0.04, 0.02, 0.009));
      parts.push(...eye(-0.105, 0.155, 0.42, 0.04, { color: '#2c5c3a' }), ...eye(0.105, 0.155, 0.42, 0.04, { color: '#2c5c3a' }));
      parts.push(...stud(0.05, ['#e5463c', 'enamel'], { y: -0.03, z: 0.4 }));
    }
  }
  return sew(parts);
}
