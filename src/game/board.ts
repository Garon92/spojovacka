/** The cloth and what lies on it. Pure data, no screen here. */

/** Colours of the buttons: 0 heart, 1 circle, 2 star, 3 triangle, 4 diamond, 5 square. */
export const COLORS = 6;

/** What four and more buttons turn into. */
export type Power = 'none' | 'needleH' | 'needleV' | 'pompom' | 'rainbow' | 'bow';
export type Family = 'needle' | 'pompom' | 'rainbow' | 'bow';

export interface Piece {
  id: number;
  /** a plush toy wants to get into the pocket under the cloth */
  kind: 'button' | 'plush';
  /** −1: no colour (a rainbow ball, a toy) */
  color: number;
  power: Power;
}

export interface Pos {
  x: number;
  y: number;
}

export interface Cell {
  /** false: the moths have eaten the cloth, nothing holds here */
  cloth: boolean;
  piece: Piece | null;
  /** a hole under the button, 0 … 2 layers to darn */
  hole: number;
  /** a ball of yarn stands here instead of a button, 0 … 3 */
  yarn: number;
  /** a safety pin holds the button */
  pin: number;
  /** a moth sits here instead of a button */
  moth: boolean;
  /** still closed part of the zipper number zip − 1 */
  zip: number;
  /** one of the cells the big moth sits on */
  boss: boolean;
}

export interface Board {
  w: number;
  h: number;
  /** by rows, index = y · w + x */
  cells: Cell[];
}

/**
 * One character per cell:
 *   .  cloth                  #  nothing
 *   1 2  a hole               c C K  a ball of yarn for 1, 2, 3 hits
 *   l  pinned                 L  pinned over a hole
 *   o  a plush toy            m  a moth
 *   B  the big moth           d  a hole with a moth on it
 */
export interface Laid {
  board: Board;
  toys: Pos[];
}

export const bare = (cloth = true): Cell => ({ cloth, piece: null, hole: 0, yarn: 0, pin: 0, moth: false, zip: 0, boss: false });

export function lay(lines: readonly string[]): Laid {
  const h = lines.length;
  const w = Math.max(...lines.map((l) => l.length));
  const cells: Cell[] = [];
  const toys: Pos[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = lines[y]![x] ?? '#';
      const c = bare(ch !== '#');
      if (ch === '1' || ch === '2') c.hole = Number(ch);
      else if ('cCK'.includes(ch)) c.yarn = 'cCK'.indexOf(ch) + 1;
      else if (ch === 'l' || ch === 'L') {
        c.pin = 1;
        c.hole = ch === 'L' ? 1 : 0;
      } else if (ch === 'm' || ch === 'd') {
        c.moth = true;
        c.hole = ch === 'd' ? 1 : 0;
      } else if (ch === 'B') c.boss = true;
      else if (ch === 'o') toys.push({ x, y });
      else if (ch !== '.' && ch !== '#') throw new Error(`Unknown character "${ch}" in a layout`);
      cells.push(c);
    }
  }
  return { board: { w, h, cells }, toys };
}

export const inside = (b: Board, x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.w && y < b.h;
export const cellAt = (b: Board, x: number, y: number): Cell | undefined => (inside(b, x, y) ? b.cells[y * b.w + x] : undefined);
export const pieceAt = (b: Board, x: number, y: number): Piece | null => cellAt(b, x, y)?.piece ?? null;

/** Something other than a button takes the place. */
export const taken = (c: Cell): boolean => c.yarn > 0 || c.moth || c.zip > 0 || c.boss;
/** A cell that can hold a button right now. */
export const isOpen = (c: Cell | undefined): c is Cell => !!c && c.cloth && !taken(c);
/** A button that fingers can move. */
export function movable(b: Board, x: number, y: number): boolean {
  const c = cellAt(b, x, y);
  return isOpen(c) && c.piece !== null && c.pin === 0;
}
/** Only an ordinary button: nothing special, nothing on it. */
export const plain = (c: Cell): boolean => isOpen(c) && c.pin === 0 && c.piece?.kind === 'button' && c.piece.power === 'none';
/** Can it be a part of a row of the same colour? */
export const matchable = (p: Piece | null): p is Piece => !!p && p.kind === 'button' && p.power !== 'rainbow' && p.color >= 0;

export const near = (a: Pos, b: Pos): boolean => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
export const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function swap(b: Board, a: Pos, c: Pos): void {
  const one = b.cells[a.y * b.w + a.x]!;
  const two = b.cells[c.y * b.w + c.x]!;
  [one.piece, two.piece] = [two.piece, one.piece];
}

export const cloneBoard = (b: Board): Board => ({ w: b.w, h: b.h, cells: b.cells.map((c) => ({ ...c, piece: c.piece && { ...c.piece } })) });

/** The lowest cloth of every column (above the pocket), −1 where there is none. */
export const bottoms = (b: Board): number[] => edge(b, -1);
/** The highest cloth of every column, new buttons come here. */
export const tops = (b: Board): number[] => edge(b, 1);
function edge(b: Board, step: 1 | -1): number[] {
  return Array.from({ length: b.w }, (_, x) => {
    for (let y = step > 0 ? 0 : b.h - 1; y >= 0 && y < b.h; y += step) if (b.cells[y * b.w + x]!.cloth) return y;
    return -1;
  });
}

/** For tests and the console: colours as digits. */
export const picture = (b: Board): string[] =>
  Array.from({ length: b.h }, (_, y) =>
    b.cells
      .slice(y * b.w, (y + 1) * b.w)
      .map((c) => (!c.cloth ? '#' : c.yarn ? 'c' : c.moth ? 'm' : c.zip ? 'z' : c.boss ? 'B' : !c.piece ? '_' : c.piece.kind === 'plush' ? 'o' : c.piece.power === 'rainbow' ? '*' : String(c.piece.color)))
      .join(''),
  );
