/**
 * The materials of this world, made of numbers: every fabric is a small tile of heights that somebody "wove" here.
 * One texture array holds them all. In a layer: red and green the slope, blue the height, alpha the second thread.
 */
import * as THREE from 'three';
import { Rng } from '../game/rng';

const N = 256;
type Field = Float32Array;
const at = (x: number, y: number): number => ((y & (N - 1)) * N) + (x & (N - 1));
const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

interface Cloth {
  /** heights 0 … 1 */
  h: Field;
  /** second thread 0 … 1 */
  two?: Field;
  /** how steep the slopes are */
  steep: number;
}

const field = (v = 0): Field => new Float32Array(N * N).fill(v);
const each = (f: (u: number, v: number, i: number) => number): Field => {
  const out = field();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[y * N + x] = f((x + 0.5) / N, (y + 0.5) / N, y * N + x);
  return out;
};

/** Soft lumps that repeat with the tile. */
function clouds(rng: Rng, cells: number): Field {
  const g = Float32Array.from({ length: cells * cells }, () => rng.next());
  const p = (x: number, y: number): number => g[((y + cells) % cells) * cells + ((x + cells) % cells)]!;
  return each((u, v) => {
    const x = u * cells;
    const y = v * cells;
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const fx = smooth(0, 1, x - ix);
    const fy = smooth(0, 1, y - iy);
    return (p(ix, iy) * (1 - fx) + p(ix + 1, iy) * fx) * (1 - fy) + (p(ix, iy + 1) * (1 - fx) + p(ix + 1, iy + 1) * fx) * fy;
  });
}

/** A fibre that lies over whatever is there. */
function fibre(f: Field, x: number, y: number, a: number, length: number, bend: number, width: number, level: number, lift: number): void {
  const r = Math.ceil(width);
  for (let s = 0; s < length; s += 0.8) {
    x += Math.cos(a) * 0.8;
    y += Math.sin(a) * 0.8;
    a += bend;
    const fade = Math.min(1, s / 6, (length - s) / 6);
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(ix + dx + 0.5 - x, iy + dy + 0.5 - y) / width;
        if (d >= 1) continue;
        const i = at(ix + dx, iy + dy);
        const top = level + lift * Math.sqrt(1 - d * d);
        f[i] = f[i]! + (top - f[i]!) * smooth(1, 0.55, d) * fade;
      }
  }
}

function fleece(f: Field, rng: Rng, n: number, o: { length: number; bend: number; width: number; low: number; high: number; lift: number; along?: number }): Field {
  for (let k = 0; k < n; k++) {
    const level = o.low + ((o.high - o.low) * k) / n;
    const a = o.along === undefined ? rng.next() * TAU : o.along + (rng.next() - 0.5) * 0.9;
    fibre(f, rng.next() * N, rng.next() * N, a, o.length * (0.5 + rng.next()), (rng.next() - 0.5) * o.bend, o.width * (0.7 + rng.next() * 0.6), level + (rng.next() - 0.5) * 0.12, o.lift);
  }
  return f;
}

/** Threads over and under each other; `over` says whether the upright one is on top. */
function woven(rng: Rng, n: number, over: (i: number, j: number) => boolean, slack = 0.16): Cloth {
  const wide = (): Float32Array => Float32Array.from({ length: n }, () => 1 - rng.next() * slack);
  const [warp, weft] = [wide(), wide()];
  const fluff = clouds(rng, 32);
  const h = field();
  const two = field();
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = ((x + 0.5) / N) * n;
      const v = ((y + 0.5) / N) * n;
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [(u - i) * 2 - 1, (v - j) * 2 - 1];
      const up = over(i, j);
      const round = (t: number, w: number): number => Math.sqrt(Math.max(0, 1 - (t / w) ** 2));
      const one = round(a, warp[i]!) * (up ? 0.72 + 0.28 * Math.cos((b * Math.PI) / 2) : 0.42);
      const other = round(b, weft[j]!) * (up ? 0.42 : 0.72 + 0.28 * Math.cos((a * Math.PI) / 2));
      const k = y * N + x;
      // the twist of the thread
      const twist = one > other ? Math.sin((v * 3 + a) * Math.PI * 2) : Math.sin((u * 3 + b) * Math.PI * 2);
      h[k] = clamp(Math.max(one, other) * (0.93 + 0.05 * twist) - 0.1 * fluff[k]!);
      two[k] = other > one ? 1 : 0;
    }
  return { h, two, steep: 5 };
}

