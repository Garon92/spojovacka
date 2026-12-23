/** Threads in the air: they shoot out of a needle or a ball, hang for a while and get pulled in after it. */
import * as THREE from 'three';

export interface Strand {
  a: readonly [number, number, number];
  b: readonly [number, number, number];
  color: THREE.ColorRepresentation;
  width?: number;
  /** how high it arches */
  bulge?: number;
  /** seconds: the way there, a rest, the end follows the beginning */
  grow?: number;
  stay?: number;
  fade?: number;
  delay?: number;
}
interface Live extends Required<Omit<Strand, 'color'>> {
  c: THREE.Color;
  age: number;
}

const MAX = 90;
const STEPS = 18;

export class Threads {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly live: Live[] = [];
  private readonly at: Record<'iA' | 'iB' | 'iC' | 'iK', THREE.InstancedBufferAttribute>;

  constructor() {
    const g = new THREE.InstancedBufferGeometry();
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= STEPS; i++) {
      pos.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
      if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const attr = (n: number): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.at = { iA: attr(4), iB: attr(4), iC: attr(3), iK: attr(2) };
    for (const [k, a] of Object.entries(this.at)) g.setAttribute(k, a);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec4 iA; attribute vec4 iB; attribute vec3 iC; attribute vec2 iK;
        varying vec3 vC; varying float vSide; varying float vAlong;
        void main() {
          float t = mix(iK.x, iK.y, position.x);
          vec3 p = mix(iA.xyz, iB.xyz, t);
          p.z += iB.w * sin(3.14159 * t);
          vec2 d = normalize(iB.xy - iA.xy + vec2(1e-5, 0.0));
          // it slims at both ends
          float w = iA.w * smoothstep(0.0, 0.04, position.x) * smoothstep(1.0, 0.96, position.x);
          p.xy += vec2(-d.y, d.x) * position.y * w;
          vC = iC; vSide = position.y; vAlong = t * distance(iA.xy, iB.xy) / max(0.001, iA.w);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vSide; varying float vAlong;
        void main() {
          float round = sqrt(max(0.0, 1.0 - vSide * vSide));
          float twist = 0.5 + 0.5 * sin(vAlong * 1.7 + vSide * 2.2);
          vec3 c = vC * (0.45 + 0.6 * round) * (0.82 + 0.26 * twist) + 0.18 * pow(round, 6.0) * smoothstep(-0.2, 0.6, vSide);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
  }

  add(s: Strand): void {
    if (this.live.length >= MAX) this.live.shift();
    this.live.push({ width: 0.03, bulge: 0.4, grow: 0.18, stay: 0.1, fade: 0.22, delay: 0, ...s, c: new THREE.Color(s.color), age: -(s.delay ?? 0) });
  }
  clear(): void {
    this.live.length = 0;
  }

  update(dt: number): void {
    const { iA, iB, iC, iK } = this.at;
    let n = 0;
    let kept = 0;
    for (const s of this.live) {
      s.age += dt;
      if (s.age > s.grow + s.stay + s.fade) continue;
      this.live[kept++] = s;
      if (s.age <= 0) continue;
      const head = Math.min(1, s.age / s.grow);
      const tail = Math.max(0, (s.age - s.grow - s.stay) / s.fade);
      iA.setXYZW(n, ...s.a, s.width);
      iB.setXYZW(n, ...s.b, s.bulge);
      iC.setXYZ(n, s.c.r, s.c.g, s.c.b);
      iK.setXY(n, tail * tail, 1 - (1 - head) ** 2);
      n++;
    }
    this.live.length = kept;
    this.mesh.geometry.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) for (const a of [iA, iB, iC, iK]) a.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.removeFromParent();
  }
}
