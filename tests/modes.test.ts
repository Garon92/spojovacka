import { describe, expect, it } from 'vitest';
import { BADGES, earned, type Sum } from '../src/game/badges';
import { dailyLevel, dateOf, keyOf, month, patchOf, streak } from '../src/game/daily';
import { CELLS, crosses, embroideryRules, openPatterns, paletteOf, PATTERNS, SIZE, Work } from '../src/game/embroidery';
import { isBoss, LEVELS } from '../src/game/levels';
import { hasMove } from '../src/game/moves';
import { ALL, isOpen, mended, newPets, next, pets, starsFor, sum, tape } from '../src/game/progress';
import { medal, metresText, Rush, RUSH, SECONDS } from '../src/game/rush';
import { isLost, isWon, noCounts, start } from '../src/game/state';
import { isBack, THINGS } from '../src/game/things';
import { FAMILY, THREADS } from '../src/game/threads';
import { mergeDefaults, defaultSave, addCounts } from '../src/core/storage';

describe('věci na dece', () => {
  it('má jméno každá z padesáti', () => {
    expect(THINGS).toHaveLength(LEVELS.length);
    expect(new Set(THINGS.map((t) => t.name)).size).toBe(50);
    expect(isBack(0)).toBe('Slunečnice je zpátky!');
    expect(isBack(22)).toBe('Sáňky jsou zpátky!');
  });
});

describe('postup', () => {
  it('otevírá díry jednu po druhé', () => {
    expect(next([])).toBe(0);
    expect(next([3, 1])).toBe(2);
    expect(isOpen([3, 1], 2)).toBe(true);
    expect(isOpen([3, 1], 3)).toBe(false);
    expect(next(Array(50).fill(1))).toBe(50);
    expect(mended([1, 0, 2])).toBe(2);
    expect(sum(Array(50).fill(3))).toBe(ALL);
  });
  it('dává zvířátka za hvězdy', () => {
    expect(pets(0).map((p) => p.id)).toEqual(['myska']);
    expect(newPets(6, 7).map((p) => p.id)).toEqual(['krecek']);
    expect(newPets(7, 8)).toEqual([]);
    expect(pets(ALL)).toHaveLength(8);
  });
  it('měří body na metru', () => {
    expect(starsFor(10, [100, 200], false)).toBe(1);
    expect(starsFor(150, [100, 200], false)).toBe(2);
    expect(starsFor(900, [100, 200], false)).toBe(3);
    expect(starsFor(900, [100, 200], true)).toBe(2);
    expect(tape(0, [100, 200])).toBe(0);
    expect(tape(100, [100, 200])).toBeCloseTo(0.6);
    expect(tape(999, [100, 200])).toBe(1);
  });
});

describe('vyšívání', () => {
  it('má čtyřiadvacet předloh ve správné velikosti a jen ze známých nití', () => {
    expect(PATTERNS).toHaveLength(24);
    expect(new Set(PATTERNS.map((p) => p.thing)).size).toBe(24);
    for (const p of PATTERNS) {
      expect(p.rows).toHaveLength(SIZE);
      for (const r of p.rows) {
        expect(r).toHaveLength(SIZE);
        for (const c of r) expect(c === '.' || c in THREADS, `${p.thing}: ${c}`).toBe(true);
      }
      expect(crosses(p).length, String(p.thing)).toBeGreaterThan(110);
      expect(crosses(p).length).toBeLessThan(CELLS);
    }
    expect(Object.keys(FAMILY).sort()).toEqual(Object.keys(THREADS).sort());
  });
  it('knoflík vyšije křížek své barvy, duhový jich přidá víc', () => {
    const w = new Work(PATTERNS[0]!);
    const yellow = w.need(2);
    const first = w.sew(2);
    expect(first.length).toBeGreaterThan(0);
    expect(first.every((i) => w.cells[i]!.color === 2 && w.has(i))).toBe(true);
    expect(w.left(2)).toBe(yellow - first.length);
    // blue is not in the sunflower
    expect(w.need(1)).toBe(0);
    expect(w.sew(1)).toEqual([]);
    expect(w.sew(-1)).toHaveLength(6);
    let n = 0;
    while (!w.done && n++ < 999) w.sew(n % 6);
    expect(w.done).toBe(true);
    expect(w.missing).toBe(0);
    expect(w.sew(2)).toEqual([]);
    expect(new Set(w.cells.map((_, i) => i).filter((i) => w.has(i))).size).toBe(w.total);
  });
  it('rozdělaná výšivka naváže tam, kde skončila', () => {
    const w = new Work(PATTERNS[5]!);
    for (let i = 0; i < 20; i++) w.sew(i % 6);
    const again = new Work(PATTERNS[5]!, JSON.parse(JSON.stringify(w.sewn)));
    expect(again.missing).toBe(w.missing);
    expect(new Work(PATTERNS[5]!, [9999, -4, NaN, 1, 1, 1]).missing).toBeGreaterThan(0);
  });
  it('v krabici jsou barvy obrázku a nikdo nemůže prohrát', () => {
    for (const p of PATTERNS) {
      const box = paletteOf(p);
      expect(box.length).toBeGreaterThanOrEqual(5);
      const w = new Work(p);
      const best = [0, 1, 2, 3, 4, 5].reduce((a, b) => (w.need(b) > w.need(a) ? b : a));
      expect(box).toContain(best);
      // every cross has its button
      for (let c = 0; c < 6; c++) if (w.need(c)) expect(box).toContain(c);
      const g = start(embroideryRules(p), 5);
      expect(isWon(g)).toBe(false);
      expect(isLost(g)).toBe(false);
      expect(hasMove(g.board)).toBe(true);
    }
  });
  it('předlohu dá věc, která je zpátky', () => {
    expect(openPatterns([])).toEqual([]);
    expect(openPatterns([1])).toEqual([0]);
    expect(openPatterns(Array(50).fill(1))).toHaveLength(24);
  });
});

