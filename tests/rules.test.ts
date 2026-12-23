import { describe, expect, it } from 'vitest';
import { cloneBoard, isOpen, picture } from '../src/game/board';
import { drop } from '../src/game/fall';
import { findGroups } from '../src/game/match';
import { mix } from '../src/game/mix';
import { hasMove } from '../src/game/moves';
import { finale, help, play } from '../src/game/play';
import { bossOf } from '../src/game/bosses';
import { PETS } from '../src/game/pets';
import { isLost, isWon, recount, type Game } from '../src/game/state';
import type { Step } from '../src/game/steps';
import { cell, first, full, game, Mirror, sews, spots } from './helpers';

const swap = (g: Game, ax: number, ay: number, bx: number, by: number) => play(g, { do: 'swap', a: { x: ax, y: ay }, b: { x: bx, y: by } });
const tap = (g: Game, x: number, y: number) => play(g, { do: 'tap', a: { x, y } });
const kinds = (steps: Step[]): string[] => first(steps).fx.map((f) => f.kind + ('dir' in f ? f.dir : ''));
const goal = (g: Game, kind: 'hole' | 'yarn' | 'pin' | 'moth' | 'zip' | 'boss'): Game => {
  g.goals.push({ kind, need: 0, left: 0 });
  recount(g);
  return g;
};

describe('swapping', () => {
  it('goes back when it makes nothing and costs no stitch', () => {
    const g = game(['0123', '1230', '2301', '3012'], { stitches: 5 });
    const before = picture(g.board);
    const r = swap(g, 0, 0, 1, 0);
    expect(r.ok).toBe(false);
    expect(r.steps).toEqual([expect.objectContaining({ do: 'swap', back: true })]);
    expect(picture(g.board)).toEqual(before);
    expect(g.stitches).toBe(5);
  });
  it('refuses far buttons and pinned ones', () => {
    const g = game(['0120', '1201']);
    expect(swap(g, 0, 0, 2, 0).steps).toEqual([]);
    cell(g, 0, 0).pin = 1;
    expect(swap(g, 0, 0, 1, 0).steps).toEqual([]);
  });
  it('sews three on, counts, refills and leaves no ready row behind', () => {
    const g = game(['0102', '2013', '3324', '4435']);
    const r = swap(g, 1, 0, 1, 1);
    expect(r.ok).toBe(true);
    expect(g.stitches).toBe(19);
    expect(g.score).toBeGreaterThanOrEqual(30);
    expect(full(g)).toBe(true);
    expect(findGroups(g.board)).toEqual([]);
  });
});

describe('what grows out of bigger groups', () => {
  const power = (rows: string[]) => findGroups(game(rows).board).map((x) => x.power);
  it('four, five, corner, cross and square', () => {
    expect(power(['0000', '1212'])).toEqual(['needleV']);
    expect(power(['01', '02', '01', '02'])).toEqual(['needleH']);
    expect(power(['00000', '12121'])).toEqual(['rainbow']);
    expect(power(['000', '012', '021'])).toEqual(['pompom']);
    expect(power(['102', '000', '201'])).toEqual(['pompom']);
    expect(power(['00', '00'])).toEqual(['bow']);
    expect(power(['0012', '0021', '1200'])).toEqual(['bow']);
  });
  it('is born where the finger was', () => {
    const g = game(['00102', '12021', '23132', '31213'], { seed: 1 });
    const { made } = first(swap(g, 2, 1, 2, 0).steps);
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ x: 2, y: 0, piece: { power: 'needleV', color: 0 } });
  });
});

