/** What is heard when. The sounds themselves are made in bank.ts, the tunes in songs/. */
import { AudioEngine, MusicPlayer, type LoopHandle, type PlayOptions } from '../kit/game/audio';
import type { PackId } from './bank';
import type { SongId, WorldId } from './songs/index';

type Songs = typeof import('./songs/index');
type Timer = ReturnType<typeof setTimeout>;
type Said = [id: string, o?: PlayOptions];

export interface Scene {
  /** name of the screen */
  page: string;
  /** the fabric that is under the camera or behind the cloth */
  world: string;
  /** what is sewn just now: dira, den, kriz, stroj */
  kind: string | null;
  /** the big moth sits on it */
  boss: boolean;
  /** a sheet lies over it */
  covered: boolean;
}
/** How the sewing goes. */
export interface Mood {
  /** 0 … 1 */
  done: number;
  /** 1 … 4 of the machine */
  gear?: number;
}

/** Sounds of pages: name → what to play. Several parts make one sound. */
const UI: Record<string, Said[]> = {
  tap: [['plst', { gain: 0.6, vary: 0.05 }]],
  back: [['plst', { gain: 0.5, rate: 0.8 }]],
  close: [['plst', { gain: 0.5, rate: 0.8 }]],
  move: [['plst', { gain: 0.22, rate: 1.4, vary: 0.05 }]],
  open: [['latka', { gain: 0.7, vary: 0.06 }]],
  slide: [['latka', { gain: 0.5, rate: 1.2, vary: 0.06 }]],
  go: [['plst', { gain: 0.6 }], ['metr', { gain: 0.3, delay: 0.05 }]],
  no: [['dunk', { gain: 0.5 }], ['dunk', { gain: 0.4, rate: 0.88, delay: 0.11 }]],
  page: [['papir', { gain: 0.5, vary: 0.06 }]],
  granny: [['papir', { gain: 0.4, vary: 0.06 }]],
  munch: [['hryz', { gain: 0.55, vary: 0.08 }]],
  patch: [['zaplata', { gain: 0.8 }]],
  stitch: [['stopka', { gain: 0.6, vary: 0.05 }]],
  grow: [['roste', { gain: 0.7 }]],
  news: [['trpyt', { gain: 0.6 }]],
  done: [['trpyt', { gain: 0.5 }]],
  lost: [['smutek', { gain: 0.6 }]],
};

/** Sounds of the cloth; those that need more than one line are in `cloth`. */
const CLOTH: Record<string, Said[]> = {
  pick: [['cvak', { gain: 0.42, vary: 0.05 }]],
  step: [['tuk', { gain: 0.3, vary: 0.05 }]],
  stuck: [['dunk', { gain: 0.5 }]],
  swap: [['svih', { gain: 0.62, vary: 0.06 }]],
  nope: [['drnk', { gain: 0.5 }]],
  turn: [['cvak', { gain: 0.3, rate: 1.4, vary: 0.1 }], ['nit', { gain: 0.2, rate: 1.3 }]],
  needle: [['jehla', { gain: 0.62, vary: 0.05 }]],
  whole: [['vsechno', { gain: 0.9 }]],
  bow: [['motyl', { gain: 0.6, vary: 0.05 }]],
  throw: [['svih', { gain: 0.5, rate: 1.3, vary: 0.1 }]],
  thimble: [['naprstek', { gain: 0.42, vary: 0.05 }]],
  pin: [['spendlik', { gain: 0.42, vary: 0.05 }]],
  roll: [['kutali', { gain: 0.8 }]],
  stomp: [['dup', { gain: 0.85 }]],
  darn: [['stopka', { gain: 0.6, vary: 0.05 }]],
  patch: [['zaplata', { gain: 0.75, vary: 0.04 }]],
  yarn: [['vlna', { gain: 0.6, vary: 0.06 }]],
  'yarn-off': [['rozmotat', { gain: 0.65, vary: 0.05 }]],
  'yarn-on': [['namotat', { gain: 0.6, vary: 0.05 }]],
  'pin-off': [['sponka', { gain: 0.55, rate: 1.08, vary: 0.04 }]],
  'pin-on': [['sponka', { gain: 0.5, rate: 0.84 }]],
  'moth-off': [['mol-pryc', { gain: 0.6, vary: 0.05 }]],
  munch: [['hryz', { gain: 0.6, vary: 0.06 }]],
  'zip-off': [['zip-pryc', { gain: 0.75 }]],
  toy: [['plysak', { gain: 0.44, vary: 0.06 }]],
  mix: [['krabice', { gain: 0.8 }]],
  pet: [['hop', { gain: 0.7 }]],
  'boss-turn': [['mol-bruci', { gain: 0.6, vary: 0.05 }]],
  'boss-land': [['dup', { gain: 0.8 }]],
};

