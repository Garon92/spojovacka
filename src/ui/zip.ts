/** Between two pages: a denim zip closes over the picture, something changes behind it and it opens again. */
import { h } from '../kit/dom';
import { prefersReducedMotion } from '../kit/settings';
import { icon } from './icons';
import denim from './latka-denim.webp';
import sliderPng from './jezdec.webp';

const BLUE = '#456a9c';
const STEP = 4;
const PITCH = 15;

const load = (src: string): HTMLImageElement => {
  const i = new Image();
  i.src = src;
  return i;
};

export class Zip {
  readonly el = h('div', { class: 'zip', 'aria-hidden': 'true' });
  /** told when it starts to move */
  onMove: (closing: boolean, seconds: number) => void = () => {};
  private readonly canvas = h('canvas') as HTMLCanvasElement;
  private readonly say = h('p', { class: 'label zip__say' });
  /** shows up only when the change behind it takes long; keeps moving while the page has its hands full */
  private readonly wait = h('div', { class: 'zip__wait' }, icon('k0'), icon('k1'), icon('k2'));
  private readonly cloth = load(denim);
  private readonly slider = load(sliderPng);
  private half: HTMLCanvasElement | null = null;
  private tooth: HTMLCanvasElement | null = null;
  private run = 0;
  /** 0 = open, 1 = closed */
  private at = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;

  constructor() {
    this.el.append(this.canvas, this.say, this.wait);
  }
  ready(): Promise<unknown> {
    return Promise.all([this.cloth.decode(), this.slider.decode()]).catch(() => undefined);
  }

  async cover(text = '', ms = 560): Promise<void> {
    this.say.textContent = text;
    this.say.classList.toggle('is-on', !!text);
    this.el.classList.add('is-on');
    this.onMove(true, ms / 1000);
    await this.play(1, ms);
    this.wait.classList.toggle('is-on', !text);
    // let the browser show it before anybody starts building a scene
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }
  async open(ms = 640): Promise<void> {
    this.wait.classList.remove('is-on');
    this.say.classList.remove('is-on');
    this.onMove(false, ms / 1000);
    if (await this.play(0, ms)) this.el.classList.remove('is-on');
  }
  /** Closed at once, for the very first picture. */
  shut(): void {
    this.el.classList.add('is-on');
    this.at = 1;
    this.draw(1);
  }

  private play(to: number, ms: number): Promise<boolean> {
    const job = ++this.run;
    const from = this.at;
    const calm = prefersReducedMotion();
    if (from === to) ms = 0;
    else if (calm) ms = 160;
    return new Promise((done) => {
      let t0 = 0;
      const step = (now: number): void => {
        if (job !== this.run) return done(false);
        t0 ||= now;
        const k = ms ? Math.min(1, (now - t0) / ms) : 1;
        const e = k * k * (3 - 2 * k);
        this.at = from + (to - from) * e;
        this.canvas.style.opacity = calm ? String(this.at) : '';
        this.draw(calm ? 1 : this.at);
        if (k < 1) requestAnimationFrame(step);
        else done(true);
      };
      step(performance.now());
    });
  }

