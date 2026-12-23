/** What is heard over a sewing box: buttons and thread, scissors, zips, wool, eight small animals and a lot of moths. */
import { ad, biquad, brownNoise, cycle, glide, highpass1, lowpass1, mixInto, modal, noise, pinkNoise, points, Rng, sawLevels, scale, seconds, shape, smooth, sweep, TAU, tone } from '../kit/game/audio/dsp.ts';
import { burst, done, endless, hit, narrow, wander, warm, wide } from '../kit/game/audio/fx.ts';
import { RATE, swish, type HitDef } from '../kit/game/audio/percussion.ts';

const at = (t: number, rate = RATE): number => Math.round(t * rate);

// ---------------------------------------------------------------- small things all the others are made of

/** A plastic button against anything hard. */
function button(rng: Rng, hz: number, t60 = 0.028): Float32Array {
  const x = modal(hz * rng.range(0.96, 1.05), 0.09, RATE, [[1, 1, t60], [2.63, 0.55, t60 * 0.6], [4.4, 0.3, t60 * 0.4], [0.51, 0.25, t60 * 1.2]], { soft: 0.07, rng });
  mixInto(x, burst(0.008, rng, 'high', 3800, 0.7, 0.0002, 0.004, 0.35));
  return x;
}
/** Something soft lands on a quilt. */
const thud = (rng: Rng, hz: number, t60 = 0.05): Float32Array => {
  const x = glide(t60 * 3, RATE, (t) => hz * (1 + 0.7 * Math.exp(-t * 70)), ad(0.002, t60));
  mixInto(x, burst(0.05, rng, 'band', hz * 3.4, 0.7, 0.002, 0.026, 0.55));
  return x;
};
/** One stitch: the needle goes in, the thread follows. */
function stitch(rng: Rng, k = 1): Float32Array {
  const x = seconds(0.12, RATE);
  mixInto(x, burst(0.02, rng, 'band', 3300 * k, 1.4, 0.0004, 0.008, 0.9));
  const pull = noise(at(0.085), rng);
  sweep(pull, 'band', (t) => (1100 + 17000 * t) * k, 1.5, RATE);
  shape(pull, RATE, (t) => Math.sin(Math.PI * Math.min(1, t / 0.085)) ** 1.5 * (0.6 + 0.4 * Math.sin(TAU * 210 * t)));
  mixInto(x, pull, at(0.012), 0.7);
  return x;
}
/** Wings made of cloth. */
function flutter(rng: Rng, dur: number, hz: number, tone_ = 900): Float32Array {
  const x = noise(at(dur), rng);
  const jag = wander(dur, 0.04, rng);
  sweep(x, 'band', (t) => tone_ * (0.8 + 0.5 * jag(t)), 1, RATE);
  shape(x, RATE, (t) => Math.max(0, Math.sin(TAU * hz * t * (0.9 + 0.1 * jag(t)))) ** 1.6 * (0.6 + 0.6 * jag(t)));
  return x;
}

const VOWEL = { a: [800, 1250], e: [540, 1750], i: [310, 2200], o: [480, 880], u: [330, 720], m: [260, 1000] } as const;
interface Said {
  /** one vowel, or two when the mouth moves */
  v: string;
  d: number;
  hz: number | readonly [number, number];
  g?: number;
  gap?: number;
  breath?: number;
}
/** A throat: `size` 1 a man, 2.4 a moth. */
function voice(list: readonly Said[], rng: Rng, o: { size?: number; rough?: number; air?: number; bright?: number } = {}): Float32Array {
  const size = o.size ?? 1;
  const [pitch, f1, f2, amp]: [number, number][][] = [[], [], [], [[0, 0]]];
  let t = 0.01;
  for (const s of list) {
    const [a, b] = typeof s.hz === 'number' ? [s.hz, s.hz * 0.95] : s.hz;
    const [p, q] = [VOWEL[s.v[0] as keyof typeof VOWEL], VOWEL[(s.v[1] ?? s.v[0]) as keyof typeof VOWEL]];
    pitch!.push([t, a], [t + s.d, b]);
    f1!.push([t, p[0]], [t + s.d * 0.3, p[0]], [t + s.d, q[0]]);
    f2!.push([t, p[1]], [t + s.d * 0.3, p[1]], [t + s.d, q[1]]);
    const g = s.g ?? 1;
    amp!.push([t, 0.05 * g], [t + Math.min(0.03, s.d * 0.25), g], [t + s.d * 0.65, g * 0.85], [t + s.d, 0.04 * g]);
    t += s.d + (s.gap ?? 0.015);
    amp!.push([t, 0]);
  }
  const dur = t + 0.08;
  amp!.push([dur, 0]);
  const [hz, a1, a2, am] = [points(pitch!), points(f1!), points(f2!), points(amp!)];
  const base = 260;
  const cord = tone({
    hz: base, dur, rate: RATE, rng, tables: [cycle(sawLevels(40, o.bright ?? 22, 1.05), base, RATE)], drift: 14,
    amp: (u) => am(u) * (1 + (o.rough ?? 0) * Math.sin(Math.PI * hz(u) * u)), cents: (u) => 1200 * Math.log2(Math.max(30, hz(u)) / base),
  });
  mixInto(cord, shape(pinkNoise(cord.length, rng), RATE, am), 0, o.air ?? 0.12);
  const out = seconds(dur, RATE);
  mixInto(out, sweep(cord.slice(), 'band', (u) => a1(u) * size, 3.4, RATE), 0, 1);
  mixInto(out, sweep(cord.slice(), 'band', (u) => Math.min(14000, a2(u) * size), 5, RATE), 0, 0.6);
  mixInto(out, biquad(cord.slice(), 'band', Math.min(14000, 2800 * size), 5, RATE), 0, 0.22);
  mixInto(out, cord, 0, 0.1);
  return out;
}

