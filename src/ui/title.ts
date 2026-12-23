/** The cover: the name hangs in the picture (scene/title.ts), here are only the buttons. */
import type { Patch } from '../game/daily';
import { h } from '../kit/dom';
import { ICON, type GameUi } from '../kit/game/ui';
import { icon } from './icons';
import { dayPatch, felt, round } from './parts';

export interface TitleHooks {
  play: () => void;
  works: () => void;
  machine: () => void;
  day: () => void;
  basket: () => void;
  settings: () => void;
}
export interface Cover {
  /** small text under "Hrát" */
  where: string;
  pictures: string;
  metres: string;
  day: Patch;
  dayDone: boolean;
  news: boolean;
}

export class TitlePage {
  readonly name = h('div', { class: 'title__name' });
  readonly beside = h('div', { class: 'title__beside' });
  private readonly where = h('small');
  private readonly works = h('small');
  private readonly metres = h('small');
  private readonly day = h('small');
  private readonly patch = h('span', { class: 'mode__pic' });
  private readonly basket: HTMLButtonElement;
  readonly el: HTMLElement;

  constructor(ui: GameUi, o: TitleHooks) {
    const mode = (picture: Node, text: string, sub: Node, run: () => void, color: string): HTMLElement => felt([picture, h('span', { class: 'mode__text' }, text, sub)], run, { cls: `mode mode--${color}`, color: `var(--${color})`, sound: 'open' });
    this.basket = round(icon('kosik'), 'Košík: zvířátka a nášivky', o.basket, 'round--pic', 'open');
    this.el = h(
      'section',
      { class: 'title', 'aria-label': 'Spojovačka' },
      h('h1', { class: 'sr' }, 'Spojovačka'),
      h('div', { class: 'title__tools' }, ui.homeLink(), h('span', { class: 'grow' }), this.basket, round(ICON.gear, 'Nastavení', o.settings, '', 'open')),
      this.name,
      this.beside,
      h(
        'nav',
        { class: 'title__menu' },
        felt([h('span', null, 'Hrát'), this.where], o.play, { cls: 'go', color: 'var(--red)', sound: 'go', focus: true }),
        h(
          'div',
          { class: 'modes' },
          mode(icon('krizek', 'mode__pic'), 'Vyšívání', this.works, o.works, 'teal'),
          mode(icon('stroj', 'mode__pic'), 'Šicí stroj', this.metres, o.machine, 'denim'),
          mode(this.patch, 'Nášivka dne', this.day, o.day, 'gold'),
        ),
      ),
    );
  }

  show(c: Cover): void {
    this.where.textContent = c.where;
    this.works.textContent = c.pictures;
    this.metres.textContent = c.metres;
    this.day.textContent = c.dayDone ? 'přišitá' : 'čeká na tebe';
    this.patch.replaceChildren(dayPatch(c.day, c.dayDone));
    this.basket.classList.toggle('has-news', c.news);
  }
}