  /** The left half with its seams; the right one is the same turned over. */
  private prepare(): void {
    const [w, ht] = [innerWidth, innerHeight];
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (this.half && this.w === w && this.h === ht && this.dpr === dpr) return;
    Object.assign(this, { w, h: ht, dpr });
    this.canvas.width = w * dpr;
    this.canvas.height = ht * dpr;
    const c = document.createElement('canvas');
    // a little more cloth than half of the picture, the edge wanders
    const wide = Math.ceil(w / 2);
    c.width = wide * dpr;
    c.height = ht * dpr;
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    g.fillStyle = BLUE;
    g.fillRect(0, 0, wide, ht);
    if (this.cloth.naturalWidth) {
      g.globalCompositeOperation = 'multiply';
      const p = g.createPattern(this.cloth, 'repeat')!;
      p.setTransform(new DOMMatrix().scale(0.5));
      g.fillStyle = p;
      g.fillRect(0, 0, wide, ht);
      g.globalCompositeOperation = 'source-over';
    }
    const shade = g.createLinearGradient(0, 0, wide, 0);
    shade.addColorStop(0, 'rgb(10 20 50 / 0.34)');
    shade.addColorStop(0.55, 'rgb(255 255 255 / 0.09)');
    shade.addColorStop(1, 'rgb(10 20 50 / 0.26)');
    g.fillStyle = shade;
    g.fillRect(0, 0, wide, ht);
    // fold along the zip and two lines of thread
    g.fillStyle = 'rgb(10 20 50 / 0.24)';
    g.fillRect(wide - 58, 0, 5, ht);
    g.fillStyle = 'rgb(255 255 255 / 0.16)';
    g.fillRect(wide - 53, 0, 2, ht);
    g.lineCap = 'round';
    g.setLineDash([11, 8]);
    for (const [x, k] of [[wide - 46, 0], [wide - 34, 5]] as const)
      for (const [dy, color, lw] of [[1.6, 'rgb(20 20 50 / 0.5)', 3.4], [0, '#f0a94a', 3], [-0.7, 'rgb(255 236 190 / 0.6)', 1]] as const) {
        g.strokeStyle = color;
        g.lineWidth = lw;
        g.lineDashOffset = k;
        g.beginPath();
        g.moveTo(x, dy);
        g.lineTo(x, ht);
        g.stroke();
      }
    // the tape
    g.setLineDash([]);
    g.fillStyle = '#27436e';
    g.fillRect(wide - 15, 0, 15, ht);
    g.fillStyle = 'rgb(255 255 255 / 0.1)';
    for (let y = 0; y < ht; y += 4) g.fillRect(wide - 15, y, 15, 1.4);
    this.half = c;

    const t = document.createElement('canvas');
    t.width = 26 * dpr;
    t.height = 12 * dpr;
    const q = t.getContext('2d')!;
    q.scale(dpr, dpr);
    const brass = q.createLinearGradient(0, 0, 0, 12);
    brass.addColorStop(0, '#fff0b8');
    brass.addColorStop(0.35, '#f0bf52');
    brass.addColorStop(1, '#a9721f');
    q.fillStyle = 'rgb(20 15 40 / 0.4)';
    q.beginPath();
    q.roundRect(1, 2.4, 24, 9, 4);
    q.fill();
    q.fillStyle = brass;
    q.beginPath();
    q.roundRect(1, 1, 24, 8.4, 4);
    q.fill();
    this.tooth = t;
  }

  private draw(k: number): void {
    this.prepare();
    const g = this.canvas.getContext('2d')!;
    const { w, h: ht, dpr } = this;
    const mid = w / 2;
    const half = this.half!;
    const reach = ht * 0.62;
    // the slider goes up to close: from under the picture, where even the lowest edge is far apart, over its top
    const s = ht + reach + 20 - k * (ht + reach + 120);
    const far = mid + 30;
    const gap = (y: number): number => { const u = Math.min(1, Math.max(0, (s - 34 - y) / reach)); return far * (u < 1 ? u * u * (1.35 - 0.35 * u) + u * 0.02 : 1.02); };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let y = 0; y < ht; y += STEP) {
      const d = gap(y + STEP / 2);
      if (d >= mid) continue;
      const [sy, sh] = [y * dpr, Math.min(STEP, ht - y) * dpr];
      g.drawImage(half, 0, sy, half.width, sh, -d * dpr, sy, half.width, sh);
    }
    g.save();
    g.translate(w * dpr, 0);
    g.scale(-1, 1);
    for (let y = 0; y < ht; y += STEP) {
      const d = gap(y + STEP / 2);
      if (d >= mid) continue;
      const [sy, sh] = [y * dpr, Math.min(STEP, ht - y) * dpr];
      g.drawImage(half, 0, sy, half.width, sh, -d * dpr, sy, half.width, sh);
    }
    g.restore();
    g.scale(dpr, dpr);
    // teeth: they fit between each other where it is closed
    const tooth = this.tooth!;
    for (const side of [-1, 1]) {
      let y = side < 0 ? PITCH / 4 : -PITCH / 4;
      while (y < ht + PITCH) {
        const d = gap(y);
        const slope = (gap(y + 4) - gap(y - 4)) / 8;
        if (d < mid) {
          g.save();
          g.translate(mid + side * d, y);
          g.rotate(side * -Math.atan(slope) * 0.9);
          g.scale(-side, 1);
          g.drawImage(tooth, -12, -6, 26, 12);
          g.restore();
        }
        y += PITCH / 2 / Math.max(0.5, Math.hypot(1, slope) ** 0.5) + (PITCH / 2) * (1 / Math.hypot(1, slope));
      }
    }
    if (s > -80 && s < ht + 120 && this.slider.naturalWidth) {
      const size = 132;
      g.save();
      g.translate(mid, s);
      g.rotate(Math.PI);
      g.shadowColor = 'rgb(10 10 40 / 0.5)';
      g.shadowBlur = 10 * dpr;
      g.shadowOffsetY = 5 * dpr;
      g.drawImage(this.slider, -size / 2, -size * 0.68, size, size);
      g.restore();
    }
  }
}
