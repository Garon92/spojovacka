/**
 * The place where the game is played: the cloth hangs on a line, somebody helps beside it. In the adventure it is the
 * spinning wheel with a pet, the other two modes have a sewing machine and a hoop for cross-stitch there.
 */
import type { Stage } from '../kit/game/three/stage';
import type { WorldId } from '../game/levels';
import type { PetId } from '../game/pets';
import type { Game } from '../game/state';
import { Hoop } from './hoop';
import { Patchwork, type PatchworkEvents } from './patchwork';
import { Place, ROPE, type Box, type Companion } from './place';
import { ripple } from './ripple';
import { Seam } from './seam';
import { shelf } from './shelf';
import { Wheel } from './wheel';

export type { Box } from './place';
export type Helper = { kind: 'wheel'; pet: PetId } | { kind: 'machine' } | { kind: 'hoop'; hoop: Hoop } | null;

export class Hanging extends Place {
  readonly wheel: Wheel | null = null;
  readonly machine: Seam | null = null;
  readonly hoop: Hoop | null = null;
  patchwork: Patchwork | null = null;
  /** how fast moves are played back */
  pace = 1;
  private readonly helper: Companion | null = null;

  constructor(stage: Stage, world: WorldId, helper: Helper) {
    super(stage, world);
    if (helper?.kind === 'wheel') {
      this.wheel = new Wheel(helper.pet);
      this.wheel.group.add(shelf());
      this.helper = this.wheel;
    } else if (helper?.kind === 'machine') this.helper = this.machine = new Seam();
    else if (helper?.kind === 'hoop') this.helper = this.hoop = helper.hoop;
    if (this.helper) this.scene.add(this.helper.group);
  }

  /** A new game on a new cloth. */
  lay(g: Game, on: PatchworkEvents): Patchwork {
    this.patchwork?.dispose();
    this.effects.clear();
    ripple.still();
    this.patchwork = new Patchwork(g, this.world, this.effects, { ...on, shake: (k) => (this.shake(k), on.shake(k)) }, !!g.toys);
    this.scene.add(this.patchwork.group);
    return this.patchwork;
  }

  /** `board` and `beside` are places in the picture that belong to the cloth and to the helper, CSS pixels. */
  arrange(w: number, h: number, board: Box, beside: Box | null): void {
    const p = this.patchwork;
    const room = p?.room ?? { up: 0.6, down: 0.2, side: 0.2 };
    const [cols, rows] = [p?.w ?? 8, p?.h ?? 8];
    const high = rows + room.up + room.down;
    const s = Math.min(board.w / (cols + room.side * 2), board.h / high, 108);
    // the middle of the cloth in the picture
    const [bx, by] = [board.x + board.w / 2, board.y + (board.h - high * s) / 2 + (room.up + rows / 2) * s];
    this.frame(w, h, s, 0, 0, bx, by, Math.max(cols, rows) / 2 + 2.4 + (beside ? 2.6 : 0));
    if (p) this.rope.hang(p.pegs, (w / s) * 0.9 + 2, ROPE);
    if (this.helper) this.fit(this.helper, beside);
    this.machine?.reach(this.toWorld(0, h)[1]);
  }

  /** where the helper is, for things that fly there and from there */
  get beside(): readonly [number, number] {
    const p = this.helper?.group.position;
    return p ? [p.x, p.y] : [0, 6];
  }

  override update(dt: number): void {
    super.update(dt);
    const p = this.patchwork;
    if (p) {
      p.update(dt * this.pace);
      p.group.rotation.y = this.calm ? 0 : this.lean.x * 0.035;
    }
    this.helper?.update(dt);
  }

  override dispose(): void {
    this.patchwork?.dispose();
    this.helper?.dispose();
    super.dispose();
  }
}
