/** Eyes, ears, noses and paws: what all plush creatures here share. */
import { ball, disc, place, type Place } from '../kit/game/three/paint';
import { cut, type Cut, type G, type Stuff } from './fabric';
import { moulded, patch, thread, worm, type Outline, type P3 } from './forms';

export type Dye = readonly [color: string, stuff: Stuff, more?: Cut];
export const dyed = (g: G, d: Dye, o: Cut = {}): G => cut(g, d[0], d[1], { ...d[2], ...o });

/** An egg: sizes along the axes. */
export const egg = (x: number, y: number, z: number, detail = 3): G => place(ball(1, detail), { sx: x, sy: y, sz: z });

/** Shiny black eye with a light in it, looks to +z. */
export function eye(x: number, y: number, z: number, r: number, o: { white?: number; look?: readonly [number, number]; ry?: number; color?: string } = {}): G[] {
  const parts: G[] = [];
  const [lx, ly] = o.look ?? [0, 0];
  const at: Place = { x, y, z, ry: o.ry ?? 0 };
  if (o.white) {
    parts.push(cut(place(egg(r * o.white, r * o.white * 1.12, r * 0.62, 2), at), '#fffaf0', 'plastic'));
    const k = r * o.white * 0.42;
    parts.push(cut(place(place(egg(r, r * 1.05, r * 0.5, 2), { x: lx * k, y: ly * k, z: r * 0.36 }), at), o.color ?? '#1d1620', 'plastic'));
    parts.push(cut(place(place(egg(r * 0.3, r * 0.3, r * 0.14, 1), { x: lx * k - r * 0.32, y: ly * k + r * 0.4, z: r * 0.8 }), at), '#ffffff', 'matt', { glow: 0.6 }));
  } else {
    parts.push(cut(place(egg(r, r * 1.08, r * 0.7, 2), at), o.color ?? '#1d1620', 'plastic'));
    parts.push(cut(place(place(egg(r * 0.28, r * 0.28, r * 0.16, 1), { x: -r * 0.32, y: r * 0.4, z: r * 0.6 }), at), '#ffffff', 'matt', { glow: 0.6 }));
  }
  return parts;
}

/** Stitched smile: a thread that goes down and up. */
export const smile = (x: number, y: number, z: number, w: number, deep: number, r = 0.012, color = '#5a2a2a'): G =>
  cut(worm([[x - w, y + deep, z - w * 0.25], [x - w * 0.5, y + deep * 0.25, z], [x, y, z + w * 0.05], [x + w * 0.5, y + deep * 0.25, z], [x + w, y + deep, z - w * 0.25]], [r], 12, 5), color, 'satin', { fine: 0.5 });

/** The seam that every plush has down the middle of its belly. */
export function seamed(points: readonly P3[], color: string, r = 0.012): G[] {
  return points.slice(1).map((p, i) => {
    const a = points[i]!;
    const m = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2, (a[2] + p[2]) / 2] as const;
    const l = 0.035;
    return cut(thread([m[0] - l, m[1], m[2]], [m[0] + l, m[1], m[2]], r, 1.5), color, 'satin', { fine: 0.5 });
  });
}

/** Flat ear or petal standing up from its foot at 0, 0; the inner side in the second dye. */
export function flap(w: number, h: number, outer: Dye, inner: Dye | null, at: Place, o: Cut = {}, thick = 0.07): G[] {
  const shape = oval(w, h, 0.16);
  const g = [dyed(place(moulded(shape, [[w * 0.2, -thick / 2], [0, -thick * 0.2], [0, thick * 0.2], [w * 0.12, thick / 2], [0.5, thick * 0.55, true]], 'both'), at), outer, o)];
  if (inner) g.push(dyed(place(place(patch(shape.map(([x, y]) => [x * 0.62, y * 0.72 + h * 0.13] as const), 0.02, 0.01), { z: thick * 0.42 }), at), inner, o));
  return g;
}
/** Egg-shaped outline from 0, 0 upwards; `low` makes the foot narrower. */
export const oval = (w: number, h: number, low = 0, n = 22): Outline =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const y = Math.sin(a);
    return [Math.cos(a) * (w / 2) * (1 + low * y), (y * h) / 2 + h / 2] as const;
  });
/** Centred egg-shaped outline. */
export const blot = (w: number, h: number, low = 0, n = 22): Outline => oval(w, h, low, n).map(([x, y]) => [x, y - h / 2] as const);

/** Button for an eye or a belly. */
export const stud = (r: number, d: Dye, at: Place): G[] => [
  dyed(place(moulded(Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * Math.PI * 2) * r, Math.sin((i / 18) * Math.PI * 2) * r] as const), [[r * 0.1, 0], [0, r * 0.2], [r * 0.12, r * 0.38], [r * 0.3, r * 0.38], [0.7, r * 0.26, true]]), at), d),
  cut(place(place(disc(r * 0.12, 8), { x: -r * 0.2, z: r * 0.28 }), at), '#2a1a20', 'matt'),
  cut(place(place(disc(r * 0.12, 8), { x: r * 0.2, z: r * 0.28 }), at), '#2a1a20', 'matt'),
];

