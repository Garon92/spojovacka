/**
 * Two kinds of particles, one draw call each:
 *   Solids   lumps with volume that catch the light: fire balls, smoke, clods, screws, splinters
 *   Sprites  flat glows: sparks, flashes, rings, stars, dust in the sun
 * Both are simulated on the CPU, so they can bounce off the ground the game is really played on.
 */
import * as THREE from 'three';

export interface Bit {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  size: number;
  /** seconds */
  life: number;
  /** seconds to wait before it appears */
  delay?: number;
  /** one to three colours over its life */
  colors: readonly THREE.ColorRepresentation[];
  /** own light at the start and at the end */
  glow?: readonly [number, number];
  /** share of the life spent growing (default 0.18) */
  rise?: number;
  /** size at the end as a share of `size` (default 0) */
  end?: number;
  drag?: number;
  gravity?: number;
  /** radians per second */
  spin?: number;
  /** 0 = stops at the ground, 0.5 = bounces; leave out to pass through */
  bounce?: number;
  /** stretched boxes: relative size of each axis */
  shape?: readonly [number, number, number];
}

interface Live extends Required<Pick<Bit, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'size' | 'life' | 'rise' | 'end' | 'drag' | 'gravity' | 'spin'>> {
  age: number;
  bounce: number | undefined;
  c: THREE.Color[];
  g0: number;
  g1: number;
  axis: THREE.Vector3;
  turn: number;
  sx: number;
  sy: number;
  sz: number;
  rest: boolean;
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const P = new THREE.Vector3();
const S = new THREE.Vector3();
const C = new THREE.Color();

const colorCache = new Map<THREE.ColorRepresentation, THREE.Color>();
const color = (c: THREE.ColorRepresentation): THREE.Color => {
  if (c instanceof THREE.Color) return c;
  let hit = colorCache.get(c);
  if (!hit) colorCache.set(c, (hit = new THREE.Color(c)));
  return hit;
};

function ramp(c: readonly THREE.Color[], u: number, out: THREE.Color): THREE.Color {
  if (c.length === 1) return out.copy(c[0]!);
  const x = Math.min(0.9999, Math.max(0, u)) * (c.length - 1);
  const i = Math.floor(x);
  return out.copy(c[i]!).lerp(c[i + 1]!, x - i);
}

export class Solids {
  readonly mesh: THREE.InstancedMesh;
  /** height of the ground under a point, for bits with `bounce` */
  ground: ((x: number, z: number) => number) | null = null;
  gravity = 9.8;
  private live: Live[] = [];
  private glow: THREE.InstancedBufferAttribute;

