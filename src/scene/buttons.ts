/** Everything that lies on the cloth and can be moved: six buttons and what grows out of them. */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { ball, disc, place, ring, tube } from '../kit/game/three/paint';
import { cut, sew, type G, type Stuff } from './fabric';
import { bare, circle, heart, moulded, oblong, rod, rounded, starry, thread, worm, wound, type Outline, type P3 } from './forms';
import { Rng } from '../game/rng';

export const COLOR = ['#e2302c', '#3d9bea', '#ffc328', '#22a653', '#9445dc', '#ee7a1a'] as const;
/** lighter and darker relatives, for thread, paper and the sheets */
export const LIGHT = ['#ff8a7e', '#a7ccff', '#ffe08a', '#86dda0', '#cda4f5', '#ffbd84'] as const;
export const DARK = ['#8f1420', '#1d4b95', '#a36a00', '#0c5c33', '#51228a', '#8d4206'] as const;
const STUFF: readonly Stuff[] = ['enamel', 'pearl', 'brass', 'glass', 'crystal', 'varnish'];
const THREAD = ['#fff0d2', '#fff7ea', '#8b3a16', '#eafbd8', '#ffe39a', '#2f5fa8'] as const;

export const OUTLINE: readonly Outline[] = [
  heart(0.45),
  circle(0.41),
  starry(5, 0.49, 0.29, 0.085, 5),
  rounded([[0.47, -0.36], [0, 0.46], [-0.47, -0.36]], 0.13, 9),
  rounded([[0.4, 0], [0, 0.48], [-0.4, 0], [0, -0.48]], 0.05, 3),
  oblong(0.76, 0.76, 0.13, 7),
];

/** Rounded edge, raised rim, a dish in the middle. */
const DISH = [[0.05, 0], [0.008, 0.035], [0, 0.085], [0.018, 0.145], [0.05, 0.175], [0.09, 0.18], [0.125, 0.16], [0.15, 0.135], [0.7, 0.128, true], [0.36, 0.126, true]] as const;

function holes(at: readonly (readonly [number, number])[], z: number, r = 0.043): G {
  return bare(at.map(([x, y]) => place(disc(r, 12), { x, y, z })));
}
const rims = (at: readonly (readonly [number, number])[], z: number, r = 0.05): G => bare(at.map(([x, y]) => place(ring(r, 0.012, 12, 5), { x, y, z })));

