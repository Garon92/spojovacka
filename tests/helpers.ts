import { bare, bottoms, isOpen, type Board, type Cell, type Piece, type Power } from '../src/game/board';
import { Rng } from '../src/game/rng';
import { noCounts, type Game } from '../src/game/state';
import type { SewStep, Step } from '../src/game/steps';

const SPECIAL: Record<string, Power> = { H: 'needleH', V: 'needleV', P: 'pompom', M: 'bow' };

/** 0–5 buttons, H V needles, P pompom, M bow (all red), * rainbow ball, o toy, c yarn, m moth, # nothing, _ empty. */
export function game(rows: string[], o: { palette?: number[]; stitches?: number | null; seed?: number } = {}): Game {
  const [w, h] = [rows[0]!.length, rows.length];
  let id = 1;
  const cells: Cell[] = rows.flatMap((row) =>
    [...row].map((ch) => {
      const c = bare(ch !== '#');
      const piece = (color: number, power: Power = 'none', kind: Piece['kind'] = 'button'): Piece => ({ id: id++, color, power, kind });
      if (ch === 'c') c.yarn = 1;
      else if (ch === 'm') c.moth = true;
      else if (ch === 'o') c.piece = piece(-1, 'none', 'plush');
      else if (ch === '*') c.piece = piece(-1, 'rainbow');
      else if (SPECIAL[ch]) c.piece = piece(0, SPECIAL[ch]);
      else if (/\d/.test(ch)) c.piece = piece(Number(ch));
      else if (ch !== '#' && ch !== '_') throw new Error(ch);
      return c;
    }),
  );
  const board: Board = { w, h, cells };
  return {
    board,
    palette: o.palette ?? [0, 1, 2, 3, 4, 5],
    rng: new Rng(o.seed ?? 42),
    nextId: id,
    score: 0,
    stitches: o.stitches === undefined ? 20 : o.stitches,
    moves: 0,
    goals: [],
    toys: null,
    zips: [],
    boss: null,
    pet: null,
    counts: noCounts(),
    exits: bottoms(board),
    scared: false,
  };
}

export const cell = (g: Game, x: number, y: number): Cell => g.board.cells[y * g.board.w + x]!;
export const sews = (steps: Step[]): SewStep[] => steps.filter((s): s is SewStep => s.do === 'sew');
export const first = (steps: Step[]): SewStep => sews(steps)[0]!;
export const spots = (s: SewStep): Set<string> => new Set(s.gone.map((p) => `${p.x},${p.y}`));
export const full = (g: Game): boolean => g.board.cells.every((c) => !isOpen(c) || c.piece);

/** Plays the steps back on a copy, the way the scene does it. */
export class Mirror {
  readonly at = new Map<number, string>();
  readonly look = new Map<number, string>();
  constructor(g: Game) {
    g.board.cells.forEach((c, i) => c.piece && this.put(c.piece, i % g.board.w, Math.floor(i / g.board.w)));
  }
  private put(p: { id: number; power: Power; color: number }, x: number, y: number): void {
    this.at.set(p.id, `${x},${y}`);
    this.look.set(p.id, `${p.power} ${p.color}`);
  }
  private drop(id: number): void {
    if (!this.at.delete(id)) throw new Error(`button ${id} is gone twice`);
    this.look.delete(id);
  }
  play(steps: Step[]): void {
    for (const s of steps) {
      if (s.do === 'swap' && !s.back) {
        this.at.set(s.ida, `${s.b.x},${s.b.y}`);
        this.at.set(s.idb, `${s.a.x},${s.a.y}`);
      } else if (s.do === 'sew') {
        for (const m of s.made) {
          this.drop(m.from);
          this.put(m.piece, m.x, m.y);
        }
        for (const t of s.turned) this.look.set(t.id, `${t.power} ${t.color}`);
        for (const g of s.gone) this.drop(g.id);
      } else if (s.do === 'fall') {
        // a new button may stop for a moment and go on
        for (const f of s.fresh) this.put(f.piece, f.fall.path.at(-1)!.x, f.fall.path.at(-1)!.y);
        for (const m of [...s.moves].sort((a, b) => a.start - b.start)) this.at.set(m.id, `${m.path.at(-1)!.x},${m.path.at(-1)!.y}`);
      } else if (s.do === 'pocket') for (const t of s.toys) this.drop(t.id);
      else if (s.do === 'mix') for (const m of s.moves) this.put(m.piece, m.to.x, m.to.y);
      else if (s.do === 'turn') for (const t of s.turned) this.look.set(t.id, `${t.power} ${t.color}`);
      else if (s.do === 'moth') this.drop(s.ate);
      else if (s.do === 'boss' && s.act !== 'pin') for (const p of s.at) this.drop(p.id);
    }
  }
  /** differences against the real board */
  check(g: Game): string[] {
    const out: string[] = [];
    const seen = new Set<number>();
    g.board.cells.forEach((c, i) => {
      if (!c.piece) return;
      const { id, power, color } = c.piece;
      const at = `${i % g.board.w},${Math.floor(i / g.board.w)}`;
      seen.add(id);
      if (this.at.get(id) !== at) out.push(`${id} is at ${at}, the picture says ${this.at.get(id)}`);
      if (this.look.get(id) !== `${power} ${color}`) out.push(`${id} is ${power} ${color}, the picture says ${this.look.get(id)}`);
    });
    for (const id of this.at.keys()) if (!seen.has(id)) out.push(`${id} is only in the picture`);
    return out;
  }
}