function felt(rng: Rng): Cloth {
  const h = clouds(rng, 12);
  for (let i = 0; i < h.length; i++) h[i] = h[i]! * 0.3;
  fleece(h, rng, 3400, { length: 52, bend: 0.07, width: 1.15, low: 0.25, high: 0.7, lift: 0.13 });
  return { h, steep: 2.1 };
}

function velvet(rng: Rng): Cloth {
  const h = clouds(rng, 6);
  const fine = clouds(rng, 64);
  for (let i = 0; i < h.length; i++) h[i] = 0.55 + h[i]! * 0.2 + fine[i]! * 0.25;
  return { h, steep: 0.9 };
}

function cord(rng: Rng): Cloth {
  const cut = clouds(rng, 64);
  const n = 9;
  return {
    h: each((u, v, i) => {
      const a = Math.abs((((u * n) % 1) * 2) - 1);
      const ridge = a > 0.86 ? 0.05 : Math.sqrt(1 - (a / 0.9) ** 2);
      return clamp(ridge * (0.82 + 0.18 * cut[i]!) - 0.06 * (Math.sin(v * TAU * 40 + a * 2) + 1) * ridge);
    }),
    steep: 6,
  };
}

/** Stockinette: little hearts in columns. */
function knit(rng: Rng): Cloth {
  const cols = 8;
  const rows = 11;
  const fluff = clouds(rng, 40);
  const h = field();
  const strand = (px: number, py: number): number => {
    // one leg of a stitch: a plump leaf leaning outwards
    const s = Math.sin(0.5);
    const c = Math.cos(0.5);
    const a = (px * c + py * s) / 0.36;
    const b = (-px * s + py * c) / 0.98;
    const d = a * a + b * b;
    return d >= 1 ? -1 : Math.sqrt(1 - d) * (0.9 + 0.1 * Math.sin((b * 5 + a * 2) * 3));
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = ((x + 0.5) / N) * cols;
      const v = ((y + 0.5) / N) * rows;
      const side = (u % 1) * 2 - 1;
      const px = Math.abs(side) - 0.47;
      let top = 0;
      for (let k = -1; k <= 1; k++) {
        const e = strand(px, ((v % 1) - 0.5 + k) * 1.35);
        // the upper stitch grows out of the lower one
        if (e > 0) top = Math.max(top, e * 0.88 + 0.12 * clamp(0.5 - ((v % 1) - 0.5 + k)));
      }
      const i = y * N + x;
      h[i] = clamp(top - 0.12 * fluff[i]!);
    }
  return { h, steep: 7 };
}

/** Three over one: diagonals, the white weft peeps out between them. */
function denim(rng: Rng): Cloth {
  const c = woven(rng, 32, (i, j) => (((i + j) % 4) + 4) % 4 !== 0, 0.3);
  c.steep = 3.4;
  return c;
}

function flannel(rng: Rng): Cloth {
  const c = woven(rng, 24, (i, j) => (((i + j) % 4) + 4) % 4 < 2);
  for (let i = 0; i < c.h.length; i++) c.h[i] = 0.25 + c.h[i]! * 0.5;
  fleece(c.h, rng, 1100, { length: 40, bend: 0.08, width: 1.05, low: 0.5, high: 0.7, lift: 0.1 });
  return { h: c.h, steep: 2 };
}

/** Silk threads side by side, along v. */
function satin(rng: Rng): Cloth {
  const n = 14;
  const wave = clouds(rng, 5);
  const wide = Float32Array.from({ length: n }, () => 0.86 + rng.next() * 0.14);
  return {
    h: each((u, v, i) => {
      const x = u * n + (wave[i]! - 0.5) * 0.5 + n;
      const k = Math.floor(x) % n;
      const a = (x % 1) * 2 - 1;
      return clamp(Math.sqrt(Math.max(0, 1 - a * a)) * wide[k]! * (0.94 + 0.06 * Math.sin(v * TAU * 26 + a * 2.4)));
    }),
    steep: 4.2,
  };
}

/** Curls, for a lamb. */
function curls(rng: Rng): Cloth {
  const h = field(0.05);
  for (let k = 0; k < 1150; k++) {
    const r = 3.4 + rng.next() * 6;
    fibre(h, rng.next() * N, rng.next() * N, rng.next() * TAU, r * TAU * (0.45 + rng.next() * 0.5), (rng.next() < 0.5 ? -1 : 1) * (0.8 / r), 2.3, 0.08 + 0.55 * (k / 1150), 0.32);
  }
  return { h, steep: 5 };
}

