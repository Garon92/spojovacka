/** The sewing machine is the drummer, a piano from the pub next door tries to keep up. Ragtime in C; every gear is faster. */
import { bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const S = { step: 0.25 };
const chordsA = 'C | F C | Dm G7 | C | C | F C/E | D7 G7 | C';
const tune =
  'g5 c6:.5 e6 d6:.5 c6:.5 a5 c6:.5 a5 g5:.5 e5:.5 | a5 c6:.5 f6 e6:.5 d6:.5 c6 d6:.5 e6 c6:.5 g5:.5 | ' +
  'f5 a5:.5 d6 f6:.5 e6:.5 d6 b5:.5 g5 a5:.5 b5:.5 | c6:.5 g5 e5 ~ c5 e5:.5 g5:.5 c6:.5 .:1 | ' +
  'g5 c6:.5 e6 d6:.5 c6:.5 a5 c6:.5 a5 g5:.5 e5:.5 | a5 c6:.5 f6 e6:.5 d6:.5 e6 g6:.5 e6 c6:.5 a5:.5 | ' +
  'f#5 a5:.5 c6 d6:.5 c6:.5 b5 d6:.5 f6 d6:.5 b5:.5 | c6:.5 e6 c6 ~ g5 e5:.5 c5:.5 [e5 c6]:.5 .:1';

const stride = (c: Chord[], p = '1 . 5 .') => part('leva', bass(c, p, { low: 36, gate: 0.5, vel: 0.72 }));
const stab = (c: Chord[], p = '. x . x . x . x') => part('leva', comp(c, p, { center: 59, voices: 3, vel: 0.5, hold: 0.3 }));
const low = (c: Chord[], p = '1 . 5 .') => part('bass', bass(c, p, { low: 31, gate: 0.6, vel: 0.72 }));
/** eight stitches to a bar, in higher gears sixteen */
const machine = (c: Chord[], fill = 'xxxxxxxxx.x.x...') =>
  drums(c, { steh: 'X.x.x.x.X.x.x.x.', steh2: '.o.o.o.o.o.o.o.o', kolo: 'x..o..x...x.o...', nuzky: '....x.......x...', tles: '............x...' }, { last: { steh: fill, steh2: '.o.o.o.o.o.o.o.o', kolo: 'x..o..x.x.x.x...', nuzky: '....x.......x.x.', tles: '....x.......x...' } });

export const STROJ: Song = {
  id: 'stroj', bpm: 86, gain: 1.05,
  channels: {
    prava: { inst: 'piano', gain: 0.56, pan: 0.14, send: 0.14 },
    leva: { inst: 'piano', gain: 0.35, pan: -0.16, send: 0.12 },
    bass: { inst: 'bass', gain: 0.54, send: 0.06, from: 0.25 },
    steh: { inst: 'stroj', gain: 0.4, pan: -0.06, send: 0.06, drum: true },
    steh2: { inst: 'stroj', gain: 0.3, pan: 0.1, send: 0.06, drum: true, from: 0.5 },
    kolo: { inst: 'chrastko', gain: 0.32, pan: 0.36, send: 0.08, drum: true, from: 0.25 },
    nuzky: { inst: 'nuzky', gain: 0.36, pan: -0.36, send: 0.12, drum: true, from: 0.25 },
    tles: { inst: 'clap', gain: 0.24, pan: 0.05, send: 0.2, drum: true, from: 0.75 },
    kosti: { inst: 'xylophone', gain: 0.32, pan: 0.32, send: 0.16, from: 0.75 },
    clar: { inst: 'clarinet', gain: 0.4, pan: -0.3, send: 0.18, from: 0.5 },
  },
  sections: {
    // the foot is on the pedal
    intro: section(4, 'G7 | G7', (c) => [
      ...drums(c, { steh: 'x...x...x.x.x.x. x.x.x.x.xxxxxxxx' }), part('prava', mel('.:4 | .:2 g5 a5 b5 c6 d6 e6 f6 g6', { ...S, vel: 0.7 })), part('leva', mel('.:4 | [g2 g3]:1 .:1 [g2 g3]:1 .:1', { vel: 0.6 })),
    ]),
    A: section(4, chordsA, (c) => [part('prava', mel(tune, { ...S, vel: 0.8 })), stride(c), stab(c), low(c, '1 . 1 .'), ...machine(c)]),
    A2: section(4, chordsA, (c) => [
      part('prava', mel(tune, { ...S, vel: 0.8 })), part('kosti', mel(tune, { ...S, vel: 0.6 })), stride(c), stab(c), low(c, '1 . 1 .'), ...machine(c, 'xxxxxxxxxxxxx...'),
      part('clar', mel('e5:2 .:1 e5:1 | c5:2 e5:2 | a5:1 f5:1 d5:1 f5:1 | e5:2 e5:1 .:1 | e5:2 .:1 e5:1 | c5:2 e5:1 c5:1 | f#5:1 a5:1 g5:1 f5:1 | e5:1 g5:1 e5:1 .:1', { vel: 0.6 })),
    ]),
    // the second strain, softer and in F
    B: section(4, 'F | Dm7 | C7 | C7 | Bb | Bdim7 | F/C D7 | Dm7 G7', (c) => [
      part('prava', mel(
        'c6:.5 a5 f5 ~ a5 c6:.5 d6:1 c6:1 | a5:.5 f5 d5 ~ f5 a5:.5 c6:2 | bb5:.5 g5 e5 ~ g5 bb5:.5 d6:1 c6:1 | bb5:.5 g5 e5 ~ c5 e5:.5 g5:2 | ' +
        'bb5:.5 d6 bb5 ~ f5 bb5:.5 d6:1 f6:1 | f6:.5 d6 b5 ~ ab5 b5:.5 d6:2 | c6:.5 a5 f5 ~ a5 c6:.5 a5:.5 f#5 a5 ~ c6 d6:.5 | a5:.5 f5 d5 ~ f5 a5:.5 b5:.5 d6 f6 ~ d6 b5:.5', { ...S, vel: 0.74 })),
      part('clar', mel('a4:4 | a4:2 c5:2 | bb4:4 | bb4:2 e5:2 | d5:4 | d5:2 f5:2 | f5:2 f#5:2 | f5:2 d5:2', { vel: 0.5 })),
      stride(c, '1 . 5 .'), stab(c), low(c), ...machine(c),
    ]),
    // stop-time: only the needle goes on
    C: section(4, 'C | C | C7 | F | Fm6 | C A7 | D7 | G7', (c) => [
      part('prava', mel(
        '[e5 g5 c6]:.5* .:1.5 g5 a5 c6 e6 ~ c6 a5 g5 | [e5 g5 c6]:.5* .:1.5 e6 c6 a5 g5 ~ e5 g5 a5 | [e5 bb5 c6]:.5* .:1.5 g5 a5 bb5 c6 ~ e6 c6 bb5 | [f5 a5 c6]:.5* .:1.5 a5 c6 f6 c6 a5:1 | ' +
        '[f5 ab5 d6]:.5* .:1.5 ab5 d6 f6 d6 ab5:1 | [e5 g5 c6]:.5* .:1.5 [g5 c#6 e6]:.5* .:1.5 | f#5 a5 c6 d6 f#6 d6 c6 a5 f#5 a5 c6 d6 f#6:1 | [g5 b5 f6]:.5* .:.5 [g5 b5 f6]:.5* .:.5 g5 a5 b5 c6 d6 e6 f6 g6', { ...S, vel: 0.82 })),
      part('leva', comp(c, 'X...............', { center: 55, voices: 3, vel: 0.6, step: 0.25, hold: 0.4 })), part('bass', bass(c, '1 . . .', { low: 31, gate: 0.5, vel: 0.74 })),
      ...drums(c, { steh: 'X.x.x.x.X.x.x.x.', steh2: '.o.o.o.o.o.o.o.o', nuzky: '....x.......x...' }, { last: { steh: 'xxxxxxxxxxxxxxxx', steh2: '.o.o.o.o.o.o.o.o', nuzky: '....x...x.x.x.x.' } }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A2', 'B'], loop: 1,
};
