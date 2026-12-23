/** Everything a move sets off: rows are sewn on, special things go off, holes get darned, the rest falls down. */
import { SIDES, isOpen, movable, plain, taken, type Board, type Cell, type Piece, type Pos, type Power } from './board';
import { under } from './bosses';
import { drop } from './fall';
import { findGroups, type Group } from './match';
import { mix } from './mix';
import { hasMove } from './moves';
import { makePiece, posOf, recount, wants, type Game } from './state';
import { familyOf, type Hit, type PocketStep, type SewStep, type Step } from './steps';

export const POINTS = {
  button: 10,
  hit: 20,
  toy: 150,
  made: { none: 0, needleH: 60, needleV: 60, pompom: 90, bow: 40, rainbow: 150 } as Record<Power, number>,
};

/** beats */
const T = { across: 0.3, fuse: 0.35, flight: 2.6, made: 0.25, throw: 3.2 };

/** squares of the radius of a pompom and of two of them */
const POMPOM = 4;
const POMPOMS = 12;
/** the big moth feels one thing at most this many times */
const ENOUGH = 3;

export type Effect =
  | { kind: 'needle'; dir: 'h' | 'v' }
  | { kind: 'pompom'; r2: number }
  | { kind: 'rainbow'; color: number | null }
  | { kind: 'bow'; carry: Power; n: number }
  | { kind: 'cross' }
  | { kind: 'grid' }
  | { kind: 'whole' }
  | { kind: 'all'; color: number; into: Power }
  | { kind: 'throw'; item: 'thimble' | 'pin'; n: number }
  | { kind: 'roll'; row: number }
  | { kind: 'stomp' };

export type Spark =
  | { do: 'set off'; x: number; y: number; t: number }
  | { do: 'effect'; x: number; y: number; t: number; what: Effect; eat: Pos[]; color: number };

export function effectOf(p: Power): Effect | null {
  switch (p) {
    case 'needleH':
      return { kind: 'needle', dir: 'h' };
    case 'needleV':
      return { kind: 'needle', dir: 'v' };
    case 'pompom':
      return { kind: 'pompom', r2: POMPOM };
    case 'rainbow':
      return { kind: 'rainbow', color: null };
    case 'bow':
      return { kind: 'bow', carry: 'none', n: 1 };
    default:
      return null;
  }
}

/** Two special things swapped with each other. */
export function together(a: Piece, b: Piece): { what: Effect; color: number } {
  const [fa, fb] = [familyOf(a.power), familyOf(b.power)];
  const has = (f: typeof fa): boolean => fa === f || fb === f;
  const other = (f: typeof fa): Piece => (fa === f ? b : a);
  if (fa === 'rainbow' && fb === 'rainbow') return { what: { kind: 'whole' }, color: -1 };
  if (has('rainbow')) return { what: { kind: 'all', color: other('rainbow').color, into: other('rainbow').power }, color: other('rainbow').color };
  if (fa === 'needle' && fb === 'needle') return { what: { kind: 'cross' }, color: a.color };
  if (has('needle') && has('pompom')) return { what: { kind: 'grid' }, color: a.color };
  if (fa === 'pompom' && fb === 'pompom') return { what: { kind: 'pompom', r2: POMPOMS }, color: a.color };
  if (fa === 'bow' && fb === 'bow') return { what: { kind: 'bow', carry: 'none', n: 3 }, color: a.color };
  return { what: { kind: 'bow', carry: other('bow').power, n: 1 }, color: other('bow').color };
}

/** How much a hit helps in this cell. */
export function worth(g: Game, i: number): number {
  const b = g.board;
  const c = b.cells[i]!;
  if (!c.cloth) return 0;
  if (c.boss) return 90;
  if (c.moth) return wants(g, 'moth') ? 85 : 60;
  if (c.zip) return g.zips[c.zip - 1]!.cells[g.zips[c.zip - 1]!.at] === i ? (wants(g, 'zip') ? 80 : 56) : 0;
  if (c.yarn) return wants(g, 'yarn') ? 75 : 46;
  if (c.piece?.kind !== 'button') return 0;
  if (c.pin) return wants(g, 'pin') ? 70 : 42;
  if (c.hole) return wants(g, 'hole') ? 65 : 12;
  if (i >= b.w && b.cells[i - b.w]!.piece?.kind === 'plush') return 50;
  if (g.goals.some((x) => x.kind === 'color' && x.left > 0 && x.color === c.piece!.color)) return 30;
  return 10;
}

