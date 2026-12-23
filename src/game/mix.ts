/** Shuffling: no ready rows afterwards and at least one move. */
import { plain, type Board, type Piece, type Pos } from './board';
import { findGroups, groupAt } from './match';
import { hasMove } from './moves';
import type { Game } from './state';
import type { MixStep } from './steps';

const good = (b: Board): boolean => findGroups(b).length === 0 && hasMove(b);
const at = (b: Board, p: Pos): Piece => b.cells[p.y * b.w + p.x]!.piece!;

/** Break ready rows by changing colours. */
function repaint(g: Game, cells: Pos[]): void {
  const b = g.board;
  for (let pass = 0; pass < 4; pass++) {
    let clean = true;
    for (const p of cells) {
      if (groupAt(b, p.x, p.y) === 0) continue;
      clean = false;
      const from = g.rng.int(g.palette.length);
      for (let k = 0; k < g.palette.length; k++) {
        at(b, p).color = g.palette[(from + k) % g.palette.length]!;
        if (groupAt(b, p.x, p.y) === 0) break;
      }
    }
    if (clean) return;
  }
}

/** Two of a colour, one other and the third next to it: somewhere a move has to be. */
const SETUPS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [1, 0], [2, 0], [2, -1]],
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[0, 0], [0, 1], [0, 2], [-1, 2]],
];
function force(g: Game, cells: Pos[]): boolean {
  const b = g.board;
  const set = new Set(cells.map((p) => p.y * b.w + p.x));
  for (const base of g.rng.shuffle([...cells])) {
    for (const setup of SETUPS) {
      const spots = setup.map(([dx, dy]) => ({ x: base.x + dx, y: base.y + dy }));
      if (!spots.every((p) => p.x >= 0 && p.y >= 0 && p.x < b.w && p.y < b.h && set.has(p.y * b.w + p.x))) continue;
      const [p1, p2, other, p3] = spots.map((p) => at(b, p)) as [Piece, Piece, Piece, Piece];
      const was = [p1, p2, other, p3].map((p) => p.color);
      for (const color of g.palette) {
        p1.color = p2.color = p3.color = color;
        if (other.color === color) other.color = g.palette.find((c) => c !== color)!;
        if (good(b)) return true;
      }
      [p1, p2, other, p3].forEach((p, i) => (p.color = was[i]!));
    }
  }
  return false;
}

export function mix(g: Game): MixStep {
  const b = g.board;
  const cells: Pos[] = [];
  b.cells.forEach((c, i) => plain(c) && cells.push({ x: i % b.w, y: Math.floor(i / b.w) }));
  const was = cells.map((p) => at(b, p));
  const from = new Map(cells.map((p, i) => [was[i]!.id, p]));
  let ok = false;
  for (let n = 0; n < 60 && !ok; n++) {
    const order = g.rng.shuffle([...was]);
    cells.forEach((p, i) => (b.cells[p.y * b.w + p.x]!.piece = order[i]!));
    ok = good(b);
  }
  if (!ok) {
    repaint(g, cells);
    // not even that: one button turns into a bow, that can always be tapped
    if (!good(b) && !force(g, cells) && cells[0]) at(b, cells[0]).power = 'bow';
  }
  return { do: 'mix', moves: cells.map((to) => ({ piece: { ...at(b, to) }, from: from.get(at(b, to).id)!, to })) };
}
