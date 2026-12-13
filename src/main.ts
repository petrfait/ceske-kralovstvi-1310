import 'leaflet/dist/leaflet.css';
import './style.css';
import { DESKTOP_QUERY, YEAR_DEFAULT, YEAR_FROM, YEAR_TO } from './config.ts';
import { eventYear } from './data/events.ts';
import { isFiltered, matchesFilter, toggle, UNKNOWN_HOLDER_ID } from './data/filter.ts';
import { eventsInYear, holderById, holders, placeById, places } from './data/index.ts';
import { changedIn } from './data/ownership.ts';
import type { HistoricalEvent } from './data/types.ts';
import { byId, h } from './dom.ts';
import { mapLabel, PLACE_TYPES, placeCount, TYPE_LABEL, UNKNOWN_HOLDER } from './labels.ts';
import { createMap, type Target } from './map/map.ts';
import { fillAbout } from './panel/about.ts';
import { type EventActions, eventList } from './panel/events.ts';
import { type FilterActions, legend } from './panel/legend.ts';
import { createPanel } from './panel/panel.ts';
import { placeDetail } from './panel/placeDetail.ts';
import { share } from './share.ts';
import { type AppState, formatState, parseState } from './state.ts';
import { createTimeline } from './timeline/timeline.ts';

const desktop = matchMedia(DESKTOP_QUERY);

let state: AppState = parseState(location.search, {
  yearFrom: YEAR_FROM,
  yearTo: YEAR_TO,
  yearDefault: YEAR_DEFAULT,
  places: places.map((p) => p.id),
  holders: [...holders.map((holder) => holder.id), UNKNOWN_HOLDER_ID],
  types: PLACE_TYPES,
});
/** Co ukazuje panel na mobilu, když není vybrané místo. Na desktopu je vidět obojí najednou. */
let view: 'events' | 'legend' = 'legend';
let activeEvent: HistoricalEvent | undefined;

byId('range').textContent = `${YEAR_FROM}–${YEAR_TO}`;

const filterChip = byId('filter-clear');
const panel = createPanel(byId('panel'), closePanel, shareState);
const timeline = createTimeline(byId('timeline'), setYear, openEvents);
const map = createMap(byId('map'), selectTarget);

const eventActions: EventActions = {
  show: showEvent,
  openPlace: (place) => selectTarget({ place }),
  goToYear: setYear,
};
const filterActions: FilterActions = {
  toggleHolder: (id) => setFilter({ holders: toggle(state.holders, id) }),
  toggleType: (type) => setFilter({ types: toggle(state.types, type) }),
  clear: () => setFilter({ holders: [], types: [] }),
};

const selectedPlace = () => (state.place ? placeById.get(state.place) : undefined);
const targetOf = (event: HistoricalEvent): Target => {
  const place = event.place && placeById.get(event.place);
  return place ? { place } : { event };
};
const covered = () => (desktop.matches ? 0 : panel.height);

// --- Adresa -------------------------------------------------------------------

const stateUrl = () => `${location.origin}${location.pathname}${formatState(state, YEAR_DEFAULT)}`;

let urlTimer = 0;
/** Při tažení posuvníku by prohlížeč časté zápisy odmítl, proto se zapisuje až po chvilce klidu. */
function saveUrl() {
  clearTimeout(urlTimer);
  urlTimer = window.setTimeout(() => history.replaceState(null, '', stateUrl()), 200);
}

function shareState() {
  const place = selectedPlace();
  return share(stateUrl(), place ? `${mapLabel(place)} ${state.year}` : `České království ${state.year}`);
}

// --- Vykreslení -----------------------------------------------------------------

function renderPanel(keepScroll = false) {
  const { year } = state;
  const place = selectedPlace();
  if (place) panel.show(place.name, placeDetail(place, year, eventActions), { keepScroll });
  else if (desktop.matches) {
    const content = [
      h('h3', {}, 'Události'),
      ...eventList(year, activeEvent, eventActions),
      h('h3', { class: 'section' }, 'Legenda a filtry'),
      ...legend(year, state, filterActions),
    ];
    panel.show(`Rok ${year}`, content, { keepScroll });
  } else if (view === 'events') panel.show(`Události ${year}`, eventList(year, activeEvent, eventActions), { keepScroll });
  else panel.show('Legenda a filtry', legend(year, state, filterActions), { keepScroll });
}

