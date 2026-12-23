/** The big moths. Each sits on four cells and does something nasty after every few stitches. */
import type { Board } from './board';

export type BossId = 'zvejk' | 'molchomurka' | 'mrazimol' | 'molo' | 'kosmol';

/** What he does in his turn: throws yarn, sends little moths, pins buttons down or flies somewhere else. */
export type BossAct = { do: 'yarn'; n: number; layers: number } | { do: 'moth'; n: number } | { do: 'pin'; n: number } | { do: 'hop' };

export interface BossDef {
  id: BossId;
  name: string;
  hp: number;
  /** a turn after this many moves */
  every: number;
  acts: readonly BossAct[];
}

export interface Boss {
  id: BossId;
  /** the upper left one of his four cells */
  x: number;
  y: number;
  hp: number;
  max: number;
  /** moves till his turn */
  wait: number;
  turn: number;
}

export const BOSSES: Record<BossId, BossDef> = {
  zvejk: { id: 'zvejk', name: 'Mol Žvejk', hp: 30, every: 3, acts: [{ do: 'yarn', n: 1, layers: 1 }, { do: 'yarn', n: 2, layers: 1 }] },
  molchomurka: { id: 'molchomurka', name: 'Paní Molchomůrka', hp: 34, every: 3, acts: [{ do: 'moth', n: 1 }, { do: 'yarn', n: 2, layers: 1 }, { do: 'moth', n: 2 }] },
  mrazimol: { id: 'mrazimol', name: 'Mrazimol', hp: 38, every: 3, acts: [{ do: 'pin', n: 3 }, { do: 'hop' }, { do: 'pin', n: 4 }] },
  molo: { id: 'molo', name: 'Admirál Molo', hp: 42, every: 3, acts: [{ do: 'yarn', n: 2, layers: 2 }, { do: 'hop' }, { do: 'moth', n: 2 }] },
  kosmol: { id: 'kosmol', name: 'Král Kosmol', hp: 50, every: 3, acts: [{ do: 'moth', n: 2 }, { do: 'hop' }, { do: 'pin', n: 4 }, { do: 'yarn', n: 2, layers: 2 }] },
};

export function bossOf(id: BossId, b: Board): Boss {
  const i = b.cells.findIndex((c) => c.boss);
  const { hp, every } = BOSSES[id];
  return { id, x: i % b.w, y: Math.floor(i / b.w), hp, max: hp, wait: every, turn: 0 };
}
/** His four cells. */
export const under = (b: Board, at: { x: number; y: number }): number[] => [0, 1, b.w, b.w + 1].map((d) => at.y * b.w + at.x + d);