describe('šicí stroj', () => {
  it('řadí podle rychlosti a sám zpomaluje', () => {
    const r = new Rush();
    expect(r.sew(3)).toBe(9);
    expect(r.gear).toBe(1);
    for (let i = 0; i < 40; i++) r.sew(4);
    expect(r.gear).toBe(4);
    expect(r.best).toBe(4);
    r.running = true;
    for (let i = 0; i < 60 * 30; i++) r.step(1 / 60);
    expect(r.gear).toBe(1);
    expect(r.heat).toBe(0);
    expect(r.left).toBeCloseTo(SECONDS - 30, 5);
  });
  it('skončí po minutě a za kouzelné věci přidá, ale ne donekonečna', () => {
    const r = new Rush();
    expect(r.step(5)).toBe(true);
    expect(r.left).toBe(SECONDS);
    r.running = true;
    r.made('rainbow');
    r.made('bow');
    expect(r.left).toBe(SECONDS + 4);
    for (let i = 0; i < 99; i++) r.made('needle');
    expect(r.left).toBe(SECONDS * 2);
    expect(r.made('rainbow')).toBe(0);
    expect(r.step(SECONDS * 2 + 1)).toBe(false);
  });
  it('měří česky', () => {
    expect(metresText(12.34)).toBe('12,3 m');
    expect(metresText(128.4)).toBe('128 m');
    expect(medal(5)).toBe(0);
    expect(medal(12)).toBe(1);
    expect(medal(69)).toBe(2);
    expect(medal(70)).toBe(3);
    expect(hasMove(start(RUSH, 1).board)).toBe(true);
  });
});

describe('nášivka dne', () => {
  const days = Array.from({ length: 400 }, (_, i) => keyOf(new Date(2026, 11, 1 + i)));
  it('je pro všechny stejná a každý den jiná', () => {
    expect(dailyLevel('2026-12-24')).toEqual(dailyLevel('2026-12-24'));
    expect(patchOf('2026-12-24')).toEqual(patchOf('2026-12-24'));
    expect(new Set(days.map((d) => dailyLevel(d).seed)).size).toBeGreaterThan(395);
    for (let i = 0; i + 50 < days.length; i += 50) expect(new Set(days.slice(i, i + 12).map((d) => patchOf(d).thing)).size).toBeGreaterThan(8);
  });
  it('jde vždycky rozehrát a nikdy to není velký mol', () => {
    for (const d of days) {
      const l = dailyLevel(d);
      expect(isBoss(l.id)).toBe(false);
      for (const g of l.goals) if (g.kind === 'color') expect(l.palette, d).toContain(g.color);
      const g = start(l, l.seed, 'myska');
      expect(hasMove(g.board), d).toBe(true);
      expect(isWon(g), d).toBe(false);
      for (const z of g.zips) for (const c of z.cells) expect(g.board.cells[c]?.cloth, d).toBe(true);
    }
  });
  it('má kalendář od pondělí', () => {
    const m = month(2026, 11);
    // 1 December 2026 is a Tuesday
    expect(m[0]).toBeNull();
    expect(m[1]).toBe('2026-12-01');
    expect(m).toHaveLength(32);
    expect(dateOf('2026-12-23').getDay()).toBe(3);
  });
  it('počítá dny v řadě přes konec roku', () => {
    const done = new Set(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(streak((k) => done.has(k), '2027-01-01')).toBe(3);
    expect(streak((k) => done.has(k), '2027-01-02')).toBe(3);
    expect(streak((k) => done.has(k), '2027-01-03')).toBe(0);
  });
});

describe('nášivky na bundu', () => {
  const none: Sum = { stars: [], total: noCounts(), game: null, pictures: 0, metres: 0, streak: 0, patches: 0 };
  it('na začátku není žádná a jdou získat všechny', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    expect(earned(none)).toEqual([]);
    const total = { ...noCounts(), sewn: 10000, combos: 50, whole: 1, chain: 9, moths: 100, toys: 50, made: { needle: 1, pompom: 1, rainbow: 1, bow: 1 } };
    const much: Sum = { stars: Array(50).fill(3), total, game: { counts: total, left: 0, helped: false }, pictures: 24, metres: 40, streak: 7, patches: 30 };
    expect([...new Set([...earned(much), ...earned({ ...much, game: { counts: total, left: 14, helped: false } })])]).toHaveLength(BADGES.length);
  });
});

describe('ukládání', () => {
  it('přežije rozbitá data', () => {
    const d = defaultSave();
    expect(mergeDefaults(d, null)).toEqual(d);
    expect(mergeDefaults(d.total, { sewn: 5, used: { needle: 'x' } })).toMatchObject({ sewn: 5, used: { needle: 0, pompom: 0 } });
    expect(mergeDefaults(d.stars, 'x')).toEqual([]);
  });
  it('sčítá, co se našilo', () => {
    const a = noCounts();
    addCounts(a, { ...noCounts(), sewn: 5, chain: 3, made: { needle: 2, pompom: 0, rainbow: 1, bow: 0 } });
    addCounts(a, { ...noCounts(), sewn: 7, chain: 2 });
    expect(a).toMatchObject({ sewn: 12, chain: 3, made: { needle: 2, rainbow: 1 } });
  });
});
