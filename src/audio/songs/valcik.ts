/**
 * The title: grandmother's sewing box plays when it is opened. A waltz in G for a music box, an accordion and a pair of scissors.
 * Its first ten notes sit in the ten letters of the name, and every fabric of the quilt is sewn from this tune.
 */
import { arp, bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const M = { meter: 3 };
/** Three steps up, a sigh down. */
export const THEME = 'd5:1 g5:1 b5:1 | a5:2 g5:1 | e5:1 g5:1 c6:1 | b5:2 a5:1 | c5:1 e5:1 a5:1 | c6:2 b5:1 | a5:1 f#5:1 d5:1 | g5:3';
const AGAIN = 'd5:1 g5:1 b5:1 | a5:2 g5:1 | e5:1 g5:1 c6:1 | d6:2 b5:1 | c6:1 a5:1 e5:1 | f#5:1 a5:1 c6:1 | b5:1.5 a5:1.5 | g5:3';
const chordsA = 'G | Em | C | G D | Am | D7 | D7 | G | G | Em | C | G/B E7 | Am | D7 | G D7 | G';

/** left hand: one, and two short ones */
const pah = (c: Chord[], vel = 0.5) => part('pizz', comp(c, '..x.x.', { center: 62, voices: 3, vel, hold: 0.4 }));
const oom = (c: Chord[], p = '1 - . . . . 5 - . . . .') => part('bass', bass(c, p, { low: 31, step: 0.5, gate: 1.1, vel: 0.72 }));
/** scissors on two and three, buttons in a tin, a thimble on the table */
const box = (c: Chord[], last = '..x.xx') => drums(c, { nuzky: '..x.x. ..x.o.', tin: 'x..... x..o..', tuk: '...... .....o' }, { step: 0.5, meter: 3, last: { nuzky: last, tin: 'x..o.o', tuk: '....xx' } });

export const VALCIK: Song = {
  id: 'valcik', bpm: 138, gain: 1.05,
  channels: {
    box: { inst: 'musicbox', gain: 0.77, pan: 0.08, send: 0.32 },
    acc: { inst: 'accordion', gain: 0.38, pan: -0.24, send: 0.26, from: 0.2 },
    clar: { inst: 'clarinet', gain: 0.4, pan: 0.24, send: 0.28, from: 0.2 },
    pizz: { inst: 'pizz', gain: 0.34, pan: -0.12, send: 0.22 },
    bass: { inst: 'bass', gain: 0.54, send: 0.08 },
    glock: { inst: 'glock', gain: 0.28, pan: 0.36, send: 0.4, from: 0.4 },
    nuzky: { inst: 'nuzky', gain: 0.44, pan: 0.3, send: 0.12, drum: true, from: 0.2 },
    tin: { inst: 'chrastko', gain: 0.4, pan: -0.34, send: 0.1, drum: true, from: 0.35 },
    tuk: { inst: 'naprstek', gain: 0.24, pan: 0.42, send: 0.2, drum: true, from: 0.45 },
  },
  sections: {
    // the box is wound up
    intro: section(3, 'G | D7 | G | D7', (c) => [
      pah(c, 0.44), oom(c), ...drums(c, { nuzky: '..x.x.' }, { step: 0.5, meter: 3 }),
      part('box', mel('.:3 | .:1 d6? c6? a5? f#5? | .:3 | .:1 a5? c6? d6? f#6?', { ...M, vel: 0.66 })),
    ]),
    A: section(3, chordsA, (c) => [part('box', mel(`${THEME} | ${AGAIN}`, { ...M, vel: 0.78, gate: 0.99 })), pah(c), oom(c), ...box(c)]),
    // the accordion follows one bar behind, like thread behind a needle
    A2: section(3, chordsA, (c) => [
      part('box', mel(`${THEME} | ${AGAIN}`, { ...M, vel: 0.74, gate: 0.99 })),
      part('acc', mel('.:3 | d4:1 g4:1 b4:1 | a4:2 g4:1 | e4:1 g4:1 c5:1 | e4:2 a4:1 | c4:1 e4:1 a4:1 | c5:2 b4:1 | b4:1 g4:1 d4:1 | .:3 | d4:1 g4:1 b4:1 | a4:2 g4:1 | g4:1.5 g#4:1.5 | a4:2 c5:1 | a4:1 f#4:1 a4:1 | d5:1.5 c5:1.5 | b4:3', { ...M, vel: 0.62 })),
      part('glock', mel('.:3 | .:3 | .:3 | .:2 d6 f#6 | .:3 | .:3 | .:3 | .:1 d6 g6 b6:1 | .:3 | .:3 | .:3 | .:3 | .:3 | .:3 | .:3 | .:1 d6 g6 b6:1', { ...M, vel: 0.6 })),
      pah(c), oom(c), ...box(c, '..x.xx'),
    ]),
    // she remembers who the quilt was for
    B: section(3, 'Em | B7 | Em | E7 | Am | D7 | G | B7 | Em | B7/D# | C | G/B | Am | Cm6 | G/D D7 | D7', (c) => [
      part('acc', mel('e4:1 g4:1 b4:1 | b4:1.5 a4 f#4:1 | g4:2 f#4:1 | e4:2 g#4:1 | a4:1 c5:1 e5:1 | d5:1.5 c5 a4:1 | b4:2 g4:1 | f#4:2 b3:1 | e4:1 g4:1 b4:1 | b4:1.5 a4 f#4:1 | g4:1 e4:1 c4:1 | d4:2 g4:1 | a4:1 c5:1 e5:1 | eb5:2 c5:1 | b4:1.5 a4:1.5 | d4:1 f#4:1 a4:1', { ...M, vel: 0.8 })),
      part('box', mel('.:3 | .:3 | .:1 b5? g5? e5:1? | .:3 | .:3 | .:3 | .:1 d6? b5? g5:1? | .:1 d#5? f#5? a5:1? | .:3 | .:3 | .:1 c6? g5? e5:1? | .:3 | .:3 | .:1 eb6? c6? a5:1? | .:3 | .:1 f#5? a5? c6:1?', { ...M, vel: 0.74 })),
      pah(c, 0.44), oom(c, '1 - . . . . 1 - . . 5 -'), ...drums(c, { nuzky: '..x.o.', tin: 'x.....' }, { step: 0.5, meter: 3 }),
    ]),
    // the middle of the waltz, in C: a clarinet turns the tune upside down
    trio: section(3, 'C | C | G7 | G7 | G7 | G7 | C | C7 | F | Fm6 | C/G | A7 | D7 | D7 | D7 | D7', (c) => [
      part('clar', mel('g5:1 e5:1 c5:1 | d5:2 e5:1 | f5:1 d5:1 b4:1 | a4:2 b4:1 | b4:1 d5:1 f5:1 | a5:2 g5:1 | e5:3 | bb4:1 c5:1 e5:1 | a5:1 f5:1 c5:1 | ab5:2 f5:1 | e5:1 g5:1 c6:1 | b5:1.5 a5 g5:1 | f#5:1 a5:1 c6:1 | c6:2 a5:1 | f#5:1.5 e5 d5:1 | .:3', { ...M, vel: 0.74 })),
      part('box', arp(c.slice(0, 15), '. 2 3 . 3 2', { center: 76, voices: 3, vel: 0.36 })),
      part('box', mel(`${'.:3 | '.repeat(15)}.:1 d6? c6? a5? f#5?`, { ...M, vel: 0.7 })),
      pah(c, 0.42), oom(c), ...drums(c, { nuzky: '..x.x. ..x.o.', tin: 'x.....', tuk: '...... ....x.' }, { step: 0.5, meter: 3 }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'trio', 'A2', 'B'], loop: 1,
};