describe('special things', () => {
  it('a needle takes a row or a column', () => {
    const h = game(['01234', '12H40', '23401', '34012']);
    const r = tap(h, 2, 1);
    for (let x = 0; x < 5; x++) expect(spots(first(r.steps)).has(`${x},1`)).toBe(true);
    const v = game(['0123', '1V30', '2301', '3012']);
    const q = tap(v, 1, 1);
    for (let y = 0; y < 4; y++) expect(spots(first(q.steps)).has(`1,${y}`)).toBe(true);
  });
  it('a pompom takes thirteen', () => {
    const g = game(['0123401', '1234012', '2340123', '340P234', '4012340', '0123401', '1234012']);
    const s = spots(first(tap(g, 3, 3).steps));
    expect(s.size).toBe(13);
    expect(s.has('3,1') && s.has('5,3') && s.has('2,2')).toBe(true);
    expect(s.has('1,1')).toBe(false);
  });
  it('a rainbow takes the whole colour of the button it is swapped with', () => {
    const g = game(['0123', '1*30', '2301', '3012']);
    const threes = g.board.cells.filter((c) => c.piece?.color === 3).map((c) => c.piece!.id);
    const s = first(swap(g, 1, 1, 2, 1).steps);
    expect(s.fx[0]).toMatchObject({ kind: 'rainbow', color: 3 });
    for (const id of threes) expect(s.gone.some((p) => p.id === id)).toBe(true);
  });
  it('a bow flies where it is needed', () => {
    const g = goal(game(['01230', '12301', '23M12', '30123', '0123c']), 'yarn');
    const s = first(tap(g, 2, 2).steps);
    for (const p of ['2,2', '1,2', '3,2', '2,1', '2,3']) expect(spots(s).has(p)).toBe(true);
    expect(s.fx.find((f) => f.kind === 'bow')).toMatchObject({ to: { x: 4, y: 4 } });
    expect(isWon(g)).toBe(true);
  });
  it('one sets off another', () => {
    const g = game(['01234', '1V340', '23401', '3H012', '40123']);
    const r = tap(g, 1, 1);
    expect(kinds(r.steps)).toEqual(['needlev', 'needleh']);
    for (let x = 0; x < 5; x++) expect(spots(first(r.steps)).has(`${x},3`)).toBe(true);
  });
  it('a swap with an ordinary button sets it off in its new place', () => {
    const g = game(['0123', '1H30', '2301', '3012']);
    expect(first(swap(g, 1, 1, 1, 2).steps).fx[0]).toMatchObject({ kind: 'needle', dir: 'h', y: 2 });
  });
});

describe('two special things together', () => {
  const seven = (row: string) => game(['0123401', '1234012', '2340123', row, '4012340', '0123401', '1234012']);
  it('needles make a cross, with a pompom three rows and columns', () => {
    const cross = game(['01234', '12340', '2HV31', '34012', '40123']);
    const s = spots(first(swap(cross, 1, 2, 2, 2).steps));
    for (let i = 0; i < 5; i++) expect(s.has(`${i},2`) && s.has(`2,${i}`)).toBe(true);
    expect(cross.counts.combos).toBe(1);
    const g = seven('341HP34');
    expect(kinds(swap(g, 3, 3, 4, 3).steps).filter((k) => k.startsWith('needle'))).toHaveLength(6);
  });
  it('two pompoms make a big one', () => {
    expect(first(swap(seven('341PP34'), 3, 3, 4, 3).steps).gone.length).toBeGreaterThan(25);
  });
  it('a rainbow turns the whole colour into the other thing', () => {
    const g = game(['01234', '12340', '2*H01', '34012', '40123']);
    const s = first(swap(g, 1, 2, 2, 2).steps);
    expect(s.turned).toHaveLength(5);
    expect(s.turned.every((t) => t.power.startsWith('needle'))).toBe(true);
    expect(s.fx.filter((f) => f.kind === 'needle').length).toBeGreaterThanOrEqual(5);
  });
  it('two rainbows take everything', () => {
    const g = game(['0123', '1**0', '2301', '3012']);
    expect(first(swap(g, 1, 1, 2, 1).steps).gone).toHaveLength(16);
    expect(g.counts.whole).toBe(1);
  });
  it('a bow carries a needle along', () => {
    const g = goal(game(['01230', '12301', '2MH12', '30123', '0123c']), 'yarn');
    const s = first(swap(g, 1, 2, 2, 2).steps);
    expect(s.fx.find((f) => f.kind === 'bow')).toMatchObject({ carry: 'needleH', to: { x: 4, y: 4 } });
    expect(s.fx.some((f) => f.kind === 'needle' && f.y === 4)).toBe(true);
  });
});

