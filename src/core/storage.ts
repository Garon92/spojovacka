/** Everything the game remembers (`g92:spojovacka:*`). Loaded data are laid over the defaults, so a broken piece never hurts. */
import { PATTERNS, type Sewn } from '../game/embroidery';
import { LEVELS } from '../game/levels';
import { PETS, type PetId } from '../game/pets';
import { sum, type Stars } from '../game/progress';
import { noCounts, type Counts } from '../game/state';
import { createStore, type Store } from '../kit/store';

export interface SaveData {
  /** best result of every level */
  stars: number[];
  /** most points of every level */
  best: number[];
  pet: PetId;
  /** everything ever sewn */
  total: Counts;
  /** daily patches: stars by day */
  days: Record<string, number>;
  /** days on which the patch of that very day was sewn: only they make a row */
  onTime: string[];
  /** pictures: how far, by index; and the fewest moves of finished ones */
  works: Record<string, number[]>;
  /** moves already spent on unfinished ones */
  moves: Record<string, number>;
  pictures: Record<string, number>;
  /** metres and games on the sewing machine */
  rush: { best: number; games: number; gear: number };
  /** day of every badge */
  badges: Record<string, string>;
  prefs: { hints: boolean };
  /** tips, stories and news already shown */
  seen: string[];
}

export const defaultSave = (): SaveData => ({
  stars: [],
  best: [],
  pet: 'myska',
  total: noCounts(),
  days: {},
  onTime: [],
  works: {},
  moves: {},
  pictures: {},
  rush: { best: 0, games: 0, gear: 1 },
  badges: {},
  prefs: { hints: true },
  seen: [],
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** objects with free keys: taken as they are */
const FREE = new Set(['days', 'works', 'moves', 'pictures', 'badges']);

export function mergeDefaults<T>(base: T, src: unknown, key = ''): T {
  if (Array.isArray(base)) return (Array.isArray(src) ? src : base) as T;
  if (isObj(base)) {
    if (!isObj(src)) return base;
    if (FREE.has(key)) return src as T;
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(base)) if (k in src) out[k] = mergeDefaults((base as Record<string, unknown>)[k], src[k], k);
    return out as T;
  }
  return (typeof src === typeof base && src !== null && src !== undefined ? src : base) as T;
}

/** keys of the game before the blanket */
const OLD = ['levels', 'coins', 'ownedSkins', 'activeSkin', 'pieceTheme', 'hints', 'fastAnim', 'timedBest', 'relaxBest', 'relaxDiff', 'timedDiff', 'stats', 'seenTips', 'achievements', 'daily'];

type Keys = keyof SaveData;
const clean = (v: unknown, max: number): number[] => (Array.isArray(v) ? v.slice(0, LEVELS.length).map((n) => Math.max(0, Math.min(max, Math.round(Number(n) || 0)))) : []);

export class Save {
  data: SaveData;
  private readonly store: Store<SaveData & Record<string, unknown>>;

  constructor() {
    this.store = createStore<SaveData & Record<string, unknown>>('spojovacka', {
      version: 3,
      defaults: defaultSave() as SaveData & Record<string, unknown>,
      migrate: (from, api) => {
        // the previous game had another blanket: nothing of it can be carried over
        if (from >= 3) return;
        for (const k of OLD) api.removeLegacy(`g92:spojovacka:${k}`);
        api.removeLegacy('spojovacka:v1');
      },
    });
    const d = defaultSave();
    for (const k of Object.keys(d) as Keys[]) (d as unknown as Record<string, unknown>)[k] = mergeDefaults(d[k], this.store.get(k), k);
    d.stars = clean(d.stars, 3);
    d.best = clean(d.best, 1e9);
    if (!PETS.some((p) => p.id === d.pet && p.stars <= sum(d.stars))) d.pet = 'myska';
    this.data = d;
  }

  commit(...keys: Keys[]): void {
    for (const k of keys.length ? keys : (Object.keys(this.data) as Keys[])) this.store.set(k, this.data[k] as never);
  }
  update<K extends Keys>(key: K, fn: (v: SaveData[K]) => void): void {
    fn(this.data[key]);
    this.commit(key);
  }

  get stars(): Stars {
    return this.data.stars;
  }
  knows(id: string): boolean {
    return this.data.seen.includes(id);
  }
  learn(id: string): void {
    if (!this.knows(id)) this.update('seen', (v) => v.push(id));
  }
  /** True the first time it is asked about `id`. */
  firstTime(id: string): boolean {
    if (this.knows(id)) return false;
    this.learn(id);
    return true;
  }
  work(i: number): Sewn | undefined {
    const w = this.data.works[PATTERNS[i]!.thing];
    return Array.isArray(w) && w.length === 6 ? (w as Sewn) : undefined;
  }
  /** fewest moves for a finished picture, 0 = not finished yet */
  picture(i: number): number {
    return this.data.pictures[PATTERNS[i]!.thing] ?? 0;
  }

  resetAll(): void {
    this.data = defaultSave();
    this.commit();
  }
}

/** Add what happened in one game. */
export function addCounts(to: Counts, c: Counts): void {
  to.sewn += c.sewn;
  to.combos += c.combos;
  to.whole += c.whole;
  to.moths += c.moths;
  to.toys += c.toys;
  to.chain = Math.max(to.chain, c.chain);
  for (const k of ['needle', 'pompom', 'rainbow', 'bow'] as const) {
    to.used[k] += c.used[k];
    to.made[k] += c.made[k];
  }
}
