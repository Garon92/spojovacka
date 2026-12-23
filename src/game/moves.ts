/** What can be done on the board right now. */
import { movable, pieceAt, swap, type Board, type Pos, type Power } from './board';
import { groupAt } from './match';

export type Move = { do: 'swap'; a: Pos; b: Pos } | { do: 'tap'; a: Pos };

export interface Swap {
  a: Pos;
  b: Pos;
  /** rough worth: the size of the groups, special things are worth more */
  worth: number;
}

const WORTH: Record<Power, number> = { none: 0, needleH: 8, needleV: 8, pompom: 10, bow: 6, rainbow: 14 };

export function swaps(b: Board, limit = Infinity): Swap[] {
  const out: Swap[] = [];
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) {
      if (!movable(b, x, y)) continue;
      for (const [nx, ny] of [[x + 1, y], [x, y + 1]] as const) {
        if (!movable(b, nx, ny)) continue;
        const one = WORTH[pieceAt(b, x, y)!.power];
        const two = WORTH[pieceAt(b, nx, ny)!.power];
        const a = { x, y };
        const c = { x: nx, y: ny };
        let worth = one + two + (one && two ? 12 : 0);
        if (!worth) {
          swap(b, a, c);
          worth = groupAt(b, x, y) + groupAt(b, nx, ny);
          swap(b, a, c);
        }
        if (worth) out.push({ a, b: c, worth });
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

/** Special things go off when tapped. */
export function taps(b: Board): Pos[] {
  const out: Pos[] = [];
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (movable(b, x, y) && pieceAt(b, x, y)!.power !== 'none') out.push({ x, y });
  return out;
}

export const hasMove = (b: Board): boolean => swaps(b, 1).length > 0 || taps(b).length > 0;
export const allMoves = (b: Board): Move[] => [...swaps(b).map((s): Move => ({ do: 'swap', a: s.a, b: s.b })), ...taps(b).map((a): Move => ({ do: 'tap', a }))];
