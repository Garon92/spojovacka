/** Seamless grey tiles of the fabrics for buttons and labels: they are multiplied over a colour in CSS. */
import * as THREE from 'three';
import { cloth, cut, type Stuff } from '../src/scene/fabric';

/** one tile of the fabric in units and in pixels, and how light its middle is */
const LIST: readonly (readonly [Stuff, number, number, number])[] = [['felt', 1.25, 256, 236], ['canvas', 0.9, 200, 232], ['denim', 1, 220, 226], ['velvet', 1, 220, 230]];
const N = 256;
const gl = document.createElement('canvas');
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.NoToneMapping;
r.setPixelRatio(1);
const sheet = document.querySelector<HTMLCanvasElement>('#sheet')!;
sheet.width = N * LIST.length;
sheet.height = N;
const out = sheet.getContext('2d', { willReadFrequently: true })!;
LIST.forEach(([stuff, tile, px, middle], i) => {
  r.setSize(px * 3, px * 3, false);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight('#fff', 2.3);
  sun.position.set(-5, 6, 7);
  scene.add(sun, new THREE.HemisphereLight('#fff', '#999', 1));
  scene.add(new THREE.Mesh(cut(new THREE.PlaneGeometry(tile * 4, tile * 4), '#ffffff', stuff, { ink: '#ffffff' }), cloth()));
  const cam = new THREE.OrthographicCamera(-tile / 2, tile / 2, tile / 2, -tile / 2, 0.1, 10);
  cam.position.z = 5;
  r.render(scene, cam);
  out.imageSmoothingQuality = 'high';
  out.drawImage(gl, i * N, 0, px, px);
  // grey, and the brightest places are white
  const d = out.getImageData(i * N, 0, px, px);
  let sum = 0;
  const g = new Float32Array(px * px);
  for (let k = 0; k < g.length; k++) sum += g[k] = d.data[k * 4]! * 0.3 + d.data[k * 4 + 1]! * 0.59 + d.data[k * 4 + 2]! * 0.11;
  const mean = sum / g.length;
  for (let k = 0; k < g.length; k++) {
    const v = Math.max(0, Math.min(255, middle + (g[k]! - mean) * (stuff === 'felt' ? 1.25 : 1)));
    d.data.set([v, v, v, 255], k * 4);
  }
  out.putImageData(d, i * N, 0);
});
document.body.dataset.list = JSON.stringify(LIST.map(([s, , px], i) => [s, i * N, px]));
document.title = 'ready';