/** Notes that come with something special: steps of the present chord. */
const MADE: Record<string, readonly number[]> = { needle: [0, 2], pompom: [0, 1, 2], bow: [1, 2, 3], rainbow: [0, 1, 2, 3, 4] };

interface Air {
  /** loops: id, loudness, speed, side */
  loops: [id: string, gain: number, rate?: number, pan?: number][];
  /** single sounds that come now and then */
  calls: [id: string, gain: number, rate?: number][];
  /** seconds between two of them at most */
  every: number;
}
const AIR: Record<WorldId, Air> = {
  louka: { loops: [['vanek', 0.13]], calls: [['sykorka', 0.24], ['kos', 0.26], ['skrivan', 0.24]], every: 8 },
  les: { loops: [['listi', 0.15]], calls: [['kukacka', 0.24, 0.9], ['penkava', 0.24], ['woodpecker', 0.26]], every: 10 },
  zima: { loops: [['meluzina', 0.15]], calls: [['rampouch', 0.3], ['rampouch', 0.24, 1.2]], every: 9 },
  more: { loops: [['vlnky', 0.42]], calls: [['racek', 0.22], ['racek', 0.16, 0.9]], every: 12 },
  noc: { loops: [['cvrcci', 0.2, 0.92, 0.3]], calls: [['sova', 0.3], ['sova', 0.2, 1.08]], every: 14 },
};
const WORLDS = new Set<string>(Object.keys(AIR));
/** pages with a fabric behind them */
const OUTSIDE = new Set(['deka', 'uroven', 'vysledek', 'hra', 'konec']);

/** seconds on one fabric before its band starts to play */
const STAY = 0.7;

const worker = (): Worker => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });

export class Sound {
  readonly engine = new AudioEngine();
  readonly player = new MusicPlayer(this.engine);
  private songs: Songs | null = null;
  private base: Promise<void> | null = null;
  private packs = new Set<PackId>();
  private now: Scene = { page: 'titul', world: 'louka', kind: null, boss: false, covered: false };
  private mood: Mood = { done: 0 };
  private playing: SongId | null = null;
  /** the big moth has flown away */
  private free = false;
  /** no music until this moment */
  private rest = 0;
  private waiting: Timer | undefined;
  private airOf = '';
  private air: { loop: LoopHandle; gain: number }[] = [];
  private calls: Timer | undefined;
  private level = 1;
  private clock = 0;
  /** good things in a row lift the band for a while */
  private heat = 0;
  private whirr: LoopHandle | null = null;
  private cried = -9;
  /** notes that follow one another go up */
  private runs = new Map<string, { n: number; t: number }>();

  /** Starts making the sounds; called once the first picture stands. */
  load(): void {
    void import('./songs/index').then((m) => {
      this.songs = m;
      this.choose();
    });
    this.base = this.engine.load(worker, () => import('./bank').then((m) => m.BASE), 'base');
    void this.base.then(() => {
      this.breathe();
      this.choose();
    });
  }

  // ---------------------------------------------------------------- players come and go

  private async bring(list: PackId[]): Promise<void> {
    await this.base;
    await Promise.all(list.map((p) => {
      this.packs.add(p);
      return this.engine.pack(p, worker, () => import('./bank').then((m) => m.PACKS[p]));
    }));
  }
  private playersOf(song: SongId | null): PackId[] {
    return !song || song === 'valcik' ? [] : [song];
  }
  private tidy(): void {
    const keep = new Set<string>([...this.playersOf(this.playing), ...this.playersOf(this.song()), this.now.world, ...(this.now.boss ? ['mol'] : [])]);
    for (const p of this.packs) {
      if (keep.has(p)) continue;
      this.packs.delete(p);
      this.engine.drop(p);
    }
  }

