/** How far the blanket is: stars of every level, what is open and who runs in the wheel. */
import { LEVELS, PER_WORLD } from './levels';
import { PETS, type PetDef } from './pets';

/** best result of every level, 0 = not won yet */
export type Stars = readonly number[];
export const ALL = LEVELS.length * 3;

export const starsOf = (s: Stars, id: number): number => s[id] ?? 0;
export const sum = (s: Stars, world?: number): number => LEVELS.reduce((n, l) => n + (world === undefined || l.world === world ? starsOf(s, l.id) : 0), 0);
/** The first hole; 50 when there is none. */
export const next = (s: Stars): number => { const i = LEVELS.findIndex((l) => !starsOf(s, l.id)); return i < 0 ? LEVELS.length : i; };
export const isOpen = (s: Stars, id: number): boolean => id <= next(s);
export const mended = (s: Stars): number => LEVELS.filter((l) => starsOf(s, l.id) > 0).length;
export const worldDone = (s: Stars, world: number): boolean => Array.from({ length: PER_WORLD }, (_, i) => starsOf(s, world * PER_WORLD + i)).every((n) => n > 0);

export const pets = (stars: number): PetDef[] => PETS.filter((p) => p.stars <= stars);
/** Somebody new between two counts of stars. */
export const newPets = (before: number, after: number): PetDef[] => PETS.filter((p) => p.stars > before && p.stars <= after);

/** Points make stars; stitches from grandma cost the third one. */
export function starsFor(points: number, [two, three]: readonly [number, number], helped: boolean): number {
  const n = points >= three ? 3 : points >= two ? 2 : 1;
  return helped ? Math.min(2, n) : n;
}
/** How full the tape is, 0 … 1; the marks sit at 0.12, 0.6 and 1. */
export function tape(points: number, [two, three]: readonly [number, number]): number {
  if (points < two) return (points / two) * 0.6;
  return 0.6 + Math.min(1, (points - two) / (three - two)) * 0.4;
}