/** A brilliant: a flat table and facets around it, every one catches the light in its own way. */
function brilliant(): G {
  const [w, h] = [0.4, 0.48];
  // the girdle has twelve points, the ring above it is turned by half a step
  const at = (k: number, n: number, size: number, z: number): P3 => {
    const a = (k / n) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = size / (Math.abs(c) / w + Math.abs(s) / h) ** 0.94 / 1.02;
    return [c * r, s * r, z];
  };
  const tri: P3[] = [];
  const push = (...p: P3[]): void => void tri.push(...p);
  const n = 12;
  for (let k = 0; k < n; k++) {
    const [a, b] = [at(k, n, 1, 0.07), at(k + 1, n, 1, 0.07)];
    const [a0, b0] = [at(k, n, 0.93, 0), at(k + 1, n, 0.93, 0)];
    const [m, m2] = [at(k + 0.5, n, 0.74, 0.17), at(k + 1.5, n, 0.74, 0.17)];
    const t = [at(k, n, 0.5, 0.22), at(k + 1, n, 0.5, 0.22)] as const;
    push(a0, b0, b, a0, b, a);
    push(a, b, m, b, m2, m);
    push(m, t[1], t[0], m, m2, t[1]);
    push(t[0], t[1], [0, 0, 0.222]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(tri.flat(), 3));
  g.computeVertexNormals();
  return g;
}
/** light and dark facets */
const sparkle = (x: number, y: number, z: number): number => (z > 0.219 ? 1.02 + 0.3 * Math.sin(Math.atan2(y, x) * 6 + 0.6) : 0.95);

export function button(color: number): G {
  const c = COLOR[color]!;
  const stuff = STUFF[color]!;
  const yarn = THREAD[color]!;
  const deep = DARK[color]!;
  const parts: G[] = [];
  const two = [[-0.085, 0], [0.085, 0]] as const;
  const four = [[-0.075, 0.075], [0.075, 0.075], [0.075, -0.075], [-0.075, -0.075]] as const;
  const across = (a: readonly [number, number], b: readonly [number, number], z: number, r = 0.022): G => thread([a[0], a[1], z], [b[0], b[1], z], r, 1.6, 6);
  switch (color) {
    case 0:
      parts.push(cut(moulded(OUTLINE[0]!, DISH), c, stuff), cut(holes(two, 0.13), deep, 'matt'), cut(rims(two, 0.129), c, stuff));
      parts.push(cut(bare([across([-0.085, 0.012], [0.085, 0.012], 0.13), across([-0.085, -0.016], [0.085, -0.016], 0.13)]), yarn, 'satin'));
      break;
    case 1:
      parts.push(cut(moulded(OUTLINE[1]!, DISH), c, stuff), cut(holes(four, 0.13, 0.038), deep, 'matt'), cut(rims(four, 0.129, 0.045), c, stuff));
      parts.push(cut(bare([across(four[0], four[2], 0.13), across(four[1], four[3], 0.14)]), yarn, 'satin'));
      break;
    case 2:
      parts.push(cut(moulded(OUTLINE[2]!, [[0.05, 0], [0.008, 0.035], [0, 0.08], [0.02, 0.13], [0.05, 0.155], [0.72, 0.178, true], [0.4, 0.2, true]]), c, stuff));
      parts.push(cut(place(ring(0.165, 0.016, 28, 6), { z: 0.186 }), '#ffd766', stuff));
      parts.push(cut(holes(two, 0.204, 0.036), '#7a4a00', 'matt'), cut(bare([across([-0.085, 0.012], [0.085, 0.012], 0.204), across([-0.085, -0.016], [0.085, -0.016], 0.204)]), yarn, 'satin'));
      break;
    case 3: {
      const tri = OUTLINE[3]!;
      const three = [[0, 0.055], [0.066, -0.06], [-0.066, -0.06]] as const;
      parts.push(cut(moulded(tri, DISH), c, stuff), cut(holes(three, 0.13, 0.036), deep, 'matt'), cut(rims(three, 0.129, 0.043), c, stuff));
      parts.push(cut(bare([across(three[0], three[1], 0.13, 0.019), across(three[1], three[2], 0.13, 0.019), across(three[2], three[0], 0.13, 0.019)]), yarn, 'satin'));
      break;
    }
    case 4:
      parts.push(cut(brilliant(), c, stuff, { shade: sparkle }));
      break;
    default:
      parts.push(cut(moulded(OUTLINE[5]!, DISH), c, stuff), cut(holes(four, 0.13, 0.04), '#5a2503', 'matt'));
      parts.push(cut(bare([across(four[0], four[1], 0.13), across(four[3], four[2], 0.13)]), yarn, 'satin'));
  }
  return sew(parts);
}

/** A big darning needle that lies on the button, the thread hangs from its eye. Points to +x. */
export function needle(): G {
  const steel = '#e6edf5';
  return sew([
    cut(place(tube(0.043, 0.04, 0.62, 10), { rz: -Math.PI / 2, x: -0.05 }), steel, 'metal'),
    cut(place(tube(0.004, 0.043, 0.34, 10), { rz: -Math.PI / 2, x: 0.43 }), steel, 'metal'),
    cut(place(ring(0.056, 0.025, 16, 7), { x: -0.41, sx: 1.6 }), steel, 'metal'),
    cut(worm([[-0.41, 0, 0.03], [-0.36, 0.07, 0.03], [-0.24, 0.1, 0.0], [-0.1, 0.03, 0.03], [0.04, -0.09, 0.02], [0.2, -0.1, 0]], [0.018], 22, 6), '#fff3dc', 'satin'),
    cut(worm([[-0.41, 0, -0.02], [-0.47, -0.05, 0.0], [-0.42, -0.13, 0], [-0.3, -0.12, -0.02]], [0.018], 12, 6), '#fff3dc', 'satin'),
  ]);
}

/** Fluff: tufts on all sides, white, takes the colour of the button. */
export function pompom(): G {
  const rng = new Rng(5);
  const tufts: G[] = [];
  const n = 620;
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * (i + 0.5)) / n;
    if (z < -0.35) continue;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - z * z);
    const d = [Math.cos(a) * s + (rng.next() - 0.5) * 0.12, Math.sin(a) * s + (rng.next() - 0.5) * 0.12, z + (rng.next() - 0.5) * 0.12];
    const r = 0.4 + rng.next() * 0.05;
    tufts.push(rod([d[0]! * 0.27, d[1]! * 0.27, d[2]! * 0.27], [d[0]! * r, d[1]! * r, d[2]! * r], 0.018, 0.021, 5));
  }
  // dark at the roots
  const shade = (x: number, y: number, z: number): number => 0.35 + 0.75 * Math.min(1, Math.max(0, (Math.hypot(x, y, z) - 0.28) / 0.13));
  return sew([cut(ball(0.3, 2), '#6a6a6a', 'felt'), cut(bare(tufts), '#ffffff', 'matt', { shade })].map((g) => place(g, { z: 0.2, sz: 0.86 })));
}

