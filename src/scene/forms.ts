/** Shapes that the kit does not have: things that bend and bulge, moulded buttons, stitches and thread. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ball, place, type Place } from '../kit/game/three/paint';

export type G = THREE.BufferGeometry;
export type P3 = readonly [number, number, number];

const A = new THREE.Vector3();
const B = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const Q = new THREE.Quaternion();

/** Soft normals over points that share a place, whatever the triangles say. */
export function soften<T extends G>(g: T): T {
  g.computeVertexNormals();
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const map = new Map<string, [number, number, number]>();
  const key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i);
    const s = map.get(k) ?? [0, 0, 0];
    s[0] += n.getX(i);
    s[1] += n.getY(i);
    s[2] += n.getZ(i);
    map.set(k, s);
  }
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = map.get(key(i))!;
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(i, x / l, y / l, z / l);
  }
  return g;
}

/** Push every point of a solid somewhere else; `fn` changes the vector in place. */
export function mould<T extends G>(g: T, fn: (v: THREE.Vector3) => void, smooth = true): T {
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    A.fromBufferAttribute(p, i);
    fn(A);
    p.setXYZ(i, A.x, A.y, A.z);
  }
  p.needsUpdate = true;
  return smooth ? soften(g) : (g.computeVertexNormals(), g);
}

/** Straight stick between two points. */
export function rod(a: P3, b: P3, r: number, r2 = r, n = 8): G {
  A.set(...a);
  B.set(...b);
  const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r2, r, len, n, 1);
  Q.setFromUnitVectors(UP, B.clone().sub(A).normalize());
  g.applyQuaternion(Q);
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** Round-ended capsule standing on y, centred. */
export const pill = (r: number, h: number, n = 12): G => new THREE.CapsuleGeometry(r, Math.max(0.001, h - 2 * r), 5, n);

/** A worm through the points: radius goes through `radii`, evenly spread along the way. Ends are round. */
export function worm(points: readonly P3[], radii: readonly number[], rings = 20, sides = 10, closed = false): G {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  const frames = curve.computeFrenetFrames(rings, closed);
  const pos: number[] = [];
  const idx: number[] = [];
  const at = (t: number): number => {
    const x = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(x));
    if (radii.length === 1) return radii[0]!;
    const f = x - i;
    return radii[i]! * (1 - f) + radii[i + 1]! * f;
  };
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const c = curve.getPointAt(t);
    const r = at(t);
    const n = frames.normals[i]!;
    const b = frames.binormals[i]!;
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      pos.push(c.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * r, c.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * r, c.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * r);
    }
  }
  for (let i = 0; i < rings; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k;
      const b = i * sides + ((k + 1) % sides);
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (closed) return g;
  const ends = [0, 1].map((t) => {
    const r = at(t);
    const c = curve.getPointAt(t);
    const e = ball(Math.max(0.0005, r * 0.995), 1);
    e.translate(c.x, c.y, c.z);
    return e;
  });
  return bare([g, ...ends]);
}

