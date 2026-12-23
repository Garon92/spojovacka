/**
 * The cloth of a game: a quilted patch with one cushion for every button, a hem around it, holes that moths made and
 * the patches that cover them. One cell is one unit, y goes up, the middle of the cloth is in 0, 0.
 */
import * as THREE from 'three';
import type { Board } from '../game/board';
import { Rng } from '../game/rng';
import { place } from '../kit/game/three/paint';
import { cloth, cut, sew, type Cut, type G, type Stuff } from './fabric';
import { bare, flat, moulded, oblong, stitches, thread, torn, worm, type P2, type P3 } from './forms';
import { ripple } from './ripple';

/** A piece of fabric: colour, kind and maybe a print. */
export type Swatch = readonly [color: string, stuff: Stuff, more?: Cut];
export interface QuiltLook {
  /** the two fabrics that take turns */
  cells: readonly [Swatch, Swatch];
  hem: Swatch;
  thread: string;
  /** what holes are covered with */
  patches: readonly Swatch[];
}

const PUFF = 0.17;
/** height of a cushion, u and v go from −1 to 1 */
export const cushion = (u: number, v: number): number => PUFF * Math.max(0, (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(v) ** 2.6)) ** 0.55;

/** Middle of a cell on the cloth. */
export const spot = (b: { w: number; h: number }, x: number, y: number): readonly [number, number] => [x - (b.w - 1) / 2, (b.h - 1) / 2 - y];

/** points gather at the seams, where the cloth turns */
const gather = (t: number): number => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.7);
/** deep in the seams it is dark; x and y inside one cell */
const seam = (x: number, y: number): number => 0.5 + 0.55 * (1 - Math.abs(x * 2) ** 7) * (1 - Math.abs(y * 2) ** 7);

function pillow(n = 10, height = cushion): G {
  const g = new THREE.PlaneGeometry(1, 1, n, n);
  const p = g.attributes.position!;
  const nor = g.attributes.normal!;
  const N = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [gather(p.getX(i) * 2), gather(p.getY(i) * 2)];
    p.setXYZ(i, u / 2, v / 2, height(u, v));
    const e = 0.02;
    const at = (a: number, b: number): number => height(Math.max(-0.999, Math.min(0.999, a)), Math.max(-0.999, Math.min(0.999, b)));
    N.set(-(at(u + e, v) - at(u - e, v)) / e, -(at(u, v + e) - at(u, v - e)) / e, 1).normalize();
    nor.setXYZ(i, N.x, N.y, N.z);
  }
  return g;
}

/** Edges of the cloth as closed lines, the cloth is on the left. */
export function edges(b: Board): P2[][] {
  const has = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.w && y < b.h && b.cells[y * b.w + x]!.cloth;
  // corner points of the grid, y down
  const next = new Map<string, [number, number][]>();
  const add = (ax: number, ay: number, bx: number, by: number): void => {
    const k = `${ax},${ay}`;
    next.set(k, [...(next.get(k) ?? []), [bx, by]]);
  };
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!has(x, y)) continue;
      if (!has(x, y - 1)) add(x + 1, y, x, y);
      if (!has(x - 1, y)) add(x, y, x, y + 1);
      if (!has(x, y + 1)) add(x, y + 1, x + 1, y + 1);
      if (!has(x + 1, y)) add(x + 1, y + 1, x + 1, y);
    }
  const loops: P2[][] = [];
  while (next.size) {
    const [first] = next.keys();
    let at = first!.split(',').map(Number) as [number, number];
    let dir: [number, number] = [0, 0];
    const loop: P2[] = [];
    for (;;) {
      const k = `${at[0]},${at[1]}`;
      const ways = next.get(k);
      if (!ways?.length) break;
      // where two pieces of cloth touch by a corner, turn so that they stay apart
      ways.sort((p, q) => turn(dir, p, at) - turn(dir, q, at));
      const to = ways.shift()!;
      if (!ways.length) next.delete(k);
      const d: [number, number] = [to[0] - at[0], to[1] - at[1]];
      if (d[0] !== dir[0] || d[1] !== dir[1]) loop.push([at[0] - b.w / 2, b.h / 2 - at[1]]);
      dir = d;
      at = to;
    }
    // the beginning may lie in the middle of a straight line
    if (loop.length > 2) {
      const [p, q, r] = [loop.at(-1)!, loop[0]!, loop[1]!];
      if ((p[0] === q[0] && q[0] === r[0]) || (p[1] === q[1] && q[1] === r[1])) loop.shift();
      loops.push(loop);
    }
  }
  return loops;
}
const turn = (dir: readonly [number, number], to: readonly [number, number], at: readonly [number, number]): number => dir[0] * (to[1] - at[1]) - dir[1] * (to[0] - at[0]);