describe('what stands in the way', () => {
  // the swap 0,0 ↔ 0,1 finishes the row 0 0 0 in the second line
  const rows = ['0123', '1002', '2341', '3214'];
  it('a hole needs one group for every layer', () => {
    const g = game(rows);
    cell(g, 1, 1).hole = 2;
    goal(g, 'hole');
    const s = first(swap(g, 0, 0, 0, 1).steps);
    expect(s.hits).toContainEqual(expect.objectContaining({ x: 1, y: 1, what: 'hole', left: 1 }));
    expect(g.goals[0]!.left).toBe(1);
  });
  it('yarn unwinds and a moth flies away when something is sewn next to them', () => {
    const g = goal(goal(game(['0123', '1002', 'cm41', '3214']), 'yarn'), 'moth');
    swap(g, 0, 0, 0, 1);
    expect(isWon(g)).toBe(true);
    expect(g.counts.moths).toBe(1);
  });
  it('a pin opens and lets the button stay', () => {
    const g = game(rows);
    cell(g, 2, 1).pin = 1;
    goal(g, 'pin');
    const id = cell(g, 2, 1).piece!.id;
    const s = first(swap(g, 0, 0, 0, 1).steps);
    expect(s.hits).toContainEqual(expect.objectContaining({ x: 2, y: 1, what: 'pin' }));
    expect(s.gone.some((p) => p.id === id)).toBe(false);
    expect(isWon(g)).toBe(true);
  });
  it('a moth that nobody chased away eats the next button', () => {
    const g = game(['01234', '12340', '10023', '3401m', '40123']);
    const r = swap(g, 0, 1, 0, 2);
    // nothing red there: no move, no bite
    if (!r.ok) expect(g.board.cells.filter((c) => c.moth)).toHaveLength(1);
    const h = game(['0123', '1002', '2341', '321m']);
    const q = swap(h, 0, 0, 0, 1);
    expect(q.steps.some((s) => s.do === 'moth')).toBe(true);
    expect(h.board.cells.filter((c) => c.moth)).toHaveLength(2);
  });
  it('a zipper opens tooth by tooth at the slider only', () => {
    const g = game(['0123', '1002', '____', '3214']);
    for (let x = 0; x < 4; x++) cell(g, x, 2).zip = 1;
    g.zips.push({ cells: [8, 9, 10, 11], at: 0 });
    goal(g, 'zip');
    swap(g, 0, 0, 0, 1);
    expect(g.zips[0]!.at).toBe(1);
    expect(cell(g, 0, 2).zip).toBe(0);
    const far = game(['0123', '1002', '____', '3214']);
    for (let x = 0; x < 4; x++) cell(far, x, 2).zip = 1;
    far.zips.push({ cells: [11, 10, 9, 8], at: 0 });
    swap(far, 0, 0, 0, 1);
    expect(far.zips[0]!.at).toBe(0);
  });
  it('a needle along a zipper opens it whole', () => {
    const g = game(['0123', '1H30', '____', '3012']);
    for (let x = 0; x < 4; x++) cell(g, x, 2).zip = 1;
    g.zips.push({ cells: [8, 9, 10, 11], at: 0 });
    goal(g, 'zip');
    cell(g, 1, 3).piece!.power = 'needleV';
    tap(g, 1, 3);
    expect(g.zips[0]!.at).toBe(1);
    // the first row falls down into the free cell and so on; now one needle right through the row
    const h = game(['0123', '1230', '____', '3012']);
    for (let x = 1; x < 4; x++) cell(h, x, 2).zip = 1;
    cell(h, 0, 2).piece = { id: 99, kind: 'button', color: 0, power: 'needleH' };
    h.zips.push({ cells: [9, 10, 11], at: 0 });
    goal(h, 'zip');
    tap(h, 0, 2);
    expect(isWon(h)).toBe(true);
  });
  it('the big moth gets three at most from one thing and answers after three moves', () => {
    const g = game(['012340', '123401', '23__12', '34__23', '401H34', '012340']);
    for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3]] as const) cell(g, x, y).boss = true;
    g.boss = bossOf('zvejk', g.board);
    goal(g, 'boss');
    cell(g, 3, 4).piece!.power = 'needleV';
    tap(g, 3, 4);
    expect(g.boss.hp).toBe(g.boss.max - 2);
    g.boss.hp = 1;
    cell(g, 2, 5).piece!.power = 'needleV';
    tap(g, 2, 5);
    expect(isWon(g)).toBe(true);
    expect(g.board.cells.some((c) => c.boss)).toBe(false);
    expect(full(g)).toBe(true);
  });
  it('his turn comes after three moves', () => {
    const g = game(['012340', '123401', '23__12', '34__23', '401234', '012340'], { stitches: null });
    for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3]] as const) cell(g, x, y).boss = true;
    g.boss = bossOf('zvejk', g.board);
    goal(g, 'boss');
    const acts: string[] = [];
    for (let n = 0; n < 3; n++) {
      cell(g, 0, 5).piece!.power = 'needleV';
      acts.push(...tap(g, 0, 5).steps.filter((s) => s.do === 'boss').map(() => `${n}`));
    }
    expect(acts).toEqual(['2']);
  });
});