/** Yarn of all colours. */
export function rainbow(): G {
  return sew([
    cut(ball(0.35, 2), '#8c3f70', 'felt'),
    ...Array.from({ length: 18 }, (_, i) => cut(wound(0.365, 0.026, i, 18, 4, 4, 20), COLOR[(i * 5) % 6]!, 'satin', { fine: 0.6 })),
    cut(worm([[0.2, -0.3, 0.05], [0.36, -0.36, -0.1], [0.44, -0.44, -0.18], [0.34, -0.5, -0.2]], [0.028], 14, 6), COLOR[0], 'satin'),
  ]);
}

/** A bow of cloth, white, takes the colour of the button. The loops flap like wings: |x| is loose. */
export function bow(): G {
  const loose = (x: number): number => Math.min(1, Math.abs(x) / 0.46);
  const wing = (s: 1 | -1): G => {
    const o = rounded([[0.05, -0.07], [0.44, -0.33], [0.5, -0.05], [0.5, 0.07], [0.44, 0.35], [0.05, 0.07]].map(([x, y]) => [x!, y!] as const), 0.09, 4);
    const g = moulded(o, [[0, 0.03], [0, 0.07], [0.03, 0.12], [0.7, 0.17, true], [0.4, 0.12, true]], 'both');
    return place(g, { sx: s });
  };
  const tail = (s: 1 | -1): G => {
    const o = rounded([[0, 0.02], [0.02, -0.12], [0.18, -0.46], [0.27, -0.36], [0.38, -0.36], [0.15, 0.02]].map(([x, y]) => [x!, y!] as const), 0.02, 2);
    return place(moulded(o, [[0, 0.01], [0, 0.03], [0.012, 0.045]], 'both'), { sx: s });
  };
  const o = { print: 'dots', ink: '#fff6e6', repeat: 0.24, fine: 0.6, loose } as const;
  return sew([
    cut(tail(1), '#d6d6d6', 'canvas', o),
    cut(tail(-1), '#d6d6d6', 'canvas', o),
    cut(wing(1), '#e4e4e4', 'canvas', o),
    cut(wing(-1), '#e4e4e4', 'canvas', o),
    cut(place(ball(0.12, 2), { z: 0.1, sy: 1.2 }), '#c9c9c9', 'canvas', { loose: 0 }),
  ]);
}

/** A frame of light around the chosen button. */
export function halo(color: number): G {
  return sew([cut(moulded(OUTLINE[color]!.map(([x, y]) => [x * 1.17, y * 1.17] as const), [[0, 0], [0.03, 0.03], [0.09, 0.01]]), '#ffffff', 'matt', { glow: 1 })]);
}

