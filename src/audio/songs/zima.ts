/** Knitted winter: skating on a frozen pond. A celesta draws circles, the strings hold hands. D, three beats to the bar. */
import { arp, bass, comp, drums, hold, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const M = { meter: 3 };
const chordsA = 'D | D | G | D/F# | Em | A7 | A7 | D | D | B7 | Em | G | D/A | A7 | D | D';
const tune =
  'a5:1.5 d6 f#6:1 | e6:2 d6:1 | b5:1.5 d6 g6:1 | f#6:2 e6:1 | g5:1.5 b5 e6:1 | g6:2 f#6:1 | e6:1.5 c#6 a5:1 | d6:3 | ' +
  'a5:1.5 d6 f#6:1 | a6:2 f#6:1 | g6:1.5 e6 b5:1 | d6:2 g6:1 | f#6:1 a6:1 f#6:1 | e6:1 g6:1 c#6:1 | d6:3 | .:3';

const oom = (c: Chord[], p = '1 . . 5 . .') => part('bass', bass(c, p, { low: 31, gate: 1.1, vel: 0.7 }));
const pah = (c: Chord[], vel = 0.42) => part('pizz', comp(c, '. x x', { step: 1, center: 64, voices: 3, vel, hold: 0.4 }));
const sledge = (c: Chord[], last = '..x.xx') => drums(c, { rolnicky: 'x.o.o.', nuzky: '..x.x.', tuk: '...... ....o.' }, { step: 0.5, meter: 3, last: { rolnicky: 'x.x.x.', nuzky: last } });

export const ZIMA: Song = {
  id: 'zima', bpm: 150, gain: 1.05,
  channels: {
    lead: { inst: 'celesta', gain: 0.74, pan: 0.12, send: 0.36 },
    bows: { inst: 'strings', gain: 0.31, send: 0.34 },
    flute: { inst: 'flute', gain: 0.36, pan: -0.2, send: 0.34 },
    pizz: { inst: 'pizz', gain: 0.38, pan: -0.22, send: 0.24 },
    bass: { inst: 'bass', gain: 0.58, send: 0.08 },
    rolnicky: { inst: 'sleigh', gain: 0.42, pan: 0.3, send: 0.24, drum: true, from: 0.2 },
    nuzky: { inst: 'nuzky', gain: 0.38, pan: -0.36, send: 0.14, drum: true, from: 0.5 },
    tuk: { inst: 'naprstek', gain: 0.3, pan: 0.4, send: 0.3, drum: true, from: 0.4 },
  },
  sections: {
    intro: section(3, 'D | D | G/D | A7/D', (c) => [oom(c, '1 . .'), pah(c), ...drums(c, { rolnicky: 'x.o.o.' }, { step: 0.5, meter: 3 }), part('lead', mel('.:3 | .:1 a6? f#6? d6? a5? | .:3 | .:1 g6? e6? c#6? a5?', { ...M, vel: 0.66 }))]),
    A: section(3, chordsA, (c) => [
      part('lead', mel(tune, { ...M, vel: 0.76 })), pah(c), oom(c), ...sledge(c),
      part('lead', mel(`${'.:3 | '.repeat(15)}. a6? f#6? d6? a5? f#5?`, { ...M, vel: 0.6 })),
    ]),
    // everybody at once
    A2: section(3, chordsA, (c) => [
      part('lead', mel(tune, { ...M, vel: 0.74 })), part('bows', hold(c, { center: 62, voices: 3, vel: 0.36 })), pah(c), oom(c), ...sledge(c, '..x.xx'),
      part('flute', mel('.:3 | .:1 a5:1 f#5:1 | .:3 | .:1 d6:1 b5:1 | .:3 | .:1 c#6:1 a5:1 | .:3 | .:1 f#5 a5 d6:1 | .:3 | .:1 d#6:1 b5:1 | .:3 | .:1 b5:1 d6:1 | .:3 | .:1 c#6:1 g5:1 | f#5:1 a5:1 d6:1 | f#6:2 .:1', { ...M, vel: 0.56 })),
    ]),
    // a long glide
    B: section(3, 'Bm | F#m | G | D | Em | Bm | E7 | A7 | Bm | F#m | G | D | G | Gm6 | D/A A7 | D', (c) => [
      part('bows', mel('b4:1 d5:1 f#5:1 | e5:2 c#5:1 | b4:1 d5:1 g5:1 | f#5:2 d5:1 | g5:1 f#5:1 e5:1 | d5:2 b4:1 | e5:1 g#5:1 b5:1 | a5:2 g5:1 | f#5:1 b5:1 d6:1 | c#6:2 a5:1 | b5:1 g5:1 d5:1 | f#5:2 a5:1 | b5:1.5 a5 g5:1 | bb5:2 g5:1 | f#5:1.5 e5:1.5 | d5:3', { ...M, vel: 0.95, gate: 1 })),
      part('lead', arp(c, '. 4 3 2 1 2', { center: 76, voices: 3, vel: 0.36 })), part('bass', bass(c, '1 - - - . .', { step: 0.5, low: 31, gate: 1, vel: 0.68 })),
      ...drums(c, { rolnicky: 'x.o.o.' }, { step: 0.5, meter: 3 }),
    ]),
    // snowballs: the theme twice as fast
    C: section(3, 'A | D | Bm7 | E7 A | A | D | Bm7 E7 | A | D | D#dim7 | A/E | F#7 | Bm7 | E7 | A7 | A7', (c) => [
      part('flute', mel('e5 a5 c#6 b5:1 a5 | f#5 a5 d6 c#6:1 b5 | d5 f#5 b5 d6:1 c#6 | b5 g#5 e5 a5:1 . | e5 a5 c#6 b5:1 a5 | f#5 a5 d6 e6:1 c#6 | b5 d6 f#6 e6:1 g#5 | a5:2 .:1 | d6:1 a5:1 f#5:1 | c6:1 a5:1 f#5:1 | c#6:1 a5:1 e5:1 | a#5:1 c#6:1 e6:1 | d6:1 b5:1 f#5:1 | d6:1 b5:1 g#5:1 | g5:1 a5:1 c#6:1 | e6:2 .:1', { ...M, vel: 0.78, gate: 0.8 })),
      part('lead', mel(`.:3 | .:3 | .:3 | .:2 e6* a6* | .:3 | .:3 | .:3 | .:1 e6* c#6* a5:1 | .:1 a6? f#6? d6:1? | .:1 a6? f#6? c6:1? | .:1 a6? e6? c#6:1? | .:3 | .:1 f#6? d6? b5:1? | .:1 e6? d6? b5:1? | .:3 | .:1 g6? e6? c#6? a5?`, { ...M, vel: 0.7 })),
      part('pizz', comp(c, '. . x . x .', { center: 64, voices: 3, vel: 0.44, hold: 0.4 })), part('bass', bass(c, '1 - . . . .', { step: 0.5, low: 31, gate: 1, vel: 0.7 })), ...sledge(c),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A2', 'B', 'A'], loop: 1,
};