describe('falling', () => {
  it('goes through places without cloth and slides under yarn', () => {
    const g = game(['012', '1#0', '2_1']);
    drop(g.board, () => ({ id: g.nextId++, kind: 'button', color: 5, power: 'none' }));
    expect(picture(g.board)).toEqual(['052', '1#0', '211']);
    const y = game(['cc0', '___', '___']);
    const s = drop(y.board, () => ({ id: y.nextId++, kind: 'button', color: 5, power: 'none' }));
    // nothing gets into the corner under the yarn
    expect(picture(y.board)).toEqual(['cc5', '_55', '550']);
    expect(s.fresh.length).toBe(5);
  });
  it('a pinned button stays where it is', () => {
    const g = game(['0', '1', '_']);
    cell(g, 0, 1).pin = 1;
    drop(g.board, () => ({ id: g.nextId++, kind: 'button', color: 5, power: 'none' }));
    expect(picture(g.board)).toEqual(['0', '1', '_']);
  });
  it('a toy jumps into the pocket at the lower edge', () => {
    const g = game(['0123', 'o002', '1341', '3214']);
    g.toys = { total: 1, atOnce: 1, gap: 0, sent: 1, home: 0, last: 0 };
    g.goals = [{ kind: 'plush', need: 1, left: 1 }];
    cell(g, 0, 2).piece!.power = 'needleV';
    const r = tap(g, 0, 2);
    expect(r.steps.some((s) => s.do === 'pocket')).toBe(true);
    expect(isWon(g)).toBe(true);
  });
});

describe('a board without a move', () => {
  it('is mixed until there is one', () => {
    const g = game(['0123', '2301', '0123', '2301']);
    expect(hasMove(g.board)).toBe(false);
    const m = mix(g);
    expect(m.moves).toHaveLength(16);
    expect(hasMove(g.board)).toBe(true);
    expect(findGroups(g.board)).toEqual([]);
  });
});

describe('pets and the end', () => {
  it('every pet helps when it is wound up, without a stitch and without breaking the picture', () => {
    for (const p of PETS) {
      const g = goal(game(['012340', '123401', '234c12', '340123', '401234', '012340'], { seed: 3 }), 'yarn');
      g.pet = { id: p.id, charge: 0, need: p.need };
      expect(help(g).ok).toBe(false);
      g.pet.charge = p.need;
      const m = new Mirror(g);
      const r = help(g);
      m.play(r.steps);
      expect(r.ok, p.id).toBe(true);
      expect(r.steps[0]).toEqual({ do: 'pet', id: p.id });
      expect(m.check(g), p.id).toEqual([]);
      expect(g.stitches).toBe(20);
      expect(g.pet.charge).toBe(0);
      if (p.id !== 'krecek' && p.id !== 'zajic' && p.id !== 'liska') expect(g.score, p.id).toBeGreaterThan(p.id === 'pes' ? -1 : 0);
    }
  });
  it('stitches that are left turn into points', () => {
    const g = game(['0123', '1230', '2301', '3012'], { stitches: 6 });
    g.goals = [{ kind: 'color', color: 0, need: 1, left: 0 }];
    const m = new Mirror(g);
    const r = finale(g);
    m.play(r.steps);
    expect(m.check(g)).toEqual([]);
    expect(g.stitches).toBe(0);
    expect(r.gained).toBeGreaterThanOrEqual(600);
    expect(sews(r.steps).length).toBeGreaterThan(0);
    expect(g.board.cells.every((c) => !isOpen(c) || c.piece?.power === 'none')).toBe(true);
  });
  it('no stitches and an open goal is a loss', () => {
    const g = game(['01', '10'], { stitches: 0 });
    g.goals = [{ kind: 'color', color: 0, need: 5, left: 5 }];
    expect(isLost(g)).toBe(true);
  });
});

it('copies do not touch the original', () => {
  const g = game(['0123', '1230']);
  const c = cloneBoard(g.board);
  c.cells[0]!.piece!.color = 5;
  expect(cell(g, 0, 0).piece!.color).toBe(0);
});
