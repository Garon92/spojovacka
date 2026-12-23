/** Moves of the player, of the moths, of the pet in the wheel and the end of the game. */
import { SIDES, cellAt, isOpen, movable, near, pieceAt, plain, swap, type Cell, type Pos, type Power } from './board';
import { BOSSES, under } from './bosses';
import { findGroups } from './match';
import { mix } from './mix';
import { hasMove, type Move } from './moves';
import { commonest, plains, resolve, settle, together, worth, type Spark } from './sew';
import { isWon, posOf, recount, type Game } from './state';
import type { BossStep, MothStep, Result, Step, Turned } from './steps';

/** Points for a stitch that was not needed. */
export const SAVED = 100;

const nothing = (steps: Step[] = []): Result => ({ ok: false, steps, gained: 0, chain: 0 });
const at = (g: Game, p: Pos): Cell => g.board.cells[p.y * g.board.w + p.x]!;

export function allowed(g: Game, m: Move): boolean {
  if (g.stitches !== null && g.stitches <= 0) return false;
  const b = g.board;
  if (m.do === 'tap') return movable(b, m.a.x, m.a.y) && pieceAt(b, m.a.x, m.a.y)!.power !== 'none';
  return near(m.a, m.b) && movable(b, m.a.x, m.a.y) && movable(b, m.b.x, m.b.y);
}

/** Do a move and everything after it. A swap that makes nothing comes back as { ok: false } with the way back. */
export function play(g: Game, m: Move): Result {
  if (!allowed(g, m)) return nothing();
  const b = g.board;
  const before = g.score;
  const steps: Step[] = [];
  const sparks: Spark[] = [];
  let groups: ReturnType<typeof findGroups> = [];

  if (m.do === 'tap') sparks.push({ do: 'set off', ...m.a, t: 0 });
  else {
    const one = pieceAt(b, m.a.x, m.a.y)!;
    const two = pieceAt(b, m.b.x, m.b.y)!;
    swap(b, m.a, m.b);
    groups = findGroups(b, [m.b, m.a]);
    const [s1, s2] = [one.power !== 'none', two.power !== 'none'];
    const back = !s1 && !s2 && !groups.length;
    steps.push({ do: 'swap', a: m.a, b: m.b, ida: one.id, idb: two.id, back });
    if (back) {
      swap(b, m.a, m.b);
      return nothing(steps);
    }
    if (s1 && s2) sparks.push({ do: 'effect', ...m.b, t: 0, ...together(one, two), eat: [m.b, m.a] });
    else if (s1 || s2) {
      const [here, special, other] = s1 ? [m.b, one, two] : [m.a, two, one];
      if (special.power === 'rainbow' && other.kind === 'button') sparks.push({ do: 'effect', ...here, t: 0, what: { kind: 'rainbow', color: other.color }, eat: [here], color: -1 });
      else sparks.push({ do: 'set off', ...here, t: 0 });
    }
  }
  g.moves++;
  if (g.stitches !== null) g.stitches--;
  g.scared = false;
  let chain = resolve(g, steps, groups, sparks);
  if (!isWon(g)) chain = Math.max(chain, answer(g, steps));
  return { ok: true, steps, gained: g.score - before, chain };
}

/** The other side has its turn. Returns the length of a chain it set off. */
function answer(g: Game, steps: Step[]): number {
  const { boss } = g;
  if (!g.scared) {
    const step = nibble(g);
    if (step) steps.push(step);
  }
  let chain = 0;
  if (boss && boss.hp > 0 && --boss.wait <= 0) {
    boss.wait = BOSSES[boss.id].every;
    const step = rage(g);
    if (step) {
      steps.push(step);
      settle(g, steps);
      chain = resolve(g, steps, findGroups(g.board));
    }
  }
  if (!hasMove(g.board)) steps.push(mix(g));
  recount(g);
  return chain;
}

