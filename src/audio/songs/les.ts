/** Flannel forest: a bassoon on tiptoe, a clarinet behind the next tree and somewhere a cuckoo. D minor. */
import { arp, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Dm | Gm | Em7b5 A7 | A7 Dm | F | Bb | Gm C7 | C7 F';
const steps = 'd2:1 .:1 a1:1 .:1 | g1:1 .:1 d2:1 .:1 | e2:1 .:1 a1:1 c#2:1 | a1:1 .:1 d2:1 a1:1 | f2:1 .:1 c2:1 .:1 | bb1:1 .:1 f2:1 .:1 | g1:1 bb1:1 c2:1 e2:1 | c2:1 .:1 f2:1 a1:1';
const feet = (text: string) => part('bass', mel(text, { vel: 0.78, gate: 0.6 }));
const leaves = (c: Chord[], p = '0 . 2 . 1 . 2 .', vel = 0.42) => part('mar', arp(c, p, { center: 62, voices: 3, vel, hold: 0.4 }));
const twigs = (c: Chord[], last = 'x...x.x...x.x...') => drums(c, { wood: '....x.......x..o', tin: 'x..ox..ox..ox..o', nuzky: '............x...' }, { last: { wood: last, tin: 'x..ox..ox..ox.oo', nuzky: '....x.......x...' } });

export const LES: Song = {
  id: 'les', bpm: 102, swing: 0.62, gain: 1.1,
  channels: {
    fag: { inst: 'bassoon', gain: 0.52, pan: -0.16, send: 0.22 },
    clar: { inst: 'clarinet', gain: 0.43, pan: 0.2, send: 0.26 },
    mar: { inst: 'marimba', gain: 0.55, pan: 0.3, send: 0.22 },
    bass: { inst: 'bass', gain: 0.5, send: 0.08 },
    pizz: { inst: 'pizz', gain: 0.37, pan: -0.28, send: 0.22, from: 0.4 },
    kuk: { inst: 'flute', gain: 0.16, pan: -0.5, send: 0.6, from: 0.3 },
    wood: { inst: 'woodblock', gain: 0.28, pan: 0.36, send: 0.24, drum: true, from: 0.2 },
    tin: { inst: 'chrastko', gain: 0.3, pan: -0.36, send: 0.1, drum: true, from: 0.35 },
    nuzky: { inst: 'nuzky', gain: 0.3, pan: 0.1, send: 0.14, drum: true, from: 0.55 },
  },
  sections: {
    intro: section(4, 'Dm | Dm', (c) => [feet('d2:1 .:1 a1:1 .:1 | d2:1 .:1 a1:1 c#2:1'), leaves(c), ...drums(c, { wood: '....x.......x..o' })]),
    A: section(4, chordsA, (c) => [
      part('fag', mel('a3* . d4* . f4:1 e4 d4 | bb3* . d4* . g4:1 f4 e4 | g3* . bb3* . e4:1 g4 f4 | e4* c#4* a3* . d4:1 .:1 | .:4 | .:4 | .:4 | .:4', { vel: 0.8 })),
      part('clar', mel('.:4 | .:4 | .:4 | .:4 | c5* . f5* . a5:1 g5 f5 | d5* . f5* . bb5:1 a5 g5 | bb4* . d5* . g5:1 bb5 a5 | g5* e5* c5* . f5:1 .:1', { vel: 0.74 })),
      feet(steps), leaves(c), ...twigs(c),
    ]),
    // both at once, each behind his own tree
    A2: section(4, chordsA, (c) => [
      part('clar', mel('a4* . d5* . f5:1 e5 d5 | bb4* . d5* . g5:1 f5 e5 | g4* . bb4* . e5:1 g5 f5 | e5* c#5* a4* . d5:1 .:1 | c5* . f5* . a5:1 g5 f5 | d5* . f5* . bb5:1 a5 g5 | bb4* . d5* . g5:1 bb5 a5 | g5* e5* c5* . f5:1 .:1', { vel: 0.76 })),
      part('fag', mel('.:2 . a3* d4* f4* | d4:1 bb3:1 g3:1 .:1 | .:2 . a3* c#4* e4* | c#4:1 .:1 d4* f4* a3:1 | .:2 . c4* f4* a3* | bb3:1 d4:1 f4:1 .:1 | g3:1 bb3:1 c4:1 e4:1 | e4* c4* bb3* g3* f3:1 .:1', { vel: 0.62 })),
      part('pizz', comp(c, '. x . x . x . x', { center: 64, voices: 3, vel: 0.44, hold: 0.3 })), feet(steps), leaves(c, '0 2 . 2 1 2 . 2'), ...twigs(c, 'x..xx.x.x..xx.xx'),
    ]),
    // a clearing
    B: section(4, 'Bb | F | Gm | Dm | Bb | F | E7 | A7', (c) => [
      part('clar', mel('d5:1.5 f5 bb5:2 | a5:1.5 g5 f5:2 | g5:1.5 a5 bb5:1 g5:1 | f5:1.5 e5 d5:2 | d5:1.5 f5 bb5:1 d6:1 | c6:1.5 a5 f5:2 | e5:1.5 g#5 b5:1 d6:1 | c#6:1.5 b5 a5:1 e5:1', { vel: 0.74, gate: 0.99 })),
      part('kuk', mel('.:4 | .:2 c6 a5:1.5 | .:4 | .:2 a5 f5:1.5 | .:4 | .:2 c6 a5:1.5 | .:4 | .:2 e6 c#6:1.5', { vel: 0.7 })),
      leaves(c, '0 1 2 3 2 1 2 1', 0.44), feet('bb1:1 .:1 f2:1 d2:1 | f2:1 .:1 c2:1 a1:1 | g1:1 .:1 d2:1 bb1:1 | d2:1 .:1 a1:1 c2:1 | bb1:1 .:1 f2:1 d2:1 | f2:1 .:1 c2:1 f1:1 | e1:1 .:1 b1:1 g#1:1 | a1:1 .:1 c#2:1 e2:1'), ...twigs(c, 'x.....x.....x.x.'),
    ]),
    // hush: whose steps are those?
    C: section(4, 'Dm | Dm | Gm | Gm | A7 | A7 | Dm | A7', (c) => [
      part('fag', mel('d3* . f3* . e3* . eb3* . | d3:1 .:3 | g3* . bb3* . a3* . ab3* . | g3:1 .:3 | a3* . c#4* . bb3* . a3* . | g3* . e3* . c#3:1 .:1 | d3* . f3* . a3* . d4* . | a3:1 .:3', { vel: 0.84 })),
      part('bass', mel('d2* . f2* . e2* . eb2* . | d2:1 .:3 | g2* . bb2* . a2* . ab2* . | g2:1 .:3 | a2* . c#3* . bb2* . a2* . | g2* . e2* . c#2:1 .:1 | d2* . f2* . a2* . d2* . | a1:1 .:3', { vel: 0.74 })),
      part('clar', mel('.:4 | .:1.5 a5* a5* f5:1 . | .:4 | .:1.5 bb5* bb5* g5:1 . | .:4 | .:4 | .:4 | .:1 a4 c#5 e5 g5 a5:1', { vel: 0.66 })),
      ...drums(c, { wood: '................ ....x.xxx.......', tin: 'x..ox..ox..ox..o' }, { last: { wood: '....x.x.x.xxx.x.', tin: '........x..ox.oo' } }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A', 'B'], loop: 1,
};
