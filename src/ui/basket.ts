/** Grandma's basket: who runs in the wheel, patches on a denim jacket and a few numbers. */
import { BADGES, type Sum } from '../game/badges';
import { PETS, type PetId } from '../game/pets';
import { ALL, mended, sum } from '../game/progress';
import { metresText } from '../game/rush';
import type { Save } from '../core/storage';
import { h } from '../kit/dom';
import { plural } from '../kit/cz';
import { icon } from './icons';
import { badgePatch, head, num } from './parts';

export interface BasketHooks {
  back: () => void;
  pet: (id: PetId) => void;
}

export class BasketPage {
  private readonly pets = h('div', { class: 'cages' });
  private readonly jacket = h('div', { class: 'jacket' });
  private readonly numbers = h('ul', { class: 'numbers' });
  private readonly about = h('p', { class: 'jacket__say', role: 'status' });
  private readonly count = h('small');
  readonly el: HTMLElement;

  constructor(private readonly o: BasketHooks) {
    this.el = h(
      'section',
      { class: 'page page--dots', 'aria-label': 'Košík' },
      head('Babiččin košík', o.back),
      h('div', { class: 'page__in page__in--basket' }, h('h3', { class: 'part label' }, 'Kdo poběží v kole?'), this.pets, h('h3', { class: 'part label' }, 'Nášivky na bundu ', this.count), this.jacket, h('h3', { class: 'part label' }, 'Co všechno se už ušilo'), this.numbers),
    );
  }

  show(save: Save, s: Sum): void {
    const { data } = save;
    const stars = sum(save.stars);
    this.pets.replaceChildren(
      ...PETS.map((p) => {
        const open = p.stars <= stars;
        const on = data.pet === p.id;
        return h(
          'button',
          { type: 'button', class: `cage ${on ? 'is-on' : ''} ${open ? '' : 'is-locked'}`, disabled: !open, 'aria-pressed': String(on), 'data-sound': `pet-${p.id}`, 'data-focus': on, onclick: () => (this.o.pet(p.id), this.show(save, s)) },
          icon(`p-${p.id}`),
          h('b', null, p.name),
          open ? h('small', null, p.skill) : h('small', { class: 'cage__stars' }, icon('hvezda'), `ještě ${p.stars - stars}`),
        );
      }),
    );
    const got = BADGES.filter((b) => data.badges[b.id]).length;
    this.count.textContent = `${got} z ${BADGES.length}`;
    this.about.textContent = 'Klepni na nášivku a dozvíš se, za co je.';
    this.jacket.replaceChildren(
      h('div', { class: 'jacket__all' }, ...BADGES.map((b) => {
        const day = data.badges[b.id];
        const k = Math.max(0, Math.min(1, b.at(s)));
        return h('button', { type: 'button', class: `badge ${day ? '' : 'is-empty'}`, 'aria-label': `${b.name}: ${b.text}${day ? ' Hotovo.' : ''}`, 'data-sound': 'tap', onclick: (e: Event) => {
          this.jacket.querySelectorAll('.badge.is-on').forEach((x) => x.classList.remove('is-on'));
          (e.currentTarget as HTMLElement).classList.add('is-on');
          this.about.replaceChildren(h('b', null, b.name), ` ${b.text}`, !day && k > 0 && k < 1 ? h('i', { style: `--k:${k}` }, `${Math.floor(k * 100)} %`) : '');
        } }, badgePatch(b, !!day));
      })),
      this.about,
    );
    const line = (pic: string, n: string, text: string): HTMLElement => h('li', null, icon(pic), h('b', null, n), h('span', null, text));
    const { total } = data;
    const back = mended(save.stars);
    this.numbers.replaceChildren(
      line('hvezda', `${stars}/${ALL}`, 'hvězd'),
      line('deka', String(back), `${plural(back, 'věc je', 'věci jsou', 'věcí je')} zpátky na dece`),
      line('k1', num(total.sewn), `${plural(total.sewn, 'přišitý knoflík', 'přišité knoflíky', 'přišitých knoflíků')}`),
      line('mol', num(total.moths), `${plural(total.moths, 'zahnaný mol', 'zahnaní moli', 'zahnaných molů')}`),
      line('stroj', metresText(data.rush.best), 'nejdelší šev na stroji'),
      line('civka', String(total.chain), 'nejvíc spojení jedním tahem'),
    );
  }
}
