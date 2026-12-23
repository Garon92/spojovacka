/** One game from the first button to the last: whose turn it is, what the hand does and what the page shows. */
import type { Input, Way } from './core/input';
import { cellAt, pieceAt, type Family, type Pos } from './game/board';
import { choose } from './game/bot';
import type { Work } from './game/embroidery';
import type { Tip, WorldId } from './game/levels';
import type { Move } from './game/moves';
import { petOf, type PetId } from './game/pets';
import { allowed, finale, help, play, ready } from './game/play';
import { Rng } from './game/rng';
import { metresText, type Rush } from './game/rush';
import { isLost, isWon, progress, start, type Counts, type Game, type Goal, type Rules } from './game/state';
import type { Result } from './game/steps';
import type { Stage } from './kit/game/three/stage';
import { Hanging, type Box, type Helper } from './scene/hanging';
import { Hoop } from './scene/hoop';
import type { Patchwork } from './scene/patchwork';
import { goalIcon, type Hud, type Kind } from './ui/hud';
import { PRAISE, TIPS } from './ui/lines';

export interface Ears {
  cloth(name: string, o?: { x?: number; k?: number; n?: number }): void;
  ui(name: string): void;
}
export interface Setup {
  kind: Kind;
  rules: Rules;
  seed: number;
  world: WorldId;
  pet: PetId | null;
  stars: readonly [number, number] | null;
  tip?: Tip;
  work?: Work;
  rush?: Rush;
  /** things that are already back: they stand in the theatre behind */
  back: readonly number[];
  hints: () => boolean;
  knows: (id: string) => boolean;
  learn: (id: string) => void;
  touch: () => boolean;
  /** after every move */
  sewn: () => void;
  won: (o: End) => void;
  lost: () => void;
}
export interface End {
  score: number;
  counts: Counts;
  /** stitches that were not needed */
  left: number | null;
  helped: boolean;
  moves: number;
}
/** a move by the button itself: until it comes to it, the button may already be somewhere else */
type Wish = { id: number; dx: number; dy: number } | { id: number };

const STEP: Record<Way, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
/** seconds without a move before a hint */
const THINK = 7;
const COLORS = ['#ffb3b8', '#b8dcff', '#ffe38a', '#bff0b0', '#e0c4ff', '#ffd0a0'];

export class Play {
  readonly place: Hanging;
  readonly g: Game;
  /** why the game stands still */
  readonly hold = new Set<string>();
  helped = false;
  private readonly cloth: Patchwork;
  private readonly dice = new Rng((Math.random() * 1e9) | 0);
  private phase: 'enter' | 'mine' | 'busy' | 'finale' | 'end' = 'enter';
  private next: Wish | null = null;
  private drag: { id: number; cell: Pos; x: number; y: number; was: Pos | null } | null = null;
  private pace = 1;
  private still = 0;
  private hinted = false;
  /** points already told by the picture, and what the page shows */
  private told = 0;
  private shown = 0;
  private left: number | null;
  /** the last second that was heard */
  private second = 0;
  /** crosses on their way, by colour */
  private readonly flying = new Map<number, number[][]>();
  private charge = 0;
  private wasReady = false;
  private tips: string[] = [];
  private tipMoves = 0;
  private after = 0;
  private wonAt = 0;

