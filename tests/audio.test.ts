import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASE, PACKS, type PackId } from '../src/audio/bank';
import { Sound, type Scene } from '../src/audio/sound';
import { LETTERS, SONGS, TONIC, type SongId, type WorldId } from '../src/audio/songs/index';
import { THEME } from '../src/audio/songs/valcik';
import { WORLDS } from '../src/game/levels';
import { PETS } from '../src/game/pets';
import { peakOf, Rng } from '../src/kit/game/audio/dsp';
import { mel, proofread } from '../src/kit/game/audio/score';

const FABRICS = WORLDS.map((w) => w.id) as WorldId[];
const bankOf = (...packs: PackId[]) => [...BASE, ...packs.flatMap((p) => PACKS[p])];
const ids = (...packs: PackId[]) => new Set(bankOf(...packs).map((d) => d.id));
const packs = (id: SongId): PackId[] => (id === 'valcik' ? [] : [id]);

/** everything the cloth and the pages ask for, read from the code */
const SOURCES = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.startsWith('kit') && !f.startsWith('audio')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
const said = (re: RegExp) => [...new Set([...SOURCES.matchAll(re)].map((m) => m[1]!))];
const CLOTH = [
  ...said(/on\.sound\('([a-z-]+)'/g), ...said(/ears\.cloth\('([a-z-]+)'/g),
  ...'boss-in land pet swap nope sew turn needle pompom rainbow whole bow throw thimble pin roll stomp darn patch yarn yarn-off yarn-on pin-off pin-on moth-off munch zip zip-off boss-hurt boss-off boss-turn boss-land toy home mix spare'.split(' '),
  ...['needle', 'pompom', 'bow', 'rainbow'].map((f) => `made-${f}`), ...'pick step stuck count goal cross gear second won pet-ready'.split(' '),
];
const PAGES = [...said(/sound(?:\.ui)?\('([a-z]+)'/g), ...said(/'data-sound': '([a-z]+)'/g), ...said(/sound: '([a-z]+)'/g), ...'tap back open close slide move go no none news done lost granny page moths munch patch stitch grow'.split(' ')];

function listen(have = ids()) {
  const s = new Sound();
  const heard = new Set<string>();
  const loop = { gain() {}, rate() {}, pan() {}, cutoff() {}, stop() {}, playing: true };
  vi.spyOn(s.engine, 'play').mockImplementation((id) => void heard.add(id));
  vi.spyOn(s.engine, 'loop').mockImplementation((id) => (heard.add(id), loop));
  vi.spyOn(s.engine, 'pack').mockResolvedValue();
  vi.spyOn(s.engine, 'load').mockResolvedValue();
  vi.spyOn(s.engine, 'has').mockImplementation((id) => have.has(id));
  vi.spyOn(s.engine, 'running', 'get').mockReturnValue(true);
  const played: string[] = [];
  vi.spyOn(s.player, 'play').mockImplementation((song) => void played.push(song.id));
  vi.spyOn(s.player, 'stop').mockImplementation(() => void played.push('-'));
  return { s, heard, played };
}
const scene = (o: Partial<Scene> = {}): Scene => ({ page: 'hra', world: 'louka', kind: 'dira', boss: false, covered: false, ...o });

describe('zvuky', () => {
  afterEach(() => void vi.useRealTimers());

  it('na každé látce je slyšet všechno, co se tam může stát', async () => {
    expect(CLOTH.length).toBeGreaterThan(60);
    for (const [what, list] of [...FABRICS.map((w) => [scene({ world: w }), [w]] as const), [scene({ boss: true, world: 'les' }), ['les', 'mol']] as const, [scene({ kind: 'stroj' }), ['stroj']] as const, [scene({ kind: 'kriz' }), ['vysivani']] as const]) {
      vi.useFakeTimers();
      const have = ids(...list);
      const { s, heard } = listen(have);
      s.load();
      s.scene(what);
      await vi.advanceTimersByTimeAsync(60_000);
      for (const name of new Set(CLOTH)) {
        if ((name.startsWith('boss') || name === 'gear') && !list.some((p) => p === 'mol' || p === 'stroj')) continue;
        if ((name.startsWith('boss') && !what.boss) || (name === 'gear' && what.kind !== 'stroj')) continue;
        const before = heard.size;
        const known = [...heard];
        heard.clear();
        for (let n = 1; n < 9; n++) for (const k of [0, 0.5, 1, 5]) s.cloth(name, { x: k * 2 - 1, k, n });
        expect(heard.size, `${name} mlčí`).toBeGreaterThan(0);
        known.forEach((x) => heard.add(x));
        expect(heard.size).toBeGreaterThanOrEqual(before);
      }
      for (const p of PETS) s.cloth(`pet-${p.id}`);
      s.tick(0.02, { done: 0.4, gear: 3 }, 1.4);
      s.tick(0.02, null, 0);
      vi.useRealTimers();
      expect([...heard].filter((id) => !have.has(id)), JSON.stringify(what)).toEqual([]);
    }
  });

  it('stránkám, zipu a mazlíčkům stačí základ', () => {
    const { s, heard } = listen();
    for (const n of new Set(PAGES)) {
      heard.clear();
      s.ui(n);
      if (n !== 'none') expect(heard.size, n).toBeGreaterThan(0);
    }
    for (const n of [0, 1, 2]) s.ui(`tape${n}`), s.ui(`star${n + 1}`), s.ui(`hop${n}`);
    for (let i = 0; i < 10; i++) s.ui(`letter${i}`);
    for (const p of PETS) s.ui(`pet-${p.id}`);
    s.zip(true, 0.5);
    s.zip(false, 0.6);
    const have = ids();
    expect([...heard].filter((id) => !have.has(id))).toEqual([]);
  });

  it('hudba jde za kamerou, velký mol si přivede vlastní a po něm je chvíli ticho', async () => {
    vi.useFakeTimers();
    const { s, played } = listen();
    const wait = async (seconds: number) => {
      for (let i = 0; i < seconds * 20; i++) {
        s.tick(0.05, { done: 0.2 }, 0);
        await vi.advanceTimersByTimeAsync(50);
      }
    };
    s.load();
    s.scene(scene({ page: 'titul', kind: null }));
    await wait(0.5);
    await vi.waitFor(() => expect(played).toEqual(['valcik']));
    s.scene(scene({ page: 'deka', kind: null }));
    await wait(0.3);
    expect(played).toEqual(['valcik', 'louka']);
    // over the forest and further: only where the camera stays does the band start
    s.scene(scene({ page: 'deka', kind: null, world: 'les' }));
    await wait(0.3);
    s.scene(scene({ page: 'deka', kind: null, world: 'zima' }));
    await wait(2);
    expect(played).toEqual(['valcik', 'louka', 'zima']);
    s.scene(scene({ world: 'zima', boss: true }));
    await wait(0.3);
    expect(played.at(-1)).toBe('mol');
    s.cloth('boss-off');
    await wait(1);
    expect(played.at(-1)).toBe('-');
    await wait(3);
    expect(played.at(-1)).toBe('zima');
    s.scene(scene({ page: 'vysledek', kind: null, world: 'zima' }));
    await wait(1);
    expect(played.filter((x) => x === 'zima')).toHaveLength(2);
    // the story: moths eat the music as well, grandmother brings it back
    s.scene(scene({ page: 'pribeh', kind: null }));
    await wait(1);
    expect(played.at(-1)).toBe('valcik');
    s.ui('granny');
    await wait(1);
    s.ui('moths');
    await wait(9);
    expect(played.at(-1)).toBe('-');
    s.ui('granny');
    await wait(3);
    expect(played.at(-1)).toBe('valcik');
  });

  it('žádný zvuk není němý, přebuzený ani dvakrát', () => {
    for (const bank of [BASE, ...Object.values(PACKS)]) expect(new Set(bank.map((d) => d.id)).size).toBe(bank.length);
    const seen = new Set<string>();
    for (const d of [...BASE, ...Object.values(PACKS).flat()]) {
      if (d.kind !== 'hit' || seen.has(d.id)) continue;
      seen.add(d.id);
      const { ch } = d.render(0, new Rng(7));
      for (const c of ch) expect(c.every(Number.isFinite), d.id).toBe(true);
      expect(peakOf(ch), d.id).toBeGreaterThan(0.03);
      expect(peakOf(ch), d.id).toBeLessThan(1);
    }
  }, 60_000);
});

describe('hudba', () => {
  const all = Object.entries(SONGS) as [SongId, (typeof SONGS)[SongId]][];

  it('nástroje jsou v balíku a hrají ve svém rozsahu', () => {
    for (const [id, song] of all) {
      const bank = bankOf(...packs(id));
      const have = new Set(bank.map((d) => d.id));
      expect(Object.values(song.channels).map((c) => c.inst).filter((i) => !have.has(i)), id).toEqual([]);
      const ranges: Record<string, [number, number]> = {};
      for (const d of bank) if (d.kind === 'pitched') ranges[d.id] = [Math.min(...d.roots), Math.max(...d.roots)];
      expect(proofread(song, ranges).filter((i) => i.text.includes('outside') || i.text.includes('not defined')), id).toEqual([]);
    }
  });

  it('každá skladba zná svůj domov a nehraje pořád to samé', () => {
    for (const [id, song] of all) {
      const list = song.form.map((f) => song.sections[f]!);
      expect(new Set(song.form).size, id).toBeGreaterThanOrEqual(4);
      expect(Object.keys(song.sections).every((s) => song.form.includes(s)), id).toBe(true);
      expect(list.some((s) => s.chords.some((c) => c.root === TONIC[id])), id).toBe(true);
      expect((list.reduce((n, s) => n + s.beats, 0) / song.bpm) * 60, id).toBeGreaterThan(80);
    }
  });

  it('písmena v názvu hrají začátek valčíku', () => {
    expect(mel(THEME, { meter: 3 }).slice(0, 10).map((n) => n.n)).toEqual([...LETTERS]);
  });

  it('všechny látky jsou ušité ze stejné melodie', () => {
    // up two steps, down two: 5 1 3 2 1 in every key, also in the minor ones
    const shape = (list: readonly number[]) => list.slice(1).map((n, i) => Math.sign(n - list[i]!)).join();
    const theme = shape(LETTERS.slice(0, 5));
    for (const [id, song] of all) {
      const sung = Object.values(song.sections).flatMap((s) => s.parts.filter((p) => !song.channels[p.ch]!.drum).map((p) => p.notes.slice(0, 5).map((n) => n.n)));
      expect(sung.some((n) => shape(n) === theme), id).toBe(true);
    }
  });
});
