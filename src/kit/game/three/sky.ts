/**
 * Sky as a shader on a big ball: three-stop gradient, sun or moon with a halo, stars, a hint of dither against
 * banding. Its colours also light the scene: `skyLight` renders a tiny environment map, so tin shines and
 * shadows are never grey.
 */
import * as THREE from 'three';

export interface SkyColors {
  /** overhead, middle, horizon */
  top: THREE.ColorRepresentation;
  mid: THREE.ColorRepresentation;
  low: THREE.ColorRepresentation;
  /** below the horizon; defaults to the horizon */
  ground?: THREE.ColorRepresentation;
  /** `glow`: colour of the halo, by default that of the disc */
  sun?: { dir: THREE.Vector3; color: THREE.ColorRepresentation; size?: number; halo?: number; glow?: THREE.ColorRepresentation };
  /** 0 … 1 */
  stars?: number;
  /** above 1 the colours change faster on the way up: for cameras that see only a strip of the sky */
  spread?: number;
}

export class Sky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;

  constructor(colors: SkyColors, radius = 400) {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      toneMapped: false,
      uniforms: {
        uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSun: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSize: { value: 0 }, uHalo: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 }, uSpread: { value: 1 },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 uTop, uMid, uLow, uGround, uSun, uGlow, uSunDir;
        uniform float uSize, uHalo, uStars, uTime, uSpread;
        float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          float up = h * uSpread;
          vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.3, up));
          c = mix(c, uTop, smoothstep(0.2, 0.95, up));
          c = mix(c, uGround, smoothstep(0.0, -0.06, h));
          float s = max(dot(d, normalize(uSunDir)), 0.0);
          c = mix(c, uGlow, clamp(uHalo * (0.42 * pow(s, 16.0) + 0.8 * pow(s, 110.0)), 0.0, 1.0));
          if (uStars > 0.0 && h > 0.0) {
            vec3 q = d * 170.0;
            vec3 id = floor(q);
            float r = hash(id);
            vec3 f = fract(q) - 0.5 - (vec3(hash(id + 3.1), hash(id + 7.7), hash(id + 1.3)) - 0.5) * 0.6;
            float star = smoothstep(0.30, 0.0, length(f)) * step(0.9865, r);
            float tw = 0.65 + 0.35 * sin(uTime * (1.0 + 3.0 * hash(id + 9.0)) + r * 90.0);
            c += star * tw * uStars * smoothstep(0.02, 0.3, h) * (0.5 + 1.2 * hash(id + 5.0)) * mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.75), hash(id + 2.0));
          }
          if (uSize > 0.0) c = mix(c, uSun, smoothstep(cos(uSize), cos(uSize * 0.93), dot(d, normalize(uSunDir))));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          // one step of an 8-bit screen up or down: after the encoding, or a night sky would turn into grain
          gl_FragColor.rgb += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 128.0;
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), m);
    this.mesh.renderOrder = -1000;
    this.mesh.frustumCulled = false;
    this.set(colors);
  }

  set(c: SkyColors): void {
    const u = this.mesh.material.uniforms;
    (u.uTop!.value as THREE.Color).set(c.top);
    (u.uMid!.value as THREE.Color).set(c.mid);
    (u.uLow!.value as THREE.Color).set(c.low);
    (u.uGround!.value as THREE.Color).set(c.ground ?? c.low);
    u.uStars!.value = c.stars ?? 0;
    u.uSpread!.value = c.spread ?? 1;
    u.uSize!.value = c.sun?.size ?? 0;
    u.uHalo!.value = c.sun?.halo ?? 0;
    if (c.sun) {
      (u.uSunDir!.value as THREE.Vector3).copy(c.sun.dir);
      (u.uSun!.value as THREE.Color).set(c.sun.color);
      (u.uGlow!.value as THREE.Color).set(c.sun.glow ?? c.sun.color);
    }
  }

  update(time: number): void {
    this.mesh.material.uniforms.uTime!.value = time;
  }
}

/** Soft light from all around in the colours of a sky. Render once per world, dispose with it. */
export function skyLight(renderer: THREE.WebGLRenderer, c: SkyColors): THREE.Texture {
  const scene = new THREE.Scene();
  const sky = new Sky({ ...c, stars: 0, spread: 1, sun: c.sun && { ...c.sun, size: 0.32, halo: (c.sun.halo ?? 0.4) * 1.8 } }, 50);
  scene.add(sky.mesh);
  const gen = new THREE.PMREMGenerator(renderer);
  const target = gen.fromScene(scene, 0.03, 0.1, 100);
  gen.dispose();
  sky.mesh.geometry.dispose();
  sky.mesh.material.dispose();
  // the picture lives in a render target: throwing away the texture alone would leave it on the card
  target.texture.addEventListener('dispose', () => target.dispose());
  return target.texture;
}