/** Nobody chased the moths away, so one of them eats a button next to it and there are two. */
function nibble(g: Game): MothStep | null {
  const b = g.board;
  const bites: [number, number][] = [];
  b.cells.forEach((c, i) => {
    if (!c.moth) return;
    const p = posOf(b, i);
    for (const [dx, dy] of SIDES) {
      const c2 = cellAt(b, p.x + dx, p.y + dy);
      if (c2 && plain(c2)) bites.push([i, (p.y + dy) * b.w + p.x + dx]);
    }
  });
  if (!bites.length || b.cells.filter((c) => c.moth).length > b.cells.length * 0.4) return null;
  const [from, to] = g.rng.pick(bites);
  const c = b.cells[to]!;
  const ate = c.piece!.id;
  c.piece = null;
  c.moth = true;
  return { do: 'moth', from: posOf(b, from), to: posOf(b, to), ate };
}

/** The big moth does what it can. */
function rage(g: Game): BossStep | null {
  const boss = g.boss!;
  const b = g.board;
  const { acts } = BOSSES[boss.id];
  const act = acts[boss.turn++ % acts.length]!;
  const from = { x: boss.x, y: boss.y };
  if (act.do === 'hop') {
    const free = b.cells
      .map((_, i) => posOf(b, i))
      .filter((p) => p.x < b.w - 1 && p.y < b.h - 1 && Math.hypot(p.x - boss.x, p.y - boss.y) >= 2.5 && under(b, p).every((i) => plain(b.cells[i]!) && !b.cells[i]!.hole));
    if (!free.length) return null;
    const to = g.rng.pick(free);
    for (const i of under(b, boss)) b.cells[i]!.boss = false;
    const ate = under(b, to).map((i) => {
      const id = b.cells[i]!.piece!.id;
      Object.assign(b.cells[i]!, { piece: null, boss: true });
      return { ...posOf(b, i), id, layers: 0 };
    });
    Object.assign(boss, to);
    return { do: 'boss', act: 'hop', from, at: ate, to };
  }
  const layers = act.do === 'yarn' ? act.layers : 1;
  const spots = plains(g)
    .filter((p) => !at(g, p).hole)
    .slice(0, act.n)
    .map((p) => ({ ...p, id: at(g, p).piece!.id, layers }));
  if (!spots.length) return null;
  for (const p of spots) {
    const c = at(g, p);
    if (act.do === 'pin') c.pin = 1;
    else {
      c.piece = null;
      if (act.do === 'yarn') c.yarn = layers;
      else c.moth = true;
    }
  }
  return { do: 'boss', act: act.do, from, at: spots };
}

// ---------------------------------------------------------------- the pet in the wheel

export const ready = (g: Game): boolean => !!g.pet && g.pet.charge >= g.pet.need;

