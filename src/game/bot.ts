/** A player for tests, for balancing and for hints: looks one move ahead. */
import { clone, isLost, isWon, progress, type Game } from './state';
import { allMoves, type Move } from './moves';
import { finale, help, play, ready } from './play';
import type { Rng } from './rng';

/** Everything that stands in the way. */
function rest(g: Game): number {
  let n = (g.boss?.hp ?? 0) * 1.5;
  for (const c of g.board.cells) if (c.cloth) n += c.hole + c.yarn + c.pin + (c.moth ? 2 : 0) + (c.zip ? 1 : 0);
  return n;
}
/** How low the toys are. */
function depth(g: Game): number {
  const { w, cells } = g.board;
  let d = 0;
  cells.forEach((c, i) => c.piece?.kind === 'plush' && (d += Math.floor(i / w) / Math.max(1, g.exits[i % w]!)));
  return d;
}
export const value = (g: Game): number => progress(g) * 1000 + g.score / 25 - rest(g) * 12 + depth(g) * 40;

/** Sees `look` moves and takes the best of them. What will fall it never knows. */
export function choose(g: Game, rng: Rng, look = 24): Move | null {
  let list = allMoves(g.board);
  // special things draw the eye
  if (list.length > look) list = rng.shuffle(list).sort((p, q) => Number(q.do === 'tap' && rng.next() < 0.5) - Number(p.do === 'tap' && rng.next() < 0.5)).slice(0, look);
  if (!list.length) return null;
  let best: Move | null = null;
  let most = -Infinity;
  for (const m of list) {
    const c = clone(g, rng.int(2 ** 31));
    const v = play(c, m).ok ? value(c) : -Infinity;
    if (v > most) [best, most] = [m, v];
  }
  return best;
}

export interface Played {
  won: boolean;
  moves: number;
  score: number;
  left: number;
}
/** Play a whole game. */
export function playOut(g: Game, rng: Rng, look = 12, limit = 200, helps = true): Played {
  while (!isWon(g) && !isLost(g) && g.moves < limit) {
    if (helps && ready(g)) {
      help(g);
      continue;
    }
    const m = choose(g, rng, look);
    if (!m) break;
    play(g, m);
  }
  const won = isWon(g);
  const left = g.stitches ?? 0;
  if (won) finale(g);
  return { won, moves: g.moves, score: g.score, left };
}
