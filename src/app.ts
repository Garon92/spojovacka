/** The flow of the game: which page lies over which picture, what is being sewn and what gets written down. */
import type * as THREE from 'three';
import { Sound } from './audio/sound';
import { Input } from './core/input';
import { addCounts, Save } from './core/storage';
import { badge, earned, type Badge, type Sum } from './game/badges';
import { dailyLevel, keyOf, patchOf, streak } from './game/daily';
import { embroideryRules, PATTERNS, Work } from './game/embroidery';
import { isBoss, LEVELS, PER_WORLD, WORLDS, type WorldId } from './game/levels';
import { petOf, type PetId } from './game/pets';
import { ALL, isOpen, newPets, next, starsFor, starsOf, sum } from './game/progress';
import { medal, MEDALS, metresText, RUSH, Rush } from './game/rush';
import { noCounts } from './game/state';
import { THINGS } from './game/things';
import { recordActivity } from './kit/activity';
import { plural } from './kit/cz';
import { h } from './kit/dom';
import { GameUi } from './kit/game/ui';
import { Stage } from './kit/game/three/stage';
import { prefersReducedMotion, subscribeSettings } from './kit/settings';
import { renewWhen } from './kit/game/renew';
import { Play, type End, type Setup } from './play';
import { Blanket } from './scene/blanket';
import type { Box } from './scene/place';
import { Title } from './scene/title';
import { BasketPage } from './ui/basket';
import { CalendarPage } from './ui/calendar';
import { goalChips, LevelCard, petRow, ResultCard, type Answer, type Outcome } from './ui/card';
import { EndingPage } from './ui/ending';
import { GalleryPage } from './ui/gallery';
import { goalIcon, Hud } from './ui/hud';
import { icon } from './ui/icons';
import { MapPage } from './ui/map';
import { dayPatch, num, starRow, stitched } from './ui/parts';
import { StoryPage, type StoryId } from './ui/story';
import { TitlePage } from './ui/title';
import { Zip } from './ui/zip';
import granny from './ui/babicka.webp';

