/** Draws the things of the blanket as patterns for cross-stitch: ?n=24&od=0&do=49. `window.patterns()` gives the text. */
import * as THREE from 'three';
import { FAMILY, THREADS } from '../src/game/threads';
import { Figure } from '../src/scene/things';

const q = new URLSearchParams(location.search);
const N = Number(q.get('n') ?? 24);
const FINE = 10;
const canvas = document.createElement('canvas');
canvas.width = canvas.height = N * FINE;
const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setClearColor(0, 0);
r.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#ffffff', '#cfc6c0', 2.9));
const sun = new THREE.DirectionalLight('#ffffff', 1.1);
sun.position.set(-3, 5, 6);
scene.add(sun);
const camera = new THREE.OrthographicCamera(-0.6, 0.6, 1.16, -0.04, 0.1, 20);
camera.position.set(0, 0.75, 5);
camera.lookAt(0, 0.0, 0);

type Lab = [number, number, number];
const lab = (R: number, G: number, B: number): Lab => {
  const f = (v: number): number => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
  const [a, b, c] = [f(R / 255), f(G / 255), f(B / 255)];
  const g = (v: number): number => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const [x, y, z] = [g((a * 0.4124 + b * 0.3576 + c * 0.1805) / 0.95047), g(a * 0.2126 + b * 0.7152 + c * 0.0722), g((a * 0.0193 + b * 0.1192 + c * 0.9505) / 1.08883)];
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const KEYS = Object.keys(THREADS);
const PAL = KEYS.map((k) => { const c = new THREE.Color(THREADS[k]!); const [a, b, d] = [c.getHexString().slice(0, 2), c.getHexString().slice(2, 4), c.getHexString().slice(4)].map((h) => parseInt(h, 16)); return lab(a!, b!, d!); });
const nearest = (c: Lab): string => { let best = 0; let d = 1e9; PAL.forEach((p, i) => { const e = (p[0] - c[0]) ** 2 * 0.8 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (e < d) [d, best] = [e, i]; }); return KEYS[best]!; };

export function pattern(id: number): string[] {
  const f = new Figure(id);
  f.update(1.3);
  // fill the frame
  const box = new THREE.Box3().setFromObject(f.group);
  const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 1.04;
  const [cx, cy] = [(box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2];
  camera.left = -size / 2;
  camera.right = size / 2;
  camera.top = size / 2;
  camera.bottom = -size / 2;
  camera.position.set(cx, cy + 0.9, 5);
  camera.lookAt(cx, cy, 0);
  camera.updateProjectionMatrix();
  scene.add(f.group);
  r.render(scene, camera);
  f.dispose();
  const flat = document.createElement('canvas');
  flat.width = flat.height = N * FINE;
  const x = flat.getContext('2d')!;
  x.drawImage(canvas, 0, 0);
  const px = x.getImageData(0, 0, N * FINE, N * FINE).data;
  const rows: string[] = [];
  for (let j = 0; j < N; j++) {
    let row = '';
    for (let i = 0; i < N; i++) {
      // the commonest thread wins, not the mean of all
      const votes = new Map<string, number>();
      let on = 0;
      for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) {
        const k = ((j * FINE + b) * N * FINE + i * FINE + a) * 4;
        if (px[k + 3]! < 128) continue;
        on++;
        const key = nearest(lab(px[k]!, px[k + 1]!, px[k + 2]!));
        votes.set(key, (votes.get(key) ?? 0) + 1);
      }
      row += on > (FINE * FINE) * 0.45 ? [...votes].sort((p, s) => s[1] - p[1])[0]![0] : '.';
    }
    rows.push(row);
  }
  return tidy(rows);
}
/** Specks that belong to nothing are left out. */
function tidy(rows: string[]): string[] {
  const g = rows.map((r2) => [...r2]);
  const seen = new Set<number>();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (g[j]![i] === '.' || seen.has(j * N + i)) continue;
    const list: number[] = [j * N + i];
    seen.add(j * N + i);
    for (let k = 0; k < list.length; k++) {
      const [x, y] = [list[k]! % N, Math.floor(list[k]! / N)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
        const [a, b] = [x + dx, y + dy];
        if (a < 0 || b < 0 || a >= N || b >= N || g[b]![a] === '.' || seen.has(b * N + a)) continue;
        seen.add(b * N + a);
        list.push(b * N + a);
      }
    }
    if (list.length < 5) for (const k of list) g[Math.floor(k / N)]![k % N] = '.';
  }
  return g.map((r2) => r2.join(''));
}

const [from, to] = [Number(q.get('od') ?? 0), Number(q.get('do') ?? 49)];
const all = Array.from({ length: to - from + 1 }, (_, i) => pattern(from + i));
const cell = Number(q.get('px') ?? 6);
document.body.style.cssText = 'margin:0;background:#f6efdf;display:flex;flex-wrap:wrap;gap:8px;padding:8px;font:12px system-ui';
all.forEach((rows, i) => {
  const c = document.createElement('canvas');
  c.width = c.height = N * cell;
  const x = c.getContext('2d')!;
  rows.forEach((row, j) => [...row].forEach((k, a) => { if (k === '.') return; x.fillStyle = THREADS[k]!; x.fillRect(a * cell, j * cell, cell - 0.5, cell - 0.5); }));
  const box = document.createElement('div');
  const fam = new Map<number, number>();
  for (const k of rows.join('')) if (k !== '.') fam.set(FAMILY[k]!, (fam.get(FAMILY[k]!) ?? 0) + 1);
  box.append(c, document.createElement('br'), `${from + i} · ${rows.join('').replace(/\./g, '').length} · ${[...fam].map(([a, b]) => `${'rbygvo'[a]}${b}`).join(' ')}`);
  document.body.append(box);
});
Object.assign(window, { shot: () => canvas.toDataURL(), patterns: () => all });
