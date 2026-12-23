/** One game: the board, what is wanted and how many stitches are left. */
import { bottoms, cloneBoard, isOpen, lay, type Board, type Family, type Piece, type Pos } from './board';
import { bossOf, type Boss, type BossId } from './bosses';
import { groupAt } from './match';
import { mix } from './mix';
import { hasMove } from './moves';
import { petOf, type PetId } from './pets';
import { Rng } from './rng';

export type GoalDef =
  | { kind: 'color'; color: number; need: number }
  | { kind: 'power'; family: Exclude<Family, 'rainbow'>; need: number }
  | { kind: 'plush'; need: number }
  | { kind: 'score'; need: number }
  | { kind: 'hole' | 'yarn' | 'pin' | 'moth' | 'zip' | 'boss' };

export interface Goal {
  kind: GoalDef['kind'];
  color?: number;
  family?: Family;
  /** how many at the start … */
  need: number;
  /** … and how many are still missing */
  left: number;
}

/** Toys that come one after another. */
export interface ToyRules {
  total: number;
  /** on the board at once */
  atOnce: number;
  /** moves between two of them */
  gap: number;
}

export interface Rules {
  layout: readonly string[];
  /** which colours are in the box */
  palette: readonly number[];
  /** null: as many as you like */
  stitches: number | null;
  goals: readonly GoalDef[];
  toys?: ToyRules;
  /** closed zippers: from the slider on, x y → direction and length */
  zips?: readonly (readonly [x: number, y: number, dx: number, dy: number, length: number])[];
  boss?: BossId;
}

export interface Zip {
  cells: number[];
  /** where the slider is */
  at: number;
}

export interface Counts {
  /** buttons sewn on */
  sewn: number;
  used: Record<Family, number>;
  made: Record<Family, number>;
  /** two special things together */
  combos: number;
  /** two rainbows together */
  whole: number;
  /** longest chain */
  chain: number;
  moths: number;
  toys: number;
}
export const noCounts = (): Counts => ({
  sewn: 0,
  used: { needle: 0, pompom: 0, rainbow: 0, bow: 0 },
  made: { needle: 0, pompom: 0, rainbow: 0, bow: 0 },
  combos: 0,
  whole: 0,
  chain: 0,
  moths: 0,
  toys: 0,
});

export interface Game {
  board: Board;
  palette: number[];
  rng: Rng;
  nextId: number;
  score: number;
  stitches: number | null;
  moves: number;
  goals: Goal[];
  toys: (ToyRules & { sent: number; home: number; last: number }) | null;
  zips: Zip[];
  boss: Boss | null;
  pet: { id: PetId; charge: number; need: number } | null;
  counts: Counts;
  /** the lowest cloth of every column */
  exits: number[];
  /** a moth was chased away in this move */
  scared: boolean;
}

export const makePiece = (g: Game, color: number, kind: Piece['kind'] = 'button'): Piece => ({ id: g.nextId++, kind, color: kind === 'plush' ? -1 : color, power: 'none' });

const count = (b: Board, f: (c: Board['cells'][number]) => boolean): number => b.cells.reduce((n, c) => n + (c.cloth && f(c) ? 1 : 0), 0);

/** Goals that are counted on the board itself. */
export function recount(g: Game): void {
  for (const goal of g.goals) {
    if (goal.kind === 'hole') goal.left = count(g.board, (c) => c.hole > 0);
    else if (goal.kind === 'yarn') goal.left = count(g.board, (c) => c.yarn > 0);
    else if (goal.kind === 'pin') goal.left = count(g.board, (c) => c.pin > 0);
    else if (goal.kind === 'moth') goal.left = count(g.board, (c) => c.moth);
    else if (goal.kind === 'zip') goal.left = g.zips.filter((z) => z.at < z.cells.length).length;
    else if (goal.kind === 'boss') goal.left = g.boss?.hp ?? 0;
    else if (goal.kind === 'score') goal.left = Math.max(0, goal.need - g.score);
    goal.need = Math.max(goal.need, goal.left);
  }
}

