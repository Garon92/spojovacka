/** Fluff, ends of thread, sparks and rings: everything that flies around when something happens on the cloth. */
import * as THREE from 'three';
import type { Family } from '../game/board';
import { lump } from '../kit/game/three/paint';
import { Solids, Sprites } from '../kit/game/three/particles';
import { COLOR, LIGHT } from './buttons';
import { Threads } from './threads';

const TAU = Math.PI * 2;
const r = (a: number, b: number): number => a + Math.random() * (b - a);
const RAINBOW = [...COLOR, '#ff7fb0', '#43c7c0'];

export class Effects {
  readonly group = new THREE.Group();
  readonly bits: Solids;
  readonly glow: Sprites;
  readonly threads = new Threads();
  /** fewer of them on slow machines */
  much = 1;
  calm = false;

  constructor(max = 420) {
    this.bits = new Solids(lump(0.5, 1, 0.22, 3, false), max, { cast: false });
    this.glow = new Sprites(220);
    this.group.add(this.bits.mesh, this.glow.mesh, this.threads.mesh);
  }

  private many(n: number, f: (i: number) => void): void {
    const m = Math.round(n * this.much * (this.calm ? 0.45 : 1));
    for (let i = 0; i < m; i++) f(i);
  }

  /** A button has been sewn on: bits of its colour and ends of thread. */
  pop(x: number, y: number, z: number, color: number, k = 1): void {
    const c = color < 0 ? null : COLOR[color]!;
    this.many(5 * k, () => {
      const a = r(0, TAU);
      const v = r(1.2, 3.4) * (0.7 + 0.3 * k);
      this.bits.add({ x, y, z: z + 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 0.7, vz: r(0.6, 2.6), size: r(0.07, 0.15), life: r(0.38, 0.75), colors: [c ?? RAINBOW[Math.floor(r(0, 8))]!, c ? LIGHT[color]! : '#ffffff'], glow: [0.35, 0], gravity: 0.72, drag: 1.2, spin: r(2, 9), rise: 0.05 });
    });
    this.many(3 * k, () => {
      const a = r(0, TAU);
      this.bits.add({ x, y, z: z + 0.2, vx: Math.cos(a) * r(0.8, 2.4), vy: Math.sin(a) * r(0.8, 2.4) + 0.5, vz: r(0.4, 1.8), size: r(0.2, 0.32), life: r(0.5, 0.9), colors: [c ? LIGHT[color]! : '#fff3dc'], gravity: 0.4, drag: 2.2, spin: r(3, 10), rise: 0.05, shape: [1, 0.13, 0.13] });
    });
  }

  /** Explosion of a pompom: fluff in all directions and a ring that runs over the cloth. */
  fluff(x: number, y: number, color: number, radius: number): void {
    const c = color < 0 ? '#ffffff' : COLOR[color]!;
    const l = color < 0 ? '#ffe6f2' : LIGHT[color]!;
    this.many(16 + radius * 9, () => {
      const a = r(0, TAU);
      const v = r(2, 5.2) * (0.5 + radius * 0.28);
      this.bits.add({ x: x + Math.cos(a) * 0.2, y: y + Math.sin(a) * 0.2, z: r(0.3, 0.7), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: r(0.4, 4), size: r(0.12, 0.34), life: r(0.5, 1.15), colors: [l, c], glow: [0.3, 0], gravity: 0.25, drag: 3.2, spin: r(1, 6), rise: 0.12 });
    });
    this.ring(x, y, radius * 1.15, l, 0.42);
    this.glow.add({ x, y, z: 0.8, size: 0.4, to: radius * 1.1, life: 0.24, color: '#fff6e0', color2: c, alpha: 0.75 });
  }

  ring(x: number, y: number, radius: number, color: THREE.ColorRepresentation, life = 0.4, alpha = 0.8): void {
    this.glow.add({ x, y, z: 0.55, tile: 'ring', size: radius * 0.25, to: radius * 1.12, life, color, alpha });
  }

