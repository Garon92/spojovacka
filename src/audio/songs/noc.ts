/** Velvet night: a lullaby for everybody who has been sewn back. Harp, vibraphone, somebody hums. E flat. */
import { arp, bass, hold, mel, part, progression, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Ebadd9 | Cm7 | Abadd9 | Eb/G | Fm7 | Bb7 | Bb7 | Eb';
const tune = 'bb4:1 eb5:1 g5:2 | f5:3 eb5:1 | c5:1 eb5:1 ab5:2 | g5:3 f5:1 | ab4:1 c5:1 f5:2 | ab5:3 g5:1 | f5:1 d5:1 bb4:2 | eb5:3 .:1';

const strings = (c: Chord[], p = '0 1 2 3 4 3 2 1', vel = 0.4) => part('harfa', arp(c, p, { center: 58, voices: 4, vel, hold: 1.5 }));
const low = (c: Chord[], p = '1 - - .') => part('bass', bass(c, p, { low: 29, gate: 1, vel: 0.62 }));
/** the voices keep to plain chords, the colour belongs to the harp */
const hum = (text: string, vel = 0.5) => part('hlas', hold(progression(text), { center: 60, voices: 3, vel }));

export const NOC: Song = {
  id: 'noc', bpm: 74, gain: 1.2,
  channels: {
    vib: { inst: 'vibes', gain: 0.6, pan: 0.1, send: 0.42 },
    harfa: { inst: 'harp', gain: 0.5, pan: -0.24, send: 0.36 },
    hlas: { inst: 'hum', gain: 0.125, send: 0.44, from: 0.25 },
    zpev: { inst: 'hum', gain: 0.28, pan: -0.1, send: 0.44 },
    star: { inst: 'celesta', gain: 0.42, pan: 0.4, send: 0.6, from: 0.35 },
    bass: { inst: 'bass', gain: 0.62, send: 0.1 },
    tik: { inst: 'hodiny', gain: 0.16, pan: 0.5, send: 0.2, drum: true, from: 0.5 },
  },
  sections: {
    intro: section(4, 'Ebadd9 | Abadd9', (c) => [strings(c), low(c), part('star', mel('.:4 | .:2 .:1 c6? eb6?', { vel: 0.6 }))]),
    A: section(4, chordsA, (c) => [
      part('vib', mel(tune, { vel: 0.7, gate: 1 })), strings(c), hum('Eb | Cm | Ab | Eb | Fm | Bb | Bb | Eb'), low(c),
      part('star', mel('.:4 | .:2 .:1 eb6? g6? | .:4 | .:2 .:1 bb5? eb6? | .:4 | .:2 .:1 f6? ab6? | .:4 | .:1 g5? bb5? eb6? g6? bb6:1?', { vel: 0.62 })),
      { ch: 'tik', notes: Array.from({ length: 32 }, (_, i) => ({ t: i, d: 0.5, n: 0, v: i % 2 ? 0.5 : 0.7 })) },
    ]),
    // the moon behind a cloud
    B: section(4, 'Cm7 | Gm7 | Abadd9 | Eb | Fm7 | Abm6 | Eb/Bb | Bb7', (c) => [
      part('zpev', mel('eb4:1.5 d4 c4:2 | bb3:1.5 c4 d4:2 | c4:1.5 eb4 ab4:1 g4:1 | g4:3 eb4:1 | c4:1.5 eb4 ab4:2 | b4:1.5 ab4 f4:2 | eb4:1 g4:1 bb4:2 | d4:1.5 f4 ab4:2', { vel: 0.86, gate: 1 })),
      strings(c, '0 2 1 3 2 4 3 2', 0.42), low(c),
      part('vib', mel('.:4 | .:2 .:1 f5? d5? | .:4 | .:1 bb4? eb5? g5:2? | .:4 | .:2 .:1 f5? ab5? | .:4 | .:1 ab5? f5? d5:2?', { vel: 0.7 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('zpev', mel('bb3:1 eb4:1 g4:2 | f4:3 eb4:1 | c4:1 eb4:1 ab4:2 | g4:3 f4:1 | ab3:1 c4:1 f4:2 | ab4:3 g4:1 | f4:1 d4:1 bb3:2 | eb4:3 .:1', { vel: 0.8, gate: 1 })),
      part('vib', mel('.:2 .:1 g5 bb5 | c6:3 bb5:1 | .:2 .:1 c5 eb5 | bb5:3 .:1 | .:2 .:1 c6 ab5 | d5:2 f5:1 bb5:1 | .:1 ab5:1 f5:1 d5:1 | g5:1 bb5:1 eb5:2', { vel: 0.54 })),
      strings(c, '0 1 2 3 4 3 2 3'), low(c), part('star', mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:1 g5? bb5? eb6? g6? bb6:1?', { vel: 0.62 })),
      { ch: 'tik', notes: Array.from({ length: 32 }, (_, i) => ({ t: i, d: 0.5, n: 0, v: i % 2 ? 0.5 : 0.7 })) },
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'B', 'A'], loop: 1,
};
