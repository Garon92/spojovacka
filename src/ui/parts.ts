/** Small pieces the pages are sewn from: felt patches, coat buttons, woven labels. */
import type { Badge } from '../game/badges';
import { SHAPES, type Patch } from '../game/daily';
import { SIZE, type Pattern, type Work } from '../game/embroidery';
import { THREADS } from '../game/threads';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { icon } from './icons';

export type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | boolean | number | null | undefined | ((e: Event) => void)>;

/** Patch of felt that can be pressed. `color` is any CSS colour. */
export function felt(label: Child | Child[], run: () => void, o: { color?: string; cls?: string; sound?: string; focus?: boolean; attrs?: Attrs } = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: `felt ${o.cls ?? ''}`, ...(o.color ? { style: `--c:${o.color}` } : {}), 'data-sound': o.sound ?? 'tap', 'data-focus': o.focus ?? false, onclick: run, ...o.attrs }, ...[label].flat()) as HTMLButtonElement;
}
/** Button of a coat with a sign in the middle. */
export const round = (sign: string | Node, label: string, run: () => void, cls = '', sound = 'tap'): HTMLButtonElement =>
  h('button', { type: 'button', class: `round ${cls}`, 'aria-label': label, title: label, 'data-sound': sound, onclick: run }, typeof sign === 'string' ? h('span', { html: sign }) : sign) as HTMLButtonElement;

export const starRow = (n: number, cls = '', of = 3): HTMLElement => h('span', { class: `stars ${cls}`, role: 'img', 'aria-label': `${n} z ${of} hvězd` }, ...Array.from({ length: of }, (_, i) => icon('hvezda', i < n ? 'is-on' : 'is-off')));

/** Head of a page: back, a woven label, something on the right. */
export const head = (text: string, back: () => void, ...right: Child[]): HTMLElement =>
  h('header', { class: 'head' }, round(ICON.back, 'Zpět', back, '', 'back'), h('h2', { class: 'label head__title' }, text), h('div', { class: 'head__right' }, ...right));

export const num = (n: number): string => Math.round(n).toLocaleString('cs-CZ');

/** Runs an animation from its start again. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

// ---------------------------------------------------------------- patches

const poly = (n: number, r: number, turn = 0): string => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const wave = (n: number, r: number, k: number): string => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; const q = r + k * Math.cos(a * n); return `${i ? 'L' : 'M'}${(50 + Math.sin(a) * q).toFixed(1)} ${(50 - Math.cos(a) * q).toFixed(1)}`; }).join('') + 'Z';
/** Outline of a patch and the same a little smaller, for the seam. */
const SHAPE: Record<Patch['shape'], (r: number) => string> = {
  kruh: (r) => `<circle cx="50" cy="50" r="${r}"/>`,
  oval: (r) => `<ellipse cx="50" cy="50" rx="${r}" ry="${r * 0.82}"/>`,
  ctverec: (r) => `<rect x="${50 - r * 0.9}" y="${50 - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="${r * 0.3}"/>`,
  sestiuhelnik: (r) => `<polygon points="${poly(6, r, Math.PI / 6)}" stroke-linejoin="round"/>`,
  kvet: (r) => `<path d="${wave(8, r * 0.93, r * 0.07)}"/>`,
  hvezda: (r) => `<path d="${wave(5, r * 0.88, r * 0.12)}"/>`,
  stit: (r) => { const k = r / 46; const p = (x: number, y: number): string => `${(50 + x * k).toFixed(1)} ${(50 + y * k).toFixed(1)}`; return `<path d="M${p(0, -46)}C${p(14, -38)} ${p(28, -38)} ${p(40, -38)}C${p(43, -4)} ${p(36, 30)} ${p(0, 47)}C${p(-36, 30)} ${p(-43, -4)} ${p(-40, -38)}C${p(-28, -38)} ${p(-14, -38)} ${p(0, -46)}Z" stroke-linejoin="round"/>`; },
  srdce: (r) => { const k = r / 46; const p = (x: number, y: number): string => `${(50 + x * k).toFixed(1)} ${(50 + y * k).toFixed(1)}`; return `<path d="M${p(0, 45)}C${p(-60, 8)} ${p(-50, -44)} ${p(-22, -42)}C${p(-8, -41)} ${p(-2, -32)} ${p(0, -26)}C${p(2, -32)} ${p(8, -41)} ${p(22, -42)}C${p(50, -44)} ${p(60, 8)} ${p(0, 45)}Z" stroke-linejoin="round"/>`; },
};
/** A cloth badge: cloth, rim, seam and a picture on it. Not earned = only the place for it. */
export function badgeOf(p: { shape: Patch['shape']; color: string; rim: string }, picture: string, got = true, cls = ''): HTMLElement {
  const f = SHAPE[p.shape];
  return h(
    'span',
    { class: `patch patch--${p.shape} ${got ? '' : 'is-empty'} ${cls}`, 'aria-hidden': 'true' },
    h('i', { class: 'patch__cloth', html: got ? `<svg viewBox="0 0 100 100"><g fill="${p.color}" stroke="${p.rim}" stroke-width="6">${f(45)}</g><g fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="1.6" stroke-dasharray="4.4 3.2" stroke-linecap="round">${f(37.5)}</g></svg>` : `<svg viewBox="0 0 100 100"><g fill="rgb(255 255 255 / 0.12)" stroke="currentColor" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="5 4.5" stroke-linecap="round">${f(44)}</g></svg>` }),
    icon(picture),
  );
}
export const dayPatch = (p: Patch, got = true, cls = ''): HTMLElement => badgeOf(p, `v${p.thing}`, got, cls);
export const badgePatch = (b: Badge, got = true, cls = ''): HTMLElement => badgeOf({ shape: SHAPES[(b.id.length * 3 + b.id.charCodeAt(1)) % SHAPES.length]!, color: b.color, rim: b.color === '#f2b632' ? '#8a3f2a' : '#fff1cf' }, b.icon, got, cls);

