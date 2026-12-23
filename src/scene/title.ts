/** The cover: letters of the name hang on a line, somebody runs in the wheel and what has come back stands behind them. */
import * as THREE from 'three';
import type { WorldId } from '../game/levels';
import type { PetId } from '../game/pets';
import type { Stage } from '../kit/game/three/stage';
import { over, Script } from '../core/script';
import { logo } from './logo';
import { Place, ROPE, type Box } from './place';
import { Rope } from './rope';
import { shelf } from './shelf';
import { Wheel } from './wheel';

/** Where the pegs bite, shares of the width from the middle: V and K have nothing in the middle. */
const CLIPS: readonly (readonly number[])[] = [[0.02], [-0.16], [0], [0.2], [0], [-0.36, 0.36], [0], [0], [-0.34, 0.3], [0]];
const GAP = 0.13;
const TOP = 0.07;

interface Letter {
  /** the place on the line */
  pivot: THREE.Group;
  body: THREE.Group;
  w: number;
  h: number;
  x: number;
  y: number;
  /** how it swings */
  angle: number;
  speed: number;
  /** 1 = still above the picture */
  away: number;
  /** pressed right now */
  hit: number;
}

export class Title extends Place {
  readonly wheel: Wheel;
  readonly script = new Script();
  private readonly letters: Letter[];
  private readonly second = new Rope();
  private rows: number[][] = [];

  constructor(stage: Stage, world: WorldId, pet: PetId) {
    super(stage, world, 760);
    this.soft.blur = 0.0052;
    this.soft.haze.value.w *= 0.35;
    this.letters = logo().map((l, i) => {
      const pivot = new THREE.Group();
      l.group.position.y = -l.h / 2 + TOP;
      l.group.rotation.x = -0.05;
      pivot.add(l.group);
      this.scene.add(pivot);
      return { pivot, body: l.group, w: l.w, h: l.h, x: 0, y: 0, angle: 0, speed: 0, away: 0, hit: 0, i };
    });
    this.wheel = new Wheel(pet);
    this.wheel.group.add(shelf());
    this.scene.add(this.wheel.group, this.second.group);
  }

  /** `name` and `beside` are places in the picture for the letters and for the wheel, CSS pixels. */
  arrange(w: number, h: number, name: Box, beside: Box | null): void {
    const all = this.letters.map((_, i) => i);
    this.rows = name.w / name.h < 3.1 ? [all.slice(0, 5), all.slice(5)] : [all];
    const wide = (row: number[]): number => row.reduce((n, i) => n + this.letters[i]!.w + GAP, -GAP);
    const long = Math.max(...this.rows.map(wide));
    const step = 1.22;
    const high = 1.3 + step * (this.rows.length - 1);
    const s = Math.min(name.w / (long + 0.25), name.h / high, 190);
    // 0, 0 is the middle of the name
    this.frame(w, h, s, 0, 0, name.x + name.w / 2, name.y + name.h / 2, Math.max(long / 2 + 1, 4.5));
    const ropes = [this.rope, this.second];
    this.second.clear();
    this.rows.forEach((row, r) => {
      const [half, sag] = [wide(row) / 2, 0.02 + 0.026 * wide(row)];
      const line = (x: number): number => high / 2 - 0.33 - r * step - sag * (1 - (x / half) ** 2);
      let x = -half;
      const pegs: { x: number; y: number }[] = [];
      for (const i of row) {
        const l = this.letters[i]!;
        l.x = x + l.w / 2;
        l.y = line(l.x);
        x += l.w + GAP;
        for (const c of CLIPS[i]!) pegs.push({ x: l.x + c * l.w, y: line(l.x + c * l.w) - 0.02 });
      }
      ropes[r]!.hang(pegs, (w / s) * 0.7 + 1.5, ROPE);
      // big pegs would cover half of the letters
      for (const o of ropes[r]!.group.children) if (o !== ropes[r]!.group.children[0]) o.scale.setScalar(0.62);
    });
    this.fit(this.wheel, beside, 0.1);
  }

  /** The letters fall on the line one after another; `tell` hears of each of them. */
  enter(tell: (i: number) => void): void {
    this.script.clear();
    this.letters.forEach((l, i) => {
      l.away = 1;
      const t = 0.15 + i * 0.085;
      this.script.tween(t, 0.5, (k) => (l.away = 1 - k), over);
      this.script.at(t + 0.2, () => {
        l.speed += (i % 2 ? 1 : -1) * 2.6;
        tell(i);
      });
    });
  }

  /** Which letter is in this place of the picture? −2 is the wheel, −1 nothing. */
  at(px: number, py: number): number {
    const [x, y] = this.toWorld(px, py);
    for (const [i, l] of this.letters.entries()) if (Math.abs(x - l.x) < l.w / 2 + 0.06 && y < l.y + 0.18 && y > l.y - l.h - 0.08) return i;
    const { position: p, scale: s } = this.wheel.group;
    return this.wheel.group.visible && Math.hypot(x - p.x, y - p.y) < 1.25 * s.x ? -2 : -1;
  }
  /** Somebody flicked it. */
  flick(i: number): void {
    const l = this.letters[i];
    if (!l) return;
    l.speed += (Math.random() < 0.5 ? -1 : 1) * 5.5;
    l.hit = 1;
    this.effects.sparks(l.x, l.y - l.h * 0.5, 0.4, '#fff3c4', 7, 2.4);
  }

  override update(dt: number): void {
    super.update(dt);
    this.script.advance(dt);
    const { t, calm } = this;
    this.letters.forEach((l, i) => {
      // a pendulum in a light wind
      l.speed += (-l.angle * 46 - l.speed * 2.1 + (calm ? 0 : Math.sin(t * 0.9 - i * 0.55) * 1.2)) * dt;
      l.angle += l.speed * dt;
      l.hit = Math.max(0, l.hit - dt * 4);
      l.pivot.position.set(l.x, l.y + l.away * 6, 0.03);
      l.pivot.rotation.z = l.angle * 0.75;
      l.pivot.rotation.y = this.lean.x * 0.13 + l.angle * 0.25;
      l.body.scale.setScalar(1 + Math.sin(l.hit * Math.PI) * 0.07);
    });
    this.wheel.update(dt);
  }

  override dispose(): void {
    for (const l of this.letters) l.body.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
    this.second.clear();
    this.wheel.dispose();
    super.dispose();
  }
}
