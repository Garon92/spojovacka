/** What lies around the cloth: what is wanted, stitches that are left, points on a tape and somebody in the wheel. */
import type { Family } from '../game/board';
import { BOSSES } from '../game/bosses';
import type { PetDef } from '../game/pets';
import { tape } from '../game/progress';
import type { Goal } from '../game/state';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { icon } from './icons';
import { num, replay, round } from './parts';
import granny from './babicka.webp';

export type Kind = 'dira' | 'den' | 'kriz' | 'stroj';
export interface HudSetup {
  kind: Kind;
  goals: { icon: string; left: number; goal?: Goal }[];
  stitches: number | null;
  stars: readonly [number, number] | null;
  pet: PetDef | null;
  boss: string | null;
}
interface Hooks {
  pause: () => void;
  pet: () => void;
  coach: () => void;
}
/** picture of something wanted */
export function goalIcon(g: { kind: Goal['kind']; color?: number; family?: Family }, boss?: string | null): string {
  if (g.kind === 'color') return `k${g.color}`;
  if (g.kind === 'power') return { needle: 'jehla', pompom: 'bambule', bow: 'motylek', rainbow: 'duha' }[g.family!];
  return { plush: 'plysak', score: 'metr', hole: 'dira', yarn: 'klubko', pin: 'spendlik', moth: 'mol', zip: 'zip', boss: `b-${boss ?? 'zvejk'}` }[g.kind];
}
const NAMES: Record<string, string> = {
  k0: 'srdíčka', k1: 'kolečka', k2: 'hvězdičky', k3: 'trojúhelníky', k4: 'kosočtverce', k5: 'čtverečky', jehla: 'jehly', bambule: 'bambule', motylek: 'motýlci', plysak: 'plyšáci do kapsy', dira: 'díry', klubko: 'klubka', spendlik: 'špendlíky', mol: 'moli', zip: 'zipy',
};
export const goalName = (id: string): string => NAMES[id] ?? (id.startsWith('b-') ? BOSSES[id.slice(2) as keyof typeof BOSSES].name : id);

interface GoalRow {
  el: HTMLElement;
  text: HTMLElement;
  goal?: Goal;
  left: number;
}

