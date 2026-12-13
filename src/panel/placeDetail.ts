import { YEAR_FROM, YEAR_TO } from '../config.ts';
import { eventsAtPlace, holderById } from '../data/index.ts';
import { periodAt, rowsInRange } from '../data/ownership.ts';
import type { Place } from '../data/types.ts';
import { h, svg } from '../dom.ts';
import { periodLabel, typeLabel, UNKNOWN_COLOR, UNKNOWN_HOLDER } from '../labels.ts';
import { placeIcon } from '../map/icons.ts';
import { badge, createCitations } from './citations.ts';
import { type EventActions, placeEvents } from './events.ts';

const swatch = (color: string) => h('span', { class: 'swatch', style: `background:${color}`, 'aria-hidden': 'true' });

export function placeDetail(place: Place, year: number, actions: EventActions): HTMLElement[] {
  const current = periodAt(place, year);
  const holder = current && holderById.get(current.holder);
  const { cite, list } = createCitations();

  const rows = rowsInRange(place, YEAR_FROM, YEAR_TO).map((row) => {
    const { period } = row;
    const rowHolder = period && holderById.get(period.holder);
    const active = row.from <= year && year <= row.to;
    return h(
      'tr',
      { class: active ? 'current' : undefined, 'aria-current': active ? 'true' : undefined },
      h('th', { scope: 'row' }, period ? periodLabel(period.from, period.to) : periodLabel(row.from, row.to)),
      h(
        'td',
        {},
        h('div', { class: 'holder' }, swatch(rowHolder?.color ?? UNKNOWN_COLOR), rowHolder?.name ?? UNKNOWN_HOLDER),
        period
          ? h('div', { class: 'evidence' }, badge(period.certainty), cite(period.sources))
          : h('div', { class: 'note' }, 'V použitých zdrojích doklad chybí.'),
        period?.note && h('div', { class: 'note' }, period.note),
      ),
    );
  });

  const icon = h('span', { class: 'detail__icon', 'aria-hidden': 'true' });
  icon.append(svg(placeIcon(place.type, holder?.color ?? UNKNOWN_COLOR, !current || current.certainty === 'nejiste')));

  return [
    h(
      'div',
      { class: 'detail__now' },
      icon,
      h(
        'div',
        {},
        h(
          'p',
          { class: 'detail__type' },
          typeLabel(place, current?.holder),
          place.historicalName && place.historicalName !== place.name && ` · dobově ${place.historicalName}`,
          place.fictional && ' · smyšlené místo z knih',
        ),
        h('p', { class: 'detail__holder' }, `${year}: `, h('strong', {}, holder?.name ?? UNKNOWN_HOLDER)),
        holder?.note && h('p', { class: 'note' }, holder.note),
      ),
    ),
    ...placeEvents(eventsAtPlace(place.id), year, cite, actions),
    h('h3', {}, 'Držitelé'),
    h('table', { class: 'periods' }, h('caption', { class: 'visually-hidden' }, 'Období držby'), h('tbody', {}, ...rows)),
    h('h3', {}, 'O místě'),
    h('p', {}, place.description, cite(place.sources ?? [])),
    ...(place.highlights.length > 0
      ? [h('h3', {}, 'Zajímavosti'), h('ul', { class: 'highlights' }, ...place.highlights.map((t) => h('li', {}, t)))]
      : []),
    ...(place.inBooks ? [h('h3', {}, 'V knihách'), h('p', {}, place.inBooks)] : []),
    h('h3', {}, 'Zdroje'),
    list(),
  ];
}
