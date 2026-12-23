/** Cross-stitch: buttons of one colour sew with their threads. Nobody can lose here. */
import { PATTERNS, SIZE, type Pattern } from './patterns';
import type { Rules } from './state';
import { FAMILY } from './threads';

export { PATTERNS, SIZE, type Pattern } from './patterns';
/** crosses for a button whose colour is needed, and for one that only helps */
const MINE = 3;
const OTHER = 1;

export interface Cross {
  x: number;
  y: number;
  thread: string;
  color: number;
}
export const crosses = (p: Pattern): Cross[] =>
  p.rows.flatMap((row, y) => {
    const line = [...row].flatMap((thread, x) => (thread === '.' ? [] : [{ x, y, thread, color: FAMILY[thread]! }]));
    // there and back again, as it is really sewn
    return y % 2 ? line.reverse() : line;
  });

/** How many crosses of every colour are done. Enough to go on another day. */
export type Sewn = [number, number, number, number, number, number];

export class Work {
  readonly cells: readonly Cross[];
  private readonly by: number[][];
  readonly sewn: Sewn;
  constructor(readonly pattern: Pattern, sewn?: readonly number[]) {
    this.cells = crosses(pattern);
    this.by = [0, 1, 2, 3, 4, 5].map((c) => this.cells.flatMap((x, i) => (x.color === c ? [i] : [])));
    this.sewn = this.by.map((list, c) => Math.max(0, Math.min(list.length, Math.round(Number(sewn?.[c]) || 0)))) as Sewn;
  }
  need(color: number): number {
    return this.by[color]!.length;
  }
  left(color: number): number {
    return this.by[color]!.length - this.sewn[color]!;
  }
  get total(): number {
    return this.cells.length;
  }
  get missing(): number {
    return this.by.reduce((n, _, c) => n + this.left(c), 0);
  }
  get done(): boolean {
    return this.missing === 0;
  }
  /** Is this cross sewn already? */
  has(i: number): boolean {
    const c = this.cells[i]!.color;
    return this.by[c]!.indexOf(i) < this.sewn[c]!;
  }
  /** A button was sewn on: these crosses come with it. */
  sew(color: number): number[] {
    const own = color >= 0 && color < 6 && this.left(color) > 0;
    const out: number[] = [];
    for (let n = own ? MINE : OTHER; n > 0; n--) {
      const c = own ? color : [0, 1, 2, 3, 4, 5].reduce((a, b) => (this.left(b) > this.left(a) ? b : a));
      if (!this.left(c)) break;
      out.push(this.by[c]![this.sewn[c]!]!);
      this.sewn[c]!++;
    }
    return out;
  }
}

/** The box has the colours of the picture, and at least five. */
export function paletteOf(p: Pattern): number[] {
  const w = new Work(p);
  const list = [0, 1, 2, 3, 4, 5].sort((a, b) => w.need(b) - w.need(a));
  return list.slice(0, Math.max(5, list.filter((c) => w.need(c) >= 10).length)).sort();
}
export const embroideryRules = (p: Pattern): Rules => ({ layout: Array<string>(7).fill('.'.repeat(7)), palette: paletteOf(p), stitches: null, goals: [] });

/** Patterns whose things are back on the blanket. */
export const openPatterns = (stars: readonly number[]): number[] => PATTERNS.flatMap((p, i) => ((stars[p.thing] ?? 0) > 0 ? [i] : []));
export const CELLS = SIZE * SIZE;