  // ---------------------------------------------------------------- music

  /** Another page, another fabric, a sheet over it. */
  scene(s: Scene): void {
    const was = this.now;
    this.now = s;
    if (was.page !== s.page) {
      if (s.page === 'hra') this.free = false;
      if (was.page === 'pribeh') this.rest = 0;
      this.mood = { done: 0 };
    }
    const level = s.covered ? 0.42 : s.page === 'uroven' || s.page === 'vysledek' ? 0.8 : s.page === 'pribeh' ? 0.7 : 1;
    if (level !== this.level) {
      this.level = level;
      this.engine.duck(level, level < 1 ? 1e6 : 0.3);
      for (const a of this.air) a.loop.cutoff(s.covered ? 700 : 20000, 0.3);
    }
    this.breathe();
    clearTimeout(this.waiting);
    // a blanket that only flies by does not change the band
    if (s.page === 'deka' && was.page === 'deka') this.waiting = setTimeout(() => this.choose(), STAY * 1000);
    else this.choose();
    // the band of the big moth warms up behind the card
    if (s.boss && this.base) void this.bring(['mol']);
  }

  private song(): SongId | null {
    const { page, world, kind, boss } = this.now;
    if (this.clock < this.rest) return null;
    if (kind === 'kriz') return 'vysivani';
    if (kind === 'stroj') return 'stroj';
    if (page === 'hra' && boss && !this.free) return 'mol';
    return OUTSIDE.has(page) ? (world as WorldId) : 'valcik';
  }

  private choose(fade = 1.3): void {
    const name = this.song();
    if (!name || !this.songs || !this.base) return;
    this.blend();
    if (name === this.playing) return;
    const { songs, player } = this;
    const start = (): void => {
      if (this.song() !== name || this.playing === name) return;
      this.playing = name;
      this.blend();
      player.play(songs.SONGS[name], fade);
      this.tidy();
    };
    void (name === 'valcik' ? this.band() : this.bring(this.playersOf(name))).then(start);
  }

  /** The base arrives in the order of the bank: the tin of buttons is the last one of the band. */
  private async band(): Promise<void> {
    while (!this.engine.has('chrastko')) await new Promise((r) => setTimeout(r, 100));
  }

  /** How much of the band plays and how fast. */
  private blend(): void {
    const { page, kind, boss } = this.now;
    const { done, gear = 1 } = this.mood;
    const { player } = this;
    player.tempo = kind === 'stroj' && page === 'hra' ? 1 + (gear - 1) * 0.075 : boss && page === 'hra' && !this.free ? 1 + done * 0.1 : 1;
    player.intensity =
      page === 'titul' ? 0.6 : page !== 'hra' ? (page === 'vysledek' || page === 'konec' ? 0.5 : 0.28)
      : kind === 'stroj' ? gear * 0.25
      : kind === 'kriz' ? 0.2 + done * 0.3
      : Math.min(1, (boss ? 0.45 : 0.32) + done * 0.42 + this.heat);
  }

  /** Every frame. `wheel` is how fast somebody runs in it. */
  tick(dt: number, mood: Mood | null, wheel: number): void {
    const was = this.clock;
    this.clock += dt;
    if (was < this.rest && this.clock >= this.rest) this.choose();
    this.heat = Math.max(0, this.heat - dt * 0.05);
    if (mood) this.mood = mood;
    this.blend();
    if (wheel > 0 && !this.whirr && this.engine.running && this.engine.has('kolo')) this.whirr = this.engine.loop('kolo', { gain: 0, fade: 0.8, bus: 'ambience', pan: 0.3 });
    if (!this.whirr) return;
    if (wheel <= 0) {
      this.whirr.stop(0.5);
      this.whirr = null;
      return;
    }
    this.whirr.gain(0.05 + 0.11 * Math.min(1, wheel / 3), 0.2);
    this.whirr.rate(0.62 + 0.24 * wheel, 0.2);
  }

  /** Silence for so many seconds. */
  private hold(seconds: number, fade: number): void {
    this.rest = this.clock + seconds;
    this.playing = null;
    this.player.stop(fade);
  }

  // ---------------------------------------------------------------- the air over a fabric

