/** Beside a hole on the blanket: what has to be done there, and what came back afterwards. */
import type { Badge } from '../game/badges';
import { BOSSES } from '../game/bosses';
import { LEVELS, WORLDS } from '../game/levels';
import { petOf, PETS, type PetDef, type PetId } from '../game/pets';
import { starsOf, sum, type Stars } from '../game/progress';
import { start } from '../game/state';
import { isBack, THINGS } from '../game/things';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { plural } from '../kit/cz';
import { goalIcon, goalName } from './hud';
import { icon } from './icons';
import { badgePatch, felt, num, round, starRow } from './parts';

export interface CardHooks {
  play: () => void;
  back: () => void;
  pet: (id: PetId) => void;
}

/** Pictures of what is wanted and how much of it. */
export function goalList(id: number): { icon: string; n: number }[] {
  const g = start(LEVELS[id]!, 1);
  return g.goals.map((x) => ({ icon: goalIcon(x, g.boss?.id), n: x.kind === 'boss' ? 0 : x.need }));
}
export const goalChips = (list: { icon: string; n: number }[]): HTMLElement =>
  h('ul', { class: 'wants', 'aria-label': 'Co je potřeba' }, ...list.map((g) => h('li', { title: goalName(g.icon) }, icon(g.icon), g.n ? h('b', { 'aria-label': `${g.n} ${goalName(g.icon)}` }, String(g.n)) : null)));

/** A row of those who may run in the wheel. */
export function petRow(stars: number, now: PetId, pick: (id: PetId) => void): HTMLElement {
  const text = h('p', { class: 'pets__skill' });
  const say = (id: PetId): void => void text.replaceChildren(h('b', null, petOf(id).name), ` ${petOf(id).skill}`);
  const list = PETS.filter((p) => p.stars <= stars).map((p) =>
    h('button', { type: 'button', class: `pets__one ${p.id === now ? 'is-on' : ''}`, 'aria-label': p.name, 'aria-pressed': String(p.id === now), 'data-sound': `pet-${p.id}`, onclick: (e: Event) => {
      list.forEach((b) => (b.classList.remove('is-on'), b.setAttribute('aria-pressed', 'false')));
      const b = e.currentTarget as HTMLElement;
      b.classList.add('is-on');
      b.setAttribute('aria-pressed', 'true');
      say(p.id);
      pick(p.id);
    } }, icon(`p-${p.id}`)),
  );
  say(now);
  const n = list.length;
  return h('div', { class: 'pets', style: `--all:${n};--half:${n > 5 ? Math.ceil(n / 2) : n}` }, h('div', { class: 'pets__row' }, ...list), text);
}

export class LevelCard {
  private readonly body = h('div', { class: 'card__in' });
  readonly panel = h('div', { class: 'panel card' });
  readonly el: HTMLElement;
  id = 0;

  constructor(private readonly o: CardHooks) {
    this.panel.append(round(ICON.close, 'Zpátky na deku', o.back, 'card__close', 'back'), this.body);
    this.el = h('section', { class: 'near', 'aria-label': 'Díra' }, this.panel);
  }

  show(id: number, stars: Stars, best: number, pet: PetId): void {
    this.id = id;
    const l = LEVELS[id]!;
    const t = THINGS[id]!;
    const got = starsOf(stars, id);
    const boss = l.boss ? BOSSES[l.boss] : null;
    this.body.replaceChildren(
      h('p', { class: 'card__where' }, `Díra ${id + 1} · ${WORLDS[l.world]!.name}`),
      h('h2', { class: 'card__name' }, got ? t.name : boss ? boss.name : `Vrať ${t.whom}!`),
      got ? h('p', { class: 'card__best' }, starRow(got), h('span', null, `nejvíc ${num(best)}`)) : boss ? h('p', { class: 'card__best' }, h('span', null, `Sedí na díře po ${WORDS[id] ?? 'něčem'}. Vyžeň ho!`)) : h('span', { hidden: true }),
      h('div', { class: 'card__goals' }, goalChips(goalList(id)), h('span', { class: 'card__stitches' }, icon('civka'), h('b', null, String(l.stitches)), h('small', null, plural(l.stitches, 'steh', 'stehy', 'stehů')))),
      petRow(sum(stars), pet, this.o.pet),
      felt('Šít!', this.o.play, { cls: 'card__go', color: 'var(--red)', sound: 'go', focus: true }),
    );
  }
}
/** "Sedí na díře po …" */
const WORDS: Record<number, string> = { 9: 'sluníčku', 19: 'jelenovi', 29: 'ledním medvědovi', 39: 'velrybě', 49: 'měsíci' };

