/** Linen meadow: a ukulele in the grass, glockenspiel for bluebells, a flute for whoever flies over. C. */
import { bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'C Am | F C | Dm G7 | G7 C | C Am | F C/E | Dm G7 | C';
/** the theme in two-four steps */
const tune =
  'g5 c6 e6:1 d6:1.5 c6 | a5 c6 f6:1 e6:1.5 d6 | f5 a5 d6:1 f6:1.5 e6 | d6 b5 g5:1 c6:1 .:1 | ' +
  'g5 c6 e6:1 d6:1.5 c6 | a5 c6 f6:1 g6:1.5 e6 | f6 e6 d6:1 b5 d6 g5:1 | c6:1 g5* g5* c6:1 .:1';

const uke = (c: Chord[], p = 'x.xx.xx.', vel = 0.46) => part('uke', comp(c, p, { center: 67, voices: 4, vel, strum: 12, hold: 0.7 }));
const walk = (c: Chord[], p: string) => part('bass', bass(c, p, { low: 31, gate: 0.8, vel: 0.74 }));
const tins = (c: Chord[], last = '....x..o....x.xx') => drums(c, { tin: 'x.o.x.o.x.o.x.oo', nuzky: '....x.......x...', box: 'x.....x.x.......', clap: '............x...' }, { last: { tin: 'x.o.x.o.x.o.xxxx', nuzky: last, box: 'x.....x.x...x...', clap: '....x.......x...' } });

export const LOUKA: Song = {
  id: 'louka', bpm: 114, gain: 1.05,
  channels: {
    lead: { inst: 'glock', gain: 0.56, pan: 0.14, send: 0.3 },
    flute: { inst: 'flute', gain: 0.36, pan: -0.16, send: 0.3 },
    uke: { inst: 'ukulele', gain: 0.46, pan: -0.24, send: 0.16 },
    pizz: { inst: 'pizz', gain: 0.39, pan: 0.22, send: 0.22 },
    bass: { inst: 'bass', gain: 0.5, send: 0.08 },
    tin: { inst: 'chrastko', gain: 0.34, pan: 0.34, send: 0.1, drum: true, from: 0.25 },
    nuzky: { inst: 'nuzky', gain: 0.34, pan: -0.3, send: 0.14, drum: true, from: 0.35 },
    box: { inst: 'cajon', gain: 0.31, send: 0.1, drum: true, from: 0.5 },
    clap: { inst: 'clap', gain: 0.24, pan: 0.1, send: 0.24, drum: true, from: 0.75 },
  },
  sections: {
    intro: section(4, 'C Am | F G7', (c) => [uke(c), walk(c, '1 . 1 5'), ...drums(c, { tin: 'x.o.x.o.x.o.x.oo' }), part('lead', mel('.:4 | .:2 . g5? b5? d6?', { vel: 0.6 }))]),
    A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.76 })), uke(c), walk(c, '1 . 1 5'), ...tins(c)]),
    // the flute runs after the bells
    A2: section(4, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.72 })), uke(c), walk(c, '1 5 1 5'), ...tins(c, '....x..o..x.x.xx'),
      part('flute', mel('.:2 e5:1 a5:1 | c6:2 g5:2 | .:1 a5 f5 d6:1 b5:1 | g5:1 f5:1 e5:1 .:1 | .:2 e5:1 a5:1 | c6:2 e6:2 | a5:1 f5:1 g5:1 f5:1 | e5:1 .:1 e5:1 .:1', { vel: 0.6 })),
    ]),
    B: section(4, 'F | C | G7 | Am | F | C | D7 | G7', (c) => [
      part('flute', mel('a5:1.5 g5 f5:1 a5:1 | g5:1.5 e5 c5:2 | d5:1.5 e5 f5:1 d5:1 | e5:3 .:1 | a5:1.5 b5 c6:1 a5:1 | g5:1.5 c6 e6:2 | d6:1.5 c6 a5:1 f#5:1 | g5:2 b5:1 d6:1', { vel: 0.8, gate: 0.98 })),
      part('pizz', mel('.:4 | .:2 . g4* c5* e5* | .:4 | .:2 . a4* c5* e5* | .:4 | .:2 . c5* e5* g5* | .:4 | g5* . f5* . d5* . b4* .', { vel: 0.7 })),
      uke(c, 'x.x.x.x.', 0.4), walk(c, '1 . 5 d'), ...tins(c),
    ]),
    // beetles in a line, and somebody above them who counts
    C: section(4, 'C | C | F | F | G7 | G7 | C | C7', (c) => [
      part('pizz', mel('c5* c5* e5* g5* . e5* c5* . | .:4 | f5* f5* a5* c6* . a5* f5* . | .:4 | g5* g5* f5* d5* . b4* d5* . | .:4 | c5* e5* g5* c6* g5* e5* c5:1 | bb4* c5* e5* g5* bb5:1 .:1', { vel: 0.82 })),
      part('lead', mel('.:4 | . . g6* e6* g6:1 .:1 | .:4 | . . c6* a5* c6:1 .:1 | .:4 | . . f6* d6* f6:1 .:1 | .:4 | .:2 .:1 bb5? c6?', { vel: 0.7 })),
      uke(c, 'x...x...', 0.42), walk(c, '1 . . .'), ...tins(c, '..x...x...x.xxxx'),
    ]),
  },
  form: ['intro', 'A', 'A2', 'B', 'A2', 'C', 'B', 'A'], loop: 1,
};