  private breathe(): void {
    if (!this.base) return;
    const { world, page, kind } = this.now;
    const near = !OUTSIDE.has(page) || kind === 'kriz' || kind === 'stroj' ? 0 : page === 'hra' ? 0.8 : 1;
    const place = near && WORLDS.has(world) ? world : '';
    if (place === this.airOf) {
      for (const a of this.air) a.loop.gain(a.gain * near, 1.2);
      return;
    }
    this.airOf = place;
    for (const a of this.air) a.loop.stop(1.1);
    this.air = [];
    clearTimeout(this.calls);
    if (!place) return;
    void this.bring([place as WorldId]).then(() => {
      if (this.airOf !== place) return;
      const { loops, calls, every } = AIR[place as WorldId];
      this.air = loops.map(([id, gain, rate = 1, pan = 0]) => ({ gain, loop: this.engine.loop(id, { gain: 0, rate, pan, fade: 2, bus: 'ambience', cutoff: this.now.covered ? 700 : 20000 }) }));
      this.breathe();
      this.call(calls, every);
    });
  }
  private call(list: Air['calls'], every: number): void {
    this.calls = setTimeout(() => {
      const [id, gain, rate = 1] = list[Math.floor(Math.random() * list.length)]!;
      if (!this.now.covered) this.engine.play(id, { gain: gain * (this.now.page === 'hra' ? 0.8 : 1), rate, pan: Math.random() * 1.4 - 0.7, vary: 0.05, bus: 'ambience', send: 0.5 });
      this.call(list, every);
    }, (0.35 + Math.random() * 0.65) * every * 1000);
  }

  // ---------------------------------------------------------------- notes in the key of whatever is playing

  private note(inst: string, midi: number, delay: number, dur: number, gain: number, send = 0.3): void {
    this.engine.play(inst, { midi, delay, dur, gain, vel: 0.85, bus: 'music', send });
  }
  /** The i-th step of the present chord above a note. */
  private step(i: number, above: number): number {
    const pcs = this.engine.harmony();
    let m = above;
    for (let k = 0; ; m++) if (pcs.includes(((m % 12) + 12) % 12) && k++ >= i) return m;
  }
  /** seconds to the next quarter of a beat */
  private get soon(): number {
    const m = this.player.now();
    const s = this.player.song;
    if (!m || !s) return 0;
    const q = m.phase * 4;
    return ((Math.ceil(q) - q) / 4) * (60 / (s.bpm * this.player.tempo));
  }
  /** seconds in a beat */
  private get beat(): number {
    const s = this.player.song;
    return s ? 60 / (s.bpm * this.player.tempo) : 0.5;
  }
  /** How many times this has happened without a pause. */
  private run(name: string, pause = 0.9): number {
    const r = this.runs.get(name) ?? { n: 0, t: -9 };
    r.n = this.clock - r.t > pause ? 0 : r.n + 1;
    r.t = this.clock;
    this.runs.set(name, r);
    return r.n;
  }
  /** A box of bells: steps of the chord one after another, the highest of them with a glockenspiel. */
  private chime(steps: readonly number[], o: { above?: number; every?: number; delay?: number; gain?: number } = {}): void {
    const { above = 72, every = this.beat / 4, delay = this.soon, gain = 0.5 } = o;
    steps.forEach((i, k) => {
      const m = this.step(i, above);
      this.note('musicbox', m, delay + k * every, 0.9, gain);
      if (k === steps.length - 1) this.note('glock', m + 12, delay + k * every, 0.9, gain * 0.5);
    });
  }
  /** Sewn, mended, won: up the chord, a breath and up again. */
  private fanfare(gain = 0.6): void {
    const e = Math.min(0.2, this.beat / 2);
    const t = this.soon;
    for (const [i, k] of [[0, 0], [1, 1], [2, 2], [3, 3], [2, 5], [3, 6], [4, 7]] as const) {
      const last = k === 7;
      this.note('musicbox', this.step(i, 74), t + k * e, last ? 1.4 : 0.5, gain);
      this.note('pizz', this.step(i, 62), t + k * e, 0.4, gain * 0.8);
      if (last || k === 3) this.note('glock', this.step(i, 86), t + k * e, 1.2, gain * 0.6);
    }
  }

  // ---------------------------------------------------------------- pages