// ---------------------------------------------------------------- buttons on cloth

/** Buttons that have fallen into place. */
export const land = (): HitDef =>
  hit('knoflik', 6, (_v, rng) => {
    const x = thud(rng, rng.range(190, 240), 0.034);
    mixInto(x, button(rng, rng.range(1500, 2100)), at(0.002), 0.75);
    return done(x, 0.1, RATE, 14);
  });
/** One is lifted. */
export const pick = (): HitDef =>
  hit('cvak', 4, (_v, rng) => {
    const x = seconds(0.12, RATE);
    mixInto(x, button(rng, 2450, 0.02), 0, 1);
    mixInto(x, burst(0.03, rng, 'band', 1900, 1.1, 0.003, 0.018, 0.4));
    return done(x, 0.09, RATE, 12);
  });
/** Two change places. */
export const swap = (): HitDef =>
  hit('svih', 4, (_v, rng) => {
    const x = seconds(0.24, RATE);
    mixInto(x, swish(0.17, rng, 700, 2600, 0.9, 0.5), 0, 0.9);
    mixInto(x, button(rng, 1900), at(0.02), 0.4);
    mixInto(x, button(rng, 2250), at(0.12), 0.5);
    return done(x, 0.085, RATE, 14);
  });
/** … and nothing came of it: the thread is too short. */
export const nope = (): HitDef =>
  hit('drnk', 3, (_v, rng) => {
    const x = seconds(0.4, RATE);
    for (const [t, hz, g] of [[0, 330, 1], [0.13, 262, 0.85]] as const) {
      mixInto(x, modal(hz * rng.range(0.98, 1.03), 0.22, RATE, [[1, 1, 0.1], [2.02, 0.55, 0.07], [3.05, 0.35, 0.05], [5.1, 0.16, 0.03]], { soft: 0.3, rng }), at(t), g);
      mixInto(x, thud(rng, 170, 0.03), at(t), 0.5 * g);
    }
    return done(x, 0.11, RATE, 30);
  });
/** Keyboard: one field further. */
export const step = (): HitDef => hit('tuk', 3, (_v, rng) => done(burst(0.03, rng, 'band', 1500, 1.4, 0.001, 0.014, 1), 0.05, RATE, 8));
/** This one does not move. */
export const stuck = (): HitDef =>
  hit('dunk', 3, (_v, rng) => {
    const x = thud(rng, 150, 0.07);
    mixInto(x, button(rng, 900, 0.03), 0, 0.5);
    return done(x, 0.11, RATE, 16);
  });
/** A thread goes through a row of buttons: fvvvt. */
export const thread = (): HitDef =>
  hit('nit', 5, (_v, rng) => {
    const dur = 0.21;
    const x = seconds(dur + 0.16, RATE);
    const pull = noise(at(dur), rng);
    const jag = wander(dur, 0.018, rng);
    sweep(pull, 'band', (t) => 900 + 4300 * (t / dur) ** 1.3, 1.7, RATE);
    shape(pull, RATE, (t) => smooth(0, 0.03, t) * (1 - smooth(dur * 0.7, dur, t)) * (0.45 + 0.75 * jag(t)));
    mixInto(x, pull, 0, 0.9);
    for (let k = 0; k < 3; k++) {
      mixInto(x, stitch(rng), at(0.012 + k * 0.055), 0.65);
      mixInto(x, button(rng, rng.range(1700, 2600)), at(0.05 + k * 0.05 * rng.range(0.8, 1.2)), 0.4);
    }
    return done(x, 0.1, RATE, 20);
  });

// ---------------------------------------------------------------- special things and what they do

/** A row of machine stitches runs away along the cloth. */
export const needle = (): HitDef =>
  hit('jehla', 3, (_v, rng) => {
    const x = seconds(0.62, RATE);
    for (let k = 0; k < 11; k++) {
      const t = 0.036 * k * (1 - k * 0.012);
      mixInto(x, stitch(rng, 0.85 + k * 0.05), at(t), 0.9 - k * 0.05);
      mixInto(x, modal(2600 * (1 + k * 0.035), 0.1, RATE, [[1, 1, 0.04], [2.7, 0.4, 0.02]], { soft: 0.1, rng }), at(t), 0.22);
    }
    mixInto(x, swish(0.36, rng, 900, 5200, 1.2, 0.6), 0, 0.55);
    return done(x, 0.13, RATE, 40);
  });
