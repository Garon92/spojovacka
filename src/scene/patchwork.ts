/**
 * The cloth with everything on it. The rules hand over a list of steps, this plays them: it never decides anything,
 * it only knows where every button is right now and where it goes. One cell is one unit, the middle is in 0, 0.
 */
import * as THREE from 'three';
import type { Family, Piece, Pos, Power } from '../game/board';
import type { WorldId } from '../game/levels';
import type { Game, Goal } from '../game/state';
import { familyOf, type BossStep, type Fall, type FallStep, type Fx, type Hit, type MixStep, type MothStep, type PocketStep, type SewStep, type Step, type SwapStep, type Turned, type TurnStep } from '../game/steps';
import { place } from '../kit/game/three/paint';
import { inOut, into as faster, out, over, Script } from '../core/script';
import { BigMoth } from './bigmoth';
import { COLOR, LIGHT, needle } from './buttons';
import { Copies, shine } from './copies';
import type { Effects } from './effects';
import { cloth, cut, sew, type G } from './fabric';
import { bare, circle, flat, moulded, oblong, rod, stitches, torn, type P3 } from './forms';
import { QUILTS } from './looks';
import { moth, pin, slider, teeth, toy, TOYS, YARN, yarn } from './obstacles';
import { look, Pieces, type Look } from './pieces';
import { edges, Quilt, spot, type HoleLook } from './quilt';
import { ripple } from './ripple';
import { thimble } from './tools';

/** seconds in a beat of the rules and in a tick of falling */
const B = 0.086;
const TICK = 0.058;
/** buttons are pressed into the cloth before they are sewn on */
const PRESS = 0.13;
const REST = 0.1;

export interface PatchworkEvents {
  /** `x` −1 … 1 across the cloth, `k` whatever says how much */
  sound(name: string, o?: { x?: number; k?: number; n?: number }): void;
  /** Where does something for a goal fly? Null: nobody wants it any more. */
  goal(kind: Goal['kind'], color?: number, family?: Family): readonly [number, number] | null;
  /** it arrived */
  counted(kind: Goal['kind'], color?: number, family?: Family): void;
  points(x: number, y: number, value: number, color: number): void;
  shake(power: number): void;
  /** buttons sewn on: the wheel turns */
  wound(n: number): void;
  /** where the pet stands, for things it throws */
  pet(): readonly [number, number];
  /** the big moth has n lives */
  boss(n: number): void;
}

interface Live extends Look {
  id: number;
  plush: number;
  /** its place on the cloth; `x`, `y` are where it is on the way there */
  cx: number;
  cy: number;
  /** does not lie on the cloth, waves do not carry it */
  loose: number;
  lift: number;
  gone: boolean;
}
/** something that flies by and is not a button of the game */
interface Flyer {
  kind: 'needle' | 'thimble' | 'pin' | 'moth' | 'yarn1' | 'yarn2' | 'yarn3' | 'toy' | 'slider' | 'button';
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  look?: Look;
  toy?: number;
}

type Prop = 'yarn1' | 'yarn2' | 'yarn3' | 'pin' | 'moth' | 'teeth' | 'slider' | 'needle' | 'thimble' | 'cross' | `toy${number}`;

/** What is left for a moment where a button was sewn on. */
const cross = (): G => sew([cut(stitches([[-0.17, -0.17, 0], [0.17, 0.17, 0]], { long: 0.42, gap: 0.05, r: 0.034, lift: 1 }), '#ffffff', 'satin', { fine: 0.6 }), cut(stitches([[-0.17, 0.17, 0.02], [0.17, -0.17, 0.02]], { long: 0.42, gap: 0.05, r: 0.034, lift: 1 }), '#ffffff', 'satin', { fine: 0.6 })]);

const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const S = new THREE.Vector3();
const C = new THREE.Color();
const at = (x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx): THREE.Matrix4 => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));

/** cells that a button passed after τ ticks: it speeds up, and the ones above never catch up with it */
const fallen = (tau: number): number => (tau * tau) / (tau + 1);
const ticksFor = (n: number): number => (n + Math.sqrt(n * n + 4 * n)) / 2;

export class Patchwork {
  readonly group = new THREE.Group();
  readonly script = new Script();
  readonly w: number;
  readonly h: number;
  private quilt: Quilt;
  private readonly pieces: Pieces;
  private readonly live = new Map<number, Live>();
  private readonly flyers = new Set<Flyer>();
  private readonly props = new Map<Prop, Copies>();
  private readonly flap = shine(true);
  private readonly plain = shine();
  /** what stands in the cells; kept here because the game is already further */
  private yarn: number[] = [];
  private pinned: number[] = [];
  private moths: number[] = [];
  /** size of every obstacle: they jump on and shrink */
  private readonly pop = new Map<number, number>();
  private zips: { cells: number[]; at: number; slide: number }[] = [];
  private crosses: { x: number; y: number; color: number; age: number }[] = [];
  private toys = 0;
  private readonly home: { toy: number; x: number; y: number; hop: number }[] = [];
  boss: BigMoth | null = null;
  private bite: THREE.Mesh | null = null;
  private pocket: THREE.Group | null = null;
  private readonly cursorMesh: THREE.Mesh;
  private bossAt: Pos = { x: 0, y: 0 };
  /** the button under the finger and one that would like to be moved */
  picked: Pos | null = null;
  cursor: Pos | null = null;
  private hint: { a: Pos; b: Pos | null; t: number } | null = null;
  private t = 0;
  private sweep = 3;
  private swing = 0;
  private swingV = 0;
  private game: Game;
  private lastLand = 0;

  constructor(
    g: Game,
    readonly world: WorldId,
    private readonly fx: Effects,
    private readonly on: PatchworkEvents,
    pocketed: boolean,
  ) {
    this.game = g;
    this.w = g.board.w;
    this.h = g.board.h;
    this.quilt = new Quilt(g.board, QUILTS[world], g.board.cells.length + g.goals.length);
    this.pieces = new Pieces(this.w * this.h + 40);
    this.cursorMesh = new THREE.Mesh(sew([cut(stitches(oblong(0.98, 0.98, 0.2, 5).map(([x, y]): P3 => [x, y, 0]), { closed: true, long: 0.13, gap: 0.07, r: 0.026, lift: 1 }), '#ffffff', 'satin', { glow: 0.5 })]), cloth());
    this.cursorMesh.visible = false;
    this.group.add(this.quilt.group, this.pieces.group, this.cursorMesh);
    if (g.boss) {
      this.boss = new BigMoth(g.boss.id);
      const bite = torn(circle(1.0, 44), 0.05, 3);
      this.bite = new THREE.Mesh(sew([cut(flat(bite), '#3a2430', 'felt'), cut(stitches(torn(circle(0.99, 44), 0.05, 3).map(([x, y]): P3 => [x, y, 0.01]), { closed: true, long: 0.2, gap: 0.04, r: 0.022, lift: 1 }), QUILTS[world].cells[0][0], 'satin')]), cloth());
      this.bite.receiveShadow = true;
      this.group.add(this.boss.group, this.bite);
    }
    if (pocketed) this.group.add((this.pocket = this.pouch()));
    this.sync(g);
  }