export function commonest(g: Game): number {
  const n = new Map<number, number>();
  for (const c of g.board.cells) if (c.piece?.kind === 'button' && c.piece.color >= 0) n.set(c.piece.color, (n.get(c.piece.color) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
}

interface Ev {
  t: number;
  n: number;
  kind: 'hit' | 'beside' | 'act';
  x: number;
  y: number;
  /** which popup gets the points */
  src: number;
  what?: Effect;
  color?: number;
  into?: Pos;
}

/** Events in the order of time. */
class Queue {
  private readonly a: Ev[] = [];
  get size(): number {
    return this.a.length;
  }
  private before(i: number, j: number): boolean {
    const [p, q] = [this.a[i]!, this.a[j]!];
    return p.t < q.t || (p.t === q.t && p.n < q.n);
  }
  private flip(i: number, j: number): void {
    [this.a[i], this.a[j]] = [this.a[j]!, this.a[i]!];
  }
  push(e: Ev): void {
    let i = this.a.push(e) - 1;
    for (let p = (i - 1) >> 1; i > 0 && this.before(i, p); p = (i - 1) >> 1) {
      this.flip(i, p);
      i = p;
    }
  }
  pop(): Ev {
    const top = this.a[0]!;
    const end = this.a.pop()!;
    if (this.a.length) {
      this.a[0] = end;
      for (let i = 0; ; ) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < this.a.length && this.before(c, m)) m = c;
        if (m === i) break;
        this.flip(i, m);
        i = m;
      }
    }
    return top;
  }
}

/** One wave: all rows at once and everything they set off. */
class Wave {
  readonly step: SewStep;
  private readonly b: Board;
  private readonly queue = new Queue();
  private n = 0;
  private readonly times: number;
  /** just born, nothing may touch it in this wave */
  private readonly safe = new Set<number>();
  private readonly darned = new Set<number>();
  private readonly nudged = new Set<number>();
  /** cells somebody already aims at */
  private readonly aimed = new Set<number>();
  private readonly felt = new Map<number, Set<number>>();

  constructor(
    private readonly g: Game,
    groups: Group[],
    sparks: readonly Spark[],
    cascade: number,
    /** a pet and the end of the game do not wind the wheel up */
    private readonly winds: boolean,
  ) {
    this.b = g.board;
    this.times = Math.min(cascade, 8);
    this.step = { do: 'sew', cascade, groups, gone: [], fx: [], hits: [], made: [], turned: [], points: [], score: 0, length: 0 };
    for (const group of groups) this.sew(group);
    for (const s of sparks) this.light(s);
    for (let guard = 0; this.queue.size && guard < 20000; guard++) {
      const e = this.queue.pop();
      this.step.length = Math.max(this.step.length, e.t);
      if (e.kind === 'act') this.act(e);
      else this.hit(e);
    }
    for (const f of this.step.fx) if ('arrive' in f) this.step.length = Math.max(this.step.length, f.arrive);
    this.step.points = this.step.points.filter((p) => p.value > 0);
    recount(g);
  }

  private put(kind: Ev['kind'], t: number, x: number, y: number, src: number, more: Partial<Ev> = {}): void {
    if (x < 0 || y < 0 || x >= this.b.w || y >= this.b.h) return;
    if (kind === 'hit') this.aimed.add(y * this.b.w + x);
    this.queue.push({ kind, t, x, y, src, n: this.n++, ...more });
  }
  private label(x: number, y: number, t: number): number {
    return this.step.points.push({ x, y, t, value: 0 }) - 1;
  }
  private gain(points: number, src: number): void {
    this.g.score += points;
    this.step.score += points;
    const label = this.step.points[src];
    if (label) label.value += points;
  }
  private note(i: number, t: number, what: Hit['what'], left: number, src: number, zip?: number): void {
    this.step.hits.push({ ...posOf(this.b, i), t, what, left, ...(zip === undefined ? {} : { zip }) });
    this.gain(POINTS.hit, src);
  }