/** Wool goes off. */
export const pompom = (): HitDef =>
  hit('pof', 4, (_v, rng) => {
    const x = seconds(0.6, RATE);
    mixInto(x, glide(0.3, RATE, (t) => 74 + 170 * Math.exp(-t * 26), ad(0.002, 0.17)), 0, 1);
    const puff = noise(at(0.34), rng);
    sweep(puff, 'low', (t) => 500 + 3400 * Math.exp(-t * 16), 0.6, RATE);
    shape(puff, RATE, (t) => (1 - Math.exp(-t * 900)) * Math.exp(-t * 15));
    mixInto(x, puff, 0, 1.1);
    for (let k = 0; k < 14; k++) mixInto(x, burst(0.03, rng, 'band', rng.range(900, 3000), 1.2, 0.002, 0.014, 1), at(0.05 + 0.4 * rng.next() ** 1.4), rng.range(0.08, 0.22));
    warm([x], 1.4);
    return done(x, 0.2, RATE, 40);
  });
/** A bow flies off like a butterfly. */
export const bow = (): HitDef =>
  hit('motyl', 3, (_v, rng) => {
    const dur = 0.62;
    const x = shape(flutter(rng, dur, 21, 1500), RATE, (t) => smooth(0, 0.04, t) * (1 - smooth(0.3, dur, t)));
    const whistle = glide(0.42, RATE, (t) => 980 * 2 ** (0.9 * Math.sin((Math.PI * t) / 0.5)) * (1 + 0.012 * Math.sin(TAU * 21 * t)), (t) => Math.sin((Math.PI * t) / 0.42) ** 1.4);
    mixInto(x, whistle, at(0.03), 0.3);
    return done(x, 0.1, RATE, 40);
  });
/** Every thread at once. */
export const everything = (): HitDef =>
  hit('vsechno', 2, (_v, rng) => {
    const dur = 1.5;
    const ch = wide(() => {
      const x = noise(at(dur), rng);
      sweep(x, 'band', (t) => 500 + 5200 * smooth(0, 0.5, t) - 3600 * smooth(0.5, 1.4, t), 1.1, RATE);
      shape(x, RATE, (t) => smooth(0, 0.42, t) * (1 - smooth(0.5, dur, t)) ** 1.6 * 0.8);
      for (let k = 0; k < 34; k++) mixInto(x, button(rng, rng.range(1300, 3000)), at(0.42 + 0.8 * rng.next() ** 1.5), rng.range(0.1, 0.5));
      return x;
    });
    const boom = glide(0.7, RATE, (t) => 52 + 130 * Math.exp(-t * 17), ad(0.003, 0.45));
    for (const x of ch) mixInto(x, boom, at(0.42), 1.1);
    warm(ch, 1.5);
    return done(narrow(ch, 0.75), 0.22, RATE, 120);
  });
/** Ribbon, wool or metal: something special has just been made. */
export const made = (): HitDef =>
  hit('hotovo', 3, (_v, rng) => {
    const x = seconds(0.5, RATE);
    mixInto(x, swish(0.2, rng, 1200, 5200, 1.1, 0.7), 0, 0.7);
    mixInto(x, modal(3150, 0.4, RATE, [[1, 1, 0.24], [1.51, 0.4, 0.15], [2.74, 0.3, 0.08]], { soft: 0.12, rng }), at(0.09), 0.34);
    return done(x, 0.085, RATE, 40);
  });

// ---------------------------------------------------------------- what the pets throw and roll

const metal = (rng: Rng, hz: number, t60: number): Float32Array => modal(hz * rng.range(0.98, 1.02), t60 * 1.3, RATE, [[1, 1, t60], [2.32, 0.6, t60 * 0.6], [3.9, 0.4, t60 * 0.4], [5.7, 0.2, t60 * 0.25]], { soft: 0.08, rng });
export const thimble = (id = 'naprstek'): HitDef =>
  hit(id, 4, (_v, rng) => {
    const x = metal(rng, 1720, 0.15);
    mixInto(x, thud(rng, 210, 0.03), 0, 0.6);
    return done(x, 0.13, RATE, 30);
  });
export const pin = (): HitDef =>
  hit('spendlik', 3, (_v, rng) => {
    const x = metal(rng, 4300, 0.07);
    mixInto(x, thud(rng, 260, 0.02), 0, 0.7);
    return done(x, 0.1, RATE, 20);
  });
/** A ball of yarn rolls from one side to the other. */
export const roll = (): HitDef =>
  hit('kutali', 2, (_v, rng) => {
    const dur = 0.95;
    const side = (left: boolean) => {
      const x = brownNoise(at(dur), rng);
      mixInto(x, pinkNoise(x.length, rng), 0, 0.5);
      biquad(x, 'band', 420, 0.7, RATE);
      shape(x, RATE, (t) => (0.35 + 0.65 * Math.abs(Math.sin(TAU * (3.6 + 2 * t) * t))) * smooth(0, 0.08, t) * (1 - smooth(0.75, dur, t)) * (left ? 1 - 0.8 * (t / dur) : 0.2 + 0.8 * (t / dur)));
      return x;
    };
    const ch: [Float32Array, Float32Array] = [side(true), side(false)];
    warm(ch, 1.2);
    return done(ch, 0.17, RATE, 60);
  });
