/**
 * What happened, in order. The rules are always ahead: a move is counted at once and comes out as a list of steps
 * that the scene only plays back. Times are in beats of about 90 ms.
 */
import type { Family, Piece, Pos, Power } from './board';
import type { BossAct } from './bosses';
import type { Group } from './match';
import type { PetId } from './pets';

export interface SwapStep {
  do: 'swap';
  a: Pos;
  b: Pos;
  /** ids of what lay there before */
  ida: number;
  idb: number;
  /** nothing came of it, they go back */
  back: boolean;
}

export interface Gone {
  id: number;
  x: number;
  y: number;
  t: number;
  color: number;
  power: Power;
  /** it melts into something new */
  into?: Pos;
}

export type Fx =
  | { kind: 'needle'; dir: 'h' | 'v'; x: number; y: number; t: number; color: number }
  | { kind: 'pompom'; x: number; y: number; t: number; radius: number; color: number }
  | { kind: 'rainbow'; x: number; y: number; t: number; color: number; targets: Pos[] }
  | { kind: 'whole'; x: number; y: number; t: number }
  | { kind: 'bow'; x: number; y: number; t: number; to: Pos; arrive: number; color: number; carry: Power }
  | { kind: 'throw'; item: 'thimble' | 'pin'; t: number; to: Pos; arrive: number }
  | { kind: 'roll'; row: number; t: number }
  | { kind: 'stomp'; t: number };

export interface Hit {
  x: number;
  y: number;
  t: number;
  what: 'hole' | 'yarn' | 'pin' | 'moth' | 'zip' | 'boss';
  /** layers, teeth or lives left */
  left: number;
  /** which zipper */
  zip?: number;
}

export interface SewStep {
  do: 'sew';
  cascade: number;
  groups: Group[];
  gone: Gone[];
  fx: Fx[];
  hits: Hit[];
  made: { piece: Piece; x: number; y: number; t: number; from: number }[];
  turned: Turned[];
  points: { x: number; y: number; t: number; value: number }[];
  score: number;
  /** length in beats */
  length: number;
}
export interface Turned {
  id: number;
  x: number;
  y: number;
  t: number;
  power: Power;
  color: number;
}

export interface Fall {
  id: number;
  /** tick in which it lets go */
  start: number;
  from: Pos;
  /** where it is after every further tick */
  path: Pos[];
}
export interface FallStep {
  do: 'fall';
  moves: Fall[];
  /** new ones from above; when one of them stops and goes on, the rest of its way is in `moves` */
  fresh: { piece: Piece; fall: Fall }[];
  ticks: number;
}
export interface PocketStep {
  do: 'pocket';
  toys: { id: number; x: number; y: number }[];
  score: number;
}
export interface MixStep {
  do: 'mix';
  moves: { piece: Piece; from: Pos; to: Pos }[];
}
/** A pet or the end of the game turns ordinary buttons into something else. */
export interface TurnStep {
  do: 'turn';
  by: PetId | 'end';
  turned: Turned[];
  score: number;
  stitches: number;
}
/** A pet begins to help. */
export interface PetStep {
  do: 'pet';
  id: PetId;
}
export interface MothStep {
  do: 'moth';
  from: Pos;
  to: Pos;
  /** id of the eaten button */
  ate: number;
}
export interface BossStep {
  do: 'boss';
  act: BossAct['do'];
  from: Pos;
  /** cells it happened to, with the id of the button that was there */
  at: { x: number; y: number; id: number; layers: number }[];
  /** his new place */
  to?: Pos;
}

export type Step = SwapStep | SewStep | FallStep | PocketStep | MixStep | TurnStep | PetStep | MothStep | BossStep;

export interface Result {
  ok: boolean;
  steps: Step[];
  /** points for this move */
  gained: number;
  chain: number;
}

export const familyOf = (p: Power): Family | null => (p === 'none' ? null : p === 'needleH' || p === 'needleV' ? 'needle' : p);