  private sew(group: Group): void {
    const { b, g } = this;
    const { cells, at, power } = group;
    const src = this.label(cells.reduce((n, p) => n + p.x, 0) / cells.length, cells.reduce((n, p) => n + p.y, 0) / cells.length, 0);
    if (at && power !== 'none') {
      const i = at.y * b.w + at.x;
      const old = b.cells[i]!.piece!;
      this.goalsFor(old);
      const piece = { ...makePiece(g, power === 'rainbow' ? -1 : group.color), power };
      b.cells[i]!.piece = piece;
      this.safe.add(piece.id);
      this.step.made.push({ piece: { ...piece }, x: at.x, y: at.y, t: T.made, from: old.id });
      g.counts.made[familyOf(power)!]++;
      g.counts.sewn++;
      this.gain(POINTS.made[power] + POINTS.button * this.times, src);
      this.darn(i, 0, src);
    }
    for (const p of cells) {
      if (!(at && p.x === at.x && p.y === at.y)) this.put('hit', 0, p.x, p.y, src, at ? { into: at } : {});
      for (const [dx, dy] of SIDES) {
        const [nx, ny] = [p.x + dx, p.y + dy];
        const i = ny * b.w + nx;
        if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h || this.nudged.has(i)) continue;
        const c = b.cells[i]!;
        // a zipper gives way only at the slider
        if (!taken(c) || (c.zip && g.zips[c.zip - 1]!.cells[g.zips[c.zip - 1]!.at] !== i)) continue;
        this.nudged.add(i);
        this.put('beside', 0.05, nx, ny, src);
      }
    }
  }

  private light(s: Spark): void {
    const src = this.label(s.x, s.y, s.t);
    if (s.do === 'set off') return this.put('hit', s.t, s.x, s.y, src);
    for (const p of s.eat) this.remove(p.y * this.b.w + p.x, s.t, src, false, s.eat.length > 1 ? { x: s.x, y: s.y } : undefined);
    this.put('act', s.t + T.fuse, s.x, s.y, src, { what: s.what, color: s.color });
    if (s.eat.length > 1) this.g.counts.combos++;
  }

  private goalsFor(p: Piece): void {
    for (const goal of this.g.goals) {
      if (goal.kind === 'color' && p.kind === 'button' && p.color === goal.color) goal.left = Math.max(0, goal.left - 1);
      if (goal.kind === 'power' && familyOf(p.power) === goal.family) goal.left = Math.max(0, goal.left - 1);
    }
    const { pet } = this.g;
    if (pet && this.winds) pet.charge = Math.min(pet.need, pet.charge + 1);
  }

  private darn(i: number, t: number, src: number): void {
    const c = this.b.cells[i]!;
    if (!c.hole || this.darned.has(i)) return;
    this.darned.add(i);
    c.hole--;
    this.note(i, t, 'hole', c.hole, src);
  }

  private remove(i: number, t: number, src: number, goesOff: boolean, into?: Pos): void {
    const c = this.b.cells[i]!;
    const p = c.piece;
    if (!p) return;
    c.piece = null;
    const at = posOf(this.b, i);
    this.step.gone.push({ id: p.id, ...at, t, color: p.color, power: p.power, ...(into ? { into } : {}) });
    this.g.counts.sewn++;
    this.goalsFor(p);
    this.gain(POINTS.button * this.times, src);
    this.darn(i, t, src);
    const family = familyOf(p.power);
    if (!family) return;
    this.g.counts.used[family]++;
    const what = goesOff ? effectOf(p.power) : null;
    if (what) this.put('act', t + T.fuse, at.x, at.y, this.label(at.x, at.y, t), { what, color: p.color });
  }

  private hit(e: Ev): void {
    const { b, g } = this;
    const i = e.y * b.w + e.x;
    const c = b.cells[i]!;
    if (!c.cloth) return;
    if (c.yarn) {
      c.yarn--;
      return this.note(i, e.t, 'yarn', c.yarn, e.src);
    }
    if (c.moth) {
      c.moth = false;
      g.scared = true;
      g.counts.moths++;
      return this.note(i, e.t, 'moth', 0, e.src);
    }
    if (c.zip) {
      const n = c.zip - 1;
      const z = g.zips[n]!;
      const slider = z.cells[z.at]!;
      b.cells[slider]!.zip = 0;
      z.at++;
      return this.note(slider, e.t, 'zip', z.cells.length - z.at, e.src, n);
    }
    if (c.boss) return this.hurt(i, e);
    if (e.kind === 'beside') return;
    const p = c.piece;
    if (!p || p.kind === 'plush' || this.safe.has(p.id)) return;
    if (c.pin) {
      c.pin--;
      return this.note(i, e.t, 'pin', c.pin, e.src);
    }
    this.remove(i, e.t, e.src, true, e.into);
  }

  /** Every cell of his that is hit hurts, but one thing three times at most. */
  private hurt(i: number, e: Ev): void {
    const { boss } = this.g;
    if (!boss || boss.hp <= 0) return;
    const spots = this.felt.get(e.src) ?? new Set();
    this.felt.set(e.src, spots);
    if (spots.has(i) || spots.size >= ENOUGH) return;
    spots.add(i);
    boss.hp--;
    this.note(i, e.t, 'boss', boss.hp, e.src);
    if (boss.hp === 0) for (const k of under(this.b, boss)) this.b.cells[k]!.boss = false;
  }

  /** The best place for something that chooses by itself. */
  private aim(): Pos | null {
    let best = 0;
    let list: number[] = [];
    this.b.cells.forEach((c, i) => {
      if (this.aimed.has(i) || (c.piece && this.safe.has(c.piece.id))) return;
      const w = worth(this.g, i);
      if (w > best) [best, list] = [w, [i]];
      else if (w && w === best) list.push(i);
    });
    if (!list.length) return null;
    const i = this.g.rng.pick(list);
    this.aimed.add(i);
    return posOf(this.b, i);
  }

  private across(dir: 'h' | 'v', x: number, y: number, t: number, src: number, color: number): void {
    this.step.fx.push({ kind: 'needle', dir, x, y, t, color });
    this.put('hit', t, x, y, src);
    for (let d = 1; d < (dir === 'h' ? this.b.w : this.b.h); d++)
      for (const k of [-d, d]) this.put('hit', t + d * T.across, dir === 'h' ? x + k : x, dir === 'v' ? y + k : y, src);
  }

  private of(color: number, f: (c: Cell) => boolean, x: number, y: number): Pos[] {
    const out: Pos[] = [];
    this.b.cells.forEach((c, i) => c.cloth && c.piece?.kind === 'button' && c.piece.color === color && f(c) && out.push(posOf(this.b, i)));
    return out.sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));
  }

  private act(e: Ev): void {
    const what = e.what!;
    const { x, y, t, src } = e;
    const color = e.color ?? -1;
    const { b, step } = this;
    switch (what.kind) {
      case 'needle':
        return this.across(what.dir, x, y, t, src, color);
      case 'cross':
        this.across('h', x, y, t, src, color);
        return this.across('v', x, y, t, src, color);
      case 'grid':
        for (let d = -1; d <= 1; d++) {
          if (y + d >= 0 && y + d < b.h) this.across('h', x, y + d, t, src, color);
          if (x + d >= 0 && x + d < b.w) this.across('v', x + d, y, t, src, color);
        }
        return;
      case 'pompom': {
        const r = Math.floor(Math.sqrt(what.r2));
        step.fx.push({ kind: 'pompom', x, y, t, radius: Math.sqrt(what.r2) + 0.5, color });
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= what.r2) this.put('hit', t + 0.15 + Math.sqrt(d2) * 0.1, x + dx, y + dy, src);
          }
        return;
      }
      case 'rainbow': {
        const c = what.color ?? commonest(this.g);
        const targets = this.of(c, (q) => q.piece!.power !== 'rainbow', x, y);
        step.fx.push({ kind: 'rainbow', x, y, t, color: c, targets });
        targets.forEach((p, k) => this.put('hit', t + 0.6 + k * 0.05, p.x, p.y, src));
        return;
      }
      case 'all': {
        const targets = this.of(what.color, (q) => q.pin === 0 && q.piece!.power === 'none', x, y);
        step.fx.push({ kind: 'rainbow', x, y, t, color: what.color, targets });
        targets.forEach((p, k) => {
          const piece = b.cells[p.y * b.w + p.x]!.piece!;
          piece.power = familyOf(what.into) === 'needle' ? (this.g.rng.next() < 0.5 ? 'needleH' : 'needleV') : what.into;
          step.turned.push({ id: piece.id, ...p, t: t + 0.5 + k * 0.05, power: piece.power, color: piece.color });
          this.put('hit', t + 1.6 + k * 0.16, p.x, p.y, src);
        });
        return;
      }
      case 'whole':
        this.g.counts.whole++;
        step.fx.push({ kind: 'whole', x, y, t });
        b.cells.forEach((_, i) => {
          const p = posOf(b, i);
          this.put('hit', t + 0.4 + Math.hypot(p.x - x, p.y - y) * 0.12, p.x, p.y, src);
        });
        return;
      case 'bow':
        this.put('hit', t + 0.05, x, y, src);
        for (const [dx, dy] of SIDES) this.put('hit', t + 0.1, x + dx, y + dy, src);
        for (let k = 0; k < what.n; k++) {
          const to = this.aim();
          if (!to) return;
          const arrive = t + T.flight + k * 0.3;
          step.fx.push({ kind: 'bow', x, y, t: t + k * 0.3, to, arrive, color, carry: what.carry });
          const load = effectOf(what.carry);
          if (load) this.put('act', arrive, to.x, to.y, src, { what: load, color });
          else this.put('hit', arrive, to.x, to.y, src);
        }
        return;
      case 'throw':
        for (let k = 0; k < what.n; k++) {
          const to = this.aim();
          if (!to) return;
          const arrive = t + T.throw + k * 1.1;
          step.fx.push({ kind: 'throw', item: what.item, t: t + k * 1.1, to, arrive });
          this.put('hit', arrive, to.x, to.y, this.label(to.x, to.y, arrive));
        }
        return;
      case 'roll':
        step.fx.push({ kind: 'roll', row: what.row, t });
        for (let k = 0; k < b.w; k++) this.put('hit', t + 1 + k * 0.55, k, what.row, src);
        return;
      case 'stomp':
        step.fx.push({ kind: 'stomp', t });
        b.cells.forEach((c, i) => {
          if (!c.cloth) return;
          const p = posOf(b, i);
          const low = p.y === this.g.exits[p.x];
          const slider = c.zip > 0 && this.g.zips[c.zip - 1]!.cells[this.g.zips[c.zip - 1]!.at] === i;
          if (low || slider || c.yarn || c.moth || c.boss || c.pin) this.put('hit', t + 0.5 + (b.h - p.y) * 0.18, p.x, p.y, src);
        });
    }
  }
}