/** Dinosaurs do not walk on tiptoe. */
export const stomp = (): HitDef =>
  hit('dup', 2, (_v, rng) => {
    const x = seconds(0.9, RATE);
    mixInto(x, glide(0.6, RATE, (t) => 40 + 92 * Math.exp(-t * 20), ad(0.003, 0.36)), 0, 1.3);
    mixInto(x, burst(0.14, rng, 'low', 900, 0.6, 0.001, 0.07, 1.5));
    for (let k = 0; k < 12; k++) mixInto(x, button(rng, rng.range(1300, 2600)), at(0.1 + 0.45 * rng.next()), rng.range(0.12, 0.34));
    warm([x], 1.7);
    return done(x, 0.26, RATE, 90);
  });

// ---------------------------------------------------------------- repairs

/** Darning: thread across the hole. */
export const darn = (): HitDef =>
  hit('stopka', 4, (_v, rng) => {
    const x = seconds(0.3, RATE);
    for (let k = 0; k < 3; k++) mixInto(x, stitch(rng, 0.7 + k * 0.1), at(k * 0.062), 1);
    mixInto(x, burst(0.08, rng, 'band', 950, 1, 0.004, 0.05, 0.45));
    return done(x, 0.1, RATE, 20);
  });
/** A patch falls over it. */
export const patch = (): HitDef =>
  hit('zaplata', 4, (_v, rng) => {
    const x = seconds(0.36, RATE);
    mixInto(x, swish(0.11, rng, 500, 1700, 0.8, 0.7), 0, 0.8);
    mixInto(x, thud(rng, 150, 0.075), at(0.085), 1.1);
    mixInto(x, burst(0.05, rng, 'band', 1500, 0.8, 0.0008, 0.024, 0.8), at(0.085));
    for (let k = 0; k < 3; k++) mixInto(x, stitch(rng), at(0.15 + k * 0.045), 0.4);
    return done(x, 0.15, RATE, 24);
  });
/** Knitting wool: soft and a bit sticky. */
export const wool = (): HitDef =>
  hit('vlna', 3, (_v, rng) => {
    const x = seconds(0.2, RATE);
    mixInto(x, burst(0.1, rng, 'band', 640, 0.8, 0.004, 0.06, 1.2));
    mixInto(x, glide(0.13, RATE, (t) => 230 + 260 * smooth(0, 0.09, t), (t) => Math.sin((Math.PI * t) / 0.13)), 0, 0.5);
    return done(x, 0.11, RATE, 18);
  });
export const unwind = (): HitDef =>
  hit('rozmotat', 3, (_v, rng) => {
    const dur = 0.42;
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 600 + 3000 * (t / dur) ** 1.5, 1.4, RATE);
    let p = 0;
    for (let i = 0; i < x.length; i++) {
      p += (18 + 60 * (i / x.length) ** 2) / RATE;
      x[i] = x[i]! * (0.25 + 0.75 * Math.max(0, Math.sin(TAU * p))) * Math.sin(Math.PI * (i / x.length)) ** 0.7;
    }
    mixInto(x, glide(0.1, RATE, (t) => 520 * (0.6 + 1.5 * smooth(0, 0.03, t)), (t) => (1 - Math.exp(-t * 1500)) * Math.exp(-t * 60)), at(dur - 0.08), 0.5);
    return done(x, 0.1, RATE, 24);
  });
/** The yarn grows over another button. */
export const wind = (): HitDef =>
  hit('namotat', 2, (_v, rng) => {
    const dur = 0.4;
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 2100 - 1500 * (t / dur), 1.5, RATE);
    shape(x, RATE, (t) => (0.3 + 0.7 * Math.max(0, Math.sin(TAU * 27 * t))) * Math.sin((Math.PI * t) / dur));
    mixInto(x, thud(rng, 190, 0.05), at(dur - 0.09), 0.9);
    return done(x, 0.1, RATE, 24);
  });
/** Safety pin: open and shut. */
export const clasp = (): HitDef =>
  hit('sponka', 3, (_v, rng) => {
    const x = seconds(0.36, RATE);
    mixInto(x, metal(rng, 3300, 0.05), 0, 0.8);
    mixInto(x, metal(rng, 2850, 0.2), at(0.055), 1);
    mixInto(x, burst(0.02, rng, 'band', 1700, 1.2, 0.0004, 0.01, 1), at(0.055));
    return done(x, 0.1, RATE, 30);
  });

// ---------------------------------------------------------------- moths

export const mothOff = (): HitDef =>
  hit('mol-pryc', 5, (v, rng) => {
    const k = [1, 1.14, 0.9, 1.06, 0.97][v]!;
    const x = seconds(0.72, RATE);
    mixInto(x, voice([v % 2 ? { v: 'ie', d: 0.13, hz: [820 * k, 1180 * k] } : { v: 'iu', d: 0.15, hz: [1220 * k, 760 * k] }], rng, { size: 1.8, air: 0.2, bright: 9 }), 0, 0.9);
    mixInto(x, shape(flutter(rng, 0.52, 26, 1300), RATE, (t) => (1 - t / 0.52) ** 1.3), at(0.1), 0.6);
    return done(x, 0.1, RATE, 40);
  });
