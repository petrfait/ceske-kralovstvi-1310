import { holders, places } from '../data/index.ts';
import { holderAt } from '../data/ownership.ts';
import type { PlaceType } from '../data/types.ts';
import { h, svg } from '../dom.ts';
import { TYPE_LABEL, UNKNOWN_COLOR, UNKNOWN_HOLDER } from '../labels.ts';
import { placeIcon } from '../map/icons.ts';

const iconItem = (type: PlaceType, color: string, uncertain: boolean, text: string) => {
  const icon = h('span', { class: 'legend__icon', 'aria-hidden': 'true' });
  icon.append(svg(placeIcon(type, color, uncertain)));
  return h('li', {}, icon, text);
};

export function legend(year: number): HTMLElement[] {
  const counts = new Map<string | undefined, number>();
  for (const place of places) {
    const id = holderAt(place, year);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const row = (name: string, color: string, count: number) =>
    h(
      'li',
      { class: count === 0 ? 'empty' : undefined },
      h('span', { class: 'swatch', style: `background:${color}`, 'aria-hidden': 'true' }),
      h('span', {}, name),
      h('span', { class: 'legend__count', 'aria-label': `počet míst: ${count}` }, String(count)),
    );

  return [
    h('h3', {}, `Držitelé v roce ${year}`),
    h(
      'ul',
      { class: 'legend' },
      ...holders.map((holder) => row(holder.name, holder.color, counts.get(holder.id) ?? 0)),
      row(UNKNOWN_HOLDER, UNKNOWN_COLOR, counts.get(undefined) ?? 0),
    ),
    h('h3', {}, 'Druh místa'),
    h(
      'ul',
      { class: 'legend legend--types' },
      ...(Object.keys(TYPE_LABEL) as PlaceType[]).map((type) => iconItem(type, '#e6d3a8', false, TYPE_LABEL[type])),
      iconItem('kralovske-mesto', '#e6d3a8', true, 'Čárkovaný obrys: nejistý údaj'),
    ),
    h('p', { class: 'note' }, 'Světlý prstenec má místo, které v daném roce změnilo držitele. Rok ukazuje stav na svém konci.'),
  ];
}
