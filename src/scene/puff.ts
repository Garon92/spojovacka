/** Stuffed shapes: any outline, also with holes in it, blown up like a pillow. */
import * as THREE from 'three';
import type { G, P2, P3 } from './forms';

/** Points along an SVG path of M, L, Q, C and Z commands. */
export function contours(d: string, k = 1, fine = 8): P2[][] {
  const out: P2[][] = [];
  let line: P2[] = [];
  let [x, y] = [0, 0];
  const curve = (n: number, f: (t: number) => P2): void => {
    for (let i = 1; i <= n; i++) line.push(f(i / n));
  };
  for (const [, cmd, body] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (body!.match(/-?\d+(?:\.\d+)?/g) ?? []).map((v) => Number(v) * k);
    const [px, py] = [x, y];
    if (cmd === 'M') {
      line = [[n[0]!, n[1]!]];
      out.push(line);
    } else if (cmd === 'L') line.push([n[0]!, n[1]!]);
    else if (cmd === 'Q') curve(fine, (t) => [(1 - t) ** 2 * px + 2 * t * (1 - t) * n[0]! + t * t * n[2]!, (1 - t) ** 2 * py + 2 * t * (1 - t) * n[1]! + t * t * n[3]!]);
    else if (cmd === 'C') curve(fine, (t) => { const [a, b, c, e] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]; return [a * px + b * n[0]! + c * n[2]! + e * n[4]!, a * py + b * n[1]! + c * n[3]! + e * n[5]!]; });
    if (cmd !== 'Z') [x, y] = line.at(-1)! as [number, number];
  }
  return out.filter((c) => c.length > 2);
}

/** How many times the outlines go around a point. */
function winding(lines: readonly (readonly P2[])[], x: number, y: number): number {
  let w = 0;
  for (const l of lines)
    for (let i = 0; i < l.length; i++) {
      const [ax, ay] = l[i]!;
      const [bx, by] = l[(i + 1) % l.length]!;
      if (ay <= y !== by <= y) {
        const side = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
        if (by > ay ? side > 0 : side < 0) w += by > ay ? 1 : -1;
      }
    }
  return w;
}

export interface PuffOptions {
  /** size of the net */
  cell: number;
  /** how far from the edge it is still round */
  soft: number;
  /** half of the thickness */
  high: number;
  /** only the front */
  flat?: boolean;
}