/** Chomp, chomp. */
export const munch = (): HitDef =>
  hit('hryz', 5, (_v, rng) => {
    const x = seconds(0.42, RATE);
    for (let k = 0; k < 2; k++) {
      const len = 0.11 * rng.range(0.85, 1.15);
      const bite = noise(at(len), rng);
      const grain = wander(len, 0.0045, rng);
      sweep(bite, 'band', (t) => 1900 - 900 * (t / len), 0.9, RATE);
      shape(bite, RATE, (t) => Math.sin((Math.PI * t) / len) ** 0.7 * (grain(t) > 0.45 ? 1 : 0.15));
      mixInto(x, bite, at(k * 0.16), 1);
      mixInto(x, thud(rng, 240, 0.02), at(k * 0.16 + len * 0.7), 0.35);
    }
    return done(x, 0.11, RATE, 20);
  });
/** The whole swarm flies over from right to left (story). */
export const swarm = (): HitDef =>
  hit('roj', 1, (_v, rng) => {
    const dur = 5.6;
    const side = (left: boolean) => {
      const x = seconds(dur + 0.6, RATE);
      // three moths, each of them heard three times
      for (let k = 0; k < 3; k++) {
        const f = flutter(rng, dur, rng.range(15, 27), rng.range(650, 1700));
        for (const t of [0, 0.23, 0.51]) mixInto(x, f, at(t * rng.range(0.9, 1.1)), 0.5);
      }
      for (let k = 0; k < 13; k++) {
        const hz = rng.range(700, 1250);
        mixInto(x, voice([{ v: 'i', d: 0.07, hz: [hz, hz * 1.2], gap: 0.03 }, { v: 'i', d: 0.09, hz: [hz * 1.1, hz * 0.9] }], rng, { size: 1.8, bright: 9 }), at(0.8 + rng.next() * 3.6), rng.range(0.1, 0.28));
      }
      return shape(x.subarray(0, at(dur)), RATE, (t) => smooth(0, 1.6, t) * (1 - smooth(3.7, dur, t)) * (left ? 0.35 + 0.65 * (t / dur) : 1 - 0.65 * (t / dur)));
    };
    return done([side(true), side(false)], 0.13, RATE, 200);
  });
/** The big one laughs with a full mouth. */
export const bossIn = (): HitDef =>
  hit('mol-smich', 2, (v, rng) => {
    const list: Said[] = Array.from({ length: 5 }, (_, k) => ({ v: k === 4 ? 'eu' : 'e', d: k === 4 ? 0.34 : 0.095, hz: k === 4 ? [205, 128] : [178 + k * 9 + v * 12, 150 + k * 7 + v * 12], gap: 0.055, g: 0.75 + k * 0.06 }));
    const x = voice(list, rng, { size: 1.12, rough: 0.55, air: 0.16 });
    mixInto(x, shape(flutter(rng, 0.9, 13, 520), RATE, (t) => 1 - t / 0.9), 0, 0.3);
    warm([x], 1.6);
    return done(x, 0.19, RATE, 60);
  });
/** … and thinks about what to eat next. */
export const bossTurn = (): HitDef =>
  hit('mol-bruci', 3, (v, rng) => {
    const k = [1, 1.1, 0.92][v]!;
    const x = voice([{ v: 'mu', d: 0.34, hz: [120 * k, 175 * k] }], rng, { size: 1.05, rough: 0.4, air: 0.1 });
    warm([x], 1.5);
    return done(x, 0.13, RATE, 40);
  });
export const bossHurt = (): HitDef =>
  hit('mol-au', 4, (v, rng) => {
    const k = [1, 1.13, 0.9, 1.06][v]!;
    const x = voice([v === 2 ? { v: 'oi', d: 0.24, hz: [190 * k, 330 * k] } : { v: 'au', d: 0.25, hz: [360 * k, 190 * k] }], rng, { size: 1.15, rough: 0.35 });
    warm([x], 1.6);
    return done(x, 0.17, RATE, 40);
  });
export const bossOff = (): HitDef =>
  hit('mol-pa', 1, (_v, rng) => {
    const x = seconds(2.1, RATE);
    mixInto(x, voice([{ v: 'ua', d: 0.2, hz: [240, 420], gap: 0.005 }, { v: 'au', d: 1.1, hz: [430, 150] }], rng, { size: 1.15, rough: 0.35 }), 0, 1);
    mixInto(x, shape(flutter(rng, 1.7, 17, 800), RATE, (t) => smooth(0, 0.3, t) * (1 - t / 1.7)), at(0.25), 0.8);
    warm([x], 1.5);
    return done(x, 0.17, RATE, 120);
  });

// ---------------------------------------------------------------- zips

