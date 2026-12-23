/** A patch for every day: the same for everybody, sewn on whenever you get to it. */
import { isBoss, LEVELS, type Level } from './levels';
import { Rng } from './rng';

/** 2026-12-23, by the clock of the reader */
export const keyOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateOf = (key: string): Date => { const [y, m, d] = key.split('-').map(Number); return new Date(y!, m! - 1, d!); };
const hash = (key: string): number => { let h = 2166136261; for (const c of `spojovacka:${key}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export const SHAPES = ['kruh', 'stit', 'kvet', 'ctverec', 'hvezda', 'srdce', 'sestiuhelnik', 'oval'] as const;
export interface Patch {
  shape: (typeof SHAPES)[number];
  /** cloth and rim */
  color: string;
  rim: string;
  /** which of the fifty things is on it */
  thing: number;
}
const COLORS: readonly (readonly [string, string])[] = [['#d9483f', '#ffd98a'], ['#3f7fc9', '#fff1cf'], ['#f2b632', '#8a3f2a'], ['#3f9457', '#f7e7a8'], ['#7d4fb8', '#f8c7e0'], ['#e87f2e', '#fff1cf'], ['#2f8f8a', '#ffd98a'], ['#d8648f', '#fff1cf'], ['#33527c', '#f2b250'], ['#8a5a35', '#f7dfa6']];
export function patchOf(key: string): Patch {
  const r = new Rng(hash(key) ^ 0x5bd1e995);
  const [color, rim] = r.pick(COLORS);
  return { shape: r.pick(SHAPES), color, rim, thing: dayThing(key) };
}
/** No thing comes twice within fifty days. */
function dayThing(key: string): number {
  const day = Math.round(dateOf(key).getTime() / 864e5);
  const round = Math.floor(day / LEVELS.length);
  const order = new Rng(round * 7919 + 13).shuffle(LEVELS.map((l) => l.id));
  return order[((day % LEVELS.length) + LEVELS.length) % LEVELS.length]!;
}

/**
 * The rules are those of a level that has been tuned already, only turned around and with other colours, so it is
 * neither harder nor easier.
 */
export function dailyLevel(key: string): Level & { seed: number } {
  const r = new Rng(hash(key));
  // the first ones are too simple, the big moths stay where they are
  const from = r.pick(LEVELS.filter((l) => l.id >= 5 && !isBoss(l.id)));
  const w = from.layout[0]!.length;
  const flip = r.next() < 0.5;
  const swap = r.shuffle([0, 1, 2, 3, 4, 5]);
  return {
    ...from,
    tip: undefined,
    seed: r.int(2 ** 30),
    layout: flip ? from.layout.map((row) => [...row].reverse().join('')) : from.layout,
    palette: from.palette.map((c) => swap[c]!).sort(),
    goals: from.goals.map((g) => (g.kind === 'color' ? { ...g, color: swap[g.color]! } : g)),
    zips: from.zips?.map((z): typeof z => (flip ? [w - 1 - z[0], z[1], -z[2], z[3], z[4]] : z)),
  };
}

/** Days of a month in rows of a calendar that starts on Monday; null is an empty place. */
export function month(year: number, m: number): (string | null)[] {
  const first = new Date(year, m, 1);
  const n = new Date(year, m + 1, 0).getDate();
  return [...Array<null>((first.getDay() + 6) % 7).fill(null), ...Array.from({ length: n }, (_, i) => keyOf(new Date(year, m, i + 1)))];
}
/** Days in a row up to today; today itself may still be missing. */
export function streak(done: (key: string) => boolean, today: string): number {
  const d = dateOf(today);
  let n = 0;
  if (done(today)) n++;
  for (;;) {
    d.setDate(d.getDate() - 1);
    if (!done(keyOf(d))) return n;
    n++;
  }
}