  /** How far it reaches over the cells: up to the pegs, down to the pocket. */
  get room(): { up: number; down: number; side: number } {
    return { up: 0.62, down: this.pocket ? 1.12 : 0.2, side: 0.2 };
  }
  /** Where the clothesline holds it: along the highest row that has cloth. */
  get pegs(): { x: number; y: number }[] {
    const { board } = this.game;
    const top = Array.from({ length: this.w }, (_, x) => { for (let y = 0; y < this.h; y++) if (board.cells[y * this.w + x]!.cloth) return y; return 99; });
    const high = Math.min(...top);
    const cols = top.flatMap((y, x) => (y === high ? [x] : []));
    const [a, b] = [cols[0]!, cols.at(-1)!];
    const n = Math.max(2, Math.min(4, Math.round((b - a) / 2.4) + 1));
    return Array.from({ length: n }, (_, i) => {
      const want = a + ((b - a) * i) / (n - 1);
      // a peg needs cloth under it
      const x = cols.reduce((p, q) => (Math.abs(q - want) < Math.abs(p - want) ? q : p));
      const [px, py] = spot(this.game.board, x, high);
      return { x: px + (i === 0 ? -0.22 : i === n - 1 ? 0.22 : 0), y: py + 0.62 };
    });
  }

  // ---------------------------------------------------------------- the state as it is

  private here(p: Pos): readonly [number, number] {
    return spot(this.game.board, p.x, p.y);
  }
  private side(x: number): number {
    return this.w > 1 ? (x / (this.w - 1)) * 2 - 1 : 0;
  }
  private make(p: Piece, x: number, y: number): Live {
    const [px, py] = this.here({ x, y });
    const l: Live = { ...look(p.color, p.power, px, py), id: p.id, plush: p.kind === 'plush' ? this.toys++ % TOYS.length : -1, cx: x, cy: y, loose: 0, lift: 0, gone: false };
    this.live.set(p.id, l);
    return l;
  }

  /** Everything at once as the rules say. */
  sync(g: Game): void {
    this.game = g;
    const { cells } = g.board;
    const was = new Map([...this.live].map(([id, l]) => [id, l.plush]));
    this.live.clear();
    cells.forEach((c, i) => {
      if (!c.piece) return;
      const l = this.make(c.piece, i % this.w, Math.floor(i / this.w));
      const same = was.get(l.id);
      if (same !== undefined && same >= 0) l.plush = same;
    });
    this.yarn = cells.map((c) => c.yarn);
    this.pinned = cells.map((c) => c.pin);
    this.moths = cells.map((c) => (c.moth ? 1 : 0));
    this.pop.clear();
    this.zips = g.zips.map((z) => ({ cells: z.cells, at: z.at, slide: z.at }));
    cells.forEach((c, i) => this.quilt.hole(i % this.w, Math.floor(i / this.w), c.hole as HoleLook));
    if (g.boss) this.bossAt = { x: g.boss.x, y: g.boss.y };
    if (this.boss && g.boss && g.boss.hp <= 0 && this.boss.beaten < 0) this.boss.group.visible = false;
    this.flyers.clear();
  }

  /** Is the picture the same as the game? For tests and for a quiet repair. */
  get same(): boolean {
    const { cells } = this.game.board;
    let n = 0;
    const fine = cells.every((c, i) => {
      if ((c.yarn || 0) !== (this.yarn[i] || 0) || (c.pin || 0) !== (this.pinned[i] || 0) || (c.moth ? 1 : 0) !== (this.moths[i] || 0)) return false;
      if (!c.piece) return true;
      n++;
      const l = this.live.get(c.piece.id);
      return !!l && l.cx === i % this.w && l.cy === Math.floor(i / this.w) && l.color === c.piece.color && l.power === c.piece.power;
    });
    return fine && n === this.live.size && this.zips.every((z, i) => z.at === this.game.zips[i]!.at);
  }

  idAt(p: Pos): number | null {
    for (const l of this.live.values()) if (!l.gone && l.cx === p.x && l.cy === p.y) return l.id;
    return null;
  }
  cellAt(x: number, y: number): Pos | null {
    const c = { x: Math.round(x + (this.w - 1) / 2), y: Math.round((this.h - 1) / 2 - y) };
    return c.x >= 0 && c.y >= 0 && c.x < this.w && c.y < this.h ? c : null;
  }

  /** Everything comes down onto the empty cloth, column by column. */
  enter(): number {
    let last = 0;
    for (const l of this.live.values()) {
      const t = 0.12 + (this.h - 1 - l.cy) * 0.045 + l.cx * 0.022 + Math.random() * 0.03;
      last = Math.max(last, t);
      l.size = 0;
      l.lift = 5;
      l.loose = 1;
      this.script.tween(t, 0.34, (k) => {
        l.size = Math.min(1, k * 3);
        l.lift = 5 * (1 - k);
        l.loose = 1 - k;
        l.turn = (1 - k) * 1.4 * (l.cx % 2 ? 1 : -1);
      }, faster);
      this.script.at(t + 0.34, () => this.land(l, 0.12));
    }
    if (this.boss) {
      const b = this.boss;
      b.group.visible = false;
      this.script.at(last + 0.2, () => {
        b.group.visible = true;
        this.on.sound('boss-in', {});
      });
      this.script.tween(last + 0.2, 0.7, (k) => {
        b.act = 1 - k;
        b.group.position.z = 0.12 + (1 - k) * 6;
        b.group.scale.setScalar(0.4 + 0.6 * k);
      }, out);
      this.script.at(last + 0.88, () => this.thud(...this.middle(), 0.8));
      last += 0.6;
    }
    this.script.cursor = last + 0.45;
    return this.script.cursor;
  }
  private middle(): readonly [number, number] {
    const [x, y] = this.here(this.bossAt);
    return [x + 0.5, y - 0.5];
  }

  private land(l: Live, power = 0.05): void {
    l.loose = l.lift = 0;
    this.script.tween(this.script.time, 0.26, (k) => (l.squash = -Math.sin(k * Math.PI * 2.1) * 0.3 * (1 - k)));
    ripple.drop(l.x, l.y, -power);
    // not every one of them can be heard
    if (this.script.time - this.lastLand > 0.026 || this.script.time < this.lastLand) {
      this.lastLand = this.script.time;
      this.on.sound('land', { x: this.side(l.cx), k: l.cy / this.h, n: l.color });
    }
  }
  private thud(x: number, y: number, power: number): void {
    ripple.drop(x, y, -power);
    this.swingV += power * 0.5;
    this.on.shake(power);
  }

  // ---------------------------------------------------------------- playing back

  /** Puts all steps on the time line; returns how long it takes. */
  play(steps: readonly Step[], g: Game): number {
    this.game = g;
    this.hint = null;
    const s = this.script;
    s.cursor = Math.max(s.cursor, s.time);
    for (const step of steps) {
      const t = s.cursor;
      switch (step.do) {
        case 'swap':
          s.cursor = t + this.swap(step, t);
          break;
        case 'sew':
          s.cursor = t + this.sew(step, t);
          break;
        case 'fall':
          s.cursor = t + this.fall(step, t);
          break;
        case 'pocket':
          s.cursor = t + this.pack(step, t);
          break;
        case 'mix':
          s.cursor = t + this.mix(step, t);
          break;
        case 'turn':
          s.cursor = t + this.turn(step, t);
          break;
        case 'pet':
          s.at(t, () => this.on.sound('pet', {}));
          s.cursor = t + 0.75;
          break;
        case 'moth':
          s.cursor = t + this.nibble(step, t);
          break;
        case 'boss':
          s.cursor = t + this.rage(step, t);
      }
    }
    return s.cursor - s.time;
  }

  private swap(step: SwapStep, t: number): number {
    const s = this.script;
    const [a, b] = [this.here(step.a), this.here(step.b)];
    const long = 0.17;
    s.at(t, () => {
      const [p, q] = [this.live.get(step.ida), this.live.get(step.idb)];
      if (!p || !q) return;
      this.on.sound(step.back ? 'nope' : 'swap', { x: this.side(step.a.x) });
      const move = (k: number): void => {
        const up = Math.sin(k * Math.PI);
        [p.x, p.y, q.x, q.y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k];
        p.lift = up * 0.42;
        q.lift = up * 0.02;
        p.size = 1 + up * 0.1;
        q.size = 1 - up * 0.12;
      };
      if (step.back) {
        s.tween(s.time, 0.36, (k) => move(Math.sin(k * Math.PI) * 0.62));
        s.tween(s.time + 0.3, 0.24, (k) => {
          p.turn = q.turn = Math.sin(k * Math.PI * 4) * 0.13 * (1 - k);
        });
        return;
      }
      s.tween(s.time, long, (k) => {
        move(k);
        if (k < 1) return;
        [p.cx, p.cy, q.cx, q.cy] = [step.b.x, step.b.y, step.a.x, step.a.y];
      }, inOut);
    });
    return step.back ? 0.4 : long;
  }

