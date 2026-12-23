/** Cross-stitch by the window: a guitar, a kalimba and grandmother, who hums because she thinks that nobody hears. A. */
import { arp, bass, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'A F#m7 | D A/C# | Bm7 E7 | E7 A | A F#m7 | D A/C# | Bm7 E7 | A';
const tune =
  'e5 a5 c#6:1.5 b5 a5:1 | f#5 a5 d6:1.5 c#6 b5:1 | d5 f#5 b5:1.5 d6 c#6:1 | b5 g#5 e5:1 a5:2 | ' +
  'e5 a5 c#6:1.5 b5 a5:1 | f#5 a5 d6:1.5 e6 c#6:1 | d6 c#6 b5:1 g#5 b5 e5:1 | a5:3 .:1';

const pick = (c: Chord[], p = '0 2 1 3 2 1 3 2', vel = 0.44) => part('kyt', arp(c, p, { center: 58, voices: 4, vel, hold: 1 }));
const low = (c: Chord[], p = '1 - 1 -') => part('bass', bass(c, p, { low: 33, gate: 0.95, vel: 0.6 }));

export const VYSIVANI: Song = {
  id: 'vysivani', bpm: 84, gain: 1.38,
  channels: {
    kal: { inst: 'kalimba', gain: 0.58, pan: 0.14, send: 0.32 },
    kyt: { inst: 'guitar', gain: 0.46, pan: -0.18, send: 0.2 },
    baba: { inst: 'hum', gain: 0.44, pan: 0.02, send: 0.3 },
    box: { inst: 'musicbox', gain: 0.5, pan: 0.36, send: 0.4, from: 0.3 },
    bass: { inst: 'bass', gain: 0.6, send: 0.08 },
    tik: { inst: 'hodiny', gain: 0.15, pan: 0.5, send: 0.16, drum: true },
  },
  sections: {
    intro: section(4, 'A | A', (c) => [pick(c), low(c, '1 - - .'), { ch: 'tik', notes: clock(8) }]),
    A: section(4, chordsA, (c) => [part('kal', mel(tune, { vel: 0.74 })), pick(c), low(c), { ch: 'tik', notes: clock(32) }]),
    // hm-hm-hmm
    B: section(4, 'D | E/D | C#m7 | F#m7 | Bm7 | E7 | A | A7', (c) => [
      part('baba', mel('a4:1.5 g#4 f#4:1 a4:1 | b4:1.5 g#4 e4:2 | g#4:1.5 b4 e5:1 b4:1 | c#5:3 .:1 | d5:1.5 c#5 b4:1 d5:1 | b4:1.5 g#4 e4:1 g#4:1 | a4:3 .:1 | .:4', { vel: 0.84, gate: 1 })),
      part('box', mel('.:4 | .:2 .:1 g#5? b5? | .:4 | .:1 f#5? a5? c#6? e6? .:1 | .:4 | .:4 | .:1 c#6? e6? a6:2? | .:1 g6? e6? c#6? a5? .:1', { vel: 0.66 })),
      pick(c, '0 1 2 3 2 1 2 1'), low(c, '1 - - .'), { ch: 'tik', notes: clock(32) },
    ]),
    A2: section(4, chordsA, (c) => [
      part('kal', mel(tune, { vel: 0.72 })), pick(c, '0 2 3 1 2 3 2 1'), low(c), { ch: 'tik', notes: clock(32) },
      part('baba', mel('c#4:2 c#4:2 | d4:2 e4:2 | f#4:2 e4:2 | d4:1 g#4:1 a4:2 | e4:2 c#4:2 | f#4:2 e4:2 | f#4:1 d4:1 e4:1 g#4:1 | a4:3 .:1', { vel: 0.5, gate: 1 })),
      part('box', mel('.:2 .:1 e6? c#6? | .:4 | .:2 .:1 g#5? b5? | .:4 | .:2 .:1 e6? c#6? | .:4 | .:4 | .:1 c#6? e6? a6:1? .:1', { vel: 0.6 })),
    ]),
    // only the needle and the clock
    C: section(4, 'F#m7 | C#m7 | D | A/C# | Bm7 | A/C# | D | E7', (c) => [
      pick(c, '0 3 2 1 2 3 2 1', 0.5), low(c, '1 - - .'), { ch: 'tik', notes: clock(32) },
      part('kal', mel('.:1 a5? c#6? e6:2? | .:4 | .:1 f#5? a5? d6:2? | .:4 | .:1 d6? c#6? b5:2? | .:4 | .:1 a5? d6? f#6:2? | e6:1? d6:1? b5:1? g#5:1?', { vel: 0.8 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A', 'B'], loop: 1,
};

function clock(beats: number): { t: number; d: number; n: number; v: number }[] {
  return Array.from({ length: beats }, (_, i) => ({ t: i, d: 0.5, n: 0, v: i % 2 ? 0.5 : 0.7 }));
}