  /** Something new was born. */
  born(x: number, y: number, family: Family, color: number): void {
    const c = color < 0 ? '#fff1c0' : LIGHT[color]!;
    this.ring(x, y, family === 'rainbow' ? 1.5 : 1.05, c, 0.36);
    this.many(family === 'rainbow' ? 18 : 9, (i) => {
      const a = (i / 9) * TAU + r(-0.2, 0.2);
      this.glow.add({ x, y, z: 0.7, tile: 'star', vx: Math.cos(a) * r(1.6, 2.8), vy: Math.sin(a) * r(1.6, 2.8), size: r(0.08, 0.16), to: 0, life: r(0.35, 0.65), color: family === 'rainbow' ? RAINBOW[i % 8]! : c, drag: 2.5, spin: r(-5, 5) });
    });
  }

  sparks(x: number, y: number, z: number, color: THREE.ColorRepresentation, n = 6, v = 2.4): void {
    this.many(n, () => {
      const a = r(0, TAU);
      this.glow.add({ x, y, z, tile: 'spark', vx: Math.cos(a) * r(v * 0.4, v), vy: Math.sin(a) * r(v * 0.4, v), vz: r(0, 1), size: r(0.06, 0.12), to: 0.02, life: r(0.2, 0.4), color, stretch: 0.5, drag: 2 });
    });
  }

  /** Dust of a hole that has been darned, wool of a ball that unwound. */
  wool(x: number, y: number, z: number, colors: readonly string[], n = 9): void {
    this.many(n, () => {
      const a = r(0, TAU);
      this.bits.add({ x: x + Math.cos(a) * 0.25, y: y + Math.sin(a) * 0.25, z, vx: Math.cos(a) * r(0.8, 2.6), vy: Math.sin(a) * r(0.8, 2.6) + 0.8, vz: r(0.8, 2.4), size: r(0.16, 0.34), life: r(0.5, 0.95), colors: [colors[Math.floor(r(0, colors.length))]!], gravity: 0.55, drag: 1.6, spin: r(3, 12), rise: 0.05, shape: [1, 0.2, 0.2] });
    });
  }

  /** Little hearts, for toys that are home and pets that are pleased. */
  joy(x: number, y: number, z: number, colors: readonly string[] = ['#ff7f8e', '#ffd257', '#7fd0ff'], n = 9): void {
    this.many(n, () => {
      this.glow.add({ x: x + r(-0.3, 0.3), y: y + r(-0.1, 0.3), z, tile: 'star', vx: r(-1.1, 1.1), vy: r(1.2, 2.8), size: r(0.09, 0.17), to: 0.02, life: r(0.5, 0.95), color: colors[Math.floor(r(0, colors.length))]!, gravity: 0.16, drag: 1.2, spin: r(-4, 4), delay: r(0, 0.12) });
    });
  }

  /** It is done: scraps of all fabrics rain over the whole picture. */
  confetti(w: number, h: number, n = 90): void {
    this.many(n, () => {
      this.bits.add({ x: r(-w / 2, w / 2), y: h / 2 + r(0.5, 3.5), z: r(0.8, 2.4), vx: r(-0.7, 0.7), vy: r(-2.4, -0.6), size: r(0.14, 0.26), life: r(1.8, 3.2), delay: r(0, 0.7), colors: [RAINBOW[Math.floor(r(0, 8))]!], gravity: 0.12, drag: 0.5, spin: r(2, 8), rise: 0.02, end: 0.6, shape: [1, 0.9, 0.12] });
    });
  }

  update(dt: number): void {
    this.bits.update(dt);
    this.glow.update(dt);
    this.threads.update(dt);
  }
  clear(): void {
    this.bits.clear();
    this.glow.clear();
    this.threads.clear();
  }
  dispose(): void {
    this.bits.mesh.geometry.dispose();
    (this.bits.mesh.material as THREE.Material).dispose();
    this.bits.mesh.dispose();
    this.glow.mesh.geometry.dispose();
    this.glow.mesh.material.dispose();
    this.threads.dispose();
    this.group.removeFromParent();
  }
}