  constructor(
    stage: Stage,
    readonly o: Setup,
    private readonly hud: Hud,
    private readonly ears: Ears,
    input: Input,
  ) {
    const helper: Helper = o.work ? { kind: 'hoop', hoop: new Hoop(o.work) } : o.rush ? { kind: 'machine' } : o.pet ? { kind: 'wheel', pet: o.pet } : null;
    this.g = start(o.rules, o.seed, o.pet);
    this.left = this.g.stitches;
    this.place = new Hanging(stage, o.world, helper);
    this.place.backdrop.stand([...o.back]);
    this.cloth = this.place.lay(this.g, {
      sound: (n, s) => this.heard(n, s),
      goal: (kind, color, family) => this.target(kind, color, family),
      counted: (kind, color, family) => this.counted(kind, color, family),
      points: (x, y, value, color) => {
        this.told += value;
        if (o.stars) hud.word(...this.place.toScreen(x, y), String(value), value >= 150 ? 'word--big' : '', COLORS[color] ?? '#fff6e2');
      },
      shake: () => {},
      wound: (n) => this.place.wheel?.wind(n),
      pet: () => this.place.beside,
      boss: (n) => this.g.boss && hud.boss(n, this.g.boss.max, this.g.boss.wait),
    });
    hud.setup({
      kind: o.kind,
      goals: o.work
        ? [0, 1, 2, 3, 4, 5].filter((c) => o.work!.need(c)).map((c) => ({ icon: `k${c}`, left: o.work!.left(c) }))
        : this.g.goals.map((goal) => ({ icon: goalIcon(goal, this.g.boss?.id), left: goal.kind === 'boss' ? 1 : goal.left, goal: { ...goal } })),
      stitches: this.g.stitches,
      stars: o.stars,
      pet: o.pet ? petOf(o.pet) : null,
      boss: this.g.boss?.id ?? null,
    });
    if (this.g.boss) hud.boss(this.g.boss.hp, this.g.boss.max, this.g.boss.wait);
    if (o.rush) hud.clock(o.rush.left), hud.gear(1, 0, metresText(0));
    hud.onStar = (i) => ears.ui(`tape${i}`);
    input.onWay = (w) => this.way(w);
    input.onPick = () => this.pick();
    input.onPet = () => this.pet();
    const list = o.work ? TIPS.kriz : o.rush ? TIPS.stroj : o.tip ? TIPS[o.tip] : null;
    if (list && (o.tip || !o.knows(`rada:${o.kind}`))) this.tips = [...list];
    this.after = this.cloth.enter();
  }

  // ---------------------------------------------------------------- what the picture asks

  private heard(name: string, s?: { x?: number; k?: number; n?: number }): void {
    this.ears.cloth(name, s);
    if (name === 'sew' && s?.n) {
      const word = PRAISE[Math.min(PRAISE.length - 1, s.n - 3)];
      if (s.n >= 3 && word && this.phase !== 'finale') this.hud.cheer(word);
    }
    if (this.phase === 'finale' && name === 'turn' && this.left) {
      // stitches that are left turn into something special, the rest of them only into points
      this.left = Math.max(0, this.left - Math.max(1, Math.ceil(this.left / Math.max(1, this.extra--))));
      this.hud.stitches(this.left);
    }
    const { rush } = this.o;
    if (rush && name.startsWith('made-') && this.phase !== 'end') this.hud.clock(rush.left, rush.made(name.slice(5) as Family));
  }
  private extra = 0;

  private index(kind: Goal['kind'], color?: number, family?: Family): number {
    return this.g.goals.findIndex((x) => x.kind === kind && x.color === color && x.family === family);
  }
  /** Where does this button fly? */
  private target(kind: Goal['kind'], color?: number, family?: Family): readonly [number, number] | null {
    const { work, rush } = this.o;
    if (work) {
      if (kind !== 'color' || color === undefined || work.done) return null;
      const list = work.sew(color);
      if (!list.length) return null;
      const q = this.flying.get(color) ?? [];
      q.push(list);
      this.flying.set(color, q);
      return this.place.hoop!.spot(list[0]!);
    }
    if (rush) return kind === 'color' ? this.place.machine!.needle : null;
    const i = this.index(kind, color, family);
    // the counter on the label is what the player sees, so it decides
    const left = (this.wanted[i] ??= this.g.goals[i]?.need ?? 0);
    if (i < 0 || left <= 0) return null;
    this.wanted[i] = left - 1;
    const at = this.hud.spot(i);
    return at && this.place.toWorld(...at);
  }
  /** how many of every goal have not set out yet */
  private readonly wanted: number[] = [];
  /** … and how many have not arrived */
  private readonly missing: number[] = [];