/** Long hair, along v. */
function fur(rng: Rng): Cloth {
  const h = clouds(rng, 10);
  for (let i = 0; i < h.length; i++) h[i] = h[i]! * 0.2;
  fleece(h, rng, 1500, { length: 74, bend: 0.03, width: 1.8, low: 0.1, high: 0.72, lift: 0.24, along: Math.PI / 2 });
  return { h, steep: 3.4 };
}

/** Round scales in rows. */
function sequins(rng: Rng): Cloth {
  const n = 8;
  const tilt = Array.from({ length: n * n }, () => [rng.next() - 0.5, rng.next() - 0.5] as const);
  return {
    h: each((u, v) => {
      for (let k = 0; k < 3; k++) {
        const row = Math.floor(v * n * 1) - k + 1;
        const shift = ((row % 2) + 2) % 2 ? 0.5 : 0;
        const col = Math.round(u * n - shift);
        const dx = u * n - shift - col;
        const dy = v * n - row;
        const d = Math.hypot(dx, dy) / 0.62;
        if (d >= 1) continue;
        const [tx, ty] = tilt[(((row % n) + n) % n) * n + (((col % n) + n) % n)]!;
        return clamp(0.5 + k * -0.02 + dy * 0.42 + dx * tx * 0.9 + dy * ty * 0.4 - (d > 0.88 ? 0.2 : 0) - (Math.hypot(dx, dy) < 0.07 ? 0.3 : 0));
      }
      return 0;
    }),
    steep: 3,
  };
}

function wood(rng: Rng): Cloth {
  const bend = clouds(rng, 3);
  const pore = clouds(rng, 64);
  return {
    h: each((u, v, i) => {
      const ring = Math.sin((u * 7 + bend[i]! * 1.6 + 0.12 * Math.sin(v * TAU)) * TAU);
      return clamp(0.62 + 0.22 * ring - (pore[i]! > 0.8 ? 0.2 : 0));
    }),
    steep: 1,
  };
}

/** Straw and wicker: thick strands over and under. */
const wicker = (rng: Rng): Cloth => ({ ...woven(rng, 8, (i, j) => (i + j) % 2 === 0, 0.1), steep: 8 });

const smoothOne = (): Cloth => ({ h: field(1), steep: 0 });

/** Order of the layers. */
const LAYERS = { smooth: smoothOne, felt, canvas: (r: Rng) => woven(r, 20, (i, j) => (i + j) % 2 === 0), flannel, cord, knit, denim, velvet, satin, curls, fur, sequins, wood, wicker } satisfies Record<string, (rng: Rng) => Cloth>;
export type WeaveId = keyof typeof LAYERS;
export const WEAVES = Object.keys(LAYERS) as WeaveId[];

function pack(c: Cloth, out: Uint8Array): void {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const dx = (c.h[at(x + 1, y)]! - c.h[at(x - 1, y)]!) * c.steep;
      const dy = (c.h[at(x, y + 1)]! - c.h[at(x, y - 1)]!) * c.steep;
      const l = Math.hypot(dx, dy, 1);
      out[i * 4] = (-dx / l) * 127 + 128;
      out[i * 4 + 1] = (-dy / l) * 127 + 128;
      out[i * 4 + 2] = clamp(c.h[i]!) * 255;
      out[i * 4 + 3] = (c.two?.[i] ?? 0) * 255;
    }
}

let made: THREE.DataArrayTexture | null = null;
/** All fabrics; woven once. */
export function weaves(): THREE.DataArrayTexture {
  if (made) return made;
  const data = new Uint8Array(N * N * 4 * WEAVES.length);
  WEAVES.forEach((id, k) => pack(LAYERS[id](new Rng(77 + k * 13)), data.subarray(k * N * N * 4, (k + 1) * N * N * 4)));
  made = arrayOf(data, N, WEAVES.length, THREE.RGBAFormat);
  return made;
}

function arrayOf(data: Uint8Array, size: number, layers: number, format: THREE.PixelFormat): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, size, size, layers);
  t.format = format;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  t.userData.shared = true;
  return t;
}

// ---------------------------------------------------------------- prints

