/** The big moth has come to dinner: a wedding band on the run. A clarinet that laughs, a tuba with a full belly. G minor. */
import { comp, drums, mel, part, section, shift, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Gm | Cm | D7 | Gm | Gm | Cm | D7 | Gm';
const tune =
  'd5 g5 bb5:1 a5 g5:1 . | eb5 g5 c6:1 bb5 a5 g5:1 | f#5 a5 c6:1 bb5 a5 f#5:1 | g5 {a5}bb5 a5 g5 d5:1 .:1 | ' +
  'd5 g5 {a5}bb5:1 a5 g5:1 . | eb5 g5 {bb5}c6:1 d6 c6 bb5:1 | a5 bb5 a5 f#5 eb5 f#5 d5:1 | g5:1 d5* d5* g5:1 .:1';

const belly = (text: string) => part('tuba', mel(text, { vel: 0.8, gate: 0.7 }));
const oomA = 'g1:1 .:1 d2:1 .:1 | c2:1 .:1 g1:1 .:1 | d2:1 .:1 a1:1 .:1 | g1:1 .:1 d2:1 .:1 | g1:1 .:1 d2:1 .:1 | c2:1 .:1 g1:1 eb2:1 | d2:1 .:1 a1:1 f#1:1 | g1:1 d2:1 g1:1 .:1';
const pah = (c: Chord[], p = '. . x . . . x . ', vel = 0.56) => part('acc', comp(c, p, { center: 62, voices: 3, vel, hold: 0.35 }));
const chase = (c: Chord[], last: Record<string, string> = {}) =>
  drums(c, { buben: 'x.......x.......', tin: '..x...x...x...x.', nuzky: '....x.......x...', kosti: '..xx..x...xx..x.', tles: '....x.......x...' }, { last: { buben: 'x...x...x...x...', tin: '..x...x...x.x.x.', nuzky: '....x...x.x.x.xx', kosti: '..xx..x.x.x.x...', tles: '....x.......x...', ...last } });

export const MOL: Song = {
  id: 'mol', bpm: 126, gain: 1.05,
  channels: {
    clar: { inst: 'clarinet', gain: 0.5, pan: 0.12, send: 0.2 },
    acc: { inst: 'accordion', gain: 0.36, pan: -0.24, send: 0.18 },
    tuba: { inst: 'tuba', gain: 0.37, pan: -0.06, send: 0.12 },
    pizz: { inst: 'pizz', gain: 0.35, pan: 0.3, send: 0.2, from: 0.4 },
    buben: { inst: 'bassdrum', gain: 0.21, send: 0.14, drum: true },
    tin: { inst: 'chrastko', gain: 0.36, pan: 0.34, send: 0.1, drum: true },
    nuzky: { inst: 'nuzky', gain: 0.38, pan: -0.34, send: 0.14, drum: true, from: 0.3 },
    kosti: { inst: 'castanets', gain: 0.24, pan: 0.42, send: 0.16, drum: true, from: 0.7 },
    tles: { inst: 'clap', gain: 0.22, pan: 0.05, send: 0.24, drum: true, from: 0.55 },
  },
  sections: {
    intro: section(4, 'Gm | Gm', (c) => [belly('g1:1 .:1 d2:1 .:1 | g1:1 .:1 d2:1 f#1:1'), pah(c), ...drums(c, { buben: 'x.......x.......', tin: '..x...x...x...x.' }), part('clar', mel('.:4 | .:1 d5 eb5 f#5 g5 a5 bb5', { vel: 0.6 }))]),
    A: section(4, chordsA, (c) => [part('clar', mel(tune, { vel: 0.8 })), pah(c), belly(oomA), ...chase(c)]),
    A2: section(4, chordsA, (c) => [
      part('clar', mel(tune, { vel: 0.8 })), pah(c, '. . x . . . x x'), belly(oomA), ...chase(c, { nuzky: 'x.x.x.x.xxx.xxx.' }),
      part('pizz', shift(mel(tune.replace(/\{[^}]*\}/g, ''), { vel: 0.64, gate: 0.6 }), -12)),
    ]),
    // he thinks of better times: whole wardrobes
    B: section(4, 'Eb | Bb | Cm | D7 | Eb | Bb | Cm D7 | Gm', (c) => [
      part('acc', mel('g4:1.5 f4 eb4:1 g4:1 | f4:1.5 d4 bb3:2 | eb4:1.5 d4 c4:1 eb4:1 | d4:1 f#4:1 a4:2 | bb4:1.5 a4 g4:1 bb4:1 | f4:1.5 g4 f4:1 d4:1 | eb4:1 g4:1 f#4:1 a4:1 | g4:2 .:2', { vel: 0.9 })),
      part('clar', mel('.:4 | .:2 bb5* d6* bb5* f5* | .:4 | .:2 a5* c6* a5* f#5* | .:4 | .:2 bb5* d6* bb5* f5* | .:4 | .:2 . d5 eb5 f#5', { vel: 0.66 })),
      part('pizz', comp(c, '. . x . . . x .', { center: 64, voices: 3, vel: 0.5, hold: 0.3 })),
      belly('eb2:1 .:1 bb1:1 g1:1 | bb1:1 .:1 f1:1 a1:1 | c2:1 .:1 g1:1 bb1:1 | d2:1 .:1 a1:1 f#1:1 | eb2:1 .:1 bb1:1 g1:1 | bb1:1 .:1 f1:1 .:1 | c2:1 .:1 d2:1 f#1:1 | g1:1 d2:1 g1:1 .:1'), ...chase(c),
    ]),
    // tuba solo: he dances
    C: section(4, 'Gm | Gm | D7 | D7 | D7 | D7 | Gm | D7', (c) => [
      part('tuba', mel('g2* . bb2* . a2* . f#2* . | g2:1 d2:1 g2:1 .:1 | a2* . c3* . bb2* . g2* . | a2:1 f#2:1 d2:1 .:1 | d2* f#2* a2* c3* . a2* f#2:1 | eb2* f#2* a2* c3* . a2* f#2:1 | g2* . f#2* . f2* . e2* . | eb2:1 .:1 d2:1 .:1', { vel: 0.9 })),
      part('clar', mel('.:4 | .:2 . bb5* bb5* a5* | .:4 | .:2 . c6* c6* bb5* | .:4 | .:4 | d6* c6* bb5* a5* g5* f#5* g5* bb5* | a5:1 .:1 d5 eb5 f#5 a5', { vel: 0.66 })),
      pah(c, '. . o . . . o .', 0.4), ...drums(c, { buben: 'x...x...x...x... x...x...x.......', tin: '..x...x...x...x.', kosti: '................ ........xx.xx.x.', tles: '................ ....x...x.......' }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A2', 'B'], loop: 1,
};
