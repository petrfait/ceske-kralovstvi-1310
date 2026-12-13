import { type Filter, isFiltered, matchesFilter, UNKNOWN_HOLDER_ID } from '../data/filter.ts';
import { holders, places } from '../data/index.ts';
import { holderAt } from '../data/ownership.ts';
import type { PlaceType } from '../data/types.ts';
import { h, svg } from '../dom.ts';
import { PLACE_TYPES, placeCount, TYPE_LABEL, UNKNOWN_COLOR, UNKNOWN_HOLDER } from '../labels.ts';
import { eventIcon, placeIcon } from '../map/icons.ts';

export interface FilterActions {
  toggleHolder(id: string): void;
  toggleType(type: PlaceType): void;
  clear(): void;
}

const iconBox = (markup: string) => {
  const icon = h('span', { class: 'legend__icon', 'aria-hidden': 'true' });
  icon.append(svg(markup));
  return icon;
};

/** Legenda je zároveň filtr: řádky držitelů a druhů se dají zapnout, i několik najednou. */
export function legend(year: number, filter: Filter, actions: FilterActions): HTMLElement[] {
  const counts = new Map<string, number>();
  for (const place of places) {
    const id = holderAt(place, year) ?? UNKNOWN_HOLDER_ID;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const row = (key: string, active: boolean, onClick: () => void, ...content: (Node | string)[]) =>
    h(
      'li',
      {},
      h(
        'button',
        { type: 'button', class: 'legend__row', 'aria-pressed': String(active), 'data-key': key, onclick: onClick },
        ...content,
      ),
    );

  const holderRow = (id: string, name: string, color: string) => {
    const count = counts.get(id) ?? 0;
    const active = filter.holders.includes(id);
    const content = [
      h('span', { class: 'swatch', style: `background:${color}`, 'aria-hidden': 'true' }),
      h('span', {}, name),
      h('span', { class: 'legend__count', 'aria-label': `počet míst: ${count}` }, String(count)),
    ];
    // Držitel, který v tomhle roce nic nemá, se zapnout nedá, ale zapnutý musí jít vypnout.
    if (count === 0 && !active) return h('li', { class: 'legend__row empty' }, ...content);
    return row(`holder-${id}`, active, () => actions.toggleHolder(id), ...content);
  };

  const matching = places.filter((p) => matchesFilter(p, year, filter)).length;
  return [
    h(
      'div',
      { class: 'legend__status' },
      h(
        'p',
        { class: 'note', role: 'status' },
        isFiltered(filter)
          ? `Filtru odpovídá ${placeCount(matching)}, ostatní jsou ztlumená.`
          : 'Klepnutím na řádek mapu vyfiltrujete. Řádků může být víc najednou.',
      ),
      isFiltered(filter) && h('button', { type: 'button', class: 'button', onclick: () => actions.clear() }, 'Zrušit filtr'),
    ),
    h('h3', {}, `Držitelé v roce ${year}`),
    h(
      'ul',
      { class: 'legend' },
      ...holders.map((holder) => holderRow(holder.id, holder.name, holder.color)),
      holderRow(UNKNOWN_HOLDER_ID, UNKNOWN_HOLDER, UNKNOWN_COLOR),
    ),
    h('h3', {}, 'Druh místa'),
    h(
      'ul',
      { class: 'legend legend--types' },
      ...PLACE_TYPES.map((type) =>
        row(
          `type-${type}`,
          filter.types.includes(type),
          () => actions.toggleType(type),
          iconBox(placeIcon(type, '#e6d3a8')),
          TYPE_LABEL[type],
        ),
      ),
    ),
    h('h3', {}, 'Další značky'),
    h(
      'ul',
      { class: 'legend' },
      h('li', { class: 'legend__row' }, iconBox(eventIcon()), 'Událost zvoleného roku'),
      h('li', { class: 'legend__row' }, iconBox(placeIcon('kralovske-mesto', '#e6d3a8', true)), 'Čárkovaný obrys: nejistý údaj'),
    ),
    h('p', { class: 'note' }, 'Světlý prstenec má místo, které v daném roce změnilo držitele. Rok ukazuje stav na svém konci.'),
  ];
}