/** The pet helps. It costs no stitch and the moths do not notice. */
export function help(g: Game): Result {
  if (!ready(g) || !g.pet) return nothing();
  const b = g.board;
  const before = g.score;
  const steps: Step[] = [{ do: 'pet', id: g.pet.id }];
  g.pet.charge = 0;
  const middle = { x: Math.floor(b.w / 2), y: Math.floor(b.h / 2) };
  const effect = (what: Extract<Spark, { do: 'effect' }>['what']): number => resolve(g, steps, [], [{ do: 'effect', ...middle, t: 0, what, eat: [], color: -1 }], false);
  const turn = (list: [Pos, Power, number?][]): number => {
    const turned: Turned[] = list.map(([p, power, color], k) => {
      const piece = at(g, p).piece!;
      piece.power = power;
      piece.color = power === 'rainbow' ? -1 : (color ?? piece.color);
      return { id: piece.id, ...p, t: k * 1.2, power, color: piece.color };
    });
    if (turned.length) steps.push({ do: 'turn', by: g.pet!.id, turned, score: 0, stitches: 0 });
    return resolve(g, steps, findGroups(b), [], false);
  };
  /** the line where a hit through all its cells helps most */
  const best = (lines: number, length: number, cell: (line: number, k: number) => number): number => {
    const sums = Array.from({ length: lines }, (_, line) => Array.from({ length }, (_, k) => worth(g, cell(line, k))).reduce((n, w) => n + w, 0));
    return sums.indexOf(Math.max(...sums));
  };
  const row = best(b.h, b.w, (y, x) => y * b.w + x);
  let chain = 0;
  switch (g.pet.id) {
    case 'myska':
      chain = effect({ kind: 'throw', item: 'thimble', n: 3 });
      break;
    case 'jezek':
      chain = effect({ kind: 'throw', item: 'pin', n: 5 });
      break;
    case 'kocka':
      chain = effect({ kind: 'roll', row });
      break;
    case 'dino':
      chain = effect({ kind: 'stomp' });
      break;
    case 'krecek': {
      const column = best(b.w, b.h, (x, y) => y * b.w + x);
      const all = plains(g);
      const h = all.find((p) => p.y === row) ?? all[0];
      const v = all.find((p) => p.x === column && p !== h) ?? all.find((p) => p !== h);
      chain = turn([...(h ? [[h, 'needleH'] as [Pos, Power]] : []), ...(v ? [[v, 'needleV'] as [Pos, Power]] : [])]);
      break;
    }
    case 'pes': {
      const spot = plains(g).sort((p, q) => Math.hypot(p.x - middle.x, p.y - middle.y) - Math.hypot(q.x - middle.x, q.y - middle.y))[0];
      if (spot) chain = turn([[spot, 'rainbow']]);
      break;
    }
    case 'zajic': {
      steps.push(mix(g));
      const [p, q] = plains(g);
      chain = turn([...(p ? [[p, 'pompom'] as [Pos, Power]] : []), ...(q ? [[q, 'bow'] as [Pos, Power]] : [])]);
      break;
    }
    case 'liska': {
      const goal = g.goals.filter((x) => x.kind === 'color' && x.left > 0).sort((p, q) => q.left - p.left)[0];
      const color = goal?.color ?? commonest(g);
      const beside = (p: Pos): number => SIDES.filter(([dx, dy]) => pieceAt(b, p.x + dx, p.y + dy)?.color === color).length;
      const spots = plains(g).filter((p) => at(g, p).piece!.color !== color).sort((p, q) => beside(q) - beside(p)).slice(0, 8);
      chain = turn(spots.map((p) => [p, 'none', color]));
    }
  }
  recount(g);
  return { ok: true, steps, gained: g.score - before, chain };
}

// ---------------------------------------------------------------- the end

/** Stitches that were not needed turn into needles and pompoms and everything special goes off. */
export function finale(g: Game): Result {
  if (!isWon(g)) return nothing();
  const steps: Step[] = [];
  const before = g.score;
  const b = g.board;
  let chain = 0;
  const left = g.stitches ?? 0;
  if (left > 0) {
    const spots = plains(g).slice(0, Math.min(left, 12));
    const turned = spots.map((p, k): Turned => {
      const piece = at(g, p).piece!;
      piece.power = k % 4 === 3 ? 'pompom' : g.rng.next() < 0.5 ? 'needleH' : 'needleV';
      return { id: piece.id, ...p, t: k * 0.9, power: piece.power, color: piece.color };
    });
    g.score += left * SAVED;
    g.stitches = 0;
    steps.push({ do: 'turn', by: 'end', turned, score: left * SAVED, stitches: left });
    chain = resolve(g, steps, [], turned.map((t, k) => ({ do: 'set off', x: t.x, y: t.y, t: 1 + k * 0.9 })), false);
  }
  for (let round = 0; round < 5; round++) {
    const sparks: Spark[] = [];
    b.cells.forEach((c, i) => isOpen(c) && c.piece && c.piece.power !== 'none' && sparks.push({ do: 'set off', ...posOf(b, i), t: sparks.length * 0.6 }));
    if (!sparks.length) break;
    chain = Math.max(chain, resolve(g, steps, [], sparks, false));
  }
  recount(g);
  return { ok: true, steps, gained: g.score - before, chain };
}
