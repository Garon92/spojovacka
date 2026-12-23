/**
 * Music of Spojovačka, written as text (see kit/game/audio/score.ts). Everything is sewn from the waltz in valcik.ts;
 * the drummer has scissors, a tin of buttons and a thimble. `from` on a channel says how lively it must be to hear it.
 */
import type { Song } from '../../kit/game/audio/score.ts';
import { LES } from './les.ts';
import { LOUKA } from './louka.ts';
import { MOL } from './mol.ts';
import { MORE } from './more.ts';
import { NOC } from './noc.ts';
import { STROJ } from './stroj.ts';
import { VALCIK } from './valcik.ts';
import { VYSIVANI } from './vysivani.ts';
import { ZIMA } from './zima.ts';

export type WorldId = 'louka' | 'les' | 'zima' | 'more' | 'noc';
export type SongId = 'valcik' | WorldId | 'mol' | 'stroj' | 'vysivani';
export const SONGS: Record<SongId, Song> = { valcik: VALCIK, louka: LOUKA, les: LES, zima: ZIMA, more: MORE, noc: NOC, mol: MOL, stroj: STROJ, vysivani: VYSIVANI };

/** pitch class of the home note */
export const TONIC: Record<SongId, number> = { valcik: 7, louka: 0, les: 2, zima: 2, more: 5, noc: 3, mol: 7, stroj: 0, vysivani: 9 };

/** S-P-O-J-O-V-A-Č-K-A: the beginning of the waltz */
export const LETTERS = [74, 79, 83, 81, 79, 76, 79, 84, 83, 81] as const;