export class Hud {
  readonly board = h('div', { class: 'hud__board' });
  readonly beside = h('div', { class: 'hud__beside' });
  private readonly goals = h('div', { class: 'goals', role: 'group', 'aria-label': 'Co je potřeba' });
  private readonly left = h('div', { class: 'left' });
  private readonly leftN = h('b');
  private readonly leftWord = h('small', null, 'stehů');
  private readonly tape = h('div', { class: 'tape' });
  private readonly tapeOut = h('div', { class: 'tape__out' });
  private readonly tapeN = h('b', { class: 'tape__n' }, '0');
  private readonly tapeStars = [0.12, 0.6, 1].map((k) => h('span', { class: 'tape__star', style: `--k:${k}` }, icon('hvezda')));
  private readonly gears = h('div', { class: 'gears' });
  private readonly wheel: HTMLButtonElement;
  private readonly call = h('span', { class: 'pet__call' });
  private readonly petText = h('span', { class: 'pet__name' });
  private readonly coach = h('button', { type: 'button', class: 'coach', 'data-sound': 'none' });
  private readonly words = h('div', { class: 'words', 'aria-hidden': 'true' });
  private readonly praise = h('div', { class: 'praise' });
  private readonly says = h('p', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  readonly el: HTMLElement;
  private rows: GoalRow[] = [];
  private boxes = new Map<HTMLElement, DOMRect>();
  private stars: readonly [number, number] | null = null;
  private lit = 0;
  private shown = -1;
  private bossDots: HTMLElement | null = null;
  onStar: (n: number) => void = () => {};

  constructor(hooks: Hooks) {
    this.wheel = h('button', { type: 'button', class: 'pet', 'data-sound': 'none', onclick: hooks.pet }, this.petText, this.call) as HTMLButtonElement;
    this.coach.addEventListener('click', hooks.coach);
    this.tape.append(h('div', { class: 'tape__slot' }, this.tapeOut), ...this.tapeStars, this.tapeN);
    this.left.append(icon('civka'), h('span', { class: 'left__text' }, this.leftN, this.leftWord));
    this.el = h(
      'section',
      { class: 'hud', 'aria-label': 'Hra' },
      h('div', { class: 'hud__bar' }, round(ICON.pause, 'Pauza', hooks.pause, 'hud__pause'), h('div', { class: 'label hud__goals' }, this.goals), this.left),
      h('div', { class: 'hud__tape' }, this.tape, this.gears),
      this.board,
      h('div', { class: 'hud__side' }, this.beside, this.wheel, this.coach),
      this.words,
      this.praise,
      this.says,
    );
  }

  setup(s: HudSetup): void {
    this.el.dataset.kind = s.kind;
    this.el.classList.toggle('has-pet', !!s.pet);
    this.rows = s.goals.map((g) => {
      const text = h('b');
      const el = h('span', { class: `goal ${g.goal?.kind === 'boss' ? 'goal--boss' : ''}`, title: goalName(g.icon) }, icon(g.icon), text);
      return { el, text, goal: g.goal, left: -1 };
    });
    this.goals.replaceChildren(...this.rows.map((r) => r.el));
    this.goals.style.setProperty('--n', String(this.rows.length));
    this.goals.classList.toggle('has-boss', !!s.boss);
    s.goals.forEach((g, i) => this.goal(i, g.left, false));
    this.bossDots = null;
    const boss = this.rows.find((r) => r.goal?.kind === 'boss');
    if (boss) {
      this.bossDots = h('span', { class: 'goal__wait', title: 'Za kolik tahů něco provede' }, h('i'), h('i'), h('i'));
      boss.el.append(h('span', { class: 'goal__life' }), this.bossDots);
    }
    this.stars = s.stars;
    this.lit = 0;
    this.shown = -1;
    this.tape.hidden = !s.stars;
    this.tapeStars.forEach((x) => x.classList.remove('is-on'));
    this.points(0, true);
    this.left.hidden = s.stitches === null && s.kind !== 'stroj';
    if (s.stitches !== null) this.stitches(s.stitches, false);
    this.gears.hidden = s.kind !== 'stroj';
    if (s.pet) {
      this.petText.textContent = s.pet.name;
      this.call.textContent = s.pet.call;
      this.wheel.setAttribute('aria-label', `${s.pet.name}: ${s.pet.skill}`);
    }
    this.wheel.hidden = !s.pet;
    this.ready(false);
    this.say(null);
    this.words.replaceChildren();
    this.praise.replaceChildren();
    this.measure();
  }

  // ---------------------------------------------------------------- what is wanted

  goal(i: number, left: number, bump = true): void {
    const r = this.rows[i];
    if (!r || r.left === left) return;
    r.left = left;
    const done = left <= 0;
    r.text.textContent = done ? '' : num(left);
    r.el.classList.toggle('is-done', done);
    if (bump) replay(r.el, done ? 'is-just' : 'is-hit');
    r.el.setAttribute('aria-label', done ? `${r.el.title}: hotovo` : `${r.el.title}: ${left}`);
  }
  boss(hp: number, max: number, wait: number): void {
    const life = this.goals.querySelector<HTMLElement>('.goal__life');
    life?.style.setProperty('--k', String(Math.max(0, hp / max)));
    this.bossDots?.childNodes.forEach((d, i) => (d as HTMLElement).classList.toggle('is-on', i < wait));
    this.bossDots?.classList.toggle('is-near', wait <= 1 && hp > 0);
  }
  /** Middle of that goal in the picture. */
  spot(i: number): readonly [number, number] | null {
    const r = this.rows[i];
    if (!r) return null;
    const b = this.box(r.el);
    return [b.left + Math.min(b.width * 0.4, b.height / 2), b.top + b.height / 2];
  }

  // ---------------------------------------------------------------- stitches, points

  stitches(n: number, bump = true): void {
    this.leftN.textContent = String(n);
    this.leftWord.textContent = n === 1 ? 'steh' : n >= 2 && n <= 4 ? 'stehy' : 'stehů';
    this.left.classList.toggle('is-low', n <= 4);
    if (bump) replay(this.left, 'is-hit');
  }
  /** Seconds of the sewing machine. */
  clock(s: number, bonus = 0): void {
    const n = Math.ceil(s);
    if (this.leftN.textContent !== String(n)) {
      this.leftN.textContent = String(n);
      this.left.classList.toggle('is-low', n <= 10);
      if (n <= 10) replay(this.left, 'is-hit');
    }
    this.leftWord.textContent = 'vteřin';
    if (!bonus) return;
    const b = this.box(this.left);
    this.word(b.left + b.width / 2, b.bottom + 12, `+${bonus} s`, 'word--time');
  }
  points(n: number, at = false): void {
    if (n === this.shown) return;
    this.shown = n;
    this.tapeN.textContent = num(n);
    if (!this.stars) return;
    const k = tape(n, this.stars);
    this.tape.classList.toggle('is-cut', at);
    this.tapeOut.style.setProperty('--k', String(Math.max(0.02, k)));
    const lit = [this.stars[0] * 0.2, ...this.stars].filter((x) => n >= x).length;
    for (let i = this.lit; i < lit; i++) {
      this.tapeStars[i]!.classList.add('is-on');
      this.onStar(i);
    }
    this.lit = lit;
  }
  gear(n: number, heat: number, metres: string): void {
    if (!this.gears.childElementCount) this.gears.append(h('b', { class: 'gears__m' }), h('span', { class: 'gears__row' }, ...[1, 2, 3, 4].map((i) => h('i', { style: `--i:${i}` }, `${i}×`))));
    this.gears.firstElementChild!.textContent = metres;
    this.gears.querySelectorAll<HTMLElement>('.gears__row i').forEach((el, i) => {
      el.classList.toggle('is-on', i < n);
      el.style.setProperty('--k', String(i + 1 < n ? 1 : i + 1 === n ? heat : 0));
    });
  }

  // ---------------------------------------------------------------- the pet, grandma

  ready(on: boolean): void {
    if (this.wheel.classList.contains('is-ready') === on) return;
    this.wheel.classList.toggle('is-ready', on);
    this.wheel.disabled = !on;
  }
  charge(k: number): void {
    this.wheel.style.setProperty('--k', k.toFixed(3));
  }
  /** Grandma says something; null = enough. */
  say(text: string | null, up = false): void {
    this.coach.classList.toggle('is-up', up);
    this.el.classList.toggle('is-told', !!text);
    this.coach.classList.toggle('is-on', !!text);
    this.coach.tabIndex = -1;
    if (!text) return;
    this.coach.replaceChildren(h('img', { src: granny, alt: '', width: 72, height: 72 }), h('span', { html: text }));
    replay(this.coach, 'is-new');
    this.says.textContent = this.coach.textContent;
  }

  // ---------------------------------------------------------------- words over the cloth

  word(x: number, y: number, text: string, cls = '', color = ''): void {
    if (this.words.childElementCount > 14) this.words.firstElementChild!.remove();
    const el = h('b', { class: `word ${cls}`, style: `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;${color ? `--w:${color}` : ''}` }, text);
    el.addEventListener('animationend', () => el.remove());
    this.words.append(el);
  }
  cheer(text: string, big = false): void {
    const b = this.box(this.board);
    const el = h('b', { class: big ? 'is-big' : '', style: `left:${b.left + b.width / 2}px;top:${b.top + b.height * (big ? 0.46 : 0.36)}px` }, ...[...text].map((c, i) => h('i', { style: `--i:${i}` }, c === ' ' ? '\u00a0' : c)));
    this.praise.replaceChildren(el);
    setTimeout(() => el.remove(), big ? 1900 : 1300);
  }

  // ---------------------------------------------------------------- places

  measure(): void {
    this.boxes.clear();
  }
  box(el: HTMLElement): DOMRect {
    let b = this.boxes.get(el);
    if (!b) this.boxes.set(el, (b = el.getBoundingClientRect()));
    return b;
  }
}