  ui(name: string): void {
    if (name === 'none') return;
    const { engine } = this;
    if (name.startsWith('pet-')) return engine.play(`z-${name.slice(4)}`, { gain: 0.6, vary: 0.04 });
    const n = Number(name.at(-1));
    if (name.startsWith('letter')) {
      engine.play('plst', { gain: 0.24, rate: 1.2, vary: 0.05 });
      const m = this.songs?.LETTERS[n];
      if (m !== undefined) this.note('musicbox', m, 0, 1.2, 0.8), this.note('glock', m + 12, 0, 1.2, 0.3);
      return;
    }
    if (name.startsWith('tape')) {
      engine.play('metr', { gain: 0.6, rate: 1 + n * 0.08 });
      return this.chime([n * 2, n * 2 + 1], { delay: 0.16, every: 0.06, gain: 0.5 });
    }
    if (name.startsWith('star')) {
      engine.play('stopka', { gain: 0.6 });
      return this.chime([n - 1, n + 1], { above: 76, delay: 0.05, every: 0.07 });
    }
    if (name.startsWith('hop')) {
      engine.play('hop', { gain: 0.6, rate: 1 + n * 0.05, vary: 0.03 });
      return this.note('pizz', this.step(n, 64), 0, 0.3, 0.5);
    }
    for (const [id, o] of UI[name] ?? UI.tap!) engine.play(id, o);
    if (name === 'go') this.chime([0, 1, 2], { every: 0.055, delay: 0.04, gain: 0.36 });
    else if (name === 'news') this.chime([0, 2, 1, 3], { every: 0.09, delay: 0.05, gain: 0.44 });
    else if (name === 'grow') this.chime([0, 1, 2, 3], { every: 0.07, delay: 0.12, gain: 0.4 });
    else if (name === 'done') this.fanfare();
    else if (name === 'lost') for (const [k, i] of [3, 2, 1, 0].entries()) this.note('clarinet', this.step(i, 67), 0.05 + k * 0.24, k === 3 ? 0.9 : 0.22, 0.34 - k * 0.04);
    else if (name === 'moths') {
      // the music box runs down while a cloud comes over the quilt
      this.hold(1e6, 1.6);
      engine.play('roj', { gain: 0.9 });
    } else if (name === 'granny') {
      // she only sighs, and the band dares to come back
      for (const [k, m] of [67, 71, 69].entries()) this.note('accordion', m, 0.1 + k * 0.15, k === 2 ? 0.5 : 0.13, 0.2);
      if (this.rest > this.clock) this.rest = this.clock + 2.2;
    }
  }

  /** The big zip between two pictures. */
  zip(closing: boolean, seconds: number): void {
    this.engine.play(closing ? 'zapnout' : 'rozepnout', { gain: 0.75, rate: (closing ? 0.56 : 0.64) / Math.max(0.3, seconds) });
  }

  // ---------------------------------------------------------------- cloth

