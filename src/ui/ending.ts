/** What a picture, a patch or a seam looked like in the end: a panel over the place where it was made. */
import type { Badge } from '../game/badges';
import { h } from '../kit/dom';
import { badgePatch, felt, starRow, type Child } from './parts';

export interface Ending {
  title: string;
  picture: Child;
  /** three stars or none */
  stars: number | null;
  big: string;
  lines: string[];
  record: boolean;
  badges: Badge[];
  /** first one is the main one */
  actions: { label: string; run: () => void }[];
}

export class EndingPage {
  readonly panel = h('div', { class: 'panel ending' });
  readonly el = h('section', { class: 'over', 'aria-label': 'Výsledek' }, this.panel);

  show(e: Ending): void {
    this.panel.replaceChildren(
      h('div', { class: 'ending__pic' }, e.picture),
      h('h2', { class: 'card__name' }, e.title),
      h('div', { class: 'ending__big' }, h('b', null, e.big), e.record ? h('span', { class: 'card__record' }, 'rekord!') : null),
      ...(e.stars === null ? [] : [starRow(e.stars, 'ending__stars')]),
      ...e.lines.map((l) => h('p', { class: 'card__line' }, l)),
      ...(e.badges.length ? [h('ul', { class: 'newslist' }, ...e.badges.map((b) => h('li', { class: 'news' }, badgePatch(b), h('span', null, h('b', null, b.name), h('small', null, 'Nová nášivka na bundu')))))] : []),
      h('div', { class: 'card__actions' }, ...e.actions.map((a, i) => felt(a.label, a.run, i ? { cls: 'felt--ink', sound: 'back' } : { cls: 'card__go', color: 'var(--red)', sound: 'go', focus: true }))),
    );
  }
}
