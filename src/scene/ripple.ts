/** The cloth is alive: it breathes in the wind and every blow runs over it as a wave. Same sums for the card and for us. */
import * as THREE from 'three';

const MANY = 6;
/** x, y, when it began, how strong */
const drops = Array.from({ length: MANY }, () => new THREE.Vector4(0, 0, -100, 0));
const now = { value: 0 };
const wind = { value: 1 };
let next = 0;

const SPEED = 7.5;
const FADE = 3.4;

export const ripple = {
  uniforms: { uDrops: { value: drops }, uNow: now, uWind: wind },
  defs: `
    uniform vec4 uDrops[${MANY}]; uniform float uNow; uniform float uWind;
    float rippleAt(vec2 p) {
      float z = uWind * (0.035 * sin(p.x * 0.55 + uNow * 0.9) + 0.03 * sin(p.y * 0.7 - uNow * 0.7 + p.x * 0.3));
      for (int i = 0; i < ${MANY}; i++) {
        float age = uNow - uDrops[i].z;
        if (age > 2.2 || uDrops[i].w == 0.0) continue;
        float d = distance(p, uDrops[i].xy);
        float front = age * ${SPEED.toFixed(2)} - d;
        if (front < 0.0) continue;
        z += uDrops[i].w * exp(-age * ${FADE.toFixed(2)}) * exp(-front * 0.35) * sin(front * 2.1) * min(1.0, front * 1.5);
      }
      return z;
    }`,
  /** adds to `transformed` and leans the normal; for things modelled on the board */
  sway: 'transformed.z += rippleAt(position.xy);',
  lean: `{
    float e = 0.12; vec2 q = position.xy; float z0 = rippleAt(q);
    objectNormal = normalize(objectNormal - vec3((rippleAt(q + vec2(e, 0.0)) - z0) / e, (rippleAt(q + vec2(0.0, e)) - z0) / e, 0.0) * 0.9);
  }`,

  advance(dt: number): void {
    now.value += dt;
  },
  calm(on: boolean): void {
    wind.value = on ? 0 : 1;
  },
  /** A blow into the cloth. */
  drop(x: number, y: number, power: number): void {
    drops[next]!.set(x, y, now.value, power);
    next = (next + 1) % MANY;
  },
  still(): void {
    for (const d of drops) d.set(0, 0, -100, 0);
  },
  at(x: number, y: number): number {
    const t = now.value;
    let z = wind.value * (0.035 * Math.sin(x * 0.55 + t * 0.9) + 0.03 * Math.sin(y * 0.7 - t * 0.7 + x * 0.3));
    for (const d of drops) {
      const age = t - d.z;
      if (age > 2.2 || !d.w) continue;
      const front = age * SPEED - Math.hypot(x - d.x, y - d.y);
      if (front < 0) continue;
      z += d.w * Math.exp(-age * FADE) * Math.exp(-front * 0.35) * Math.sin(front * 2.1) * Math.min(1, front * 1.5);
    }
    return z;
  },
};