/** what is being sewn */
export type Job = { kind: 'dira'; id: number } | { kind: 'den'; key: string } | { kind: 'kriz'; i: number } | { kind: 'stroj' };
type Look = 'titul' | 'deka' | 'hra';
/** where the addresses of the game before this one lead now */
const OLD_LINKS: Readonly<Record<string, string>> = { denni: 'den', mapa: 'deka', pohoda: 'vysivani', 'na-cas': 'stroj', zviratka: 'kosik', uspechy: 'kosik' };
/** stitches grandma can spare */
const SPARE = 5;
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export class App {
  readonly save = new Save();
  readonly input = new Input();
  readonly sound = new Sound();
  readonly ui: GameUi;
  readonly stage: Stage;
  readonly hud: Hud;
  readonly zip = new Zip();
  play: Play | null = null;
  title: Title | null = null;
  blanket: Blanket | null = null;
  private look: Look = 'titul';
  private job: Job = { kind: 'dira', id: 0 };
  private readonly cover: TitlePage;
  private readonly map: MapPage;
  private readonly card: LevelCard;
  private readonly result: ResultCard;
  private readonly gallery: GalleryPage;
  private readonly calendar: CalendarPage;
  private readonly basket: BasketPage;
  private readonly ending: EndingPage;
  private readonly story: StoryPage;
  /** the zip is closed: time stands still behind it */
  private zipped = true;
  private turning = false;
  private dirty = 3;
  private losses = 0;
  /** what happens when the camera has nothing to do */
  private after: { t: number; run: () => void } | null = null;
  private hand = { id: -1 };
  /** which part of the title melody has been played on the letters */
  private melody = 0;

  constructor(private readonly root: HTMLElement) {
    const canvas = root.querySelector('canvas')!;
    this.stage = new Stage({ canvas, frame: (dt) => this.frame(dt), onLevel: () => (this.dirty = 3) });
    this.ui = new GameUi({ app: 'spojovacka', root, sound: (n) => this.sound.ui(n), outMs: 280 });
    this.zip.onMove = (closing, s) => this.sound.zip(closing, s);
    root.append(this.zip.el);
    const { ui } = this;
    const back = (): void => void ui.back();
    this.hud = new Hud({ pause: () => this.pause(), pet: () => this.play?.pet(), coach: () => this.play?.heardIt() });
    this.cover = new TitlePage(ui, {
      play: () => this.setOut(),
      works: () => ui.go('vysivani'),
      machine: () => this.machineSheet(),
      day: () => ui.go('den'),
      basket: () => ui.go('kosik'),
      settings: () => this.settings(),
    });
    this.map = new MapPage({ open: (id) => this.openHole(id), back, world: () => this.music() });
    this.card = new LevelCard({ play: () => void this.start({ kind: 'dira', id: this.card.id }), back, pet: (id) => this.choose(id) });
    this.result = new ResultCard((a) => this.answer(a), (p) => {
      this.choose(p);
      ui.toast({ text: `${petOf(p).name} běží v kole`, icon: icon(`p-${p}`), ms: 1800 });
    });
    this.gallery = new GalleryPage({ open: (i) => void this.start({ kind: 'kriz', i }), locked: (t) => this.no(`Nejdřív vrať ${THINGS[t]!.whom} na deku`, `v${t}`), back });
    this.calendar = new CalendarPage({ play: (key) => void this.start({ kind: 'den', key }), back });
    this.basket = new BasketPage({ back, pet: (id) => this.choose(id) });
    this.ending = new EndingPage();
    this.story = new StoryPage((n) => this.sound.ui(n));
    this.screens();
    this.pointer(canvas);
    this.watch();
  }

  async boot(): Promise<void> {
    renewWhen(() => this.ui.current === 'titul' && !this.ui.covered);
    await Promise.all([this.zip.ready(), document.fonts.load('800 20px "Grandstander Variable"', 'Hrát'), document.fonts.load('800 20px "Grandstander Variable"', 'ěšč')]).catch(() => undefined);
    this.zip.shut();
    this.motion();
    this.show('titul');
    this.stage.start();
    recordActivity('spojovacka', this.activity());
    if (!this.hash()) this.ui.go('titul');
    await wait(60);
    const boot = this.root.querySelector('.boot');
    boot?.classList.add('is-gone');
    setTimeout(() => boot?.remove(), 500);
    // a link straight to the sewing opens the zip by itself
    if (!this.turning) await this.unzip();
    this.sound.load();
  }

  // ---------------------------------------------------------------- the picture

  private get place(): { scene: THREE.Scene; camera: THREE.Camera } | null {
    return this.look === 'titul' ? this.title : this.look === 'deka' ? this.blanket : (this.play?.place ?? null);
  }
  /** Things that are back, for the theatre behind the letters and the cloth. */
  private get back(): number[] {
    return LEVELS.flatMap((l) => (starsOf(this.save.stars, l.id) ? [l.id] : []));
  }
  private get here(): WorldId {
    return WORLDS[LEVELS[Math.min(LEVELS.length - 1, next(this.save.stars))]!.world]!.id;
  }

  /** Another picture. The blanket stays: everybody returns to it. */
  private show(l: Look): void {
    if (l !== 'titul') {
      this.title?.dispose();
      this.title = null;
    }
    if (l !== 'hra') this.drop();
    if (l === 'titul' && !this.title) {
      this.title = new Title(this.stage, this.here, this.save.data.pet);
      this.title.backdrop.stand(this.back);
    }
    if (l === 'deka') {
      if (this.blanket && this.blanket.pet.id !== this.save.data.pet) {
        this.blanket.dispose();
        this.blanket = null;
      }
      this.blanket ??= new Blanket(this.stage, this.save.data.pet);
      this.map.blanket = this.blanket;
    }
    this.look = l;
    this.arrange();
    this.dirty = 3;
  }
  private drop(): void {
    this.play?.dispose();
    this.play = null;
  }

  /** Closes the zip, changes what is behind it and opens it again. */
  private async turn(fn: () => void, text = ''): Promise<void> {
    if (this.turning) return;
    this.turning = true;
    await this.zip.cover(text);
    this.zipped = true;
    try {
      fn();
      const p = this.place;
      if (p) this.stage.warm(p.scene, p.camera);
      this.dirty = 3;
      if (text) await wait(500);
    } finally {
      this.turning = false;
    }
    await this.unzip();
  }
  private async unzip(): Promise<void> {
    // the first picture is drawn behind it
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const open = this.zip.open();
    await wait(prefersReducedMotion() ? 0 : 230);
    this.zipped = false;
    this.opened?.();
    this.opened = null;
    await open;
  }
  private shaded: unknown = null;
  private beat = 0;
  /** what waits for the zip */
  private opened: (() => void) | null = null;

  /** How fast somebody runs in the wheel that is in the picture. */
  private get running(): number {
    if (this.zipped || this.ui.covered || this.still) return 0;
    const wheel = this.look === 'titul' ? this.title?.wheel : this.look === 'hra' ? this.play?.place.wheel : null;
    return wheel?.pet.speed ?? 0;
  }

  private frame(dt: number): void {
    this.input.tick(dt);
    this.sound.tick(dt, this.ui.current === 'hra' && this.play ? this.play.mood : null, this.running);
    if (this.still && this.dirty <= 0) return;
    this.dirty--;
    const go = this.zipped ? 0 : dt;
    const { look } = this;
    if (look === 'titul') this.title?.update(go);
    else if (look === 'deka' && this.blanket) {
      if (this.ui.current === 'pribeh') this.story.update(go);
      this.blanket.update(go);
      if (this.ui.current === 'deka') this.map.follow();
    } else if (this.play) this.play.frame(go);
    if (this.after && !this.zipped && (this.after.t -= dt) <= 0) {
      const { run } = this.after;
      this.after = null;
      run();
    }
    const p = this.place;
    if (!p) return;
    // slow machines get new shadows only sometimes
    const { level, renderer } = this.stage;
    renderer.shadowMap.autoUpdate = level === 2 || p !== this.shaded || this.dirty > 0 || ++this.beat % (3 - level) === 0;
    this.shaded = p;
    this.stage.render(p.scene, p.camera as THREE.PerspectiveCamera);
  }
  /** full pages cover the picture, sheets stop the game */
  private get still(): boolean {
    const c = this.ui.current ?? '';
    return ['vysivani', 'den', 'kosik'].includes(c) || (c === 'hra' && this.ui.covered);
  }

  private arrange(): void {
    const { width: w, height: ht } = this.stage;
    const tall = ht > w;
    const rect = (el: HTMLElement): Box => {
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height };
    };
    this.title?.arrange(w, ht, rect(this.cover.name), rect(this.cover.beside));
    if (this.blanket) {
      const c = this.ui.current;
      const panel = c === 'uroven' ? this.card.panel : c === 'vysledek' ? this.result.panel : null;
      if (!panel) this.blanket.arrange(w, ht, { x: 0, y: tall ? 0 : ht * 0.09, w, h: tall ? ht : ht * 0.89 });
      else if (tall) this.blanket.arrange(w, ht, { x: 0, y: 30, w, h: Math.max(200, ht - rect(panel).h - 40) });
      else this.blanket.arrange(w, ht, { x: 0, y: ht * 0.04, w: Math.max(200, w - rect(panel).w - 30), h: ht * 0.92 });
      if (c === 'deka') this.map.size();
    }
    this.play?.arrange(w, ht);
    this.dirty = 3;
  }

  // ---------------------------------------------------------------- pages

  private screens(): void {
    const { ui, save } = this;
    ui.screen('titul', { el: this.cover.el, back: 'exit', enter: (_, from) => {
      this.refresh();
      if (this.look !== 'titul') this.show('titul');
      this.melody = 0;
      const come = (): void => {
        this.arrange();
        this.title?.enter((i) => this.sound.ui(`letter${i}`));
      };
      if (from === null || this.zipped) this.opened = come;
    } });
    ui.screen('deka', { el: this.map.el, back: () => void this.home(), enter: (p, from) => {
      if (from !== 'uroven' && from !== 'vysledek') this.blanket!.set([...save.stars]);
      this.arrange();
      this.map.show(save.stars, (p as number | undefined) ?? Math.min(LEVELS.length - 1, next(save.stars)));
    } });
    ui.screen('uroven', { el: this.card.el, back: () => ui.go('deka', this.card.id), enter: (p, from) => {
      const id = p as number;
      this.card.show(id, save.stars, save.data.best[id] ?? 0, save.data.pet);
      if (from !== 'deka' && from !== 'vysledek') this.blanket!.set([...save.stars]);
      this.arrange();
      this.blanket!.lookAt(id, 1, this.zipped);
    } });
    ui.screen('vysledek', { el: this.result.el, back: () => this.answer('home'), enter: (p) => {
      this.result.show(p as Outcome);
      this.arrange();
    } });
    ui.screen('hra', { el: this.hud.el, back: () => this.stop() });
    ui.screen('konec', { el: this.ending.el, back: () => this.leave() });
    ui.screen('vysivani', { el: this.gallery.el, back: () => void this.home(), enter: () => this.gallery.show(save) });
    ui.screen('den', { el: this.calendar.el, back: () => void this.home(), enter: (p) => {
      const d = p as { key: string; fresh: boolean } | undefined;
      this.calendar.show(save, d?.key, d?.fresh);
    } });
    ui.screen('kosik', { el: this.basket.el, back: () => void this.home(), enter: () => {
      this.basket.show(save, this.sum());
      save.update('seen', (v) => void v.splice(0, v.length, ...v.filter((x) => x !== 'novinky')));
    } });
    ui.screen('pribeh', { el: this.story.el, back: () => void this.home(), enter: (p) => {
      const s = p as { id: StoryId; end: () => void };
      this.story.show(s.id, this.blanket!, s.end);
    }, leave: () => this.story.leave() });
    ui.onChange(() => {
      this.input.playing = ui.current === 'hra' && !ui.covered;
      this.play?.hold[ui.covered || ui.current !== 'hra' ? 'add' : 'delete']('page');
      if (!this.input.playing) this.play?.cancel();
      ui.keepAwake(ui.current === 'hra');
      this.music();
      this.dirty = 3;
    });
  }

  /** Back to the cover; pages that came from it only close. */
  private async home(): Promise<void> {
    if (this.look === 'titul') return this.ui.go('titul');
    await this.turn(() => {
      this.show('titul');
      this.ui.go('titul');
    });
  }
  private refresh(): void {
    const { save } = this;
    const n = next(save.stars);
    const done = Object.keys(save.data.pictures).length;
    const today = keyOf(new Date());
    this.cover.show({
      where: n >= LEVELS.length ? 'celá deka' : n === 0 && !save.knows('pribeh:zacatek') ? 'od začátku' : `díra ${n + 1}`,
      pictures: `${done} ${plural(done, 'obrázek', 'obrázky', 'obrázků')}`,
      metres: save.data.rush.best ? metresText(save.data.rush.best) : 'na čas',
      day: patchOf(today),
      dayDone: !!save.data.days[today],
      news: save.knows('novinky'),
    });
  }
  private no(text: string, pic: string): void {
    this.sound.ui('no');
    this.ui.toast({ text, icon: icon(pic), ms: 2200 });
  }

  private music(): void {
    const { current, covered } = this.ui;
    const j = this.job;
    const playing = current === 'hra' || current === 'konec';
    const id = j.kind === 'dira' ? j.id : j.kind === 'den' ? dailyLevel(j.key).id : 0;
    const over = (i: number): WorldId => WORLDS[LEVELS[i]!.world]!.id;
    const card = current === 'uroven';
    const world = playing || (current === 'vysledek' && j.kind === 'dira') ? over(id) : card ? over(this.card.id) : current === 'deka' && this.map.world >= 0 ? WORLDS[this.map.world]!.id : this.here;
    const boss = playing ? j.kind === 'dira' && isBoss(j.id) : card && isBoss(this.card.id);
    this.sound.scene({ page: current ?? 'titul', world, kind: playing ? j.kind : null, boss, covered });
  }

  private watch(): void {
    const { input, ui } = this;
    ui.guard(() => ui.current === 'hra' && !!this.play?.running && this.job.kind !== 'kriz');
    input.onPause = () => this.pause();
    input.onDrop = () => this.stop();
    input.onMenu = (a) => {
      const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;
      if (a === 'press') ui.press();
      else if (a === 'back') ui.back();
      else ui.move(way[a]);
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      this.keepWork();
      if (this.job.kind === 'stroj') this.pause();
    });
    subscribeSettings(() => this.motion());
    window.addEventListener('hashchange', () => ui.current !== 'hra' && this.hash());
    new ResizeObserver(() => {
      this.arrange();
      if (ui.current === 'deka') this.map.at(Math.min(LEVELS.length - 1, next(this.save.stars)));
      else if (ui.current === 'uroven') this.blanket?.lookAt(this.card.id, 1, true);
    }).observe(this.root);
  }
  private motion(): void {
    const calm = prefersReducedMotion();
    if (this.title) this.title.calm = calm;
    if (this.play) this.play.place.calm = calm;
  }

  /** garon.cz/spojovacka/#hrat sews the next hole right away; #vysivani, #stroj, #den, #kosik, #deka; links to the old game keep their meaning */
  private hash(): boolean {
    const asked = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const id = OLD_LINKS[asked] ?? asked;
    if (id === 'hrat') {
      void this.start({ kind: 'dira', id: this.coming });
      return true;
    }
    if (id === 'deka') {
      this.show('deka');
      this.ui.go('deka');
      return true;
    }
    if (['vysivani', 'den', 'kosik'].includes(id)) {
      this.ui.go('titul');
      this.ui.go(id);
      return true;
    }
    if (id === 'stroj') {
      this.ui.go('titul');
      this.machineSheet();
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- the way to a hole

  /** The hole that is on; the last one when all of them are sewn. */
  private get coming(): number {
    return Math.min(LEVELS.length - 1, next(this.save.stars));
  }

  /** Hrát: straight to the next hole; the very first time through the story. */
  private setOut(): void {
    if (this.turning) return;
    if (!this.save.knows('pribeh:zacatek')) return void this.tell('zacatek', () => {
      this.save.learn('pribeh:zacatek');
      void this.start({ kind: 'dira', id: this.coming });
    });
    const id = next(this.save.stars);
    void this.turn(() => {
      this.show('deka');
      if (id >= LEVELS.length) this.ui.go('deka', LEVELS.length - 1);
      else this.ui.go('uroven', id);
    });
  }
  private async tell(id: StoryId, end: () => void): Promise<void> {
    await this.turn(() => {
      this.show('deka');
      this.ui.go('pribeh', { id, end });
    });
  }
  private openHole(id: number): void {
    const { stars } = this.save;
    if (!isOpen(stars, id)) return this.no(`Nejdřív zašij díru ${next(stars) + 1}`, 'dira');
    this.sound.ui('open');
    this.ui.go('uroven', id);
  }
  private choose(id: PetId): void {
    this.save.data.pet = id;
    this.save.commit('pet');
  }

  // ---------------------------------------------------------------- sewing

  async start(job: Job): Promise<void> {
    if (this.turning) return;
    const w = job.kind === 'dira' && job.id % PER_WORLD === 0 && !starsOf(this.save.stars, job.id) ? `Vítej ${WORLDS[LEVELS[job.id]!.world]!.where}!` : '';
    await this.turn(() => {
      this.drop();
      this.job = job;
      this.ui.go('hra');
      this.play = new Play(this.stage, this.setup(job), this.hud, this.sound, this.input);
      this.motion();
      this.show('hra');
    }, w);
  }

  private setup(job: Job): Setup {
    const { save } = this;
    const common = {
      back: this.back,
      hints: () => save.data.prefs.hints,
      knows: (id: string) => save.knows(id),
      learn: (id: string) => save.learn(id),
      touch: () => this.root.hasAttribute('data-touch'),
      won: (e: End) => this.won(e),
      lost: () => void this.lost(),
      sewn: () => this.keepWork(),
    };
    const seed = Math.floor(Math.random() * 2 ** 30);
    if (job.kind === 'dira') {
      const l = LEVELS[job.id]!;
      return { ...common, kind: 'dira', rules: l, seed, world: WORLDS[l.world]!.id, pet: save.data.pet, stars: l.stars, tip: starsOf(save.stars, job.id) ? undefined : l.tip };
    }
    if (job.kind === 'den') {
      const l = dailyLevel(job.key);
      return { ...common, kind: 'den', rules: l, seed: l.seed, world: WORLDS[l.world]!.id, pet: save.data.pet, stars: l.stars };
    }
    if (job.kind === 'kriz') {
      const p = PATTERNS[job.i]!;
      const old = save.work(job.i);
      const work = new Work(p, old);
      this.spent = save.data.moves[p.thing] ?? 0;
      return { ...common, kind: 'kriz', rules: embroideryRules(p), seed, world: WORLDS[LEVELS[p.thing]!.world]!.id, pet: null, stars: null, work: work.done ? new Work(p) : work };
    }
    return { ...common, kind: 'stroj', rules: RUSH, seed, world: this.here, pet: null, stars: null, rush: new Rush() };
  }

  /** moves that went into this picture before */
  private spent = 0;
  /** An embroidery is never lost. */
  private keepWork(): void {
    const { job, play } = this;
    if (job.kind !== 'kriz' || !play?.o.work) return;
    const { thing } = PATTERNS[job.i]!;
    this.save.data.moves[thing] = this.spent + play.g.moves;
    this.save.update('works', (w) => (w[thing] = [...play.o.work!.sewn]));
    this.save.commit('moves');
  }

  /** Back during a game: a held button is put down first. */
  private stop(): void {
    if (!this.play?.cancel()) this.pause();
  }
  pause(): void {
    const { ui, play, job } = this;
    if (ui.current !== 'hra' || ui.covered || !play || play.ended || this.turning) return;
    this.keepWork();
    const sheet = ui.sheet<'go' | 'again' | 'settings' | 'quit'>({
      title: 'Přestávka',
      className: 'gk-sheet--small sheet--pause',
      dismiss: 'go',
      actions: [
        { label: 'Šít dál', value: 'go', kind: 'main', focus: true },
        { label: job.kind === 'kriz' ? 'Znovu od začátku' : 'Znovu', value: 'again' },
        { label: 'Nastavení', value: 'settings', sound: 'open' },
        { label: job.kind === 'kriz' ? 'Odložit' : 'Odejít', value: 'quit', sound: 'back' },
      ],
    });
    void sheet.closed.then(async (c) => {
      if (this.play !== play) return;
      if (c === 'settings') void this.settings().closed.then(() => this.play === play && this.pause());
      else if (c === 'quit') this.leave();
      else if (c === 'again') {
        if (job.kind === 'kriz') {
          if (!(await ui.confirm({ title: 'Vypárat všechno?', text: 'Obrázek začne znovu od prvního křížku.', yes: 'Vypárat', danger: true }))) return;
          this.save.update('works', (w) => void delete w[PATTERNS[job.i]!.thing]);
          this.save.update('moves', (w) => void delete w[PATTERNS[job.i]!.thing]);
        }
        void this.start(job);
      }
    });
  }

  /** From the cloth back to where it came from. */
  private leave(key?: { key: string; fresh: boolean }): void {
    const { job } = this;
    if (job.kind === 'dira') {
      void this.turn(() => {
        this.show('deka');
        this.ui.go('uroven', job.id);
      });
      return;
    }
    void this.turn(() => {
      this.show('titul');
      if (job.kind === 'stroj') this.ui.go('titul');
      else this.ui.go(job.kind === 'kriz' ? 'vysivani' : 'den', key);
    });
  }

  private async lost(): Promise<void> {
    const { ui, play, job } = this;
    if (!play) return;
    const left = play.g.goals.filter((x) => x.left > 0).map((x) => ({ icon: goalIcon(x, play.g.boss?.id), n: x.kind === 'boss' ? 0 : x.left }));
    if (!play.helped) {
      this.sound.ui('granny');
      const c = await ui.sheet<'more' | 'end'>({
        title: 'Došly ti stehy',
        className: 'sheet--granny',
        body: h('div', { class: 'offer' }, h('img', { src: granny, alt: '', width: 150, height: 150 }), h('p', null, 'Ještě chybí'), goalChips(left), h('p', { class: 'offer__say' }, `„Počkej, mám tu ještě kousek nitě.“`)),
        actions: [{ label: `Vzít si ${SPARE} stehů`, value: 'more', kind: 'main', focus: true, sound: 'go' }, { label: 'Nechat toho', value: 'end' }],
      }).closed;
      if (this.play !== play) return;
      if (c === 'more') return play.more(SPARE);
    }
    this.losses++;
    this.count(play.g.counts);
    this.sound.ui('lost');
    const stars = sum(this.save.stars);
    const c = await ui.sheet<'again' | 'quit'>({
      title: 'Tentokrát ne',
      className: 'sheet--lost',
      body: h('div', { class: 'offer' }, h('p', null, 'Zbylo už jen'), goalChips(left), stars >= 7 ? h('div', { class: 'offer__pets' }, h('p', null, this.losses > 1 ? 'Zkus jiné zvířátko:' : 'Kdo poběží v kole?'), petRow(stars, this.save.data.pet, (id) => this.choose(id))) : null),
      actions: [{ label: 'Zkusit znovu', value: 'again', kind: 'main', focus: true, sound: 'go' }, { label: job.kind === 'dira' ? 'Na deku' : 'Odejít', value: 'quit', sound: 'back' }],
    }).closed;
    if (this.play !== play) return;
    if (c === 'again') void this.start(job);
    else this.leave();
  }

  private count(c: ReturnType<typeof noCounts>): void {
    addCounts(this.save.data.total, c);
    this.save.commit('total');
  }

  // ---------------------------------------------------------------- done

  private sum(game: Sum['game'] = null): Sum {
    const { data } = this.save;
    return {
      stars: data.stars,
      total: data.total,
      game,
      pictures: Object.keys(data.pictures).length,
      metres: data.rush.best,
      streak: streak((k) => data.onTime.includes(k), keyOf(new Date())),
      patches: Object.keys(data.days).length,
    };
  }
  /** Badges earned by this game. */
  private badges(e: End): Badge[] {
    const { data } = this.save;
    const fresh = earned(this.sum({ counts: e.counts, left: e.left, helped: e.helped })).filter((id) => !data.badges[id]);
    if (!fresh.length) return [];
    this.save.update('badges', (b) => fresh.forEach((id) => (b[id] = keyOf(new Date()))));
    this.save.learn('novinky');
    return fresh.map((id) => badge(id)!);
  }

  private won(e: End): void {
    const { job, save } = this;
    this.losses = 0;
    this.count(e.counts);
    if (job.kind === 'dira') this.sewn(job.id, e);
    else if (job.kind === 'den') this.patched(job.key, e);
    else if (job.kind === 'kriz') this.stitched(job.i, e);
    else this.seamed(e);
    save.commit();
    recordActivity('spojovacka', this.activity());
  }

  private sewn(id: number, e: End): void {
    const { data } = this.save;
    const old = [...data.stars];
    const before = sum(old);
    const n = starsFor(e.score, LEVELS[id]!.stars, e.helped);
    const best = data.best[id] ?? 0;
    const again = starsOf(old, id) > 0;
    for (let i = 0; i <= id; i++) data.stars[i] ??= 0;
    for (let i = 0; i <= id; i++) data.best[i] ??= 0;
    data.stars[id] = Math.max(n, starsOf(old, id));
    data.best[id] = Math.max(best, e.score);
    const o: Outcome = {
      id,
      stars: n,
      again,
      score: e.score,
      best,
      record: again && e.score > best,
      helped: e.helped,
      pets: newPets(before, sum(data.stars)),
      badges: this.badges(e),
      world: !again && isBoss(id) && id < LEVELS.length - 1 ? Math.floor(id / PER_WORLD) + 1 : null,
      end: !again && id === LEVELS.length - 1,
    };
    void this.turn(() => {
      this.show('deka');
      const b = this.blanket!;
      b.set(old);
      this.ui.go('vysledek', o);
      b.lookAt(id, 1, true);
      this.opened = () => {
        const long = b.mend(id, n, again, (what, k) => this.sound.ui(what === 'star' ? `star${k}` : what));
        this.after = { t: long - 0.35, run: () => {
          this.result.come();
          if (o.pets.length || o.badges.length) this.sound.ui('news');
        } };
      };
    });
  }

  private answer(a: Answer): void {
    if (this.turning || this.ui.current !== 'vysledek') return;
    this.after = null;
    this.result.come();
    const { id } = this.job as { id: number };
    const b = this.blanket!;
    if (a === 'again') return void this.start({ kind: 'dira', id });
    b.set([...this.save.stars]);
    if (a === 'end') {
      this.save.learn('pribeh:konec');
      return void this.tell('konec', () => void this.home());
    }
    if (a === 'home') return this.ui.go('deka', id);
    const to = Math.min(LEVELS.length - 1, next(this.save.stars));
    // the pet jumps to the next hole and the seam follows it
    if (to === id + 1) {
      b.stay(id);
      b.go(to, (n) => this.sound.ui(`hop${n}`));
    }
    this.ui.go('uroven', to);
  }

  private patched(key: string, e: End): void {
    const { data } = this.save;
    const n = starsFor(e.score, dailyLevel(key).stars, e.helped);
    const old = data.days[key] ?? 0;
    data.days[key] = Math.max(old, n);
    const today = keyOf(new Date());
    if (key === today && !data.onTime.includes(key)) data.onTime.push(key);
    const row = streak((k) => data.onTime.includes(k), today);
    const p = patchOf(key);
    this.finish({
      title: THINGS[p.thing]!.name,
      picture: dayPatch(p, true),
      stars: n,
      big: num(e.score),
      lines: row > 1 && key === today ? [`${row} ${plural(row, 'den', 'dny', 'dní')} po sobě!`] : [],
      record: false,
      badges: this.badges(e),
      actions: [{ label: 'Přišít do kalendáře', run: () => this.leave({ key, fresh: true }) }, { label: 'Znovu', run: () => void this.start({ kind: 'den', key }) }],
    });
  }
  private stitched(i: number, e: End): void {
    const { save } = this;
    const p = PATTERNS[i]!;
    const old = save.data.pictures[p.thing] ?? 0;
    const moves = e.moves + this.spent;
    save.data.pictures[p.thing] = old ? Math.min(old, moves) : moves;
    delete save.data.moves[p.thing];
    delete save.data.works[p.thing];
    const more = PATTERNS.findIndex((q, k) => k !== i && starsOf(save.stars, q.thing) > 0 && !save.data.pictures[q.thing]);
    this.finish({
      title: `${THINGS[p.thing]!.name} v rámečku`,
      picture: h('span', { class: 'frame__cloth' }, stitched(p, null, true)),
      stars: null,
      big: `${moves} ${plural(moves, 'tah', 'tahy', 'tahů')}`,
      lines: old ? [`Nejmíň to bylo ${Math.min(old, moves)}.`] : ['Pověsit na zeď a nikomu nepůjčovat.'],
      record: !!old && moves < old,
      badges: this.badges(e),
      actions: [{ label: 'Na zeď', run: () => this.leave() }, ...(more >= 0 ? [{ label: 'Další obrázek', run: () => void this.start({ kind: 'kriz', i: more }) }] : [])],
    });
  }
  private seamed(e: End): void {
    const { data } = this.save;
    const rush = this.play!.o.rush!;
    const m = rush.metres;
    const old = data.rush.best;
    data.rush = { best: Math.max(old, m), games: data.rush.games + 1, gear: Math.max(data.rush.gear, rush.best) };
    const n = medal(m);
    this.finish({
      title: 'To je ale šev!',
      picture: icon('stroj'),
      stars: n,
      big: metresText(m),
      lines: [n < 3 ? `Na ${n === 2 ? 'třetí' : n === 1 ? 'druhou' : 'první'} hvězdu je potřeba ušít ${MEDALS[n]} metrů.` : m > 100 ? 'To už by stačilo na plachtu!' : 'Stroj potřebuje vychladnout.'],
      record: old > 0 && m > old,
      badges: this.badges(e),
      actions: [{ label: 'Ještě jednou', run: () => void this.start({ kind: 'stroj' }) }, { label: 'Stačilo', run: () => this.leave() }],
    });
  }
  private finish(e: Parameters<EndingPage['show']>[0]): void {
    this.ending.show(e);
    this.ui.go('konec');
    this.sound.ui(e.badges.length ? 'news' : 'done');
  }

  // ---------------------------------------------------------------- sheets

  private machineSheet(): void {
    const { rush } = this.save.data;
    const s = this.ui.sheet<'go' | 'no'>({
      title: 'Šicí stroj',
      className: 'sheet--machine',
      dismiss: 'no',
      close: true,
      body: h(
        'div',
        { class: 'offer' },
        icon('stroj', 'offer__pic'),
        h('p', null, 'Za jak dlouhý šev stačí minuta?'),
        h('ul', { class: 'medals' }, ...MEDALS.map((m, i) => h('li', { class: rush.best >= m ? 'is-on' : '' }, starRow(i + 1), h('b', null, `${m} m`)))),
        rush.best ? h('p', { class: 'offer__best' }, 'Nejdelší šev: ', h('b', null, metresText(rush.best))) : null,
      ),
      actions: [{ label: 'Šlápnout na pedál', value: 'go', kind: 'main', focus: true, sound: 'go' }],
    });
    void s.closed.then((c) => c === 'go' && void this.start({ kind: 'stroj' }));
  }

  settings() {
    const { save, ui } = this;
    return ui.openSettings({
      rows: [{ kind: 'switch', label: 'Nápověda', hint: 'Po chvíli ukáže, co prohodit', get: () => save.data.prefs.hints, set: (v) => save.update('prefs', (p) => (p.hints = v)) }],
      about: h('div', { class: 'gk-about' }, h('p', null, 'Všechno je ušité, zahrané a naprogramované přímo pro tuhle hru. Písmo Grandstander.'), save.knows('pribeh:zacatek') ? h('p', null, h('button', { type: 'button', class: 'link', onclick: () => {
        if (ui.current === 'hra') return;
        ui.back();
        void this.tell('zacatek', () => void this.home());
      } }, 'Pustit znovu začátek příběhu')) : null),
      reset: { text: 'Zmizí hvězdy, výšivky, nášivky i zvířátka. Moli budou mít radost.', run: () => {
        save.resetAll();
        recordActivity('spojovacka', this.activity());
        void this.home().then(() => this.refresh());
      } },
    });
  }

  private activity() {
    const { stars } = this.save;
    const n = next(stars);
    const s = sum(stars);
    return { metric: { value: s, of: ALL, unit: ['hvězda', 'hvězdy', 'hvězd'] as const }, progress: s / ALL, note: n < LEVELS.length ? `${WORLDS[LEVELS[n]!.world]!.name}, díra ${n + 1}` : null };
  }

  // ---------------------------------------------------------------- hands

  private pointer(canvas: HTMLCanvasElement): void {
    const xy = (e: PointerEvent): [number, number] => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const playing = (): Play | null => (this.ui.current === 'hra' && !this.ui.covered && !this.zipped ? this.play : null);
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.ui.current === 'titul' && !this.zipped) return this.letter(...xy(e));
      // one finger sews, the others only hold the phone
      if (this.hand.id >= 0) return;
      const p = playing();
      if (!p) return;
      e.preventDefault();
      this.hand.id = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      p.down(...xy(e));
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        const { width, height } = this.stage;
        const [x, y] = xy(e);
        const at = [(x / width) * 2 - 1, 1 - (y / height) * 2] as const;
        this.title?.point(...at);
        this.play?.place.point(...at);
        if (this.ui.current === 'titul') canvas.style.cursor = (this.title?.at(x, y) ?? -1) === -1 ? '' : 'pointer';
        else canvas.style.cursor = '';
      }
      if (e.pointerId === this.hand.id) playing()?.move(...xy(e));
    });
    const end = (e: PointerEvent, ok: boolean): void => {
      if (e.pointerId !== this.hand.id) return;
      this.hand.id = -1;
      if (ok) playing()?.up();
      else playing()?.cancel();
    };
    canvas.addEventListener('pointerup', (e) => end(e, true));
    canvas.addEventListener('pointercancel', (e) => end(e, false));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** The letters are a small instrument: one after another they play the beginning of the melody. */
  private letter(x: number, y: number): void {
    const t = this.title;
    const i = t?.at(x, y) ?? -1;
    if (!t || i === -1) return;
    if (i === -2) {
      t.wheel.cheer(3);
      return this.sound.ui(`pet-${this.save.data.pet}`);
    }
    t.flick(i);
    this.sound.ui(`letter${i}`);
    this.melody = i === this.melody ? this.melody + 1 : i === 0 ? 1 : 0;
    if (this.melody < 10) return;
    this.melody = 0;
    t.effects.confetti(9, 4, 60);
    t.wheel.cheer(6);
    this.sound.ui('done');
  }
}
