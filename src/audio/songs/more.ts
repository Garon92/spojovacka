/** Denim sea: a steel drum on a small island, an accordion on the boat. F. */
import { bass, comp, drums, mel, part, section, tremolo, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'F | Bb C | Gm C7 | C7 F | F | Bb F/A | Gm C7 | F';
const tune =
  'c5 f5 a5:1 . g5 f5:1 | d5 f5 bb5:1 . a5 g5:1 | bb4 d5 g5:1 . bb5 a5:1 | g5 e5 c5:1 f5:1 .:1 | ' +
  'c5 f5 a5:1 . g5 f5:1 | d5 f5 bb5:1 . c6 a5:1 | bb5 a5 g5:1 e5 g5 c5:1 | f5:1 . c5 f5:1 .:1';

/** three, three, two */
const low = (c: Chord[], p = '1 . . 5 . . 8 .') => part('bass', bass(c, p, { low: 29, step: 0.5, gate: 1.2, vel: 0.76 }));
const strum = (c: Chord[], p = '. . x x . x x .', vel = 0.44) => part('kyt', comp(c, p, { center: 62, voices: 4, vel, strum: 9, hold: 0.4 }));
const hands = (c: Chord[], last: Record<string, string> = {}) => drums(c, { tin: 'x.oox.oox.oox.oo', conga: 'o..x..x.o..x..xx', bong: '....x.......x.x.', nuzky: '....x.......x...', zvon: 'x..x..x...x.x...' }, { last: { tin: 'x.oox.oox.oox.xx', conga: 'o..x..x.x.xxx.xx', bong: '....x...x.x.xxx.', nuzky: '....x.......x...', zvon: 'x..x..x...x.x...', ...last } });

export const MORE: Song = {
  id: 'more', bpm: 106, gain: 1.05,
  channels: {
    ocel: { inst: 'steeldrum', gain: 0.68, pan: 0.12, send: 0.26 },
    acc: { inst: 'accordion', gain: 0.34, pan: -0.2, send: 0.24 },
    kyt: { inst: 'guitar', gain: 0.44, pan: 0.3, send: 0.14 },
    bass: { inst: 'bass', gain: 0.55, send: 0.06 },
    tin: { inst: 'chrastko', gain: 0.32, pan: -0.36, send: 0.08, drum: true, from: 0.2 },
    conga: { inst: 'conga', gain: 0.28, pan: -0.1, send: 0.14, drum: true, from: 0.3 },
    bong: { inst: 'bongohi', gain: 0.23, pan: 0.24, send: 0.16, drum: true, from: 0.45 },
    nuzky: { inst: 'nuzky', gain: 0.3, pan: 0.38, send: 0.12, drum: true, from: 0.4 },
    zvon: { inst: 'naprstek', gain: 0.2, pan: 0.2, send: 0.16, drum: true, from: 0.65 },
  },
  sections: {
    intro: section(4, 'F | F', (c) => [strum(c), low(c), ...drums(c, { tin: 'x.oox.oox.oox.oo', conga: 'o..x..x.o..x..xx' })]),
    A: section(4, chordsA, (c) => [part('ocel', mel(tune, { vel: 0.78 })), strum(c), low(c), ...hands(c)]),
    A2: section(4, chordsA, (c) => [
      part('ocel', mel(tune, { vel: 0.76 })), strum(c), low(c), ...hands(c, { bong: '....x..x..x.xxxx' }),
      part('acc', mel('a4:2 f4:2 | f4:2 e4:2 | d4:2 e4:2 | bb4:1 g4:1 a4:1 . c5 | a4:2 c5:2 | bb4:2 c5:1 a4:1 | bb4:2 bb4:1 e4:1 | a4:1 . g4 a4:1 .:1', { vel: 0.56 })),
    ]),
    // what the sailors sing
    B: section(4, 'Bb | F | C7 | F F7 | Bb | Bdim7 | F/C D7 | Gm7 C7', (c) => [
      part('acc', mel('d5:1.5 c5 bb4:1 d5:1 | c5:1.5 a4 f4:2 | g4:1.5 bb4 e5:1 d5:1 | c5:2 a4:1 c5:1 | d5:1.5 c5 bb4:1 d5:1 | f5:1.5 d5 b4:2 | c5:1 a4:1 f#4:1 a4:1 | bb4:1 d5:1 c5:1 bb4:1', { vel: 0.84 })),
      part('ocel', mel('.:4 | .:2 . a5 c6 a5 | .:4 | .:2 . a5 eb6 c6 | .:4 | .:2 . ab5 b5 d6 | .:4 | .:2 . e5 g5 bb5', { vel: 0.62 })),
      part('ocel', tremolo(mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4', { vel: 0.4 }))),
      strum(c, 'x . x x . x x .', 0.4), low(c, '1 . . 5 . . 1 .'), ...hands(c),
    ]),
    // drums ask, the steel answers
    C: section(4, 'F | F | Bb | Bb | C7 | C7 | F | C7', (c) => [
      part('ocel', mel('f5 a5 c6 a5 . f5 c5:1 | .:4 | f5 bb5 d6 bb5 . f5 d5:1 | .:4 | g5 bb5 c6 e6 . c6 bb5:1 | .:2 . g5 a5 bb5 | c6* . a5* . f5* . c5* . | [e5 g5]* . [f5 a5]* . [g5 bb5]:1 .:1', { vel: 0.8 })),
      strum(c, '. . x . . . x .', 0.4), low(c, '1 . . 1 . . . .'),
      ...drums(c, { tin: 'x.oox.oox.oox.oo', conga: 'o..x..x.o..x..x. x.xx.xx.x.xx.xxx', bong: '....x.......x... ..x..x.x..x.xxx.', nuzky: '....x.......x...', zvon: 'x..x..x...x.x...' }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'B', 'A2'], loop: 1,
};
