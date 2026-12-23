/**
 * A line with something on it in front of a theatre that is out of focus. The camera looks straight at it, so one unit
 * is always `scale` pixels and places of the picture can be found on the cloth and the other way round.
 */
import * as THREE from 'three';
import type { WorldId } from '../game/levels';
import type { Stage } from '../kit/game/three/stage';
import { Backdrop, MOODS } from './backdrop';
import { Effects } from './effects';
import { clock } from './fabric';
import { ripple } from './ripple';
import { lights, mirror } from './room';
import { Rope } from './rope';
import { Soft } from './soft';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** light in front, its colour comes from the world behind */
const LIGHT: Record<WorldId, { sun: string; power: number; sky: string; ground: string; fill: number }> = {
  louka: { sun: '#fff0d6', power: 2.5, sky: '#dcecff', ground: '#c9b278', fill: 0.6 },
  les: { sun: '#ffeabc', power: 2.5, sky: '#eaf0cc', ground: '#a98a58', fill: 0.6 },
  zima: { sun: '#fff0e8', power: 2.3, sky: '#d6e6ff', ground: '#b9c6dc', fill: 0.75 },
  more: { sun: '#ffe8c6', power: 2.6, sky: '#ffeeda', ground: '#7f9fb8', fill: 0.6 },
  noc: { sun: '#e6dcff', power: 2.3, sky: '#b9acf2', ground: '#5a4a8e', fill: 0.75 },
};
const FOV = 24;
export const ROPE = ['#e0b070', '#c98a4e', '#ecc88c'] as const;

/** Something with its own size that stands beside the cloth. */
export interface Companion {
  readonly group: THREE.Group;
  /** width, height and the middle of it in its own units */
  readonly size: { w: number; h: number; x: number; y: number };
  update(dt: number): void;
  dispose(): void;
}

export class Place {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
  readonly backdrop: Backdrop;
  readonly soft = new Soft();
  readonly rope = new Rope();
  readonly effects = new Effects();
  /** pixels in a unit */
  scale = 60;
  calm = false;
  protected t = 0;
  protected w = 1;
  protected h = 1;
  protected readonly lean = new THREE.Vector2();
  private readonly center = new THREE.Vector2();
  private readonly aim = new THREE.Vector2();
  private readonly sun: THREE.DirectionalLight;
  private shaking = 0;
  private odd = 0;

  /** `fine` = lines of the picture behind; the fewer, the softer */
  constructor(
    protected readonly stage: Stage,
    readonly world: WorldId,
    private readonly fine = 460,
  ) {
    this.backdrop = new Backdrop(stage.renderer, world);
    this.scene.environment = mirror(stage.renderer);
    this.scene.environmentIntensity = 0.6;
    const l = lights({ ...LIGHT[world], reach: 8 });
    this.sun = l.sun;
    this.scene.add(l.all, this.soft.quad, this.rope.group, this.effects.group);
    const haze = new THREE.Color(MOODS[world].haze[0]);
    this.soft.haze.value.set(haze.r, haze.g, haze.b, MOODS[world].haze[1]);
  }

  /** The point x, y of the cloth lies in the picture at px, py; `reach` = half of the area that gets shadows. */
  protected frame(w: number, h: number, scale: number, x: number, y: number, px: number, py: number, reach: number): void {
    this.w = w;
    this.h = h;
    this.scale = scale;
    this.center.set(x + (w / 2 - px) / scale, y + (py - h / 2) / scale);
    this.camera.aspect = w / h;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -reach;
    c.right = c.top = reach;
    c.updateProjectionMatrix();
    this.sun.target.position.set(this.center.x, this.center.y, 0);
    this.sun.position.set(this.center.x - 4, this.center.y + 7, 9);
    this.soft.resize(w / h, this.fine);
    this.backdrop.resize(w / h);
    this.look();
  }

  /** Puts something into its place in the picture and returns how big it is now. */
  protected fit(c: Companion, box: Box | null, z = 0.2, max = 9): number {
    c.group.visible = !!box;
    if (!box) return 0;
    const k = Math.min(max, box.w / c.size.w / this.scale, box.h / c.size.h / this.scale);
    const [x, y] = this.toWorld(box.x + box.w / 2, box.y + box.h / 2);
    c.group.scale.setScalar(k);
    c.group.position.set(x - c.size.x * k, y - c.size.y * k, z);
    return k;
  }

  toWorld(px: number, py: number): readonly [number, number] {
    return [this.center.x + (px - this.w / 2) / this.scale, this.center.y - (py - this.h / 2) / this.scale];
  }
  toScreen(x: number, y: number): readonly [number, number] {
    return [this.w / 2 + (x - this.center.x) * this.scale, this.h / 2 - (y - this.center.y) * this.scale];
  }

  /** the hand moves, −1 … 1 */
  point(x: number, y: number): void {
    this.aim.set(x, y);
    this.backdrop.look(x, y);
  }
  shake(k: number): void {
    this.shaking = Math.min(1.4, this.shaking + k);
  }

  private look(): void {
    const d = this.h / 2 / this.scale / Math.tan((FOV * Math.PI) / 360);
    const k = this.calm ? 0 : this.shaking;
    this.camera.position.set(this.center.x + Math.sin(this.t * 71) * k * 0.075, this.center.y + Math.sin(this.t * 83 + 1) * k * 0.09, d);
    this.camera.near = Math.max(0.5, d - 12);
    this.camera.far = d + 14;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    this.t += dt;
    clock.value += dt;
    ripple.advance(dt);
    this.shaking = Math.max(0, this.shaking - dt * (2 + this.shaking * 3));
    this.lean.lerp(this.aim, 1 - Math.exp(-dt * 4));
    this.effects.update(dt);
    this.look();
    this.backdrop.update(dt);
    // what is out of focus may be a little late, on slow machines even more
    if (this.odd++ % (4 - this.stage.level) === 0) this.soft.draw(this.stage.renderer, this.backdrop.scene, this.backdrop.camera);
  }

  /** Compiles everything while nobody looks. */
  warm(): void {
    this.stage.warm(this.scene, this.camera);
  }

  dispose(): void {
    this.effects.dispose();
    this.rope.clear();
    this.backdrop.dispose();
    this.soft.dispose();
    this.sun.shadow.map?.dispose();
    this.sun.dispose();
  }
}
