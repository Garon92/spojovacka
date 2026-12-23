import { describe, expect, it } from 'vitest';
import { cellAt, isOpen } from '../src/game/board';
import { choose } from '../src/game/bot';
import { findGroups } from '../src/game/match';
import { hasMove } from '../src/game/moves';
import { LEVELS, PER_WORLD, WORLDS, isBoss } from '../src/game/levels';
import { finale, help, play, ready } from '../src/game/play';
import { PETS } from '../src/game/pets';
import { Rng } from '../src/game/rng';
import { isLost, isWon, start } from '../src/game/state';
import balance from '../src/game/balance.json';
import { Mirror } from './helpers';

describe('levels', () => {
  it('five fabrics with ten things, a big moth at the end of each', () => {
    expect(LEVELS).toHaveLength(WORLDS.length * PER_WORLD);
    expect(LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual([9, 19, 29, 39, 49]);
    expect(LEVELS.every((l) => isBoss(l.id) === !!l.boss)).toBe(true);
    expect(Object.keys(balance)).toHaveLength(LEVELS.length);
  });
  it.each(LEVELS.map((l) => [l.id + 1, l] as const))('%i begins well', (_, l) => {
    expect(l.stars[0]).toBeLessThan(l.stars[1]);
    expect(l.stitches).toBeGreaterThanOrEqual(12);
    expect(l.stitches).toBeLessThanOrEqual(40);
    const wide = Math.max(...l.layout.map((r) => r.length));
    expect(l.layout.every((r) => r.length === wide)).toBe(true);
    expect(wide).toBeLessThanOrEqual(9);
    expect(l.layout.length).toBeLessThanOrEqual(9);
    for (let seed = 0; seed < 3; seed++) {
      const g = start(l, seed);
      expect(findGroups(g.board)).toEqual([]);
      expect(hasMove(g.board)).toBe(true);
      expect(g.goals.every((x) => x.left > 0), 'every goal has something to do').toBe(true);
      expect(g.board.cells.every((c) => !isOpen(c) || c.piece)).toBe(true);
      for (const x of g.goals) if (x.kind === 'color') expect(l.palette).toContain(x.color);
      // zippers lie on cloth, one after another
      for (const z of g.zips) for (const i of z.cells) expect(g.board.cells[i]!.cloth && !g.board.cells[i]!.hole).toBe(true);
      if (g.boss) expect(cellAt(g.board, g.boss.x + 1, g.boss.y + 1)?.boss).toBe(true);
    }
  });
  it('pets come one after another and all of them can be earned', () => {
    const stars = PETS.map((p) => p.stars);
    expect([...stars].sort((a, b) => a - b)).toEqual(stars);
    expect(stars.at(-1)).toBeLessThanOrEqual(LEVELS.length * 3 * 0.75);
  });
});

describe('the picture follows the rules', () => {
  it.each(LEVELS.map((l) => [l.id + 1, l] as const))('a whole game of %i', (_, l) => {
    const pet = PETS[l.id % PETS.length]!.id;
    const g = start(l, 900 + l.id, pet);
    const rng = new Rng(l.id + 1);
    const m = new Mirror(g);
    for (let n = 0; n < 60 && !isWon(g) && !isLost(g); n++) {
      const move = choose(g, rng, 4);
      const r = ready(g) ? help(g) : play(g, move!);
      expect(r.ok).toBe(true);
      m.play(r.steps);
      expect(m.check(g)).toEqual([]);
      expect(findGroups(g.board)).toEqual([]);
      expect(hasMove(g.board)).toBe(true);
    }
    if (!isWon(g)) return;
    m.play(finale(g).steps);
    expect(m.check(g)).toEqual([]);
  });
});