  /** `material` = the game's own look; it gets the colour of each bit as an instance colour and `iGlow` as an attribute */
  constructor(geometry: THREE.BufferGeometry, private max: number, o: { cast?: boolean; rough?: number; metal?: number; material?: THREE.Material } = {}) {
    const m = o.material ?? new THREE.MeshStandardMaterial({ roughness: o.rough ?? 0.95, metalness: o.metal ?? 0 });
    if (!o.material) m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iGlow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = iGlow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace(
          '#include <emissivemap_fragment>',
          // what glows takes no light from outside, or it burns out to white; a little shape stays
          'totalEmissiveRadiance += diffuseColor.rgb * vGlow * (0.8 + 0.32 * normal.y); diffuseColor.rgb *= clamp(1.0 - vGlow, 0.0, 1.0);',
        );
    };
    const g = geometry.clone();
    this.glow = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    this.glow.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iGlow', this.glow);
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, C.set('#fff'));
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = o.cast ?? false;
  }

  get count(): number {
    return this.live.length;
  }

  add(b: Bit): void {
    if (this.live.length >= this.max) this.live.shift();
    this.live.push({
      x: b.x, y: b.y, z: b.z, vx: b.vx ?? 0, vy: b.vy ?? 0, vz: b.vz ?? 0, size: b.size, life: b.life, age: -(b.delay ?? 0), rise: b.rise ?? 0.18, end: b.end ?? 0, drag: b.drag ?? 0, gravity: b.gravity ?? 0,
      spin: b.spin ?? 0, bounce: b.bounce, c: b.colors.map(color), g0: b.glow?.[0] ?? 0, g1: b.glow?.[1] ?? 0,
      axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), turn: Math.random() * 6.28, sx: b.shape?.[0] ?? 1, sy: b.shape?.[1] ?? 1, sz: b.shape?.[2] ?? 1, rest: false,
    });
  }

  clear(): void {
    this.live.length = 0;
    this.mesh.count = 0;
  }

  update(dt: number): void {
    let n = 0;
    const live = this.live;
    for (let i = 0; i < live.length; i++) {
      const b = live[i]!;
      b.age += dt;
      if (b.age >= b.life) continue;
      live[n++] = b;
      if (b.age > 0 && !b.rest) {
        b.vy -= b.gravity * this.gravity * dt;
        if (b.drag) {
          const k = Math.exp(-b.drag * dt);
          b.vx *= k;
          b.vy *= k;
          b.vz *= k;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.turn += b.spin * dt;
        if (b.bounce !== undefined && this.ground) {
          const y = this.ground(b.x, b.z) + b.size * 0.4 * Math.min(b.sx, b.sy, b.sz);
          if (b.y < y) {
            b.y = y;
            if (Math.abs(b.vy) < 1.2) {
              b.rest = true;
              b.spin = 0;
            } else {
              b.vy = -b.vy * b.bounce;
              b.vx *= 0.6;
              b.vz *= 0.6;
              b.spin *= -0.6;
            }
          }
        }
      }
    }
    live.length = n;
    const colors = this.mesh.instanceColor!;
    for (let i = 0; i < n; i++) {
      const b = live[i]!;
      const u = Math.max(0, b.age / b.life);
      const up = b.rise > 0 ? Math.min(1, u / b.rise) : 1;
      const down = Math.max(0, (u - Math.max(b.rise, 0.45)) / (1 - Math.max(b.rise, 0.45)));
      const k = b.age < 0 ? 0 : b.size * (1 - (1 - up) ** 3) * (1 - (1 - b.end) * down * down);
      Q.setFromAxisAngle(b.axis, b.turn);
      M.compose(P.set(b.x, b.y, b.z), Q, S.set(k * b.sx, k * b.sy, k * b.sz));
      this.mesh.setMatrixAt(i, M);
      ramp(b.c, u, C);
      colors.setXYZ(i, C.r, C.g, C.b);
      this.glow.setX(i, b.g0 + (b.g1 - b.g0) * Math.min(1, u * 1.6));
    }
    this.mesh.count = n;
    if (n) {
      this.mesh.instanceMatrix.needsUpdate = true;
      colors.needsUpdate = true;
      this.glow.needsUpdate = true;
    }
  }
}

// ---------------------------------------------------------------- sprites

/** Pictures on the sprite sheet. */
export const TILE = { glow: 0, spark: 1, ring: 2, star: 3, puff: 4, flare: 5, drop: 6, dot: 7 } as const;
export type Tile = keyof typeof TILE;

export interface Glow {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  tile?: Tile;
  size: number;
  /** size at the end */
  to?: number;
  life: number;
  delay?: number;
  color: THREE.ColorRepresentation;
  color2?: THREE.ColorRepresentation;
  alpha?: number;
  /** share of the life spent fading in */
  fadeIn?: number;
  gravity?: number;
  drag?: number;
  /** long axis follows the flight, in lengths per unit of speed */
  stretch?: number;
  rot?: number;
  spin?: number;
  /** follow the ground */
  bounce?: number;
}

interface Spark {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; tile: number; size: number; to: number; life: number; age: number; c: THREE.Color; c2: THREE.Color; alpha: number; fadeIn: number; gravity: number; drag: number; stretch: number; rot: number; spin: number; bounce: number | undefined;
}

let sheet: THREE.Texture | null = null;