const P = 128;
/** How much of the second colour, 0 … 1; u and v go once around the tile. */
const PRINTS = {
  dots: (u: number, v: number) => {
    const d = (x: number, y: number): number => Math.hypot(wrap(u - x), wrap(v - y));
    return edge(0.17, Math.min(d(0.25, 0.25), d(0.75, 0.75)));
  },
  /** kanafas */
  gingham: (u: number, v: number) => ((u < 0.5 ? 1 : 0) + (v < 0.5 ? 1 : 0)) / 2,
  stripes: (u: number) => band(u, 0.5, 0.25),
  tartan: (u: number, v: number) => {
    const s = (t: number): number => (band(t, 0.3, 0.16) ? 0.5 : band(t, 0.72, 0.03) ? 1 : band(t, 0.84, 0.02) ? 0.8 : 0);
    return clamp((s(u) + s(v)) / 2 + (s(u) === 1 || s(v) === 1 ? 0.25 : 0));
  },
  /** modrotisk: little flowers and dots between them */
  blossoms: (u: number, v: number) => {
    const flower = (x: number, y: number): number => {
      const dx = wrap(u - x);
      const dy = wrap(v - y);
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const petal = 0.105 + 0.045 * Math.cos(a * 5);
      return r < 0.032 ? 0 : edge(petal, r);
    };
    const dot = (x: number, y: number): number => edge(0.024, Math.hypot(wrap(u - x), wrap(v - y)));
    return Math.max(flower(0.25, 0.25), flower(0.75, 0.75), dot(0.75, 0.25), dot(0.25, 0.75), dot(0.5, 0.5), dot(0, 0), dot(0.5, 0), dot(0, 0.5));
  },
  /** a jumper from the north */
  nordic: (u: number, v: number) => {
    const n = 16;
    const x = Math.floor(u * n);
    const y = Math.floor(v * n);
    const rows = ['1000000010000000', '0100000101000001', '0010001000100010', '0001010000010100', '0000100000001000', '0001010000010100', '0010001000100010', '0100000101000001', '1000000010000000', '0000000000000000', '1010101010101010', '0101010101010101', '0000000000000000', '1111111111111111', '0000000000000000', '0000000000000000'];
    return Number(rows[y]![x]);
  },
  stars: (u: number, v: number) => {
    const star = (x: number, y: number, r: number, turn: number): number => {
      const dx = wrap(u - x);
      const dy = wrap(v - y);
      const a = Math.atan2(dy, dx) + turn;
      const s = TAU / 5;
      const k = Math.abs((((a % s) + s) % s) - s / 2) / (s / 2);
      return edge(r * (0.45 + 0.55 * k * k), Math.hypot(dx, dy));
    };
    return Math.max(star(0.25, 0.3, 0.17, 0.3), star(0.72, 0.74, 0.12, 1), star(0.78, 0.2, 0.06, 2), star(0.2, 0.78, 0.07, 1.4));
  },
  waves: (u: number, v: number) => {
    const y = (v * 4 + 0.32 * Math.sin(u * TAU * 2)) % 1;
    return band((y + 1) % 1, 0.5, 0.13);
  },
  hearts: (u: number, v: number) => {
    const heart = (x: number, y: number): number => {
      const dx = wrap(u - x) / 0.17;
      const dy = wrap(v - y) / 0.17;
      return edge(0, (dx * dx + (dy + 0.1 - 0.62 * Math.sqrt(Math.abs(dx))) ** 2 - 0.9) * 0.1);
    };
    return Math.max(heart(0.25, 0.25), heart(0.75, 0.75));
  },
  /** upside down it is rain */
  drops: (u: number, v: number) => Math.max(...[[0.2, 0.2], [0.7, 0.45], [0.35, 0.72], [0.85, 0.9]].map(([x, y]) => edge(0.05, Math.hypot(wrap(u - x!), wrap(v - y!) * 0.45)))),
} satisfies Record<string, (u: number, v: number) => number>;
export type PrintId = keyof typeof PRINTS;
export const PRINT_IDS = Object.keys(PRINTS) as PrintId[];

const wrap = (d: number): number => d - Math.round(d);
const edge = (r: number, d: number): number => clamp((r - d) * P * 0.8 + 0.5);
const band = (t: number, middle: number, half: number): number => edge(half, Math.abs(wrap(t - middle)));

let printed: THREE.DataArrayTexture | null = null;
export function prints(): THREE.DataArrayTexture {
  if (printed) return printed;
  const data = new Uint8Array(P * P * PRINT_IDS.length);
  PRINT_IDS.forEach((id, k) => {
    const f: (u: number, v: number) => number = PRINTS[id];
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) data[k * P * P + y * P + x] = clamp(f((x + 0.5) / P, (y + 0.5) / P)) * 255;
  });
  printed = arrayOf(data, P, PRINT_IDS.length, THREE.RedFormat);
  return printed;
}