  private counted(kind: Goal['kind'], color?: number, family?: Family): void {
    const { work, rush } = this.o;
    if (work) {
      const list = this.flying.get(color ?? -1)?.shift();
      if (!list) return;
      this.place.hoop!.sewn(list);
      this.ears.cloth('cross', { n: list.length, k: 1 - work.missing / work.total });
      const cs = [0, 1, 2, 3, 4, 5].filter((c) => work.need(c));
      cs.forEach((c, i) => this.hud.goal(i, work.left(c)));
      return;
    }
    if (rush) {
      this.place.machine!.take(color ?? 0);
      const was = rush.gear;
      rush.sew(1);
      if (rush.gear > was) this.ears.cloth('gear', { n: rush.gear });
      return;
    }
    const i = this.index(kind, color, family);
    const goal = this.g.goals[i];
    if (!goal) return;
    const left = (this.missing[i] = Math.max(0, (this.missing[i] ?? goal.need) - 1));
    this.hud.goal(i, kind === 'boss' ? 0 : left);
    this.ears.cloth(left || kind === 'boss' ? 'count' : 'goal', { n: left });
  }
  /** Goals counted on the cloth can grow again, so the label asks the rules between two moves. */
  private recount(): void {
    this.g.goals.forEach((x, i) => {
      if (x.kind === 'boss') return;
      this.missing[i] = this.wanted[i] = x.left;
      this.hud.goal(i, x.left, false);
    });
    if (this.g.boss) this.hud.boss(this.g.boss.hp, this.g.boss.max, this.g.boss.wait);
  }

  // ---------------------------------------------------------------- moves

  private get mine(): boolean {
    return this.phase === 'mine' && !this.hold.size;
  }
  private find(id: number): Pos | null {
    const { board } = this.g;
    const i = board.cells.findIndex((c) => c.piece?.id === id);
    return i < 0 ? null : { x: i % board.w, y: Math.floor(i / board.w) };
  }
  private wish(w: Wish): void {
    if (this.phase === 'end' || this.phase === 'finale') return;
    if (this.mine) return this.carry(w);
    // it is remembered and what is running hurries up
    this.next = w;
    if (this.phase === 'busy') this.pace = 2;
  }
  private carry(w: Wish): void {
    const a = this.find(w.id);
    if (!a) return;
    const m: Move = 'dx' in w ? { do: 'swap', a, b: { x: a.x + w.dx, y: a.y + w.dy } } : { do: 'tap', a };
    if (!allowed(this.g, m)) {
      if (cellAt(this.g.board, a.x, a.y)?.pin) this.ears.cloth('pin-on', {});
      else this.ears.cloth('stuck', {});
      return;
    }
    const r = play(this.g, m);
    this.run(r);
    if (!r.ok) return;
    this.tipMoves++;
    if (this.g.stitches !== null) this.hud.stitches((this.left = this.g.stitches));
    if (this.o.rush && !this.o.rush.running) this.o.rush.running = true;
  }
  private run(r: Result): void {
    this.cloth.forget();
    this.cloth.picked = null;
    this.still = 0;
    this.hinted = false;
    this.phase = 'busy';
    this.cloth.play(r.steps, this.g);
  }

  /** The one in the wheel is wound up and may help. */
  pet(): void {
    if (this.phase === 'end' || this.phase === 'finale' || !ready(this.g) || this.hold.size) return;
    if (this.phase !== 'mine') return void (this.petNext = true);
    this.o.learn('rada:kolo');
    // grandma has nothing more to say about the wheel
    if (this.tips[0] === TIPS.kolo[0]) this.tell(true);
    this.place.wheel?.help();
    this.ears.cloth(`pet-${this.g.pet!.id}`, {});
    this.run(help(this.g));
    this.wasReady = false;
    this.hud.ready(false);
  }
  private petNext = false;