  /** `x` −1 … 1, `k` how much, `n` how many or which. */
  cloth(name: string, o: { x?: number; k?: number; n?: number } = {}): void {
    const { engine } = this;
    const { x = 0, k = 0, n = 0 } = o;
    const pan = Math.max(-0.7, Math.min(0.7, x * 0.6));
    if (name.startsWith('pet-') && name !== 'pet-ready') return engine.play(`z-${name.slice(4)}`, { gain: 0.8, vary: 0.04, pan: -0.2 });
    if (name.startsWith('made-')) {
      const steps = MADE[name.slice(5)] ?? [0, 2];
      engine.play('hotovo', { gain: 0.55, pan, rate: 0.9 + steps.length * 0.05 });
      if (name === 'made-rainbow') engine.play('trpyt', { gain: 0.5, pan });
      this.heat = Math.min(0.4, this.heat + 0.05 * steps.length);
      return this.chime(steps, { above: 76, every: 0.06, gain: 0.46 });
    }
    for (const [id, p] of CLOTH[name] ?? []) engine.play(id, { ...p, pan });
    switch (name) {
      case 'land':
        // every colour is made of something else
        return engine.play('knoflik', { gain: 0.24 + 0.1 * k, pan, rate: [1, 0.9, 1.1, 1.2, 0.84, 1.04][n % 6]!, vary: 0.06 });
      case 'sew': {
        // cascades climb the chord
        const i = Math.min(8, Math.max(0, n - 1));
        engine.play('nit', { gain: 0.56, pan, rate: 1 + i * 0.04, vary: 0.04 });
        const t = this.soon;
        this.note('musicbox', this.step(i, 72), t, 0.8, 0.46 + Math.min(4, i) * 0.03);
        if (k > 3 || i > 1) this.note('musicbox', this.step(i + 2, 72), t + this.beat / 4, 0.8, 0.4);
        if (i > 2) this.note('glock', this.step(i, 84), t + this.beat / 2, 0.8, 0.26);
        this.heat = Math.min(0.4, this.heat + 0.03 * n);
        return;
      }
      case 'pompom':
        return engine.play('pof', { gain: 0.8, pan, rate: 1.16 - 0.1 * k, vary: 0.05 });
      case 'rainbow':
        engine.play('duha', { gain: 0.5, pan });
        return this.chime(Array.from({ length: Math.min(7, 2 + Math.ceil(n / 4)) }, (_, i) => i), { above: 72, every: 0.055, gain: 0.36 });
      case 'whole':
        return this.chime([0, 1, 2, 3, 4, 5, 6], { above: 67, every: 0.07, delay: 0.42, gain: 0.5 });
      case 'zip':
        return engine.play('zip', { gain: 0.6, pan, rate: 0.9 + 0.5 * k });
      case 'zip-off':
      case 'moth-off':
        return this.chime([0, 2], { above: 76, delay: name === 'zip-off' ? 0.42 : 0.05, every: 0.08, gain: 0.36 });
      case 'home':
        engine.play('kapsa', { gain: 0.8, pan });
        return this.chime([0, 1, 3], { above: 74, delay: 0.14, every: 0.08, gain: 0.44 });
      case 'count':
        return engine.play('cink', { gain: 0.3, rate: 1 + Math.min(9, this.run('count')) * 0.045, vary: 0.02, pan: -0.4 });
      case 'goal':
        engine.play('trpyt', { gain: 0.4, pan: -0.3 });
        return this.chime([0, 1, 2], { above: 79, every: 0.08, gain: 0.44 });
      case 'spare': {
        const i = this.run('spare', 1.4);
        engine.play('cink', { gain: 0.44, pan, rate: 1 + Math.min(12, i) * 0.04 });
        return this.note('musicbox', this.step(Math.min(8, i), 72), 0, 0.6, 0.44);
      }
      case 'cross': {
        const i = this.run('cross', 1.2);
        engine.play('stopka', { gain: 0.44, vary: 0.05, pan: 0.3 });
        return this.note('musicbox', this.step((i % 5) + Math.floor(k * 3), 74), 0, 0.6, 0.3);
      }
      case 'gear':
        engine.play('prevod', { gain: 0.8, rate: 0.9 + n * 0.07 });
        return this.chime([n - 2, n - 1, n], { above: 74, every: 0.06, gain: 0.46 });
      case 'second':
        return engine.play('hodiny', { gain: 0.5 + (10 - n) * 0.05, rate: n % 2 ? 1 : 1.12, send: 0.2 });
      case 'pet-ready':
        engine.play('hop', { gain: 0.5, rate: 1.15 });
        return this.chime([2, 1, 3], { above: 76, every: this.beat / 4, gain: 0.44 });
      case 'boss-in':
        engine.play('mol-smich', { gain: 0.9 });
        return void [43, 42, 41, 38].forEach((m, i) => this.note('tuba', m, 0.7 + i * 0.16, i === 3 ? 0.6 : 0.12, 0.6));
      case 'boss-hurt':
        this.heat = Math.min(0.4, this.heat + 0.04);
        // he needs time to breathe between two of them
        if (this.clock - this.cried < 0.45) return engine.play('dunk', { gain: 0.4, pan, vary: 0.1 });
        this.cried = this.clock;
        return engine.play('mol-au', { gain: 0.62, pan, vary: 0.08 });
      case 'boss-off':
        this.free = true;
        engine.play('mol-pa', { gain: 0.9 });
        // the wedding band packs up, the meadow has the word again
        this.hold(2.4, 0.7);
        return;
      case 'won':
        this.heat = 0.4;
        engine.play('trpyt', { gain: 0.5 });
        this.fanfare();
    }
  }
}