function renderFilterChip() {
  const { year } = state;
  filterChip.hidden = !isFiltered(state);
  const names = [
    ...state.holders.map((id) => holderById.get(id)?.short ?? UNKNOWN_HOLDER),
    ...state.types.map((type) => TYPE_LABEL[type]),
  ].join(', ');
  const count = placeCount(places.filter((p) => matchesFilter(p, year, state)).length);
  filterChip.replaceChildren(
    h('span', { class: 'filter-chip__text' }, `${count}: ${names}`),
    h('span', { 'aria-hidden': 'true' }, '✕'),
  );
  filterChip.setAttribute('aria-label', `Zrušit filtr ${names}, odpovídá ${count}`);
}

function render() {
  const { year } = state;
  timeline.setYear(year, changedIn(places, year).map(mapLabel), eventsInYear(year).length);
  map.update(year, state);
  renderFilterChip();
  if (panel.isOpen) renderPanel(true);
  saveUrl();
}

// --- Ovládání -------------------------------------------------------------------

function setYear(value: number) {
  state = { ...state, year: Math.min(YEAR_TO, Math.max(YEAR_FROM, value)) };
  if (activeEvent && eventYear(activeEvent) !== state.year) {
    activeEvent = undefined;
    map.select(undefined);
  }
  render();
}

function setFilter(change: Partial<Pick<AppState, 'holders' | 'types'>>) {
  state = { ...state, ...change };
  render();
}

function selectPlace(id: string | undefined) {
  state = { ...state, place: id };
  document.body.classList.toggle('has-selection', id !== undefined);
  saveUrl();
}

/** Klepnutí na značku: místo otevře detail, hvězda mimo sídlo seznam událostí roku. */
function selectTarget(target: Target) {
  if ('event' in target) {
    selectPlace(undefined);
    view = 'events';
    showEvent(target.event);
    document.querySelector(`[data-event="${target.event.id}"]`)?.scrollIntoView({ block: 'nearest' });
  } else {
    activeEvent = undefined;
    selectPlace(target.place.id);
    map.select(target);
    renderPanel();
    map.reveal(target, covered());
  }
  byId('panel').focus({ preventScroll: true });
}

/** Zvýrazní událost v seznamu a posune na ni mapu. Panel zůstane u seznamu. */
function showEvent(event: HistoricalEvent) {
  activeEvent = event;
  const target = targetOf(event);
  map.select(target);
  renderPanel(panel.isOpen);
  map.reveal(target, covered());
}

function openEvents() {
  if (!desktop.matches && panel.isOpen && view === 'events' && !state.place) return closePanel();
  view = 'events';
  if (state.place) {
    selectPlace(undefined);
    map.select(undefined);
  }
  renderPanel();
}

function closePanel() {
  const place = selectedPlace();
  const previous = place ? { place } : activeEvent && targetOf(activeEvent);
  activeEvent = undefined;
  selectPlace(undefined);
  map.select(undefined);
  map.release();
  // Na desktopu je panel vidět pořád, bez výběru ukazuje události a legendu.
  if (desktop.matches) renderPanel();
  else panel.hide();
  if (previous) map.focus(previous);
}

byId('legend-open').addEventListener('click', () => {
  if (panel.isOpen && view === 'legend' && !state.place) return closePanel();
  view = 'legend';
  activeEvent = undefined;
  selectPlace(undefined);
  map.select(undefined);
  renderPanel();
});
filterChip.addEventListener('click', filterActions.clear);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !about.open && (state.place || activeEvent || !desktop.matches)) closePanel();
});
desktop.addEventListener('change', () => {
  if (state.place || desktop.matches) renderPanel();
  else panel.hide();
});

const about = byId<HTMLDialogElement>('about');
fillAbout(about);
byId('about-open').addEventListener('click', () => about.showModal());

render();
const initial = selectedPlace();
if (initial) {
  selectPlace(initial.id);
  map.select({ place: initial });
  renderPanel();
  map.reveal({ place: initial }, covered());
} else if (desktop.matches) renderPanel();