/** Is a point inside a closed outline? */
export function inside(pts: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** Solids welded into one that is cut from a single piece of cloth. */
export function bare(list: readonly G[]): G {
  const flat = list.map((g) => {
    const f = g.index ? g.toNonIndexed() : g;
    for (const key of Object.keys(f.attributes)) if (key !== 'position' && key !== 'normal') f.deleteAttribute(key);
    if (f !== g) g.dispose();
    return f;
  });
  const out = mergeGeometries(flat, false)!;
  for (const g of flat) g.dispose();
  return out;
}

/** Same thing mirrored to the other side as well. */
export const pair = (make: (side: 1 | -1) => G): G[] => [make(1), make(-1)];

/** Many copies of a small solid. */
export const scatter = (make: (i: number) => G, places: readonly Place[]): G => bare(places.map((p, i) => place(make(i), p)));

// ---------------------------------------------------------------- outlines

export type P2 = readonly [number, number];
/** Closed, counter-clockwise. */
export type Outline = readonly P2[];
const TAU = Math.PI * 2;

/** Corners made round, every one with n points of its own. */
export function rounded(corners: Outline, radius: number | readonly number[], n = 5): Outline {
  const out: P2[] = [];
  corners.forEach((c, i) => {
    const a = corners[(i + corners.length - 1) % corners.length]!;
    const b = corners[(i + 1) % corners.length]!;
    const r = typeof radius === 'number' ? radius : radius[i % radius.length]!;
    const u = unit(a[0] - c[0], a[1] - c[1]);
    const v = unit(b[0] - c[0], b[1] - c[1]);
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const reach = Math.min(r / Math.tan(half), Math.hypot(a[0] - c[0], a[1] - c[1]) * 0.49, Math.hypot(b[0] - c[0], b[1] - c[1]) * 0.49);
    const [p, q] = [[c[0] + u[0] * reach, c[1] + u[1] * reach], [c[0] + v[0] * reach, c[1] + v[1] * reach]] as const;
    for (let k = 0; k < n; k++) {
      const t = n === 1 ? 0.5 : k / (n - 1);
      const [s0, s1, s2] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      out.push([p[0]! * s0 + c[0] * s1 + q[0]! * s2, p[1]! * s0 + c[1] * s1 + q[1]! * s2]);
    }
  });
  return out;
}
const unit = (x: number, y: number): P2 => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
export const circle = (r: number, n = 40): Outline => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r] as const);
export const starry = (points: number, out: number, within: number, round = 0.08, n = 5, turn = Math.PI / 2): Outline =>
  rounded(Array.from({ length: points * 2 }, (_, i) => { const a = turn + (i / (points * 2)) * TAU; const r = i % 2 ? within : out; return [Math.cos(a) * r, Math.sin(a) * r] as const; }), [round, round * 1.6], n);
export const oblong = (w: number, h: number, r: number, n = 6): Outline => rounded([[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]], r, n);
export function heart(size: number, n = 44): Outline {
  let pts = Array.from({ length: n }, (_, i): P2 => {
    const t = Math.PI - (i / n) * TAU;
    return [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.2];
  });
  // the tip and the notch are soft
  for (let k = 0; k < 2; k++) pts = pts.map((p, i) => { const a = pts[(i + n - 1) % n]!; const b = pts[(i + 1) % n]!; return [p[0] * 0.5 + (a[0] + b[0]) / 4, p[1] * 0.5 + (a[1] + b[1]) / 4] as const; });
  return pts.map(([x, y]) => [(x / 16) * size, (y / 16) * size] as const);
}
/** An outline that somebody bit out: wobbles by `rough`. */
export function torn(outline: Outline, rough: number, seed: number): Outline {
  const n = outline.length;
  return outline.map(([x, y], i) => {
    const k = 1 + rough * (Math.sin(i * 2.4 + seed) * 0.6 + Math.sin((i / n) * TAU * 5 + seed * 3) * 0.7 + Math.sin(i * 1.13 + seed * 7) * 0.5);
    return [x * k, y * k] as const;
  });
}

/**
 * Something moulded from an outline: rings from the back to the front. The first ones are pulled in from the edge
 * by a distance, the later ones (`true`) shrink towards the middle by a share.
 */
export function moulded(outline: Outline, rings: readonly (readonly [by: number, z: number, share?: boolean])[], closed: 'front' | 'both' = 'front', hard = false): G {
  const n = outline.length;
  const pos: number[] = [];
  let last = outline;
  for (const [by, z, share] of rings) {
    const line = share ? last.map(([x, y]) => [x * by, y * by] as const) : outline.map(([x, y]) => { const k = Math.max(0.02, 1 - by / Math.hypot(x, y)); return [x * k, y * k] as const; });
    if (!share) last = line;
    for (const [x, y] of line) pos.push(x, y, z);
  }
  const idx: number[] = [];
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      idx.push(a, b, a + n, b, b + n, a + n);
    }
  const cap = (ring: number, up: boolean): void => {
    const c = pos.length / 3;
    pos.push(0, 0, rings[ring]![1]);
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring * n + i, ring * n + ((i + 1) % n)];
      idx.push(...(up ? [a, b, c] : [b, a, c]));
    }
  };
  cap(rings.length - 1, true);
  if (closed === 'both') cap(0, false);
  let g: G = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (hard) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/** A flat piece of cloth with a turned-in edge, puffed up a little: patches, leaves, wings. Its back is at z = 0. */
