import { eventYear, formatDate } from '../data/events.ts';
import { eventPlaceName, eventsInYear, isOnMap, placeById } from '../data/index.ts';
import type { HistoricalEvent, Place } from '../data/types.ts';
import { h } from '../dom.ts';
import { mapLabel } from '../labels.ts';
import { badge, type Cite, createCitations } from './citations.ts';

export interface EventActions {
  /** Ukáže událost na mapě. */
  show(event: HistoricalEvent): void;
  openPlace(place: Place): void;
  goToYear(year: number): void;
}

const text = (event: HistoricalEvent, cite: Cite) => [
  h('p', {}, event.description),
  h(
    'p',
    { class: 'evidence' },
    badge(event.certainty),
    cite(event.sources),
    event.fictional && ' · smyšlená událost z knih',
  ),
];

/** Události zvoleného roku. Klepnutí na nadpis posune mapu na místo. */
export function eventList(year: number, active: HistoricalEvent | undefined, actions: EventActions): HTMLElement[] {
  const events = eventsInYear(year);
  if (events.length === 0) {
    return [h('p', { class: 'note' }, `V roce ${year} mapa žádnou událost nemá.`)];
  }
  const { cite, list } = createCitations();
  const cards = events.map((event) => {
    const place = event.place ? placeById.get(event.place) : undefined;
    const onMap = isOnMap(event);
    const head = [
      h('span', { class: 'event__when' }, `${formatDate(event.date)} · ${eventPlaceName(event)}${onMap ? '' : ' (mimo mapu)'}`),
      h('span', { class: 'event__title' }, event.title),
    ];
    return h(
      'li',
      { class: event === active ? 'event event--active' : 'event', 'data-event': event.id },
      onMap
        ? h(
            'button',
            {
              type: 'button',
              class: 'event__head',
              'data-key': `event-${event.id}`,
              title: 'Ukázat na mapě',
              onclick: () => actions.show(event),
            },
            ...head,
          )
        : h('div', { class: 'event__head' }, ...head),
      ...text(event, cite),
      place &&
        h(
          'button',
          { type: 'button', class: 'button button--plain event__place', onclick: () => actions.openPlace(place) },
          `Místo: ${mapLabel(place)}`,
        ),
    );
  });
  return [
    h('ul', { class: 'events' }, ...cards),
    h('details', { class: 'fold' }, h('summary', { 'data-key': 'event-sources' }, 'Zdroje událostí'), list()),
    h('p', { class: 'note' }, 'Události se staly během roku. Barvy míst ukazují stav na jeho konci.'),
  ];
}

/** Události jednoho místa ze všech let. Rozbalené jsou ty ze zvoleného roku. */
export function placeEvents(events: HistoricalEvent[], year: number, cite: Cite, actions: EventActions): HTMLElement[] {
  if (events.length === 0) return [];
  return [
    h('h3', {}, 'Události'),
    ...events.map((event) => {
      const own = eventYear(event);
      return h(
        'details',
        { class: own === year ? 'fold fold--current' : 'fold', open: own === year },
        h(
          'summary',
          { 'data-key': `fold-${event.id}` },
          h('span', { class: 'event__when' }, formatDate(event.date)),
          ' ',
          h('span', { class: 'event__title' }, event.title),
        ),
        ...text(event, cite),
        own !== year &&
          h(
            'button',
            { type: 'button', class: 'button button--plain event__place', onclick: () => actions.goToYear(own) },
            `Přejít na rok ${own}`,
          ),
      );
    }),
  ];
}