// ---------------------------------------------------------------- cross-stitch

/** Small picture of an embroidery: finished crosses in full colour, the rest as a pale print. */
export function stitched(p: Pattern, work: Work | null, all: boolean, px = 8): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * px;
  c.className = 'cross';
  const g = c.getContext('2d')!;
  g.fillStyle = p.cloth;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgb(20 16 40 / 0.12)';
  for (let y = 0; y <= SIZE; y++) for (let x = 0; x <= SIZE; x++) g.fillRect(x * px - 0.5, y * px - 0.5, 1.4, 1.4);
  g.lineCap = 'round';
  const [xs, ys] = [[] as number[], [] as number[]];
  p.rows.forEach((row, y) => [...row].forEach((t, x) => t !== '.' && (xs.push(x), ys.push(y))));
  // the picture sits in the middle, whatever its pattern says
  const [ox, oy] = [Math.round((SIZE - (Math.min(...xs) + Math.max(...xs) + 1)) / 2), Math.round((SIZE - (Math.min(...ys) + Math.max(...ys) + 1)) / 2)];
  const done = new Set(work && !all ? work.cells.flatMap((k, i) => (work.has(i) ? [k.y * SIZE + k.x] : [])) : []);
  p.rows.forEach((row, y) =>
    [...row].forEach((t, x) => {
      if (t === '.') return;
      const [a, b] = [(x + ox) * px, (y + oy) * px];
      if (!all && !done.has(y * SIZE + x)) {
        g.globalAlpha = 0.3;
        g.fillStyle = THREADS[t]!;
        g.fillRect(a + 1, b + 1, px - 2, px - 2);
        g.globalAlpha = 1;
        return;
      }
      const w = px * 0.36;
      const m = w * 0.62;
      for (const [k, color] of [[0, 'rgb(30 10 30 / 0.35)'], [1, THREADS[t]!]] as const) {
        g.strokeStyle = color;
        g.lineWidth = k ? w : w * 1.35;
        g.beginPath();
        g.moveTo(a + m, b + m);
        g.lineTo(a + px - m, b + px - m);
        g.moveTo(a + px - m, b + m);
        g.lineTo(a + m, b + px - m);
        g.stroke();
      }
      g.strokeStyle = 'rgb(255 255 255 / 0.28)';
      g.lineWidth = w * 0.3;
      g.beginPath();
      g.moveTo(a + px - m, b + m);
      g.lineTo(a + m, b + px - m);
      g.stroke();
    }),
  );
  return c;
}