/** Fill every empty cell with a button that makes no row yet. */
export function fill(g: Game): void {
  const b = g.board;
  for (let i = 0; i < b.cells.length; i++) {
    const c = b.cells[i]!;
    if (!isOpen(c) || c.piece) continue;
    const start = g.rng.int(g.palette.length);
    for (let k = 0; k <= g.palette.length; k++) {
      c.piece = { ...(c.piece ?? makePiece(g, 0)), color: g.palette[(start + k) % g.palette.length]! };
      if (groupAt(b, i % b.w, Math.floor(i / b.w)) === 0) break;
    }
  }
}

export function start(rules: Rules, seed: number, pet: PetId | null = null): Game {
  const { board, toys } = lay(rules.layout);
  const g: Game = {
    board,
    palette: [...rules.palette],
    rng: new Rng(seed),
    nextId: 1,
    score: 0,
    stitches: rules.stitches,
    moves: 0,
    goals: [],
    toys: null,
    zips: [],
    boss: null,
    pet: pet ? { id: pet, charge: 0, need: petOf(pet).need } : null,
    counts: noCounts(),
    exits: bottoms(board),
    scared: false,
  };
  for (const [x, y, dx, dy, length] of rules.zips ?? []) {
    const cells = Array.from({ length }, (_, k) => (y + dy * k) * board.w + x + dx * k);
    g.zips.push({ cells, at: 0 });
    for (const i of cells) board.cells[i]!.zip = g.zips.length;
  }
  if (rules.boss) g.boss = bossOf(rules.boss, board);
  for (const p of toys) board.cells[p.y * board.w + p.x]!.piece = makePiece(g, -1, 'plush');
  if (rules.toys || toys.length) {
    const t = rules.toys ?? { total: toys.length, atOnce: toys.length, gap: 0 };
    g.toys = { ...t, total: Math.max(t.total, toys.length), sent: toys.length, home: 0, last: 0 };
  }
  g.goals = rules.goals.map((d): Goal => ('need' in d ? { ...d, left: d.need } : { kind: d.kind, need: 0, left: 0 }));
  recount(g);

  // a board without ready rows and with at least one move
  const empty = cloneBoard(board);
  const first = g.nextId;
  for (let n = 0; n < 40; n++) {
    g.board = cloneBoard(empty);
    g.nextId = first;
    fill(g);
    if (hasMove(g.board)) return g;
  }
  mix(g);
  return g;
}

export const clone = (g: Game, seed?: number): Game => ({
  ...g,
  board: cloneBoard(g.board),
  rng: seed === undefined ? g.rng.clone() : new Rng(seed),
  goals: g.goals.map((x) => ({ ...x })),
  toys: g.toys && { ...g.toys },
  zips: g.zips.map((z) => ({ ...z })),
  boss: g.boss && { ...g.boss },
  pet: g.pet && { ...g.pet },
  counts: { ...g.counts, used: { ...g.counts.used }, made: { ...g.counts.made } },
});

export const isWon = (g: Game): boolean => g.goals.length > 0 && g.goals.every((x) => x.left <= 0);
export const isLost = (g: Game): boolean => !isWon(g) && g.stitches !== null && g.stitches <= 0;
/** 0 … 1 */
export const progress = (g: Game): number => (g.goals.length ? g.goals.reduce((n, x) => n + 1 - Math.min(1, x.left / Math.max(1, x.need)), 0) / g.goals.length : 0);
/** Is there a goal of this kind that is not finished? */
export const wants = (g: Game, kind: Goal['kind']): boolean => g.goals.some((x) => x.kind === kind && x.left > 0);
export const posOf = (b: Board, i: number): Pos => ({ x: i % b.w, y: Math.floor(i / b.w) });