function teeth(rng: Rng, dur: number, from: number, to: number, count: number, curve = 1): Float32Array {
  const x = seconds(dur + 0.08, RATE);
  for (let k = 0; k < count; k++) {
    const u = k / (count - 1);
    const hz = from * (to / from) ** u;
    mixInto(x, modal(hz * rng.range(0.92, 1.08), 0.03, RATE, [[1, 1, 0.011], [1.83, 0.7, 0.008], [3.1, 0.35, 0.005]], { soft: 0.06, rng }), at(u ** curve * dur), rng.range(0.6, 1));
  }
  return x;
}
/** One tooth of a zip in the quilt. */
export const zipTooth = (): HitDef =>
  hit('zip', 3, (_v, rng) => {
    const x = teeth(rng, 0.1, 1500, 2300, 9);
    mixInto(x, swish(0.12, rng, 1200, 3000, 1, 0.6), 0, 0.5);
    return done(x, 0.1, RATE, 14);
  });
/** … and all of it. */
export const zipOff = (): HitDef =>
  hit('zip-pryc', 2, (_v, rng) => {
    const x = teeth(rng, 0.42, 1100, 3600, 46, 0.8);
    mixInto(x, swish(0.44, rng, 800, 5000, 1, 0.75), 0, 0.8);
    mixInto(x, metal(rng, 2600, 0.16), at(0.43), 0.6);
    return done(x, 0.14, RATE, 40);
  });
/** The big one between two pages. */
export const zipPage = (id: string, dur: number, closing: boolean): HitDef =>
  hit(id, 1, (_v, rng) => {
    const x = teeth(rng, dur, closing ? 900 : 2700, closing ? 2700 : 850, Math.round(dur * 150), closing ? 0.9 : 1.1);
    const cloth = noise(at(dur), rng);
    sweep(cloth, 'band', (t) => (closing ? 600 + 1900 * (t / dur) : 2500 - 1900 * (t / dur)), 0.9, RATE);
    shape(cloth, RATE, (t) => Math.sin((Math.PI * t) / dur) ** 0.7);
    mixInto(x, cloth, 0, 1.1);
    if (closing) mixInto(x, metal(rng, 1900, 0.09), at(dur - 0.02), 1.2);
    else shape(x, RATE, (t) => 1 - 0.85 * smooth(dur * 0.7, dur, t));
    const out = seconds(dur + 0.2, RATE);
    mixInto(out, x);
    return done(out, 0.12, RATE, 50);
  });

// ---------------------------------------------------------------- toys, tins, a tape measure

/** Plush: squeezed. */
export const toy = (): HitDef =>
  hit('plysak', 3, (v, rng) => {
    const k = [1, 1.12, 0.9][v]!;
    const x = voice([{ v: 'i', d: 0.08, hz: [780 * k, 1180 * k], gap: 0.05 }, { v: 'i', d: 0.12, hz: [980 * k, 720 * k] }], rng, { size: 1.6, air: 0.3, bright: 7 });
    mixInto(x, burst(0.12, rng, 'band', 700, 0.8, 0.01, 0.07, 0.4));
    return done(x, 0.1, RATE, 24);
  });
/** … and falls into the pocket. */
export const pocket = (): HitDef =>
  hit('kapsa', 2, (_v, rng) => {
    const x = seconds(0.4, RATE);
    mixInto(x, swish(0.16, rng, 1600, 500, 0.8, 0.4), 0, 0.9);
    mixInto(x, thud(rng, 130, 0.09), at(0.13), 1.2);
    return done(x, 0.13, RATE, 30);
  });
/** A tin of buttons is shaken. */
export const tin = (): HitDef =>
  hit('krabice', 2, (_v, rng) => {
    const dur = 0.95;
    const ch = wide(() => {
      const x = seconds(dur + 0.2, RATE);
      for (let k = 0; k < 95; k++) {
        const t = rng.next() * dur;
        const g = 0.25 + 0.75 * Math.abs(Math.sin(TAU * 3.1 * t));
        mixInto(x, button(rng, rng.range(1200, 2800)), at(t), g * rng.range(0.2, 0.8));
      }
      const box = x.slice();
      biquad(box, 'band', 640, 5, RATE);
      mixInto(x, box, 0, 1.4);
      return x;
    });
    return done(narrow(ch, 0.6), 0.13, RATE, 60);
  });
/** One button falls into the jar. */
export const coin = (): HitDef =>
  hit('cink', 4, (_v, rng) => {
    const x = button(rng, 2300, 0.03);
    const ring = modal(1480 * rng.range(0.99, 1.01), 0.26, RATE, [[1, 0.8, 0.12], [2.76, 0.35, 0.06]], { soft: 0.1, rng });
    const out = seconds(0.3, RATE);
    mixInto(out, ring, 0, 0.6);
    mixInto(out, x, 0, 0.8);
    return done(out, 0.075, RATE, 24);
  });
/** Tape measure: krrrk. */
export const tape = (): HitDef =>
  hit('metr', 3, (_v, rng) => {
    const x = teeth(rng, 0.2, 1900, 3100, 15, 0.85);
    mixInto(x, metal(rng, 2100, 0.1), at(0.2), 0.7);
    return done(x, 0.09, RATE, 24);
  });
/** Another gear. */
export const gear = (): HitDef =>
  hit('prevod', 2, (_v, rng) => {
    const x = seconds(0.42, RATE);
    for (let k = 0; k < 5; k++) mixInto(x, metal(rng, 900 * 1.16 ** k, 0.045), at(k * 0.042), 0.8);
    mixInto(x, swish(0.3, rng, 500, 2600, 1.1, 0.7), 0, 0.8);
    return done(x, 0.12, RATE, 30);
  });