// ---------------------------------------------------------------- what comes after: falling, the pocket, the next wave

function newcomer(g: Game, sent: { toy: boolean }): Piece {
  const t = g.toys;
  if (
    t && !sent.toy && t.sent < t.total && t.sent - t.home < t.atOnce && g.moves - t.last >= Math.max(1, t.gap) &&
    // in a random column, but surely when the stitches are running out
    (g.rng.next() < 0.35 || (g.stitches !== null && g.stitches <= (t.total - t.sent) * 5 + 2))
  ) {
    t.sent++;
    t.last = g.moves;
    sent.toy = true;
    return makePiece(g, -1, 'plush');
  }
  return makePiece(g, g.rng.pick(g.palette));
}

/** Toys at the lower edge jump into the pocket. */
export function pocket(g: Game): PocketStep | null {
  const b = g.board;
  const toys: PocketStep['toys'] = [];
  g.exits.forEach((y, x) => {
    const c = y < 0 ? null : b.cells[y * b.w + x]!;
    if (c?.piece?.kind !== 'plush') return;
    toys.push({ id: c.piece.id, x, y });
    c.piece = null;
  });
  if (!toys.length) return null;
  const score = toys.length * POINTS.toy;
  g.score += score;
  g.counts.toys += toys.length;
  if (g.toys) g.toys.home += toys.length;
  for (const goal of g.goals) if (goal.kind === 'plush') goal.left = Math.max(0, goal.left - toys.length);
  recount(g);
  return { do: 'pocket', toys, score };
}

export function settle(g: Game, steps: Step[]): void {
  const sent = { toy: false };
  for (let k = 0; k < 30; k++) {
    const fall = drop(g.board, () => newcomer(g, sent));
    if (fall.moves.length || fall.fresh.length) steps.push(fall);
    const home = pocket(g);
    if (!home) return;
    steps.push(home);
  }
}

/** Waves one after another until the board is quiet. Returns how many there were. */
export function resolve(g: Game, steps: Step[], groups: Group[], sparks: readonly Spark[] = [], winds = true): number {
  let chain = 0;
  while ((groups.length || sparks.length) && chain < 60) {
    chain++;
    steps.push(new Wave(g, groups, sparks, chain, winds).step);
    settle(g, steps);
    groups = findGroups(g.board);
    sparks = [];
  }
  g.counts.chain = Math.max(g.counts.chain, chain);
  if (!hasMove(g.board)) steps.push(mix(g));
  return chain;
}

/** Ordinary buttons somewhere on the board in a random order. */
export const plains = (g: Game): Pos[] => {
  const out: Pos[] = [];
  g.board.cells.forEach((c, i) => plain(c) && out.push(posOf(g.board, i)));
  return g.rng.shuffle(out);
};
export { isOpen, movable };
