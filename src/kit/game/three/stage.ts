/**
 * Renderer, size, quality and the frame loop of a 3D game.
 *
 *   const stage = new Stage({ canvas, frame: (dt) => { world.step(dt); stage.render(scene, camera); } });
 *   stage.start();
 *
 * The quality follows the machine: when frames take too long the picture gets coarser first and simpler second
 * (`onLevel`), and it never climbs back up during play, so nothing starts to flicker between two states.
 */
import * as THREE from 'three';

/** 2 = everything, 1 = fewer particles and smaller shadows, 0 = the least the game looks good with */
export type Level = 0 | 1 | 2;

export interface StageOptions {
  canvas: HTMLCanvasElement;
  frame: (dt: number, time: number) => void;
  resize?: (width: number, height: number) => void;
  onLevel?: (level: Level) => void;
  /** device pixels per CSS pixel at most */
  maxRatio?: number;
  shadows?: boolean;
  exposure?: number;
  alpha?: boolean;
  /** smooth edges of what is drawn straight to the page; off for games that print through a target of their own */
  antialias?: boolean;
  /** longest step handed to `frame`, seconds */
  maxDt?: number;
}

const LADDER: readonly { scale: number; level: Level }[] = [
  { scale: 1, level: 2 }, { scale: 0.85, level: 2 }, { scale: 0.85, level: 1 }, { scale: 0.7, level: 1 }, { scale: 0.62, level: 0 }, { scale: 0.5, level: 0 },
];

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  width = 1;
  height = 1;
  /** seconds of running time, stops while the page is hidden */
  time = 0;
  /** 0 freezes the frame loop (sheets over the game); the last picture stays */
  frozen = false;
  private step: number;
  private raf = 0;
  private last = 0;
  private slow = 0;
  private count = 0;
  private settle = 0;
  private fixed: boolean;
  private lost = false;

  constructor(private o: StageOptions) {
    const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: o.antialias ?? true, alpha: o.alpha ?? false, powerPreference: 'high-performance', stencil: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = o.exposure ?? 1;
    renderer.shadowMap.enabled = o.shadows ?? true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = true;
    this.renderer = renderer;
    // ?kvalita=0…5 pins a rung of the ladder (tests, screenshots, bug reports)
    const pin = new URLSearchParams(location.search).get('kvalita');
    this.fixed = pin !== null;
    this.step = pin !== null ? Math.max(0, Math.min(LADDER.length - 1, Number(pin) || 0)) : guess();
    new ResizeObserver(() => this.measure()).observe(o.canvas.parentElement ?? o.canvas);
    document.addEventListener('visibilitychange', () => this.sync());
    o.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
    o.canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false;
      this.last = 0;
    });
    this.measure();
  }

  get level(): Level {
    return LADDER[this.step]!.level;
  }

  measure(): void {
    const box = (this.o.canvas.parentElement ?? this.o.canvas).getBoundingClientRect();
    this.width = Math.max(1, Math.round(box.width));
    this.height = Math.max(1, Math.round(box.height));
    const ratio = Math.min(devicePixelRatio || 1, this.o.maxRatio ?? 2) * LADDER[this.step]!.scale;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.settle = 0.6;
    this.o.resize?.(this.width, this.height);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.lost) this.renderer.render(scene, camera);
  }

  /** Compile everything now, behind a title or a loading curtain, instead of during the first shot. */
  async warm(scene: THREE.Scene, camera: THREE.Camera): Promise<void> {
    try {
      await this.renderer.compileAsync(scene, camera);
    } catch {
      /* no parallel compile: the first frame does it */
    }
    this.settle = 0.8;
  }

  start(): void {
    this.running = true;
    this.sync();
  }

  stop(): void {
    this.running = false;
    this.sync();
  }

  private running = false;

  private sync(): void {
    const on = this.running && !document.hidden;
    if (on && !this.raf) {
      this.last = 0;
      this.settle = 0.8;
      this.raf = requestAnimationFrame(this.tick);
    } else if (!on && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private tick = (now: number): void => {
    this.raf = requestAnimationFrame(this.tick);
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    if (this.frozen || this.lost) return;
    const dt = Math.min(raw, this.o.maxDt ?? 1 / 20);
    this.time += dt;
    this.o.frame(dt, this.time);
    this.watch(raw);
  };

  private watch(raw: number): void {
    if (this.fixed) return;
    if (this.settle > 0 || raw > 0.25) {
      this.settle -= raw;
      return;
    }
    this.slow += raw;
    this.count++;
    if (this.count < 50) return;
    const mean = this.slow / this.count;
    this.slow = this.count = 0;
    // 47 fps and worse: one rung down
    if (mean > 1 / 47 && this.step < LADDER.length - 1) {
      const before = this.level;
      this.step++;
      this.measure();
      if (this.level !== before) this.o.onLevel?.(this.level);
    }
  }
}

function guess(): number {
  const n = navigator as Navigator & { deviceMemory?: number };
  const touch = matchMedia('(pointer: coarse)').matches;
  if ((n.deviceMemory ?? 8) <= 3 || (n.hardwareConcurrency ?? 8) <= 3) return 3;
  return touch && (devicePixelRatio || 1) > 2.5 ? 1 : 0;
}

/** Can this browser draw the game at all? */
export function webglAvailable(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Free everything under a node: worlds come and go, their geometry must not stay. */
export function discard(root: THREE.Object3D): void {
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
      if (mat.userData.shared) continue;
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture && !v.userData.shared) v.dispose();
      mat.dispose();
    }
    if (n instanceof THREE.InstancedMesh) n.dispose();
  });
  root.removeFromParent();
}