function spriteSheet(): THREE.Texture {
  if (sheet) return sheet;
  const T = 128;
  const cv = document.createElement('canvas');
  cv.width = T * 4;
  cv.height = T * 2;
  const g = cv.getContext('2d')!;
  const at = (i: number, draw: () => void) => {
    g.save();
    g.beginPath();
    g.rect((i % 4) * T, Math.floor(i / 4) * T, T, T);
    g.clip();
    g.translate((i % 4) * T + T / 2, Math.floor(i / 4) * T + T / 2);
    draw();
    g.restore();
  };
  const radial = (r: number, stops: readonly (readonly [number, number])[]) => {
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [p, a] of stops) f.addColorStop(p, `rgba(255,255,255,${a})`);
    g.fillStyle = f;
    g.fillRect(-T / 2, -T / 2, T, T);
  };
  const R = T / 2 - 2;
  at(TILE.glow, () => radial(R, [[0, 1], [0.12, 0.72], [0.35, 0.28], [0.68, 0.06], [1, 0]]));
  at(TILE.spark, () => {
    g.scale(1, 0.2);
    radial(R, [[0, 1], [0.25, 0.9], [0.6, 0.35], [1, 0]]);
  });
  at(TILE.ring, () => radial(R, [[0, 0], [0.62, 0], [0.8, 0.5], [0.88, 1], [0.95, 0.4], [1, 0]]));
  at(TILE.star, () => {
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? R * 0.44 : R * 0.94;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 8;
    g.strokeStyle = '#fff';
    g.fill();
    g.stroke();
  });
  at(TILE.puff, () => {
    for (const [x, y, r] of [[0, 0, 40], [-22, 8, 26], [22, 10, 25], [-10, -20, 25], [14, -16, 24], [2, 22, 24]] as const) {
      g.save();
      g.translate(x, y);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
      f.addColorStop(0, 'rgba(255,255,255,.6)');
      f.addColorStop(0.55, 'rgba(255,255,255,.35)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = f;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
  });
  at(TILE.flare, () => {
    radial(R, [[0, 1], [0.1, 0.8], [0.25, 0.2], [0.6, 0.04], [1, 0]]);
    for (const [a, l] of [[0, 1], [Math.PI / 2, 0.8], [Math.PI / 4, 0.45], [-Math.PI / 4, 0.45]] as const) {
      g.save();
      g.rotate(a);
      g.scale(l, 0.05);
      radial(R, [[0, 1], [0.4, 0.5], [1, 0]]);
      g.restore();
    }
  });
  at(TILE.drop, () => {
    g.translate(0, 6);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(0, -48);
    g.bezierCurveTo(10, -22, 27, -6, 27, 14);
    g.arc(0, 14, 27, 0, Math.PI);
    g.bezierCurveTo(-27, -6, -10, -22, 0, -48);
    g.fill();
  });
  at(TILE.dot, () => radial(R, [[0, 1], [0.82, 1], [0.92, 0.6], [1, 0]]));
  sheet = new THREE.CanvasTexture(cv);
  sheet.colorSpace = THREE.NoColorSpace;
  sheet.generateMipmaps = true;
  sheet.minFilter = THREE.LinearMipmapLinearFilter;
  sheet.userData = { shared: true };
  return sheet;
}

export class Sprites {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  ground: ((x: number, z: number) => number) | null = null;
  gravity = 9.8;
  private live: Spark[] = [];
  private a: THREE.InstancedBufferAttribute;
  private b: THREE.InstancedBufferAttribute;
  private v: THREE.InstancedBufferAttribute;
  private c: THREE.InstancedBufferAttribute;

  constructor(private max: number, o: { additive?: boolean; order?: number; depthTest?: boolean } = {}) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const attr = (n: number) => {
      const x = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n);
      x.setUsage(THREE.DynamicDrawUsage);
      return x;
    };
    this.a = attr(4);
    this.b = attr(3);
    this.v = attr(3);
    this.c = attr(4);
    g.setAttribute('iPos', this.a);
    g.setAttribute('iLook', this.b);
    g.setAttribute('iVel', this.v);
    g.setAttribute('iColor', this.c);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: o.depthTest ?? true,
      toneMapped: false,
      blending: o.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: { uMap: { value: spriteSheet() } },
      vertexShader: `
        attribute vec4 iPos; attribute vec3 iLook; attribute vec3 iVel; attribute vec4 iColor;
        varying vec2 vUv; varying vec4 vColor;
        void main(){
          vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
          vec2 q = position.xy;
          float size = iPos.w;
          vec2 dir = (modelViewMatrix * vec4(iVel, 0.0)).xy;
          float sp = length(dir);
          if (iLook.z > 0.0 && sp > 0.001) {
            dir /= sp;
            q = dir * q.x * (1.0 + sp * iLook.z) + vec2(-dir.y, dir.x) * q.y;
          } else {
            float c = cos(iLook.x), s = sin(iLook.x);
            q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
          }
          mv.xy += q * size;
          gl_Position = projectionMatrix * mv;
          vec2 uv = position.xy * 0.5 + 0.5;
          float t = floor(iLook.y + 0.5);
          vUv = vec2((mod(t, 4.0) + clamp(uv.x, 0.01, 0.99)) / 4.0, 1.0 - (floor(t / 4.0) + 1.0 - clamp(uv.y, 0.01, 0.99)) / 2.0);
          vColor = iColor;
        }`,
      fragmentShader: `
        uniform sampler2D uMap; varying vec2 vUv; varying vec4 vColor;
        void main(){
          float a = texture2D(uMap, vUv).a * vColor.a;
          if (a < 0.003) discard;
          gl_FragColor = vec4(vColor.rgb, a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = o.order ?? 10;
  }

  get count(): number {
    return this.live.length;
  }

  add(g: Glow): void {
    if (this.live.length >= this.max) this.live.shift();
    this.live.push({
      x: g.x, y: g.y, z: g.z, vx: g.vx ?? 0, vy: g.vy ?? 0, vz: g.vz ?? 0, tile: TILE[g.tile ?? 'glow'], size: g.size, to: g.to ?? g.size, life: g.life, age: -(g.delay ?? 0), c: color(g.color), c2: color(g.color2 ?? g.color),
      alpha: g.alpha ?? 1, fadeIn: g.fadeIn ?? 0, gravity: g.gravity ?? 0, drag: g.drag ?? 0, stretch: g.stretch ?? 0, rot: g.rot ?? Math.random() * 6.28, spin: g.spin ?? 0, bounce: g.bounce,
    });
  }

  clear(): void {
    this.live.length = 0;
    this.mesh.geometry.instanceCount = 0;
  }

  update(dt: number): void {
    const live = this.live;
    let n = 0;
    for (let i = 0; i < live.length; i++) {
      const s = live[i]!;
      s.age += dt;
      if (s.age >= s.life) continue;
      live[n++] = s;
      if (s.age <= 0) continue;
      s.vy -= s.gravity * this.gravity * dt;
      if (s.drag) {
        const k = Math.exp(-s.drag * dt);
        s.vx *= k;
        s.vy *= k;
        s.vz *= k;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.rot += s.spin * dt;
      if (s.bounce !== undefined && this.ground) {
        const y = this.ground(s.x, s.z);
        if (s.y < y) {
          s.y = y;
          s.vy = -s.vy * s.bounce;
          s.vx *= 0.7;
          s.vz *= 0.7;
        }
      }
    }
    live.length = n;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const s = live[i]!;
      if (s.age < 0) continue;
      const u = s.age / s.life;
      const fade = s.fadeIn > 0 && u < s.fadeIn ? u / s.fadeIn : 1 - ((u - s.fadeIn) / (1 - s.fadeIn)) ** 2;
      this.a.setXYZW(k, s.x, s.y, s.z, s.size + (s.to - s.size) * (1 - (1 - u) ** 2));
      this.b.setXYZ(k, s.rot, s.tile, s.stretch);
      this.v.setXYZ(k, s.vx, s.vy, s.vz);
      C.copy(s.c).lerp(s.c2, u);
      this.c.setXYZW(k, C.r, C.g, C.b, s.alpha * fade);
      k++;
    }
    this.mesh.geometry.instanceCount = k;
    if (k) for (const x of [this.a, this.b, this.v, this.c]) x.needsUpdate = true;
  }
}