/** Kitchen clock on the wall. */
export const clock = (): HitDef =>
  hit('hodiny', 2, (v, rng) => done(modal(v ? 1250 : 1580, 0.12, RATE, [[1, 1, 0.045], [2.4, 0.5, 0.024], [0.5, 0.4, 0.05]], { soft: 0.12, rng }), 0.11, RATE, 16));

// ---------------------------------------------------------------- the sewing machine and other players from the box

/** One stroke of the machine: the needle bar goes down and up. */
export const machine = (): HitDef =>
  hit('stroj', 4, (_v, rng) => {
    const x = seconds(0.12, RATE);
    mixInto(x, thud(rng, 120, 0.03), 0, 0.9);
    mixInto(x, burst(0.02, rng, 'band', 1650, 1.3, 0.0004, 0.011, 1.1));
    mixInto(x, metal(rng, 2700, 0.025), at(0.004), 0.4);
    mixInto(x, burst(0.03, rng, 'high', 4200, 0.7, 0.001, 0.014, 0.5), at(0.045));
    return done(x, 0.13, RATE, 14);
  });
/** Scissors: a pair of cymbals for small bands. */
export const scissors = (): HitDef =>
  hit('nuzky', 4, (_v, rng) => {
    const dur = 0.085;
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 4200 + 3600 * (t / dur), 2.4, RATE);
    shape(x, RATE, (t) => (t / dur) ** 0.8 * (1 - smooth(dur * 0.86, dur, t)));
    const out = seconds(0.17, RATE);
    mixInto(out, x, 0, 0.8);
    mixInto(out, metal(rng, 5100, 0.035), at(dur - 0.008), 0.7);
    return done(out, 0.075, RATE, 14);
  });
/** A small tin with a few buttons in it: a shaker. */
export const rattle = (): HitDef =>
  hit('chrastko', 4, (_v, rng) => {
    const x = seconds(0.12, RATE);
    for (let k = 0; k < 7; k++) mixInto(x, button(rng, rng.range(2400, 4200), 0.012), at(0.012 + 0.045 * rng.next()), rng.range(0.3, 0.9));
    highpass1(x, 1600, RATE);
    return done(x, 0.07, RATE, 14);
  });
/** The wheel (loop): wood, spokes and the feet of whoever runs in it. */
export const wheel = (): HitDef =>
  endless('kolo', 2.4, 32000, 0.07, (n, rng) => {
    const x = pinkNoise(n, rng);
    biquad(x, 'band', 520, 0.8, 32000);
    scale(x, 0.16);
    const steps = Math.round((n / 32000) * 10);
    for (let k = 0; k < steps; k++) {
      const t = (k + rng.range(-0.06, 0.06)) / 10 + 0.02;
      mixInto(x, modal((k % 2 ? 560 : 640) * rng.range(0.97, 1.03), 0.09, 32000, [[1, 1, 0.04], [2.4, 0.5, 0.02], [4.1, 0.25, 0.012]], { soft: 0.2, rng }), Math.min(n - 2900, Math.max(0, at(t, 32000))), k % 2 ? 0.55 : 0.8);
    }
    return [x];
  });

// ---------------------------------------------------------------- the ones in the wheel

