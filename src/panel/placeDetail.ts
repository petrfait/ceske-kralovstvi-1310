import { YEAR_FROM, YEAR_TO } from '../config.ts';
import { holderById, sourceById } from '../data/index.ts';
import { periodAt, rowsInRange } from '../data/ownership.ts';
import { mergePages, parseSourceRef } from '../data/sourceRef.ts';
import type { Certainty, Place } from '../data/types.ts';
import { h, svg } from '../dom.ts';
import { CERTAINTY_LABEL, periodLabel, typeLabel, UNKNOWN_COLOR, UNKNOWN_HOLDER } from '../labels.ts';
import { placeIcon } from '../map/icons.ts';

const badge = (certainty: Certainty) =>
  h('span', { class: `badge badge--${certainty}` }, CERTAINTY_LABEL[certainty]);

const swatch = (color: string) => h('span', { class: 'swatch', style: `background:${color}`, 'aria-hidden': 'true' });

/** Očísluje zdroje v pořadí, v jakém se v detailu objeví, a sesbírá jejich strany. */
function createCitations(placeId: string) {
  const pages = new Map<string, string[]>();
  const cite = (refs: string[]) => {
    const numbers: number[] = [];
    for (const ref of refs) {
      const { id, pages: page } = parseSourceRef(ref);
      const list = pages.get(id) ?? [];
      if (page && !list.includes(page)) list.push(page);
      pages.set(id, list);
      const n = [...pages.keys()].indexOf(id) + 1;
      if (!numbers.includes(n)) numbers.push(n);
    }
    if (numbers.length === 0) return null;
    return h('sup', { class: 'cite', 'aria-label': `zdroj ${numbers.join(', ')}` }, `[${numbers.join(', ')}]`);
  };
  const list = () =>
    h(
      'ol',
      { class: 'sources', 'aria-labelledby': `sources-${placeId}` },
      ...[...pages].map(([id, pageList]) => {
        const source = sourceById.get(id)!;
        const sorted = mergePages(pageList);
        const tail = [source.publisher, source.year, sorted.length > 0 && `s. ${sorted.join(', ')}`]
          .filter(Boolean)
          .join(', ');
        const title = source.url
          ? h('a', { href: source.url, target: '_blank', rel: 'noopener' }, source.title)
          : h('cite', {}, source.title);
        return h('li', {}, source.author ? `${source.author}: ` : null, title, `. ${tail}.`);
      }),
    );
  return { cite, list };
}

export function placeDetail(place: Place, year: number): HTMLElement[] {
  const current = periodAt(place, year);
  const holder = current && holderById.get(current.holder);
  const { cite, list } = createCitations(place.id);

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
    h('h3', {}, 'Držitelé'),
    h('table', { class: 'periods' }, h('caption', { class: 'visually-hidden' }, 'Období držby'), h('tbody', {}, ...rows)),
    h('h3', {}, 'O místě'),
    h('p', {}, place.description, cite(place.sources ?? [])),
    ...(place.highlights.length > 0
      ? [h('h3', {}, 'Zajímavosti'), h('ul', { class: 'highlights' }, ...place.highlights.map((t) => h('li', {}, t)))]
      : []),
    ...(place.inBooks ? [h('h3', {}, 'V knihách'), h('p', {}, place.inBooks)] : []),
    h('h3', { id: `sources-${place.id}` }, 'Zdroje'),
    list(),
  ];
}
