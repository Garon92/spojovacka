/** The blanket as a map: the browser scrolls, the camera follows and invisible buttons lie over the holes. */
import { LEVELS, PER_WORLD, WORLDS } from '../game/levels';
import { isOpen, starsOf, sum, type Stars } from '../game/progress';
import { THINGS } from '../game/things';
import { h } from '../kit/dom';
import { prefersReducedMotion } from '../kit/settings';
import { LONG, placeOf, type Blanket } from '../scene/blanket';
import { icon } from './icons';
import { head } from './parts';

export interface MapHooks {
  open: (id: number) => void;
  back: () => void;
  /** another fabric is under the camera */
  world: () => void;
}
const FACES = [9, 19, 29, 39, 49];

export class MapPage {
  private readonly long = h('div', { class: 'map__long' });
  private readonly scroller: HTMLElement;
  private readonly holes: HTMLButtonElement[];
  private readonly chips: HTMLButtonElement[];
  private readonly count = h('span', { class: 'map__count' }, icon('hvezda'), h('b'));
  private readonly name: HTMLElement;
  readonly el: HTMLElement;
  /** our own scrolling is not a finger */
  private own = 0;
  world = -1;
  private tall = false;
  private last = '';
  private dragged = 0;
  blanket: Blanket | null = null;

  constructor(private readonly o: MapHooks) {
    this.holes = LEVELS.map((l) => h('button', { type: 'button', class: 'hole', 'data-sound': 'none', onclick: () => this.dragged < 7 && o.open(l.id) }) as HTMLButtonElement);
    this.scroller = h('div', { class: 'map__scroll' }, this.long, h('div', { class: 'map__stick' }, ...this.holes));
    this.chips = WORLDS.map((w, i) => h('button', { type: 'button', class: 'chip', 'aria-label': w.name, title: w.name, 'data-sound': 'slide', onclick: () => this.goTo((i + 0.45) * LONG) }, icon(`v${FACES[i]}`)) as HTMLButtonElement);
    const top = head('', o.back, this.count);
    this.name = top.querySelector('.head__title')!;
    this.el = h('section', { class: 'map', 'aria-label': 'Deka' }, this.scroller, top, h('nav', { class: 'map__chips', 'aria-label': 'Látky' }, ...this.chips));
    this.scroller.addEventListener('scroll', () => {
      if (performance.now() < this.own) return;
      this.blanket?.scroll(this.share);
    }, { passive: true });
    this.scroller.addEventListener('wheel', (e) => {
      if (this.tall || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      this.scroller.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);
    }, { passive: false });
    this.holes.forEach((b, id) => {
      b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && this.blanket && (this.blanket.hover = id));
      b.addEventListener('pointerleave', () => this.blanket?.hover === id && (this.blanket.hover = -1));
      b.addEventListener('focus', () => {
        if (!b.matches(':focus-visible') || !this.blanket) return;
        this.blanket.hover = id;
        this.goTo(placeOf(id)[0]);
      });
    });
    this.mouse();
  }

  /** A mouse has nothing to pull with, so the blanket itself can be grabbed. */
  private mouse(): void {
    const s = this.scroller;
    let from: { x: number; y: number; l: number; t: number } | null = null;
    s.addEventListener('pointerdown', (e) => {
      this.dragged = 0;
      if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, y: e.clientY, l: s.scrollLeft, t: s.scrollTop };
    });
    window.addEventListener('pointermove', (e) => {
      if (!from || e.pointerType !== 'mouse') return;
      const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
      this.dragged = Math.max(this.dragged, Math.hypot(dx, dy));
      if (this.dragged < 7) return;
      s.classList.add('is-held');
      s.scrollLeft = from.l - dx;
      s.scrollTop = from.t - dy;
    });
    window.addEventListener('pointerup', () => {
      from = null;
      s.classList.remove('is-held');
    });
  }

  private get max(): number {
    const s = this.scroller;
    return Math.max(1, this.tall ? s.scrollHeight - s.clientHeight : s.scrollWidth - s.clientWidth);
  }
  private get share(): number {
    return this.tall ? 1 - this.scroller.scrollTop / this.max : this.scroller.scrollLeft / this.max;
  }
  /** Scrolls there; `cut` at once and without telling the camera. */
  private goTo(u: number, cut = false): void {
    const b = this.blanket;
    if (!b) return;
    const k = b.share(u);
    const at = this.tall ? { top: (1 - k) * this.max } : { left: k * this.max };
    if (cut) this.own = performance.now() + 120;
    this.scroller.scrollTo({ ...at, behavior: cut || prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  show(stars: Stars, id: number): void {
    this.count.querySelector('b')!.textContent = `${sum(stars)}`;
    this.holes.forEach((b, i) => {
      const n = starsOf(stars, i);
      const open = isOpen(stars, i);
      b.classList.toggle('is-locked', !open);
      b.classList.toggle('is-next', open && !n);
      b.toggleAttribute('data-focus', i === id);
      b.setAttribute('aria-label', `Díra ${i + 1}, ${THINGS[i]!.name}: ${n ? `${n} ze 3 hvězd` : open ? 'čeká na zašití' : 'zatím zavřená'}`);
    });
    this.chips.forEach((c, i) => c.classList.toggle('is-far', !isOpen(stars, i * PER_WORLD)));
    this.last = '';
    this.at(id);
  }
  /** The camera goes there and the scroller already is. */
  at(id: number): void {
    const b = this.blanket;
    if (!b) return;
    this.size();
    const u = Math.max(b.from, Math.min(b.to, placeOf(Math.min(LEVELS.length - 1, id))[0]));
    this.goTo(u, true);
    b.look(u, 0, 0);
  }

  /** How long the blanket is in pixels depends on the picture. */
  size(): void {
    const b = this.blanket;
    if (!b) return;
    const s = this.scroller;
    this.tall = b.tall;
    s.classList.toggle('is-tall', b.tall);
    const px = (b.to - b.from) / b.unit;
    this.long.style.width = b.tall ? '100%' : `${s.clientWidth + px}px`;
    this.long.style.height = b.tall ? `${s.clientHeight + px}px` : '100%';
    this.last = '';
  }

  /** Every frame: buttons over the holes. */
  follow(): void {
    const b = this.blanket;
    if (!b) return;
    const key = `${b.eye.u.toFixed(3)} ${b.eye.near.toFixed(3)} ${b.eye.v.toFixed(3)}`;
    const world = Math.max(0, Math.min(4, Math.floor(b.eye.u / LONG)));
    if (world !== this.world) {
      this.world = world;
      this.name.textContent = WORLDS[world]!.name;
      this.chips.forEach((c, i) => c.classList.toggle('is-on', i === world));
      this.o.world();
    }
    if (key === this.last) return;
    this.last = key;
    this.holes.forEach((el, id) => {
      const s = b.screen(id);
      el.hidden = !s;
      if (!s) return;
      const r = Math.max(24, s.r);
      el.style.transform = `translate(${(s.x - r).toFixed(1)}px, ${(s.y - r).toFixed(1)}px)`;
      el.style.width = el.style.height = `${(r * 2).toFixed(1)}px`;
    });
  }
}