export const PET_VOICES = (): HitDef[] => [
  hit('z-myska', 3, (v, rng) => {
    const k = [1, 1.1, 0.93][v]!;
    return done(voice([{ v: 'i', d: 0.06, hz: [1650 * k, 2300 * k], gap: 0.045 }, { v: 'i', d: 0.1, hz: [1950 * k, 2500 * k] }], rng, { size: 1.7, bright: 5, air: 0.1 }), 0.1, RATE, 20);
  }),
  // cheeks full of needles
  hit('z-krecek', 2, (_v, rng) => {
    const x = seconds(0.7, RATE);
    for (let k = 0; k < 4; k++) mixInto(x, burst(0.05, rng, 'band', 1300, 1, 0.004, 0.03, 0.9), at(k * 0.085), 0.6);
    mixInto(x, voice([{ v: 'ui', d: 0.14, hz: [760, 1180] }], rng, { size: 1.6, bright: 8 }), at(0.36), 1);
    return done(x, 0.1, RATE, 30);
  }),
  // sniff, sniff
  hit('z-jezek', 2, (_v, rng) => {
    const x = seconds(0.75, RATE);
    for (const [t, hz, d] of [[0, 1500, 0.1], [0.16, 1800, 0.09], [0.31, 1650, 0.2]] as const) {
      const b = noise(at(d), rng);
      sweep(b, 'band', (u) => hz * (0.8 + 0.6 * (u / d)), 2.2, RATE);
      shape(b, RATE, (u) => Math.sin((Math.PI * u) / d) * (0.6 + 0.4 * Math.sin(TAU * 34 * u)));
      mixInto(x, b, at(t), 1);
    }
    mixInto(x, voice([{ v: 'm', d: 0.12, hz: [420, 520] }], rng, { size: 1.5 }), at(0.32), 0.4);
    return done(x, 0.1, RATE, 30);
  }),
  // dup dup dup
  hit('z-zajic', 2, (_v, rng) => {
    const x = seconds(0.7, RATE);
    [0, 0.11, 0.22, 0.4].forEach((t, k) => {
      mixInto(x, thud(rng, k === 3 ? 105 : 135, 0.08), at(t), k === 3 ? 1.3 : 0.9);
      mixInto(x, burst(0.04, rng, 'band', 1100, 0.8, 0.0008, 0.02, 0.7), at(t));
    });
    return done(x, 0.19, RATE, 30);
  }),
  hit('z-kocka', 3, (v, rng) => {
    const k = [1, 1.12, 0.92][v]!;
    return done(voice([{ v: 'ia', d: 0.2, hz: [520 * k, 760 * k], gap: 0.001 }, { v: 'au', d: 0.36, hz: [760 * k, 430 * k] }], rng, { size: 1.32, air: 0.08 }), 0.12, RATE, 40);
  }),
  hit('z-liska', 2, (_v, rng) => {
    const x = voice([{ v: 'ea', d: 0.09, hz: [620, 980], gap: 0.06 }, { v: 'ea', d: 0.09, hz: [680, 1080], gap: 0.06 }, { v: 'au', d: 0.15, hz: [1060, 620] }], rng, { size: 1.25, air: 0.2, rough: 0.12 });
    return done(x, 0.12, RATE, 30);
  }),
  hit('z-pes', 3, (v, rng) => {
    const k = [1, 1.08, 0.94][v]!;
    const x = voice([{ v: 'ao', d: 0.1, hz: [330 * k, 230 * k], gap: 0.1 }, { v: 'ao', d: 0.13, hz: [360 * k, 220 * k] }], rng, { size: 1.12, rough: 0.35, air: 0.35 });
    warm([x], 1.7);
    return done(x, 0.17, RATE, 30);
  }),
  // plush, but he tries
  hit('z-dino', 2, (_v, rng) => {
    const x = voice([{ v: 'oa', d: 0.3, hz: [96, 150], gap: 0.001 }, { v: 'ao', d: 0.6, hz: [150, 72] }], rng, { size: 0.86, rough: 0.8, air: 0.5 });
    warm([x], 2);
    return done(x, 0.2, RATE, 90);
  }),
];

// ---------------------------------------------------------------- pages

/** Felt buttons of the menu. */
export const felt = (): HitDef =>
  hit('plst', 4, (_v, rng) => {
    const x = thud(rng, 210, 0.04);
    mixInto(x, button(rng, 1650, 0.022), at(0.004), 0.4);
    return done(x, 0.12, RATE, 14);
  });
/** A piece of cloth is unfolded. */
export const unfold = (): HitDef =>
  hit('latka', 3, (_v, rng) => {
    const dur = 0.36;
    const x = pinkNoise(at(dur), rng);
    const g = wander(dur, 0.025, rng);
    sweep(x, 'band', (t) => 500 + 1500 * Math.sin((Math.PI * t) / dur) + 400 * g(t), 0.7, RATE);
    shape(x, RATE, (t) => Math.sin((Math.PI * t) / dur) ** 1.2 * (0.4 + 0.8 * g(t)));
    mixInto(x, thud(rng, 160, 0.05), at(dur - 0.1), 0.5);
    return done(x, 0.1, RATE, 24);
  });
/** Somebody small has jumped. */
export const hop = (): HitDef =>
  hit('hop', 3, (_v, rng) => {
    const x = seconds(0.3, RATE);
    mixInto(x, glide(0.16, RATE, (t) => 260 + 420 * Math.sin((Math.PI * t) / 0.32), (t) => Math.sin((Math.PI * t) / 0.16) ** 1.2), 0, 0.8);
    mixInto(x, thud(rng, 180, 0.04), at(0.15), 0.7);
    return done(x, 0.11, RATE, 24);
  });
/** The thing is back: it grows out of the patch. */
export const grow = (): HitDef =>
  hit('roste', 2, (_v, rng) => {
    const x = seconds(0.85, RATE);
    const wob = (t: number) => 190 + 480 * smooth(0, 0.3, t) + 90 * Math.sin(TAU * 9 * t) * Math.exp(-t * 6);
    mixInto(x, glide(0.75, RATE, wob, (t) => smooth(0, 0.05, t) * Math.exp(-t * 5) * (1 - smooth(0.5, 0.75, t))), 0, 1);
    mixInto(x, glide(0.6, RATE, (t) => wob(t) * 2.01, (t) => smooth(0, 0.05, t) * Math.exp(-t * 7) * (1 - smooth(0.4, 0.6, t))), 0, 0.4);
    const rustle = noise(at(0.4), rng);
    const g = wander(0.4, 0.02, rng);
    biquad(rustle, 'band', 1700, 0.8, RATE);
    shape(rustle, RATE, (t) => Math.sin((Math.PI * t) / 0.4) * g(t));
    mixInto(x, rustle, 0, 0.5);
    lowpass1(x, 6000, RATE);
    return done(x, 0.14, RATE, 50);
  });