  private sew(step: SewStep, t0: number): number {
    const s = this.script;
    const t = t0 + PRESS;
    const when = (beats: number): number => t + beats * B;
    // threads run from button to button
    s.at(t0, () => {
      if (step.groups.length) this.on.sound('sew', { n: step.cascade, k: step.groups.reduce((n, g) => Math.max(n, g.cells.length), 0), x: this.side(step.groups[0]!.cells[0]!.x) });
      for (const g of step.groups) {
        const has = new Set(g.cells.map((p) => p.y * this.w + p.x));
        for (const p of g.cells)
          for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
            if (!has.has((p.y + dy) * this.w + p.x + dx) || p.x + dx >= this.w) continue;
            const [a, b] = [this.here(p), this.here({ x: p.x + dx, y: p.y + dy })];
            this.fx.threads.add({ a: [...a, 0.24], b: [...b, 0.24], color: LIGHT[g.color] ?? '#ffffff', width: 0.036, bulge: 0.1, grow: 0.09, stay: 0.12, fade: 0.12 });
          }
      }
      this.on.wound(step.gone.length);
    });
    for (const g of step.gone) {
      if (g.t > 0) continue;
      s.tween(t0, PRESS, (k) => {
        const l = this.live.get(g.id);
        if (!l) return;
        l.squash = -0.34 * k;
        l.glow = k * 0.55;
        l.size = 1 + 0.06 * k;
      });
    }
    const made = new Set(step.made.map((m) => m.from));
    for (const g of step.gone) {
      const target = g.into ? this.here(g.into) : null;
      s.at(when(g.t) - (target ? 0.05 : 0), () => {
        const l = this.live.get(g.id);
        if (!l) return;
        this.live.delete(g.id);
        if (made.has(g.id)) return;
        this.leave(l, target, step.cascade);
      });
    }
    for (const m of step.made)
      s.at(when(m.t) + 0.03, () => {
        const old = this.live.get(m.from);
        if (old) {
          // what grows here was a button for a goal as well
          this.live.delete(m.from);
          this.send(old, true);
        }
        const l = this.make(m.piece, m.x, m.y);
        const f = familyOf(m.piece.power)!;
        this.fx.born(l.x, l.y, f, l.color);
        this.on.sound(`made-${f}`, { x: this.side(m.x) });
        s.tween(s.time, 0.3, (k) => {
          l.size = 0.3 + 0.7 * over(k);
          l.glow = (1 - k) * 0.9;
          l.turn = (1 - k) * -0.8;
        });
      });
    for (const f of step.fx) this.effect(f, when(f.t));
    for (const h of step.hits) s.at(when(h.t), () => this.hit(h));
    for (const c of step.turned) s.at(when(c.t), () => this.become(c));
    for (const p of step.points) s.at(when(p.t) + 0.05, () => { const [x, y] = this.here(p); this.on.points(x, y, p.value, step.groups.find((g) => g.cells.some((q) => q.x === Math.round(p.x) && q.y === Math.round(p.y)))?.color ?? -1); });
    return PRESS + step.length * B + (step.fx.length ? REST + 0.05 : REST);
  }

  /** A button is done here: it melts into another one, flies to its goal, or turns to fluff. */
  private leave(l: Live, target: readonly [number, number] | null, cascade: number): void {
    const s = this.script;
    if (target) {
      const [x, y] = [l.x, l.y];
      this.live.set(-l.id, l);
      l.gone = true;
      this.send(l, true);
      s.tween(s.time, 0.13, (k) => {
        l.x = x + (target[0] - x) * k;
        l.y = y + (target[1] - y) * k;
        l.size = 1 - 0.55 * k;
        l.lift = 0.1 + 0.2 * Math.sin(k * Math.PI);
        if (k === 1) this.live.delete(-l.id);
      }, faster);
      return;
    }
    this.crosses.push({ x: l.x, y: l.y, color: l.color, age: 0 });
    if (this.send(l)) return void this.fx.pop(l.x, l.y, 0.1, l.color, 0.6);
    this.fx.pop(l.x, l.y, 0.1, l.color, Math.min(1.6, 0.9 + cascade * 0.1));
    this.live.set(-l.id, l);
    l.gone = true;
    s.tween(s.time, 0.15, (k) => {
      l.size = (1 + 0.28 * Math.sin(k * Math.PI)) * (1 - k ** 3);
      l.squash = -0.34 + k * 0.5;
      l.glow = 0.55 * (1 - k);
      if (k === 1) this.live.delete(-l.id);
    });
  }

  /** Does somebody want it? Then it flies there. `ghost`: only something small, the button itself is needed elsewhere. */
  private send(l: Live, ghost = false): boolean {
    let sent = false;
    const family = familyOf(l.power);
    const goals: [Goal['kind'], number | undefined, Family | undefined][] = [];
    if (l.color >= 0 && l.plush < 0) goals.push(['color', l.color, undefined]);
    if (family) goals.push(['power', undefined, family]);
    for (const [kind, color, f] of goals) {
      const to = this.on.goal(kind, color, f);
      if (!to) continue;
      const copy: Look = { ...look(l.color, kind === 'power' ? l.power : 'none', l.x, l.y), size: ghost ? 0.7 : 1 };
      this.fly(copy, to, ghost ? 0.05 : 0, () => this.on.counted(kind, color, f));
      sent = true;
    }
    return sent;
  }

  /** Over the cloth in an arc to a place in front of everything. */
  private fly(l: Look, to: readonly [number, number], delay: number, done: () => void, kind: Flyer['kind'] = 'button', more: Partial<Flyer> = {}): void {
    const s = this.script;
    const [x, y] = [l.x, l.y];
    const f: Flyer = { kind, x, y, z: 0.4, size: l.size, rx: 0, ry: 0, rz: 0, look: l, ...more };
    this.flyers.add(f);
    const far = Math.hypot(to[0] - x, to[1] - y);
    const bend = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9);
    const long = 0.34 + Math.min(0.32, far * 0.035) + Math.random() * 0.08;
    s.tween(s.time + delay, long, (k) => {
      const u = k * k * (2.6 - 1.6 * k);
      const [dx, dy] = [to[0] - x, to[1] - y];
      const side = (Math.sin(u * Math.PI) * bend) / (far || 1);
      f.x = l.x = x + dx * u - dy * side;
      f.y = l.y = y + dy * u + dx * side;
      f.z = l.z = 0.4 + Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.6) * 1.5;
      l.size = f.size = (1 + 0.25 * Math.sin(k * Math.PI)) * (1 - 0.45 * u) * Math.min(1, l.size + 1);
      l.turn = f.rz = u * bend * 2.4;
      if (k < 1) return;
      this.flyers.delete(f);
      done();
    });
  }

  private become(c: Turned): void {
    const l = this.live.get(c.id);
    if (!l) return;
    const s = this.script;
    l.color = c.color;
    l.power = c.power;
    this.fx.sparks(l.x, l.y, 0.5, '#fff3c4', 5);
    this.on.sound('turn', { x: this.side(c.x) });
    s.tween(s.time, 0.24, (k) => {
      l.size = 0.55 + 0.45 * over(k);
      l.glow = 0.8 * (1 - k);
      l.turn = (1 - k) * 1.2;
    });
  }

  // ---------------------------------------------------------------- what special things do

  private effect(f: Fx, t: number): void {
    const s = this.script;
    switch (f.kind) {
      case 'needle': {
        const [x, y] = this.here(f);
        const h = f.dir === 'h';
        s.at(t, () => {
          this.on.sound('needle', { x: this.side(f.x) });
          ripple.drop(x, y, -0.16);
        });
        for (const way of [1, -1] as const) {
          // from here over the edge
          const edge = h ? (way > 0 ? this.w / 2 : -this.w / 2) : way > 0 ? this.h / 2 : -this.h / 2;
          const from = h ? x : y;
          const reach = Math.abs(edge - from) + 2.6;
          const speed = 1 / (0.3 * B);
          const long = reach / speed;
          const n: Flyer = { kind: 'needle', x, y, z: 0.42, size: 1.25, rx: 0, ry: -0.12, rz: h ? (way > 0 ? 0 : Math.PI) : (way * Math.PI) / 2 };
          s.at(t, () => {
            this.flyers.add(n);
            const end = from + way * (reach - 0.5);
            this.fx.threads.add({ a: [x, y, 0.3], b: h ? [end, y, 0.34] : [x, end, 0.34], color: LIGHT[f.color] ?? '#fff3dc', width: 0.05, bulge: 0.12, grow: long, stay: 0.1, fade: 0.24 });
          });
          s.tween(t, long, (k) => {
            const d = way * reach * k;
            if (h) n.x = x + d;
            else n.y = y + d;
            n.z = 0.42 + k * 0.6;
            if (k === 1) this.flyers.delete(n);
          });
        }
        break;
      }
      case 'pompom': {
        const [x, y] = this.here(f);
        s.at(t, () => {
          this.fx.fluff(x, y, f.color, f.radius);
          this.on.sound('pompom', { x: this.side(f.x), k: f.radius });
          this.thud(x, y, 0.3 + f.radius * 0.14);
        });
        this.push(x, y, f.radius + 1.2, t);
        break;
      }
      case 'rainbow': {
        const [x, y] = this.here(f);
        s.at(t, () => {
          this.on.sound('rainbow', { x: this.side(f.x), n: f.targets.length });
          this.fx.ring(x, y, 1.6, '#fff0c0');
          ripple.drop(x, y, -0.3);
        });
        const ball: Live = { ...look(-1, 'rainbow', x, y), id: -999999 - Math.round(t * 1000), plush: -1, cx: -1, cy: -1, loose: 1, lift: 0.4, gone: true };
        const long = (0.6 + f.targets.length * 0.05) * B + 0.3;
        s.at(t - 0.02, () => this.live.set(ball.id, ball));
        s.tween(t, long, (k) => {
          ball.size = (1 + 0.55 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5)) * (1 - Math.max(0, k - 0.75) * 4);
          ball.turn = k * 9;
          ball.lift = 0.4 + 0.5 * Math.sin(k * Math.PI);
          if (k === 1) this.live.delete(ball.id);
        });
        f.targets.forEach((p, i) => {
          const [tx, ty] = this.here(p);
          s.at(t + i * 0.012, () => this.fx.threads.add({ a: [x, y, 0.7], b: [tx, ty, 0.28], color: COLOR[(f.color + i) % 6]!, width: 0.045, bulge: 0.5 + Math.random() * 0.5, grow: 0.16, stay: 0.1 + i * 0.004, fade: 0.2 }));
          s.at(t + 0.14 + i * 0.012, () => {
            const l = this.live.get(this.idAt(p) ?? 0);
            if (l) s.tween(s.time, 0.16, (k) => (l.glow = 0.7 * k));
          });
        });
        break;
      }
      case 'whole': {
        const [x, y] = this.here(f);
        s.at(t, () => {
          this.on.sound('whole', {});
          this.thud(x, y, 1.2);
          for (let i = 0; i < 4; i++) this.fx.glow.add({ x, y, z: 0.6, tile: 'ring', size: 0.5, to: this.w * 1.1, life: 0.75, delay: i * 0.1, color: [COLOR[0], COLOR[2], COLOR[3], COLOR[1]][i]!, alpha: 0.9 });
          for (let i = 0; i < 22; i++) {
            const a = (i / 22) * Math.PI * 2;
            this.fx.threads.add({ a: [x, y, 0.8], b: [x + Math.cos(a) * this.w, y + Math.sin(a) * this.w, 0.5], color: COLOR[i % 6]!, width: 0.06, bulge: 0.9, grow: 0.4, stay: 0.12, fade: 0.35 });
          }
        });
        break;
      }
      case 'bow': {
        const [x, y] = this.here(f);
        const [tx, ty] = this.here(f.to);
        const long = (f.arrive - f.t) * B;
        s.at(t, () => {
          this.on.sound('bow', { x: this.side(f.x) });
          const l: Look = { ...look(f.color, 'bow', x, y), glow: 1 };
          const load: Look | null = f.carry === 'none' ? null : { ...look(f.color, f.carry, x, y), size: 0.7 };
          const a: Flyer = { kind: 'button', x, y, z: 0.6, size: 1, rx: 0, ry: 0, rz: 0, look: l };
          const b: Flyer | null = load && { ...a, look: load };
          this.flyers.add(a);
          if (b) this.flyers.add(b);
          const [dx, dy] = [tx - x, ty - y];
          const far = Math.hypot(dx, dy) || 1;
          const bend = 0.9 * (Math.random() < 0.5 ? 1 : -1);
          s.tween(s.time, long, (k) => {
            const side = (Math.sin(k * Math.PI) * bend * 1.2) / far;
            l.x = x + dx * k - dy * side + Math.sin(k * 15) * 0.07;
            l.y = y + dy * k + dx * side + Math.sin(k * 19) * 0.09;
            l.z = 0.5 + Math.sin(k * Math.PI) * 1.7;
            l.size = 1 + 0.35 * Math.sin(k * Math.PI);
            l.turn = Math.sin(k * 8) * 0.22;
            if (load) Object.assign(load, { x: l.x, y: l.y - 0.42, z: l.z - 0.1 });
            if (k < 1) return;
            this.flyers.delete(a);
            if (b) this.flyers.delete(b);
            this.fx.ring(tx, ty, 0.9, LIGHT[f.color] ?? '#ffffff');
          }, inOut);
        });
        break;
      }
      case 'throw': {
        const [tx, ty] = this.here(f.to);
        s.at(t, () => {
          const [x, y] = this.on.pet();
          const n: Flyer = { kind: f.item, x, y, z: 2, size: 1.5, rx: 0, ry: 0, rz: 0 };
          this.flyers.add(n);
          this.on.sound('throw', { x: Math.max(-1, Math.min(1, x / (this.w / 2))) });
          const long = (f.arrive - f.t) * B;
          const aim = Math.atan2(ty - y, tx - x);
          s.tween(s.time, long, (k) => {
            n.x = x + (tx - x) * k;
            n.y = y + (ty - y) * k + Math.sin(k * Math.PI) * 1.4;
            n.z = 2 - 1.6 * k + Math.sin(k * Math.PI) * 1.1;
            n.size = 1.5 - 0.5 * k;
            if (f.item === 'thimble') [n.rx, n.rz] = [k * 9, k * 5];
            else n.rz = aim - Math.PI + (1 - k) * 9;
            if (k < 1) return;
            this.flyers.delete(n);
            this.fx.sparks(tx, ty, 0.5, '#fff6d8', 8, 3.4);
            this.on.sound(f.item, { x: this.side(f.to.x) });
            ripple.drop(tx, ty, -0.3);
          });
        });
        break;
      }
      case 'roll': {
        const [, y] = this.here({ x: 0, y: f.row });
        const n: Flyer = { kind: 'yarn2', x: 0, y, z: 0.55, size: 1.75, rx: 0, ry: 0, rz: 0 };
        const from = -this.w / 2 - 1.6;
        const speed = 1 / (0.55 * B);
        const [x0] = this.here({ x: 0, y: 0 });
        // it is over the first cell one beat after the start
        const start = t + 1 * B - (x0 - from) / speed;
        const long = (this.w + 3.6) / speed;
        s.at(Math.max(start, t - 0.2), () => {
          this.flyers.add(n);
          this.on.sound('roll', { x: -1 });
        });
        s.tween(start, long, (k) => {
          n.x = from + (this.w + 3.6) * k;
          n.rz = -n.x * 1.35;
          if (k === 1) this.flyers.delete(n);
        });
        s.at(start + 0.1, () => this.fx.threads.add({ a: [from, y, 0.2], b: [-from, y, 0.2], color: YARN[1], width: 0.06, bulge: 0.02, grow: long * 0.95, stay: 0.1, fade: 0.4 }));
        break;
      }
      case 'stomp':
        s.at(t, () => {
          this.on.sound('stomp', {});
          this.thud(0, -this.h / 2, 1.3);
        });
        for (const l of this.live.values()) {
          s.tween(t + (this.h - l.cy) * 0.012, 0.34, (k) => {
            if (l.gone) return;
            l.lift = Math.sin(k * Math.PI) * (0.35 + 0.3 * (l.cy / this.h));
            l.turn = Math.sin(k * Math.PI * 2) * 0.16 * (l.cx % 2 ? 1 : -1);
          });
        }
    }
  }

  /** The blow pushes the others away for a moment. */
  private push(x: number, y: number, radius: number, t: number): void {
    const s = this.script;
    s.at(t, () => {
      for (const l of this.live.values()) {
        const d = Math.hypot(l.x - x, l.y - y);
        if (l.gone || d > radius || d < 0.1) continue;
        const [ux, uy] = [(l.x - x) / d, (l.y - y) / d];
        const f = 0.2 * (1 - d / radius) + 0.05;
        s.tween(s.time + d * 0.025, 0.26, (k) => {
          const u = Math.sin(k * Math.PI) * (1 - k * 0.4);
          l.tiltX = -uy * u * f * 2.2;
          l.tiltY = ux * u * f * 2.2;
          l.lift = Math.max(l.lift, u * f * 1.6);
          if (k === 1) l.tiltX = l.tiltY = l.lift = 0;
        });
      }
    });
  }

  private hit(h: Hit): void {
    const s = this.script;
    const [x, y] = this.here(h);
    const i = h.y * this.w + h.x;
    const side = this.side(h.x);
    const wobble = (): void => {
      s.tween(s.time, 0.3, (k) => {
        this.pop.set(i, 1 + Math.sin(k * Math.PI * 2.5) * 0.24 * (1 - k));
        if (k === 1) this.pop.delete(i);
      });
    };
    const goal = (kind: Goal['kind']): void => void (h.left === 0 && this.on.counted(kind));
    switch (h.what) {
      case 'hole':
        this.quilt.hole(h.x, h.y, h.left as HoleLook);
        this.fx.wool(x, y, 0.2, [QUILTS[this.world].thread, '#fff3dc'], h.left ? 4 : 6);
        if (!h.left) this.fx.glow.add({ x, y, z: 0.4, tile: 'flare', size: 0.25, to: 0.85, life: 0.3, color: '#fff2c8', alpha: 0.8, rot: 0 });
        this.on.sound(h.left ? 'darn' : 'patch', { x: side });
        goal('hole');
        break;
      case 'yarn':
        this.fx.wool(x, y, 0.4, [YARN[Math.max(0, (this.yarn[i] ?? 1) - 1)]!, '#ffffff'], 12);
        this.yarn[i] = h.left;
        this.on.sound(h.left ? 'yarn' : 'yarn-off', { x: side });
        wobble();
        goal('yarn');
        break;
      case 'pin': {
        this.pinned[i] = h.left;
        const n: Flyer = { kind: 'pin', x, y, z: 0.5, size: 1, rx: 0, ry: 0, rz: -0.5 };
        this.flyers.add(n);
        const [vx, vy] = [(Math.random() - 0.5) * 3, 3.4 + Math.random()];
        s.tween(s.time, 0.8, (k) => {
          const u = k * 0.8;
          n.x = x + vx * u;
          n.y = y + vy * u - 7.5 * u * u;
          n.z = 0.5 + u * 4;
          n.rx = u * 11;
          n.rz = -0.5 + u * 6;
          n.size = 1 + u * 0.5;
          if (k === 1) this.flyers.delete(n);
        });
        this.fx.sparks(x, y, 0.5, '#fff3c4', 7, 3);
        this.on.sound('pin-off', { x: side });
        goal('pin');
        break;
      }
      case 'moth': {
        this.moths[i] = 0;
        const n: Flyer = { kind: 'moth', x, y, z: 0.3, size: 1, rx: 0, ry: 0, rz: 0 };
        this.flyers.add(n);
        const way = x < 0 ? -1 : 1;
        s.tween(s.time, 1.1, (k) => {
          n.x = x + way * (k * 1.2 + k * k * 3) + Math.sin(k * 17) * 0.24;
          n.y = y + k * 1.6 + k * k * 5 + Math.cos(k * 13) * 0.18;
          n.z = 0.3 + k * 4;
          n.rz = Math.sin(k * 14) * 0.5;
          if (k === 1) this.flyers.delete(n);
        });
        this.fx.wool(x, y, 0.3, ['#c9a67c', '#e6cfa8'], 7);
        this.on.sound('moth-off', { x: side });
        goal('moth');
        break;
      }
      case 'zip': {
        const z = this.zips[h.zip!]!;
        z.at = z.cells.length - h.left;
        this.on.sound('zip', { x: side, k: z.at / z.cells.length });
        this.fx.sparks(x, y, 0.5, '#ffe08a', 6);
        s.tween(s.time, 0.13, (k) => (z.slide = z.at - 1 + k), out);
        if (!h.left) {
          s.at(s.time + 0.12, () => {
            const last = z.cells.at(-1)!;
            const [lx, ly] = this.here({ x: last % this.w, y: Math.floor(last / this.w) });
            this.fx.joy(lx, ly, 0.6, ['#ffd977', '#ffffff'], 12);
            this.on.sound('zip-off', { x: side });
          });
          goal('zip');
        }
        break;
      }
      case 'boss': {
        const b = this.boss;
        if (!b) return;
        b.hurt();
        this.on.boss(h.left);
        this.fx.wool(x, y, 0.7, ['#ffffff', '#ffe08a'], 5);
        this.fx.glow.add({ x: x + (Math.random() - 0.5) * 0.4, y: y + (Math.random() - 0.5) * 0.4, z: 1.2, tile: 'star', size: 0.12, to: 0.42, life: 0.28, color: '#ffe48a', rot: Math.random() });
        this.on.sound('boss-hurt', { x: side });
        if (h.left > 0) return;
        b.beaten = 0;
        this.on.sound('boss-off', {});
        const [mx, my] = this.middle();
        this.thud(mx, my, 1);
        this.fx.joy(mx, my, 1, undefined, 26);
        this.fx.fluff(mx, my, -1, 2);
        this.on.counted('boss');
        s.at(s.time + 2.2, () => (b.group.visible = false));
      }
    }
  }

  // ---------------------------------------------------------------- after that

  private path(l: Live, f: Fall, t0: number, land = true): number {
    const s = this.script;
    const n = f.path.length;
    const ticks = ticksFor(n);
    const t = t0 + f.start * TICK;
    const pts = [f.from, ...f.path].map((p) => this.here(p));
    const end = f.path.at(-1)!;
    s.tween(t, ticks * TICK, (k) => {
      const c = Math.min(n, fallen(k * ticks));
      const i = Math.min(n - 1, Math.floor(c));
      const u = c - i;
      const [a, b] = [pts[i]!, pts[i + 1]!];
      l.x = a[0] + (b[0] - a[0]) * u;
      l.y = a[1] + (b[1] - a[1]) * u;
      l.squash = 0.12 * Math.min(1, c);
      if (k < 1) return;
      [l.cx, l.cy] = [end.x, end.y];
      if (land) this.land(l);
    });
    return f.start * TICK + ticks * TICK;
  }

  private fall(step: FallStep, t: number): number {
    const s = this.script;
    let end = 0;
    const later = new Map<number, { l: Live | null }>();
    for (const { piece, fall } of step.fresh) {
      const box = { l: null as Live | null };
      later.set(piece.id, box);
      s.at(t + fall.start * TICK - 0.001, () => {
        const l = this.make(piece, fall.from.x, fall.from.y);
        l.size = 0;
        box.l = l;
        s.tween(s.time, 0.09, (k) => (l.size = k));
        this.path(l, { ...fall, start: 0 }, s.time);
      });
      end = Math.max(end, (fall.start + ticksFor(fall.path.length)) * TICK);
    }
    for (const f of step.moves) {
      const go = (): void => {
        const l = later.get(f.id)?.l ?? this.live.get(f.id);
        if (l) this.path(l, { ...f, start: 0 }, s.time);
      };
      s.at(t + f.start * TICK, go);
      end = Math.max(end, (f.start + ticksFor(f.path.length)) * TICK);
    }
    return end + 0.03;
  }

  private pack(step: PocketStep, t: number): number {
    const s = this.script;
    step.toys.forEach((p, i) => {
      s.at(t + i * 0.1, () => {
        const l = this.live.get(p.id);
        if (!l) return;
        this.live.delete(p.id);
        const n = this.home.length;
        const f: Flyer = { kind: 'toy', x: l.x, y: l.y, z: 0.3, size: 1, rx: 0, ry: 0, rz: 0, toy: l.plush };
        this.flyers.add(f);
        const [x, y] = [l.x, l.y];
        // friends sit next to each other
        const tx = Math.max(-this.w / 2 + 0.6, Math.min(this.w / 2 - 0.6, this.roomFor(x, n)));
        const ty = -this.h / 2 - 0.5;
        this.on.sound('toy', { x: this.side(p.x) });
        s.tween(s.time, 0.52, (k) => {
          f.x = x + (tx - x) * k;
          f.y = y + (ty - y) * k + Math.sin(k * Math.PI) * 1.25;
          f.z = 0.3 + Math.sin(k * Math.PI) * 1.4;
          f.rz = Math.sin(k * Math.PI * 2) * 0.35;
          f.size = 1 + 0.2 * Math.sin(k * Math.PI);
          if (k < 1) return;
          this.flyers.delete(f);
          this.home.push({ toy: l.plush, x: tx, y: ty, hop: 1 });
          this.fx.joy(tx, ty + 0.5, 0.9);
          this.on.sound('home', { x: this.side(p.x) });
          this.on.counted('plush');
          ripple.drop(tx, ty, -0.2);
        });
        this.on.points(x, y, 150, -1);
      });
    });
    return 0.6 + (step.toys.length - 1) * 0.1;
  }
  private roomFor(x: number, _n: number): number {
    for (let d = 0; d < this.w; d += 0.1) for (const s of [1, -1]) if (!this.home.some((h) => Math.abs(h.x - (x + d * s)) < 0.8)) return x + d * s;
    return x;
  }

  private mix(step: MixStep, t: number): number {
    const s = this.script;
    s.at(t, () => {
      this.on.sound('mix', {});
      for (const m of step.moves) {
        const l = this.live.get(m.piece.id);
        if (!l) continue;
        const [x, y] = [l.x, l.y];
        const [tx, ty] = this.here(m.to);
        const spin = 2.2;
        const late = Math.random() * 0.1;
        s.tween(s.time + late, 0.72, (k) => {
          // around the middle and to the new place
          const a = spin * Math.PI * k * 0.5 * Math.sin(k * Math.PI);
          const [bx, by] = [x + (tx - x) * k, y + (ty - y) * k];
          const pull = 1 - 0.45 * Math.sin(k * Math.PI);
          l.x = (bx * Math.cos(a) - by * Math.sin(a)) * pull;
          l.y = (bx * Math.sin(a) + by * Math.cos(a)) * pull;
          l.lift = Math.sin(k * Math.PI) * 1.1;
          l.loose = Math.sin(k * Math.PI);
          l.turn = a * 2;
          if (k < 1) return;
          Object.assign(l, { x: tx, y: ty, cx: m.to.x, cy: m.to.y, color: m.piece.color, power: m.piece.power, turn: 0 });
          this.land(l);
        }, inOut);
      }
    });
    return 0.9;
  }

  private turn(step: TurnStep, t: number): number {
    const s = this.script;
    const base = t + (step.by === 'end' ? 0.1 : 0.25);
    for (const c of step.turned) {
      const when = base + c.t * B;
      // a spark flies there first
      s.at(when - 0.22, () => {
        const [x, y] = step.by === 'end' ? [0, this.h / 2 + 1.4] : this.on.pet();
        const [tx, ty] = this.here(c);
        this.fx.threads.add({ a: [x, y, 1.6], b: [tx, ty, 0.4], color: COLOR[c.color] ?? '#ffd977', width: 0.045, bulge: 0.9, grow: 0.2, stay: 0.02, fade: 0.2 });
      });
      s.at(when, () => {
        this.become(c);
        if (step.by === 'end') this.on.sound('spare', { x: this.side(c.x) });
      });
    }
    return (step.by === 'end' ? 0.1 : 0.3) + (step.turned.at(-1)?.t ?? 0) * B + 0.3;
  }

  private nibble(step: MothStep, t: number): number {
    const s = this.script;
    s.at(t + 0.05, () => {
      const [x, y] = this.here(step.from);
      const [tx, ty] = this.here(step.to);
      const n: Flyer = { kind: 'moth', x, y, z: 0.3, size: 0.8, rx: 0, ry: 0, rz: 0 };
      this.flyers.add(n);
      s.tween(s.time, 0.3, (k) => {
        n.x = x + (tx - x) * k;
        n.y = y + (ty - y) * k + Math.sin(k * Math.PI) * 0.3;
        n.z = 0.3 + Math.sin(k * Math.PI) * 0.9;
        n.size = 0.8 + 0.2 * k;
      }, inOut);
      s.at(s.time + 0.28, () => this.eat(step.ate, () => {
        this.flyers.delete(n);
        this.moths[step.to.y * this.w + step.to.x] = 1;
      }));
    });
    return 0.72;
  }
  /** Three bites and a button is gone. */
  private eat(id: number, done: () => void): void {
    const s = this.script;
    const l = this.live.get(id);
    if (!l) return done();
    this.live.delete(id);
    this.live.set(-id, l);
    l.gone = true;
    for (let i = 0; i < 3; i++)
      s.at(s.time + i * 0.08, () => {
        l.size = 0.75 - i * 0.28;
        this.fx.pop(l.x, l.y, 0.3, l.color, 0.35);
        this.on.sound('munch', { x: this.side(l.cx) });
        if (i < 2) return;
        this.live.delete(-id);
        done();
      });
  }

  private rage(step: BossStep, t: number): number {
    const s = this.script;
    const b = this.boss;
    if (!b) return 0;
    s.at(t, () => this.on.sound('boss-turn', {}));
    s.tween(t, 0.4, (k) => (b.act = k), out);
    if (step.act === 'hop' && step.to) {
      const to = step.to;
      const [x, y] = this.middle();
      const [tx, ty] = [this.here(to)[0] + 0.5, this.here(to)[1] - 0.5];
      s.tween(t + 0.35, 0.55, (k) => {
        b.group.position.set(x + (tx - x) * k, y + (ty - y) * k + Math.sin(k * Math.PI) * 0.8, 0.12 + Math.sin(k * Math.PI) * 2.6);
        this.bossFree = k < 1;
      }, inOut);
      s.at(t + 0.9, () => {
        this.bossAt = to;
        this.thud(tx, ty, 0.9);
        this.on.sound('boss-land', {});
        for (const p of step.at) {
          const l = this.live.get(p.id);
          if (!l) continue;
          this.live.delete(p.id);
          this.fx.pop(l.x, l.y, 0.2, l.color, 0.8);
        }
      });
      s.tween(t + 0.9, 0.3, (k) => (b.act = 1 - k));
      return 1.15;
    }
    step.at.forEach((p, i) => {
      const i0 = p.y * this.w + p.x;
      const [tx, ty] = this.here(p);
      s.at(t + 0.4 + i * 0.12, () => {
        const [x, y] = this.middle();
        const kind = step.act === 'yarn' ? (`yarn${Math.max(1, Math.min(3, p.layers))}` as 'yarn1') : step.act === 'pin' ? 'pin' : 'moth';
        const n: Flyer = { kind, x, y, z: 1, size: 0.5, rx: 0, ry: 0, rz: 0 };
        this.flyers.add(n);
        this.on.sound('throw', { x: this.side(this.bossAt.x) });
        s.tween(s.time, 0.42, (k) => {
          n.x = x + (tx - x) * k;
          n.y = y + (ty - y) * k + Math.sin(k * Math.PI) * 0.9;
          n.z = 1 - 0.7 * k + Math.sin(k * Math.PI) * 1.6;
          n.size = 0.5 + 0.5 * k;
          n.rz = kind === 'moth' ? Math.sin(k * 12) * 0.3 : (1 - k) * 7;
          if (k < 1) return;
          ripple.drop(tx, ty, -0.22);
          if (kind === 'pin') {
            this.flyers.delete(n);
            this.pinned[i0] = 1;
            this.on.sound('pin-on', { x: this.side(p.x) });
            this.fx.sparks(tx, ty, 0.5, '#ffe9b0', 5);
            return;
          }
          if (kind === 'moth') return this.eat(p.id, () => {
            this.flyers.delete(n);
            this.moths[i0] = 1;
          });
          this.flyers.delete(n);
          const l = this.live.get(p.id);
          this.live.delete(p.id);
          if (l) this.fx.pop(tx, ty, 0.2, l.color, 0.7);
          this.yarn[i0] = p.layers;
          this.on.sound('yarn-on', { x: this.side(p.x) });
          s.tween(s.time, 0.3, (q) => {
            this.pop.set(i0, 1 + Math.sin(q * Math.PI * 2.4) * 0.28 * (1 - q));
            if (q === 1) this.pop.delete(i0);
          });
        });
      });
    });
    const long = 0.4 + (step.at.length - 1) * 0.12 + 0.42 + (step.act === 'moth' ? 0.3 : 0.08);
    s.tween(t + long - 0.2, 0.3, (k) => (b.act = 1 - k));
    return long;
  }
  private bossFree = false;

  // ---------------------------------------------------------------- hints

  /** Two buttons lean to each other: this could work. */
  suggest(a: Pos, b: Pos | null): void {
    this.hint = { a, b, t: 0 };
  }
  forget(): void {
    this.hint = null;
  }

  // ---------------------------------------------------------------- drawing

  private pouch(): THREE.Group {
    const g = new THREE.Group();
    // under every column that has a lower edge at the very bottom
    const w = this.w;
    const top = -this.h / 2 - 0.42;
    const low = -this.h / 2 - 1.06;
    const o: P3[] = [];
    const front = oblong(w + 0.12, top - low, 0.16, 6);
    const line = oblong(w - 0.08, top - low - 0.2, 0.12, 5).map(([x, y]): P3 => [x, y, 0.075]);
    const y = (top + low) / 2;
    const n = Math.max(2, Math.round(w / 2.6));
    for (let i = 0; i < n; i++) o.push([((i + 0.5) / n - 0.5) * w, y, 0]);
    const f = new THREE.Mesh(
      sew([
        cut(place(moulded(front, [[0, 0], [0, 0.045], [0.03, 0.07], [0.7, 0.08, true]]), { y }), '#4a72a8', 'denim', { ink: '#c3d6ea' }),
        cut(place(stitches(line, { closed: true, long: 0.13, gap: 0.09, r: 0.02, lift: 0.7 }), { y }), '#f2b250', 'satin'),
        ...o.map(([x, yy]) => cut(place(stitches([[-0.16, 0.1, 0.08], [0, -0.1, 0.08], [0.16, 0.1, 0.08]], { long: 0.1, gap: 0.06, r: 0.02, lift: 0.7 }), { x, y: yy }), '#f2b250', 'satin')),
        // rivets
        ...[-1, 1].map((k) => cut(place(moulded(circle(0.07, 16), [[0.01, 0], [0, 0.025], [0.02, 0.045], [0.4, 0.05, true]]), { x: k * (w / 2 - 0.12), y: top - 0.12, z: 0.075 }), '#d98a4a', 'brass')),
      ]),
      cloth(),
    );
    f.position.z = 0.62;
    const back = new THREE.Mesh(sew([cut(place(flat(oblong(w + 0.04, 0.86, 0.16, 6)), { y: -this.h / 2 - 0.5 }), '#33527c', 'denim', { ink: '#6d8db3' }), cut(place(stitches([[-w / 2 + 0.1, 0, 0], [w / 2 - 0.1, 0, 0]], { long: 0.13, gap: 0.09, r: 0.018 }), { y: -this.h / 2 - 0.16, z: 0.01 }), '#f2b250', 'satin'), cut(bare([-1, 1].map((k) => rod([k * (w / 2 + 0.02), top, 0.0], [k * (w / 2 + 0.02), top, 0.62], 0.035, 0.035, 6))), '#33527c', 'denim')]), cloth());
    for (const m of [f, back]) {
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }

  private prop(kind: Prop): Copies {
    let c = this.props.get(kind);
    if (c) return c;
    const [color, stuff, more] = QUILTS[this.world].hem;
    const make: Record<string, () => G> = { yarn1: () => yarn(1), yarn2: () => yarn(2), yarn3: () => yarn(3), pin, moth, teeth: () => teeth([color, stuff, more ?? {}]), slider, needle, thimble, cross };
    const g = kind.startsWith('toy') ? toy(TOYS[Number(kind.slice(3))]!) : make[kind]!();
    c = new Copies(g, kind === 'moth' ? this.flap : this.plain, kind === 'teeth' || kind === 'cross' ? 64 : 40, kind !== 'cross');
    this.props.set(kind, c);
    this.group.add(c.mesh);
    return c;
  }

  update(dt: number): void {
    this.t += dt;
    const { t, script: s, w } = this;
    s.advance(dt);
    this.quilt.update(dt);
    // a soft spring: the whole cloth swings when something hits it
    this.swingV += (-this.swing * 60 - this.swingV * 7) * dt;
    this.swing += this.swingV * dt;
    this.group.rotation.x = this.swing * 0.12;

    const still = s.idle;
    if (still) this.sweep -= dt;
    if (this.sweep < -1.2) this.sweep = 5 + Math.random() * 4;
    if (this.hint) this.hint.t += dt;

    // ---- buttons
    const list: Look[] = [];
    for (const l of this.live.values()) {
      const p = this.picked;
      l.picked = p && !l.gone && l.cx === p.x && l.cy === p.y ? 1 : 0;
      const wave = ripple.at(l.x, l.y) * (1 - l.loose);
      l.z = 0.1 + wave + l.lift + l.picked * 0.22;
      if (l.plush >= 0) {
        const breathe = Math.sin(t * 2.2 + l.cx) * 0.02;
        const hop = still ? Math.max(0, Math.sin(t * 0.9 + l.cx * 1.3) - 0.93) * 2.4 : 0;
        this.prop(`toy${l.plush}`).add(at(l.x, l.y + hop * 0.4, l.z - 0.06 + hop, 0, 0, l.turn + Math.sin(t * 1.4 + l.cy) * 0.05, l.size * (1 - l.squash * 0.35), l.size * (1 + l.squash * 0.35 + breathe), l.size), l.glow);
        continue;
      }
      const at0 = { x: l.x, y: l.y, glow: l.glow, turn: l.turn };
      // light runs over all of them now and then
      if (still && this.sweep < 0) {
        const d = (l.cx + (this.h - l.cy)) / (w + this.h) + this.sweep * 1.15;
        l.glow = Math.max(l.glow, 0.42 * Math.exp(-((d * 9) ** 2)));
      }
      if (this.hint && still) {
        const { a, b, t: ht } = this.hint;
        const me = l.cx === a.x && l.cy === a.y ? a : b && l.cx === b.x && l.cy === b.y ? b : null;
        if (me) {
          const k = Math.max(0, Math.sin(ht * 5)) * (Math.floor(ht / 1.26) % 3 < 2 ? 1 : 0);
          const other = me === a ? b : a;
          if (other) [l.x, l.y] = [l.x + (other.x - me.x) * k * 0.13, l.y - (other.y - me.y) * k * 0.13];
          l.glow = Math.max(l.glow, k * 0.5);
          l.turn += Math.sin(ht * 21) * 0.05 * k;
        }
      }
      if (l.picked) l.turn = Math.sin(t * 9) * 0.05;
      list.push({ ...l });
      Object.assign(l, at0);
    }
    for (const f of this.flyers) {
      if (f.kind === 'button') list.push(f.look!);
      else this.prop(f.kind === 'toy' ? `toy${f.toy!}` : f.kind).add(at(f.x, f.y, f.z, f.rx, f.ry, f.rz, f.size), f.kind === 'moth' ? 1 : 0);
    }
    this.pieces.draw(list, t);

    // ---- what stands in the way
    const board = this.game.board;
    for (let i = 0; i < w * this.h; i++) {
      const y = this.yarn[i];
      const [px, py] = spot(board, i % w, Math.floor(i / w));
      const size = this.pop.get(i) ?? 1;
      const z = 0.06 + ripple.at(px, py);
      if (y) this.prop(`yarn${Math.min(3, y)}` as Prop).add(at(px, py, z, 0, 0, ((i * 7) % 6) * 0.5, size), 0);
      if (this.moths[i]) this.prop('moth').add(at(px, py + Math.sin(t * 2 + i) * 0.025, z + 0.02, 0, 0, Math.sin(t * 1.3 + i * 2) * 0.09, size), 0.12 + 0.1 * Math.sin(t * 0.7 + i));
      if (this.pinned[i]) this.prop('pin').add(at(px, py, z + 0.27, 0, 0, -0.5, 1), 0);
    }
    this.zips.forEach((zip) => {
      const [a, b] = [zip.cells[0]!, zip.cells[1] ?? zip.cells[0]!];
      const dir = Math.atan2(-(Math.floor(b / w) - Math.floor(a / w)), (b % w) - (a % w));
      for (let k = zip.at; k < zip.cells.length; k++) {
        const c = zip.cells[k]!;
        const [px, py] = spot(board, c % w, Math.floor(c / w));
        this.prop('teeth').add(at(px, py, 0.13 + ripple.at(px, py), 0, 0, dir, 1), 0);
      }
      if (zip.at >= zip.cells.length) return;
      const k = Math.min(zip.cells.length - 1, zip.slide);
      const [c0, c1] = [zip.cells[Math.floor(k)]!, zip.cells[Math.min(zip.cells.length - 1, Math.floor(k) + 1)]!];
      const [p0, p1] = [spot(board, c0 % w, Math.floor(c0 / w)), spot(board, c1 % w, Math.floor(c1 / w))];
      const u = k - Math.floor(k);
      const [px, py] = [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u];
      const wag = still ? Math.max(0, Math.sin(t * 1.1) - 0.9) * Math.sin(t * 30) : 0;
      this.prop('slider').add(at(px - Math.cos(dir) * 0.18, py - Math.sin(dir) * 0.18, 0.16 + ripple.at(px, py), 0, 0, dir + wag, 1.12), still ? Math.max(0, Math.sin(t * 1.1) - 0.8) * 2 : 0);
    });
    for (const h of this.home) {
      h.hop = Math.max(0, h.hop - dt * 2.4);
      const up = Math.abs(Math.sin(h.hop * Math.PI * 1.5)) * 0.35 * h.hop + Math.max(0, Math.sin(t * 1.1 + h.x * 2) - 0.86) * 0.5;
      this.prop(`toy${h.toy}`).add(at(h.x, h.y + up, 0.2, 0, 0, Math.sin(t * 1.5 + h.x) * 0.07, 0.92), 0);
    }
    this.crosses = this.crosses.filter((c) => (c.age += dt) < 0.75);
    for (const c of this.crosses) {
      const k = c.age < 0.08 ? c.age / 0.08 : Math.min(1, (0.75 - c.age) / 0.25);
      this.prop('cross').add(at(c.x, c.y, 0.17 + ripple.at(c.x, c.y), 0, 0, 0, k), 0.2, C.set(c.color < 0 ? '#fff0c8' : COLOR[c.color]!));
    }
    for (const c of this.props.values()) c.done();

    // ---- the big moth
    if (this.boss) {
      const b = this.boss;
      if (!this.bossFree && s.idle) {
        const [mx, my] = this.middle();
        b.group.position.set(mx, my, 0.12);
        b.group.scale.setScalar(1);
      } else if (!this.bossFree) {
        const [mx, my] = this.middle();
        b.group.position.x = mx;
        b.group.position.y = my;
      }
      const [hx, hy] = this.middle();
      this.bite!.position.set(hx, hy, 0.19 + ripple.at(hx, hy));
      const gone = b.beaten >= 0 ? Math.max(0, 1 - b.beaten * 1.6) : this.bossFree || !b.group.visible ? 0 : 1;
      this.bite!.scale.setScalar(Math.max(0.001, this.bite!.scale.x + (gone - this.bite!.scale.x) * Math.min(1, dt * 14)));
      b.anger = this.game.boss ? 1 - (this.game.boss.wait - 1) / 2 : 0;
      b.update(dt);
    }
    const c = this.cursor;
    this.cursorMesh.visible = !!c;
    if (c) {
      const [px, py] = this.here(c);
      this.cursorMesh.position.set(px, py, 0.36 + ripple.at(px, py));
      this.cursorMesh.scale.setScalar(1.02 + 0.04 * Math.sin(t * 6));
    }
  }

  /** Powers on the cloth right now, for the music. */
  powers(p: Power): number {
    let n = 0;
    for (const l of this.live.values()) if (l.power === p) n++;
    return n;
  }

  dispose(): void {
    this.quilt.dispose();
    this.pieces.dispose();
    this.boss?.dispose();
    for (const c of this.props.values()) {
      c.mesh.geometry.dispose();
      c.mesh.dispose();
    }
    this.flap.dispose();
    this.plain.dispose();
    this.cursorMesh.geometry.dispose();
    this.bite?.geometry.dispose();
    this.pocket?.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.group.removeFromParent();
  }
}
export { edges };