/** The pillow and its seam: points along the edge, slightly inside, in order, for stitches. */
export function puffy(lines: readonly (readonly P2[])[], o: PuffOptions): { geometry: G; seams: P3[][] } {
  const { cell, soft, high } = o;
  const all = lines.flat();
  const [x0, y0] = [Math.min(...all.map((p) => p[0])) - cell, Math.min(...all.map((p) => p[1])) - cell];
  const [x1, y1] = [Math.max(...all.map((p) => p[0])) + cell, Math.max(...all.map((p) => p[1])) + cell];
  // where strokes of a letter overlap, their edges inside of it do not count
  const edge: P2[] = [];
  const e = cell * 0.05;
  for (const l of lines)
    for (let i = 0; i < l.length; i++) {
      const [a, b] = [l[i]!, l[(i + 1) % l.length]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      const n = Math.max(1, Math.ceil(len / (cell * 0.34)));
      const [nx, ny] = [(-(b[1] - a[1]) / len) * e, ((b[0] - a[0]) / len) * e];
      for (let k = 0; k < n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as const;
        const m = [a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n] as const;
        if (!!winding(lines, m[0] + nx, m[1] + ny) !== !!winding(lines, m[0] - nx, m[1] - ny)) edge.push(p);
      }
    }
  const cols = Math.ceil((x1 - x0) / cell) + 1;
  const rows = Math.ceil((y1 - y0) / cell) + 1;
  // how deep under the edge every point of the net is; outside it is negative
  const deep = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [x, y] = [x0 + i * cell, y0 + j * cell];
      let best = Infinity;
      for (const p of edge) best = Math.min(best, (p[0] - x) ** 2 + (p[1] - y) ** 2);
      // not too close to the edge, or the triangles there would be slivers
      const d = Math.max(cell * 0.14, Math.sqrt(best));
      deep[j * cols + i] = winding(lines, x, y) ? d : -d;
    }
  const pos: number[] = [];
  const idx: number[] = [];
  const known = new Map<string, number>();
  const round = (t: number): number => Math.sqrt(1 - (1 - Math.min(1, t)) ** 2);
  const point = (key: string, x: number, y: number, z: number): number => {
    let k = known.get(key);
    if (k === undefined) {
      known.set(key, (k = pos.length / 3));
      pos.push(x, y, z);
    }
    return k;
  };
  const px = (at: number): number => x0 + (at % cols) * cell;
  const py = (at: number): number => y0 + Math.floor(at / cols) * cell;
  const tri = (corners: readonly number[]): void => {
    // the part of the triangle that lies inside the outline
    const front: number[] = [];
    const back: number[] = [];
    corners.forEach((a, n) => {
      const b = corners[(n + 1) % 3]!;
      const [da, db] = [deep[a]!, deep[b]!];
      if (da > 0) {
        const z = high * round(da / soft);
        front.push(point(`+${a}`, px(a), py(a), z));
        back.push(point(`-${a}`, px(a), py(a), -z));
      }
      if (da > 0 === db > 0) return;
      const t = da / (da - db);
      const k = point(a < b ? `${a},${b}` : `${b},${a}`, px(a) + (px(b) - px(a)) * t, py(a) + (py(b) - py(a)) * t, 0);
      front.push(k);
      back.push(k);
    });
    for (let n = 2; n < front.length; n++) {
      idx.push(front[0]!, front[n - 1]!, front[n]!);
      if (!o.flat) idx.push(back[0]!, back[n]!, back[n - 1]!);
    }
  };
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const [a, b, c, d] = [j * cols + i, j * cols + i + 1, (j + 1) * cols + i + 1, (j + 1) * cols + i];
      if ((i + j) % 2) {
        tri([a, b, c]);
        tri([a, c, d]);
      } else {
        tri([a, b, d]);
        tri([b, c, d]);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  return { geometry, seams: level(deep, cols, rows, x0, y0, cell, soft * 0.5, high * round(0.5) + 0.003) };
}

/** Lines in the net where the cloth is `level` deep, linked together and smoothed. */
function level(deep: Float32Array, cols: number, rows: number, x0: number, y0: number, cell: number, by: number, z: number): P3[][] {
  const next = new Map<string, string>();
  const place = new Map<string, P2>();
  const cut = (i: number, j: number, i2: number, j2: number): string => {
    const [a, b] = [Math.max(0, deep[j * cols + i]!), Math.max(0, deep[j2 * cols + i2]!)];
    const t = (by - a) / (b - a);
    const key = i === i2 ? `v${i},${Math.min(j, j2)}` : `h${Math.min(i, i2)},${j}`;
    place.set(key, [x0 + (i + (i2 - i) * t) * cell, y0 + (j + (j2 - j) * t) * cell]);
    return key;
  };
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const up = c.map(([a, b]) => deep[b * cols + a]! > by);
      const from: string[] = [];
      const to: string[] = [];
      for (let k = 0; k < 4; k++) {
        const [a, b] = [c[k]!, c[(k + 1) % 4]!];
        if (up[k] === up[(k + 1) % 4]) continue;
        (up[k] ? from : to).push(cut(a[0], a[1], b[0], b[1]));
      }
      from.forEach((f, k) => next.set(f, to[k]!));
    }
  const out: P3[][] = [];
  while (next.size) {
    const [start] = next.keys();
    let at: string | undefined = start;
    let line: P2[] = [];
    while (at !== undefined && next.has(at)) {
      line.push(place.get(at)!);
      const to: string = next.get(at)!;
      next.delete(at);
      at = to;
    }
    if (line.length < 8) continue;
    for (let k = 0; k < 3; k++) line = line.map((p, i) => { const [a, b] = [line[(i + line.length - 1) % line.length]!, line[(i + 1) % line.length]!]; return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25] as const; });
    out.push(line.map(([x, y]) => [x, y, z] as const));
  }
  return out;
}
