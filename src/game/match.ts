/** Rows of the same colour and what they turn into. */
import { cellAt, isOpen, matchable, type Board, type Pos, type Power } from './board';

export interface Group {
  color: number;
  cells: Pos[];
  /** what is born here, 'none' for three in a row */
  power: Power;
  at: Pos | null;
}

interface Shape {
  kind: 'h' | 'v' | 'sq';
  cells: number[];
}

export function colorAt(b: Board, x: number, y: number): number {
  const c = cellAt(b, x, y);
  return isOpen(c) && matchable(c.piece) ? c.piece.color : -1;
}

function shapesOf(b: Board): Shape[] {
  const out: Shape[] = [];
  const { w, h } = b;
  const run = (kind: 'h' | 'v', lines: number, length: number, at: (line: number, k: number) => [number, number]): void => {
    for (let line = 0; line < lines; line++) {
      for (let k = 0; k < length; ) {
        const col = colorAt(b, ...at(line, k));
        let e = k + 1;
        if (col >= 0) while (e < length && colorAt(b, ...at(line, e)) === col) e++;
        if (col >= 0 && e - k >= 3) out.push({ kind, cells: Array.from({ length: e - k }, (_, i) => { const [x, y] = at(line, k + i); return y * w + x; }) });
        k = e;
      }
    }
  };
  run('h', h, w, (y, x) => [x, y]);
  run('v', w, h, (x, y) => [x, y]);
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const col = colorAt(b, x, y);
      if (col >= 0 && colorAt(b, x + 1, y) === col && colorAt(b, x, y + 1) === col && colorAt(b, x + 1, y + 1) === col) {
        const i = y * w + x;
        out.push({ kind: 'sq', cells: [i, i + 1, i + w, i + w + 1] });
      }
    }
  }
  return out;
}

/**
 * All groups on the board. Five in a row make a rainbow ball, a corner or a cross a pompom, four in a row a needle
 * (it flies across the row it was born from) and a square a bow tie.
 * `first`: cells where the new thing should rather appear, the ones that were just swapped.
 */
export function findGroups(b: Board, first: readonly Pos[] = []): Group[] {
  const shapes = shapesOf(b);
  if (!shapes.length) return [];

  // shapes that share a button belong together
  const parent = shapes.map((_, i) => i);
  const root = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const owner = new Map<number, number>();
  shapes.forEach((s, si) => {
    for (const c of s.cells) {
      const o = owner.get(c);
      if (o === undefined) owner.set(c, si);
      else parent[root(o)] = root(si);
    }
  });
  const together = new Map<number, Shape[]>();
  shapes.forEach((s, si) => together.set(root(si), [...(together.get(root(si)) ?? []), s]));

  const { w } = b;
  const pos = (i: number): Pos => ({ x: i % w, y: Math.floor(i / w) });
  const out: Group[] = [];
  for (const group of together.values()) {
    const set = new Set(group.flatMap((s) => s.cells));
    const cells = [...set].sort((a, c) => a - c);
    const rows = group.filter((s) => s.kind === 'h');
    const cols = group.filter((s) => s.kind === 'v');
    const squares = group.filter((s) => s.kind === 'sq');
    const longest = [...rows, ...cols].reduce<Shape | null>((m, s) => (!m || s.cells.length > m.cells.length ? s : m), null);
    const long = longest?.cells.length ?? 0;

    let power: Power = 'none';
    if (long >= 5) power = 'rainbow';
    else if (rows.length && cols.length) power = 'pompom';
    else if (long === 4) power = longest!.kind === 'h' ? 'needleV' : 'needleH';
    else if (squares.length) power = 'bow';

    // only an ordinary, free button can turn into something
    const free = (i: number): boolean => b.cells[i]!.pin === 0 && b.cells[i]!.piece?.power === 'none';
    let at: number | undefined;
    if (power !== 'none') {
      at = first.map((p) => p.y * w + p.x).find((i) => set.has(i) && free(i));
      if (at === undefined && power === 'pompom') {
        const v = new Set(cols.flatMap((s) => s.cells));
        at = rows.flatMap((s) => s.cells).find((i) => v.has(i) && free(i));
      }
      if (at === undefined && longest && power !== 'bow') {
        const mid = (long - 1) / 2;
        at = [...longest.cells.keys()].sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid)).map((k) => longest.cells[k]!).find(free);
      }
      at ??= cells.find(free);
      if (at === undefined) power = 'none';
    }
    out.push({ color: colorAt(b, cells[0]! % w, Math.floor(cells[0]! / w)), cells: cells.map(pos), power, at: at === undefined ? null : pos(at) });
  }
  return out;
}

/** How big a group goes through this cell (0 none, a square counts as 4). Fast, for looking for moves. */
export function groupAt(b: Board, x: number, y: number): number {
  const col = colorAt(b, x, y);
  if (col < 0) return 0;
  const reach = (dx: number, dy: number): number => {
    let n = 0;
    while (colorAt(b, x + dx * (n + 1), y + dy * (n + 1)) === col) n++;
    return n;
  };
  const row = reach(-1, 0) + reach(1, 0) + 1;
  const column = reach(0, -1) + reach(0, 1) + 1;
  const size = (row >= 3 ? row : 0) + (column >= 3 ? column - (row >= 3 ? 1 : 0) : 0);
  if (size) return size;
  for (const [sx, sy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]] as const)
    if (colorAt(b, sx, sy) === col && colorAt(b, sx + 1, sy) === col && colorAt(b, sx, sy + 1) === col && colorAt(b, sx + 1, sy + 1) === col) return 4;
  return 0;
}