  /** Grandma has a few more. */
  more(n: number): void {
    this.helped = true;
    this.g.stitches = (this.g.stitches ?? 0) + n;
    this.hud.stitches((this.left = this.g.stitches));
    this.phase = 'mine';
    this.still = 0;
  }
  private suggest(): void {
    const m = choose(this.g, this.dice.clone(), 60);
    if (m) this.cloth.suggest(m.a, m.do === 'swap' ? m.b : null);
  }

  // ---------------------------------------------------------------- the hand

  private cell(px: number, py: number): Pos | null {
    const [x, y] = this.place.toWorld(px, py);
    return this.cloth.cellAt(x, y);
  }
  down(px: number, py: number): void {
    this.cloth.cursor = null;
    if (this.phase === 'finale') return void (this.pace = 3);
    if (this.phase === 'end') return;
    const cell = this.cell(px, py);
    const id = cell && this.cloth.idAt(cell);
    if (!cell || id === null) {
      this.cloth.picked = null;
      return;
    }
    this.still = 0;
    this.drag = { id, cell, x: px, y: py, was: this.cloth.picked };
    this.cloth.picked = cell;
    this.ears.cloth('pick', { x: this.side(cell.x) });
  }
  move(px: number, py: number): void {
    const { drag } = this;
    if (!drag) return;
    const [dx, dy] = [(px - drag.x) / this.place.scale, (py - drag.y) / this.place.scale];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.4) return;
    this.drag = null;
    this.cloth.picked = null;
    this.wish(Math.abs(dx) > Math.abs(dy) ? { id: drag.id, dx: Math.sign(dx), dy: 0 } : { id: drag.id, dx: 0, dy: Math.sign(dy) });
  }
  up(): void {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;
    const { cell, was } = drag;
    if (was && Math.abs(was.x - cell.x) + Math.abs(was.y - cell.y) === 1) {
      const id = this.cloth.idAt(was);
      this.cloth.picked = null;
      if (id !== null) this.wish({ id, dx: cell.x - was.x, dy: cell.y - was.y });
    } else if (this.special(drag.id)) {
      this.cloth.picked = null;
      this.wish({ id: drag.id });
    } else if (was && was.x === cell.x && was.y === cell.y) this.cloth.picked = null;
  }
  /** Was anything held? */
  cancel(): boolean {
    const held = !!this.cloth.picked;
    this.drag = null;
    this.cloth.picked = null;
    return held;
  }
  /** Something that goes off when it is touched? */
  private special(id: number): boolean {
    const p = this.find(id);
    return !!p && pieceAt(this.g.board, p.x, p.y)!.power !== 'none';
  }
  private side(x: number): number {
    return this.cloth.w > 1 ? (x / (this.cloth.w - 1)) * 2 - 1 : 0;
  }

  // ---------------------------------------------------------------- keys and gamepads

  private way(w: Way): void {
    if (this.hold.size || this.phase === 'end') return;
    const { cloth } = this;
    const { board } = this.g;
    const [dx, dy] = STEP[w];
    if (!cloth.cursor) {
      cloth.cursor = this.middle();
      return;
    }
    if (cloth.picked) {
      const id = cloth.idAt(cloth.picked);
      const to = { x: cloth.picked.x + dx, y: cloth.picked.y + dy };
      cloth.picked = null;
      if (cellAt(board, to.x, to.y)?.cloth) cloth.cursor = to;
      if (id !== null) this.wish({ id, dx, dy });
      return;
    }
    // over what the moths have eaten
    for (let [x, y] = [cloth.cursor.x + dx, cloth.cursor.y + dy]; x >= 0 && y >= 0 && x < board.w && y < board.h; [x, y] = [x + dx, y + dy])
      if (cellAt(board, x, y)!.cloth) {
        cloth.cursor = { x, y };
        this.still = Math.min(this.still, THINK - 2);
        this.ears.cloth('step', { x: this.side(x) });
        return;
      }
  }
  private middle(): Pos {
    const { board } = this.g;
    const list = board.cells.flatMap((c, i) => (c.cloth ? [{ x: i % board.w, y: Math.floor(i / board.w) }] : []));
    const far = (p: Pos): number => Math.hypot(p.x - (board.w - 1) / 2, p.y - (board.h - 1) / 2);
    return list.reduce((a, b) => (far(b) < far(a) ? b : a));
  }
  private pick(): void {
    if (this.hold.size || this.phase === 'end') return;
    if (this.phase === 'finale') return void (this.pace = 3);
    const { cloth } = this;
    if (!cloth.cursor) return void (cloth.cursor = this.middle());
    const id = cloth.idAt(cloth.cursor);
    if (id === null) return;
    if (cloth.picked) {
      cloth.picked = null;
      // twice on something special sets it off
      if (this.special(id)) this.wish({ id });
      return;
    }
    cloth.picked = { ...cloth.cursor };
    this.still = 0;
    this.ears.cloth('pick', { x: this.side(cloth.cursor.x) });
  }

  // ---------------------------------------------------------------- grandma

  /** The reader taps on what she said. */
  heardIt(): void {
    this.ears.ui('tap');
    this.tell(true);
  }
  private tell(next = false): void {
    if (next) this.tips.shift();
    this.tipMoves = 0;
    // talk about the wheel must not cover it
    this.hud.say(this.tips[0] ? this.fill(this.tips[0]) : null, this.tips[0]?.includes('{zvire}'));
    if (!this.tips.length) this.o.learn(`rada:${this.o.kind}`);
  }
  private fill(text: string): string {
    const pet = this.o.pet ? petOf(this.o.pet) : null;
    return text.replace('{klepni}', this.o.touch() ? 'Klepni' : 'Klikni').replace('{zvire}', pet?.name ?? '');
  }

  // ---------------------------------------------------------------- time

  arrange(w: number, h: number): void {
    this.hud.measure();
    const box = (el: HTMLElement): Box | null => {
      const b = this.hud.box(el);
      return b.width > 4 && b.height > 4 ? { x: b.left, y: b.top, w: b.width, h: b.height } : null;
    };
    this.place.arrange(w, h, box(this.hud.board) ?? { x: 0, y: 0, w, h }, box(this.hud.beside));
  }

  frame(dt: number): void {
    const { g, hud, cloth, place } = this;
    const { rush } = this.o;
    place.pace = this.pace;
    place.update(dt);
    if (this.phase === 'enter') {
      this.after -= dt;
      if (this.after <= 0) {
        this.phase = 'mine';
        if (this.tips.length) this.tell();
        if (this.o.tip === 'swap') this.suggest(), (this.hinted = true);
      }
    } else if (this.phase === 'busy' && cloth.script.ready) this.settle();
    else if (this.phase === 'finale' && cloth.script.idle) this.close();

    // ---- the page follows the picture
    this.shown += (this.told - this.shown) * (1 - Math.exp(-dt * 9));
    if (Math.abs(this.told - this.shown) < 1.5) this.shown = this.told;
    if (this.o.stars) hud.points(Math.round(this.shown));
    if (g.pet) {
      const k = g.pet.charge / g.pet.need;
      this.charge += (k - this.charge) * (1 - Math.exp(-dt * 7));
      place.wheel!.charge = k;
      hud.charge(this.charge);
      const now = ready(g) && this.phase === 'mine';
      if (now && !this.wasReady) {
        this.wasReady = true;
        hud.ready(true);
        this.ears.cloth('pet-ready', {});
        if (!this.o.knows('rada:kolo') && !this.tips.length) (this.tips = [...TIPS.kolo]), this.tell();
      }
    }
    if (rush && this.phase !== 'enter' && this.phase !== 'end') {
      const on = rush.step(dt);
      place.machine!.gear = rush.gear;
      hud.clock(rush.left);
      hud.gear(rush.gear, rush.heat, metresText(rush.metres));
      const s = Math.ceil(rush.left);
      if (rush.running && s !== this.second) {
        this.second = s;
        if (s <= 10 && s > 0) this.ears.cloth('second', { n: s });
      }
      if (!on && this.phase !== 'finale') this.finish('Konec!');
    }
    if (this.phase === 'mine') {
      this.still += dt;
      if (!this.hinted && this.still > THINK && this.o.hints() && !rush) {
        this.hinted = true;
        this.suggest();
      }
    }
  }

  /** Everything is sewn on and has fallen down. */
  private settle(): void {
    const { g, cloth } = this;
    const { work } = this.o;
    const over = isWon(g) || isLost(g) || (work?.done ?? false);
    // the end waits for the last thing to arrive
    if (over && !cloth.script.idle) return;
    if (cloth.script.idle) {
      if (!cloth.same) cloth.sync(g);
      if (!work && !this.o.rush) this.recount();
      this.told = g.score;
    }
    this.pace = this.o.rush ? 1.5 : 1;
    this.o.sewn();
    if (work?.done) return this.finish('Hotovo!');
    if (isWon(g)) return this.finish(g.boss ? 'Kšá!' : 'Zašito!');
    if (isLost(g)) {
      this.phase = 'end';
      this.next = null;
      this.o.lost();
      return;
    }
    this.phase = 'mine';
    if (this.tips.length && this.tipMoves >= 2) this.tell(true);
    if (this.petNext) {
      this.petNext = false;
      return this.pet();
    }
    const w = this.next;
    this.next = null;
    if (w) this.carry(w);
  }

  private finish(word: string): void {
    const { g, cloth, hud, place } = this;
    this.phase = 'finale';
    this.next = null;
    this.drag = null;
    this.tips = [];
    hud.say(null);
    hud.ready(false);
    cloth.picked = cloth.cursor = null;
    cloth.forget();
    hud.cheer(word, true);
    this.ears.cloth('won', {});
    place.effects.confetti(cloth.w, cloth.h, 46);
    this.wonLeft = g.stitches;
    if (this.o.rush || this.o.work) {
      place.hoop?.shine();
      place.wheel?.cheer(3);
      cloth.script.tween(cloth.script.time, this.o.work ? 2.2 : 1.6, () => {});
      return;
    }
    place.wheel?.cheer(4);
    cloth.script.cursor = Math.max(cloth.script.cursor, cloth.script.time) + 0.75;
    this.extra = Math.min(g.stitches ?? 0, 12);
    const r = finale(g);
    if (r.steps.length) cloth.play(r.steps, g);
    cloth.script.tween(cloth.script.cursor, 0.7, () => {});
  }
  private wonLeft: number | null = null;

  private close(): void {
    if (this.phase === 'end') return;
    const { g } = this;
    if (this.wonAt === 0) {
      // the tape has to get to the end first
      this.told = g.score;
      this.wonAt = 1;
      if (this.o.stars && Math.abs(this.told - this.shown) > 40) return;
    }
    if (this.o.stars && Math.abs(this.told - this.shown) > 4) return;
    this.phase = 'end';
    this.o.won({ score: g.score, counts: g.counts, left: this.wonLeft, helped: this.helped, moves: g.moves });
  }

  /** What the band should know. */
  get mood(): { done: number; gear?: number } {
    const { work, rush } = this.o;
    if (rush) return { done: 0, gear: rush.gear };
    return { done: work ? 1 - work.missing / work.total : progress(this.g) };
  }
  /** Is there something to lose? */
  get running(): boolean {
    return this.phase !== 'end' && this.g.moves > 0;
  }
  get ended(): boolean {
    return this.phase === 'end';
  }
  get busy(): boolean {
    return this.phase === 'busy' || this.phase === 'finale' || this.phase === 'enter';
  }
  /** for a robot in tests */
  robot(look = 40): void {
    if (!this.mine) return;
    if (ready(this.g)) return this.pet();
    const m = choose(this.g, this.dice, look);
    if (!m) return;
    const id = this.g.board.cells[m.a.y * this.g.board.w + m.a.x]!.piece!.id;
    this.carry(m.do === 'swap' ? { id, dx: m.b.x - m.a.x, dy: m.b.y - m.a.y } : { id });
  }

  dispose(): void {
    this.place.dispose();
  }
}
