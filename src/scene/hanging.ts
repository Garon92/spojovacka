/**
 * The place where the game is played: the cloth hangs on a line in front of a theatre that is out of focus, the
 * spinning wheel stands under it or beside it. One cell of the cloth is one unit; the camera looks straight at it.
 */
import * as THREE from 'three';
import type { WorldId } from '../game/levels';
import type { PetId } from '../game/pets';
import type { Game } from '../game/state';
import { Backdrop, MOODS } from './backdrop';
import { Effects } from './effects';
import { ball, place, rbox } from '../kit/game/three/paint';
import type { Stage } from '../kit/game/three/stage';
import { clock, cloth, cut, sew, type G } from './fabric';
import { bare, rod } from './forms';
import { Patchwork, type PatchworkEvents } from './patchwork';
import { ripple } from './ripple';
import { lights, mirror } from './room';
import { Rope } from './rope';
import { Soft } from './soft';
import { Wheel } from './wheel';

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

export class Hanging {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 120);
  readonly backdrop: Backdrop;
  readonly soft = new Soft();
  readonly rope = new Rope();
  readonly effects = new Effects();
  readonly wheel: Wheel | null = null;
  patchwork: Patchwork | null = null;
  /** pixels in a unit */
  scale = 60;
  private readonly center = new THREE.Vector2();
  private readonly aim = new THREE.Vector2();
  private readonly lean = new THREE.Vector2();
  private readonly sun: THREE.DirectionalLight;
  private readonly swing = shelf();
  private shaking = 0;
  private t = 0;
  private odd = 0;
  private w = 1;
  private h = 1;
  calm = false;

  constructor(
    private readonly stage: Stage,
    readonly world: WorldId,
    pet: PetId | null,
  ) {
    this.backdrop = new Backdrop(stage.renderer, world);
    this.scene.environment = mirror(stage.renderer);
    this.scene.environmentIntensity = 0.6;
    const l = lights({ ...LIGHT[world], reach: 8 });
    this.sun = l.sun;
    this.scene.add(l.all, this.soft.quad, this.rope.group, this.effects.group);
    const haze = new THREE.Color(MOODS[world].haze[0]);
    this.soft.haze.value.set(haze.r, haze.g, haze.b, MOODS[world].haze[1]);
    if (pet) {
      this.wheel = new Wheel(pet);
      this.wheel.group.add(this.swing);
      this.scene.add(this.wheel.group);
    }
  }

  /** A new game on a new cloth. */
  lay(g: Game, on: PatchworkEvents): Patchwork {
    this.patchwork?.dispose();
    this.effects.clear();
    ripple.still();
    this.patchwork = new Patchwork(g, this.world, this.effects, { ...on, shake: (k) => { this.shaking = Math.min(1.4, this.shaking + k); on.shake(k); } }, !!g.toys);
    this.scene.add(this.patchwork.group);
    return this.patchwork;
  }

  /** `board` and `wheel` are places in the picture that belong to them, CSS pixels. */
  arrange(w: number, h: number, board: Box, wheel: Box | null): void {
    this.w = w;
    this.h = h;
    const p = this.patchwork;
    const room = p?.room ?? { up: 0.6, down: 0.2, side: 0.2 };
    const [cols, rows] = [p?.w ?? 8, p?.h ?? 8];
    this.scale = Math.min(board.w / (cols + room.side * 2), board.h / (rows + room.up + room.down));
    const s = this.scale;
    // the middle of the cloth in the picture
    const [bx, by] = [board.x + board.w / 2, board.y + (board.h - (rows + room.up + room.down) * s) / 2 + (room.up + rows / 2) * s];
    this.center.set((w / 2 - bx) / s, (by - h / 2) / s);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (p) this.rope.hang(p.pegs, (w / s) * 0.9 + 2, ['#e0b070', '#c98a4e', '#ecc88c']);
    if (this.wheel && wheel) {
      const k = Math.min(wheel.w / 3.25, wheel.h / 2.85) / s;
      const [x, y] = this.toWorld(wheel.x + wheel.w / 2, wheel.y + wheel.h / 2);
      this.wheel.group.scale.setScalar(k);
      this.wheel.group.position.set(x - 0.42 * k, y + 0.22 * k, 0.2);
      this.wheel.group.visible = true;
    } else if (this.wheel) this.wheel.group.visible = false;
    const reach = Math.max(cols, rows) / 2 + 2.4 + (this.wheel ? 2.6 : 0);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -reach;
    c.right = c.top = reach;
    c.updateProjectionMatrix();
    this.soft.resize(w / h);
    this.backdrop.resize(w / h);
    this.look();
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
    const p = this.patchwork;
    if (p) {
      p.update(dt);
      p.group.rotation.y = this.calm ? 0 : this.lean.x * 0.035;
    }
    this.wheel?.update(dt);
    this.effects.update(dt);
    this.look();
    this.backdrop.update(dt);
    // what is out of focus may be a little late
    if (this.odd++ % 2 === 0) this.soft.draw(this.stage.renderer, this.backdrop.scene, this.backdrop.camera);
  }

  dispose(): void {
    this.patchwork?.dispose();
    this.wheel?.dispose();
    this.effects.dispose();
    this.rope.clear();
    this.backdrop.dispose();
    this.soft.dispose();
    this.sun.shadow.map?.dispose();
    this.sun.dispose();
  }
}

/** A plank on two ropes that go up over the picture: the wheel stands on it. */
function shelf(): THREE.Mesh {
  const [x0, x1, y] = [-1.42, 2.32, -1.58];
  const ropes: G[] = [];
  for (const x of [x0, x1]) for (const z of [-0.62, 0.62]) ropes.push(rod([x, y + 0.02, z], [x, y + 1.5, z * 0.12 - 0.72], 0.032, 0.032, 6));
  const m = new THREE.Mesh(
    sew([
      cut(place(rbox(4.05, 0.13, 1.62, 0.05, 2), { x: (x0 + x1) / 2, y: y - 0.02 }), '#c58d55', 'wood', { fine: 0.6 }),
      cut(place(rbox(4.05, 0.05, 0.1, 0.02, 1), { x: (x0 + x1) / 2, y: y - 0.1, z: 0.7 }), '#9a6233', 'wood', { fine: 0.6 }),
      cut(bare([...ropes, ...[x0, x1].map((x) => rod([x, y + 1.49, -0.72], [x, y + 60, -0.72], 0.036, 0.036, 6))]), '#efdfbd', 'satin', { fine: 0.5 }),
      ...[x0, x1].flatMap((x) => [-0.62, 0.62].map((z) => cut(place(ball(0.075, 2), { x, y: y - 0.1, z }), '#efdfbd', 'satin', { fine: 0.4 }))),
      ...[x0, x1].map((x) => cut(place(ball(0.075, 2), { x, y: y + 1.5, z: -0.72 }), '#efdfbd', 'satin', { fine: 0.4 })),
    ]),
    cloth(),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