export const patch = (outline: Outline, thick = 0.06, puff = 0.02): G => moulded(outline, [[0, 0], [0, thick * 0.55], [thick * 0.28, thick * 0.92], [thick * 0.6, thick], [0.6, thick + puff * 0.7, true], [0.3, thick + puff, true]]);

/** Flat cut-out facing +z. */
export function flat(outline: Outline, holes: readonly Outline[] = []): G {
  const line = (pts: Outline, s: THREE.Path): void => pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const s = new THREE.Shape();
  line(outline, s);
  for (const h of holes) {
    const p = new THREE.Path();
    line(h, p);
    s.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(s, 10);
  g.deleteAttribute('uv');
  return g;
}

// ---------------------------------------------------------------- needlework

/** Stitches along a line: short pieces of thread lying on the cloth. `z` puts them on a surface that is not flat. */
export function stitches(line: readonly P3[], o: { long?: number; gap?: number; r?: number; closed?: boolean; lift?: number; cross?: boolean } = {}): G {
  const { long = 0.1, gap = 0.07, r = 0.016, lift = 0.4 } = o;
  const pts = o.closed ? [...line, line[0]!] : line;
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1], p[2] - pts[i]![2]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const n = Math.max(1, Math.round(total / (long + gap)));
  const step = total / n;
  const at = (d: number): P3 => {
    let i = 0;
    while (i < lengths.length - 1 && d > lengths[i]!) d -= lengths[i++]!;
    const k = Math.min(1, d / (lengths[i]! || 1));
    const [p, q] = [pts[i]!, pts[i + 1]!];
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  };
  const out: G[] = [];
  for (let k = 0; k < n; k++) {
    const share = long / (long + gap);
    const [p, q] = [at((k + 0.5 - share / 2) * step), at((k + 0.5 + share / 2) * step)];
    out.push(thread(p, q, r, lift));
    if (o.cross) {
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2] as const;
      const d = [(q[0] - p[0]) / 2, (q[1] - p[1]) / 2] as const;
      out.push(thread([m[0] - d[1], m[1] + d[0], m[2]], [m[0] + d[1], m[1] - d[0], m[2]], r, lift));
    }
  }
  return bare(out);
}

/** One stitch: a thread that comes out of the cloth, lies over it and goes in again. */
export function thread(a: P3, b: P3, r = 0.016, lift = 0.4, sides = 5): G {
  const top = Math.max(a[2], b[2]) + r * lift;
  const mid = (k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, top];
  const pts = [[a[0], a[1], a[2] - r * 0.9], mid(0.18), mid(0.5), mid(0.82), [b[0], b[1], b[2] - r * 0.9]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, r, sides, false);
}

/** Yarn wound on a ball, `side` threads next to each other. Winding number i of n goes its own way. */
export function wound(radius: number, r: number, i: number, n: number, side = 4, sides = 5, around = 26): G {
  // evenly spread axes, so no side stays bare
  const z = 1 - (i + 0.5) / n;
  const a = i * 2.39996;
  const s = Math.sqrt(1 - z * z);
  Q.setFromUnitVectors(A.set(0, 0, 1), B.set(Math.cos(a) * s, Math.sin(a) * s, z));
  const lift = 1 + ((i * 5) % n) * (r / radius) * 0.09;
  return bare(
    Array.from({ length: side }, (_, k) => {
      const off = (k - (side - 1) / 2) * r * 1.85;
      const g = new THREE.TorusGeometry(Math.sqrt(radius * radius - off * off) * lift, r, sides, around);
      g.translate(0, 0, off);
      return g.applyQuaternion(Q);
    }),
  );
}