// ---------------------------------------------------------------- afterwards

export interface Outcome {
  id: number;
  stars: number;
  /** it had been sewn before */
  again: boolean;
  score: number;
  best: number;
  record: boolean;
  helped: boolean;
  pets: PetDef[];
  badges: Badge[];
  /** the last hole of a fabric: the next one opens */
  world: number | null;
  end: boolean;
}
export type Answer = 'next' | 'again' | 'home' | 'end';

export class ResultCard {
  private readonly body = h('div', { class: 'card__in' });
  private readonly actions = h('div', { class: 'card__actions' });
  readonly panel = h('div', { class: 'panel card card--done' });
  readonly el = h('section', { class: 'near near--done', 'aria-label': 'Výsledek' }, this.panel);

  constructor(private readonly answer: (a: Answer) => void, private readonly take: (p: PetId) => void) {
    this.panel.append(this.body, this.actions);
  }

  show(o: Outcome): void {
    const last = o.id === LEVELS.length - 1;
    const news: (Node | null)[] = [
      ...o.pets.map((p) =>
        h('li', { class: 'news' }, icon(`p-${p.id}`), h('span', null, h('b', null, `${p.she ? 'Přibyla' : 'Přibyl'} ${p.name.toLowerCase()}!`), h('small', null, p.skill)), felt('Do kola', () => this.take(p.id), { cls: 'news__take', color: 'var(--teal)' })),
      ),
      ...o.badges.map((b) => h('li', { class: 'news' }, badgePatch(b), h('span', null, h('b', null, b.name), h('small', null, 'Nová nášivka na bundu')))),
    ];
    this.body.replaceChildren(
      h('h2', { class: 'card__name' }, isBack(o.id)),
      h('p', { class: 'card__line' }, THINGS[o.id]!.line),
      h('p', { class: 'card__score' }, starRow(o.stars), h('b', null, num(o.score)), o.record ? h('span', { class: 'card__record' }, 'rekord!') : o.again ? h('small', null, `nejvíc ${num(o.best)}`) : null),
      o.helped && o.stars < 3 ? h('p', { class: 'card__hint' }, 'Třetí hvězda je jen za šití bez babiččiných stehů.') : h('span', { hidden: true }),
      ...(news.length ? [h('ul', { class: 'newslist' }, ...news)] : []),
      o.world !== null ? h('p', { class: 'card__world' }, icon(`v${o.world * 10 + 9}`), h('span', null, 'Otevírá se ', h('b', null, WORLDS[o.world]!.name), '!')) : h('span', { hidden: true }),
    );
    this.actions.replaceChildren(
      felt(o.end ? 'Celá deka!' : last ? 'Na deku' : 'Další díra', () => this.answer(o.end ? 'end' : last ? 'home' : 'next'), { cls: 'card__go', color: 'var(--red)', sound: 'go', focus: true }),
      felt('Znovu', () => this.answer('again'), { cls: 'felt--ink' }),
      ...(last && !o.end ? [] : [felt('Deka', () => this.answer('home'), { cls: 'felt--ink', sound: 'back' })]),
    );
    this.body.scrollTop = 0;
    this.panel.classList.remove('is-in');
  }
  /** The thing stands there, now the panel may come. */
  come(): void {
    this.panel.classList.add('is-in');
  }
}