/** Rounded line through right angles. */
export function soft(loop: readonly P2[], r: number, n = 5): P3[] {
  const out: P3[] = [];
  loop.forEach((c, i) => {
    const a = loop[(i + loop.length - 1) % loop.length]!;
    const b = loop[(i + 1) % loop.length]!;
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]);
    const lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const u = [(a[0] - c[0]) / la, (a[1] - c[1]) / la] as const;
    const v = [(b[0] - c[0]) / lb, (b[1] - c[1]) / lb] as const;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const [p, q, s] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      out.push([c[0] + u[0] * r * p + v[0] * r * s + 0 * q, c[1] + u[1] * r * p + v[1] * r * s, 0]);
    }
    // straight parts need points too, the cloth waves
    const [sx, sy] = [c[0] + v[0] * r, c[1] + v[1] * r];
    const long = lb - 2 * r;
    const m = Math.floor(long / 0.5);
    for (let k = 1; k <= m; k++) out.push([sx + v[0] * ((long * k) / (m + 1)), sy + v[1] * ((long * k) / (m + 1)), 0]);
  });
  return out;
}

/** Bias tape along a closed line: `profile` is [to the left of the way, up], from the right to the left. */
export function tape(line: readonly P3[], profile: readonly P2[]): G {
  const n = line.length;
  const m = profile.length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const [a, c, b] = [line[(i + n - 1) % n]!, line[i]!, line[(i + 1) % n]!];
    const [d1x, d1y] = [c[0] - a[0], c[1] - a[1]];
    const [d2x, d2y] = [b[0] - c[0], b[1] - c[1]];
    const [l1, l2] = [Math.hypot(d1x, d1y) || 1, Math.hypot(d2x, d2y) || 1];
    let [tx, ty] = [d1x / l1 + d2x / l2, d1y / l1 + d2y / l2];
    const l = Math.hypot(tx, ty) || 1;
    [tx, ty] = [tx / l, ty / l];
    for (const [side, up] of profile) pos.push(c[0] - ty * side, c[1] + tx * side, c[2] + up);
    for (let k = 0; k < m - 1; k++) {
      const p = i * m + k;
      const q = ((i + 1) % n) * m + k;
      idx.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const HEM: P2[] = [[-0.06, -0.1], [-0.115, -0.05], [-0.12, 0.05], [-0.08, 0.12], [-0.01, 0.145], [0.06, 0.13], [0.1, 0.08], [0.105, 0.01]];

/** What a hole looks like: 2 gaping, 1 half darned, 0 covered with a patch. */
export type HoleLook = 0 | 1 | 2;
const VARIANTS = 3;

export class Quilt {
  readonly group = new THREE.Group();
  /** opaque material of everything that lies on the cloth and waves with it */
  readonly material = cloth({ sway: ripple.sway, lean: ripple.lean, defs: ripple.defs, uniforms: ripple.uniforms }, true);
  private readonly meshes: THREE.InstancedMesh[] = [];
  private readonly holes: { x: number; y: number; look: HoleLook; variant: number; tint: THREE.Color; turn: number; grow: number }[] = [];
  private readonly index = new Map<number, number>();

  constructor(
    private readonly board: Board,
    look: QuiltLook,
    seed = 1,
  ) {
    const rng = new Rng(seed);
    const { w, h } = board;
    const parts: G[] = [];
    const seams: G[] = [];
    board.cells.forEach((c, i) => {
      if (!c.cloth) return;
      const [x, y] = [i % w, Math.floor(i / w)];
      const [px, py] = spot(board, x, y);
      const kind = (x + y) % 2;
      const [color, stuff, more] = look.cells[kind]!;
      if (c.hole) {
        this.index.set(i, this.holes.length);
        this.holes.push({ x: px, y: py, look: c.hole as HoleLook, variant: rng.int(VARIANTS), tint: new THREE.Color(), turn: rng.int(4), grow: 1 });
        parts.push(cut(place(flat(oblong(1, 1, 0.01, 1)), { x: px, y: py, z: -0.1 }), '#3a2430', 'felt'));
        parts.push(cut(place(frame(rng), { x: px, y: py }), color, stuff, more));
      } else parts.push(cut(place(pillow(), { x: px, y: py }), color, stuff, { ...more, shade: (qx, qy) => seam(qx - px, qy - py) }));
      // a cross of thread where four cushions meet
      if (x < w - 1 && y < h - 1 && board.cells[i + 1]!.cloth && board.cells[i + w]!.cloth && board.cells[i + w + 1]!.cloth) {
        const [cx, cy] = [px + 0.5, py - 0.5];
        seams.push(thread([cx - 0.055, cy - 0.055, 0.02], [cx + 0.055, cy + 0.055, 0.02], 0.017, 1), thread([cx - 0.055, cy + 0.055, 0.02], [cx + 0.055, cy - 0.055, 0.02], 0.017, 1.6));
      }
    });
    const loops = edges(board).map((l) => soft(l, 0.2));
    for (const l of loops) {
      parts.push(cut(tape(l, HEM), look.hem[0], look.hem[1], look.hem[2]));
      // stitches just inside the edge
      const inner = l.map((p, i): P3 => {
        const [a, b] = [l[(i + l.length - 1) % l.length]!, l[(i + 1) % l.length]!];
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const k = Math.hypot(dx, dy) || 1;
        return [p[0] - (dy / k) * 0.03, p[1] + (dx / k) * 0.03, 0.142];
      });
      seams.push(stitches(inner, { closed: true, long: 0.12, gap: 0.09, r: 0.0165, lift: 0.5 }));
    }
    if (seams.length) parts.push(cut(bare(seams), look.thread, 'satin', { fine: 0.7 }));
    const body = new THREE.Mesh(sew(parts), this.material);
    body.receiveShadow = body.castShadow = true;
    body.frustumCulled = false;
    this.group.add(body);
    if (this.holes.length) this.mend(look, rng);
  }

  /** Meshes for the three stages of a hole. */
  private mend(look: QuiltLook, rng: Rng): void {
    const make = (g: G): void => {
      const m = new THREE.InstancedMesh(g, darning(), this.holes.length);
      m.frustumCulled = false;
      m.receiveShadow = m.castShadow = true;
      m.count = 0;
      this.meshes.push(m);
      this.group.add(m);
    };
    for (let v = 0; v < VARIANTS; v++) make(frays(rng, look.cells[v % 2]![0]));
    for (let v = 0; v < VARIANTS; v++) make(darn(rng, look.thread));
    for (let v = 0; v < VARIANTS; v++) {
      const [color, stuff, more] = look.patches[v % look.patches.length]!;
      const p = moulded(oblong(0.93, 0.93, 0.13, 5), [[0, -0.01], [0, 0.05], [0.03, 0.075], [0.09, 0.085], [0.7, 0.11, true], [0.35, 0.12, true]]);
      const line = oblong(0.83, 0.83, 0.1, 4).map(([x, y]): P3 => [x, y, 0.082]);
      make(sew([cut(p, color, stuff, more), cut(stitches(line, { closed: true, long: 0.1, gap: 0.085, r: 0.018, lift: 0.7 }), look.thread, 'satin', { fine: 0.7 })]));
    }
    this.lay();
  }

  /** How much of the hole in this cell is left. */
  hole(x: number, y: number, look: HoleLook): void {
    const k = this.index.get(y * this.board.w + x);
    if (k === undefined) return;
    const h = this.holes[k]!;
    h.look = look;
    h.grow = 0;
    this.lay();
  }

  update(dt: number): void {
    let moving = false;
    for (const h of this.holes)
      if (h.grow < 1) {
        h.grow = Math.min(1, h.grow + dt / 0.35);
        moving = true;
      }
    if (moving) this.lay();
  }

  private lay(): void {
    const n = this.meshes.map(() => 0);
    for (const h of this.holes) {
      const k = (2 - h.look) * VARIANTS + h.variant;
      const mesh = this.meshes[k]!;
      // it jumps on and settles
      const t = h.grow;
      const s = t >= 1 ? 1 : 1 + Math.sin(t * Math.PI * 2.5) * 0.25 * (1 - t) + (1 - t) * 0.35;
      M.makeRotationZ((h.turn * Math.PI) / 2 + (h.look === 0 ? (1 - t) * 0.6 : 0)).scale(S.set(s, s, s)).setPosition(h.x, h.y, (1 - t) * 0.25);
      mesh.setMatrixAt(n[k]!++, M);
    }
    this.meshes.forEach((m, k) => {
      m.count = n[k]!;
      m.instanceMatrix.needsUpdate = true;
    });
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    this.material.dispose();
    this.group.removeFromParent();
  }
}
const M = new THREE.Matrix4();
const S = new THREE.Vector3();

let mending: THREE.MeshStandardMaterial | null = null;
/** Things laid on the cloth as copies: they wave as a whole with the place where they lie. */
export function darning(): THREE.MeshStandardMaterial {
  return (mending ??= cloth({ defs: ripple.defs, uniforms: ripple.uniforms, sway: 'transformed.z += rippleAt((instanceMatrix * vec4(transformed, 1.0)).xy);' }, true));
}

/** The cloth that is left around a hole. */
function frame(rng: Rng): G {
  const hole = torn(oblong(0.84, 0.84, 0.26, 7), 0.045, rng.next() * 9);
  const g = flat(oblong(1, 1, 0.001, 1), [hole]);
  // the edge bends down into the hole
  const lip = tape(hole.map(([x, y]) => [x, y, 0] as const), [[-0.05, -0.0], [0, 0.012], [0.03, -0.03], [0.035, -0.1]]);
  return bare([g, lip]);
}

/** Threads that stick out of the edge. */
function frays(rng: Rng, color: string): G {
  const out: G[] = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + rng.next() * 0.3;
    const r = 0.5 * Math.min(1 / Math.abs(Math.cos(a) || 1e-6), 1 / Math.abs(Math.sin(a) || 1e-6), 1.24) * 0.83;
    const l = 0.07 + rng.next() * 0.12;
    const bend = (rng.next() - 0.5) * 0.8;
    out.push(worm([[Math.cos(a) * r, Math.sin(a) * r, 0.015], [Math.cos(a + bend * 0.2) * (r - l * 0.5), Math.sin(a + bend * 0.2) * (r - l * 0.5), 0.03], [Math.cos(a + bend) * (r - l), Math.sin(a + bend) * (r - l), 0.0]], [0.012, 0.008], 6, 4));
  }
  return sew([cut(bare(out), color, 'satin', { fine: 0.6 })]);
}

/** Threads over and under each other across the hole. */
function darn(rng: Rng, color: string): G {
  const out: G[] = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n - 0.5) * 0.82;
    const l = 0.45 - Math.max(0, Math.abs(t) - 0.28) * 0.5;
    const j = (): number => (rng.next() - 0.5) * 0.03;
    const wave = (k: number, up: number): number => 0.022 + (((i + k) % 2) * 2 - 1) * 0.012 * up;
    const pts = (flip: boolean): P3[] => Array.from({ length: n + 2 }, (_, k): P3 => { const s = (k / (n + 1) - 0.5) * 2 * l; return flip ? [t + j(), s, wave(k, 1)] : [s, t + j(), wave(k + 1, 1)]; });
    out.push(worm(pts(false), [0.02], 18, 5), worm(pts(true), [0.02], 18, 5));
  }
  return sew([cut(bare(out), color, 'satin', { fine: 0.6 })]);
}
