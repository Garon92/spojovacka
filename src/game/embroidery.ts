/** Cross-stitch: every button sews with its own colour. Nobody can lose here. */
import { PATTERNS, SIZE, type Pattern } from './patterns';
import type { Rules } from './state';
import { FAMILY } from './threads';

export { PATTERNS, SIZE, type Pattern } from './patterns';
/** crosses for a rainbow button: it has every thread there is */
const RAINBOW = 6;
/** about as many buttons are needed for one colour, however large its part of the picture is */
const BUTTONS = 75;

export interface Cross {
  x: number;
  y: number;
  thread: string;
  color: number;
}
/** a colour with fewer crosses is not worth a button of its own: an eye, a nose */
const FEW = 10;
const ALL = [0, 1, 2, 3, 4, 5];

/** The box has the colours of the picture, and at least five. */
export function paletteOf(p: Pattern): number[] {
  const n = [0, 0, 0, 0, 0, 0];
  for (const row of p.rows) for (const thread of row) if (thread !== '.') n[FAMILY[thread]!]!++;
  return [...ALL].sort((a, b) => n[b]! - n[a]!).slice(0, Math.max(5, n.filter((x) => x >= FEW).length)).sort();
}
export const crosses = (p: Pattern): Cross[] => {
  const box = paletteOf(p);
  const all = p.rows.flatMap((row, y) => {
    const line = [...row].flatMap((thread, x) => (thread === '.' ? [] : [{ x, y, thread, color: FAMILY[thread]! }]));
    // there and back again, as it is really sewn
    return y % 2 ? line.reverse() : line;
  });
  // what has no button comes with the colour that is there most
  const most = box.reduce((a, b) => (all.filter((c) => c.color === b).length > all.filter((c) => c.color === a).length ? b : a));
  return all.map((c) => (box.includes(c.color) ? c : { ...c, color: most }));
};

/** How many crosses of every colour are done. Enough to go on another day. */
export type Sewn = [number, number, number, number, number, number];

export class Work {
  readonly cells: readonly Cross[];
  private readonly by: number[][];
  readonly sewn: Sewn;
  constructor(readonly pattern: Pattern, sewn?: readonly number[]) {
    this.cells = crosses(pattern);
    this.by = ALL.map((c) => this.cells.flatMap((x, i) => (x.color === c ? [i] : [])));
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
    const any = color < 0;
    const out: number[] = [];
    for (let n = any ? RAINBOW : Math.max(1, Math.round(this.need(color) / BUTTONS)); n > 0; n--) {
      const c = any ? ALL.reduce((a, b) => (this.left(b) > this.left(a) ? b : a)) : color;
      if (!this.left(c)) break;
      out.push(this.by[c]![this.sewn[c]!]!);
      this.sewn[c]!++;
    }
    return out;
  }
}

export const embroideryRules = (p: Pattern): Rules => ({ layout: Array<string>(7).fill('.'.repeat(7)), palette: paletteOf(p), stitches: null, goals: [] });

/** Patterns whose things are back on the blanket. */
export const openPatterns = (stars: readonly number[]): number[] => PATTERNS.flatMap((p, i) => ((stars[p.thing] ?? 0) > 0 ? [i] : []));
export const CELLS = SIZE * SIZE;
