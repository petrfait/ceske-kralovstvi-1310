import 'leaflet/dist/leaflet.css';
import './style.css';
import { DESKTOP_QUERY, YEAR_DEFAULT, YEAR_FROM, YEAR_TO } from './config.ts';
import { places } from './data/index.ts';
import { changedIn } from './data/ownership.ts';
import type { Place } from './data/types.ts';
import { byId } from './dom.ts';
import { mapLabel } from './labels.ts';
import { createMap } from './map/map.ts';
import { fillAbout } from './panel/about.ts';
import { legend } from './panel/legend.ts';
import { createPanel } from './panel/panel.ts';
import { placeDetail } from './panel/placeDetail.ts';
import { createTimeline } from './timeline/timeline.ts';

const desktop = matchMedia(DESKTOP_QUERY);

let year = YEAR_DEFAULT;
let selected: Place | undefined;

byId('range').textContent = `${YEAR_FROM}–${YEAR_TO}`;

const panel = createPanel(byId('panel'), closePanel);
const timeline = createTimeline(byId('timeline'), setYear);
const map = createMap(byId('map'), selectPlace);

function renderPanel(keepScroll = false) {
  if (selected) panel.show(selected.name, placeDetail(selected, year), { keepScroll });
  else panel.show('Legenda', legend(year), { keepScroll });
}

function setYear(value: number) {
  year = Math.min(YEAR_TO, Math.max(YEAR_FROM, value));
  timeline.setYear(year, changedIn(places, year).map(mapLabel));
  map.setYear(year);
  if (panel.isOpen) renderPanel(true);
}

function selectPlace(place: Place) {
  selected = place;
  document.body.classList.add('has-selection');
  map.select(place);
  renderPanel();
  map.reveal(place, desktop.matches ? 0 : panel.height);
  byId('panel').focus({ preventScroll: true });
}

function closePanel() {
  const previous = selected;
  selected = undefined;
  document.body.classList.remove('has-selection');
  map.select(undefined);
  map.release();
  // Na desktopu je panel vidět pořád, bez výběru ukazuje legendu.
  if (desktop.matches) renderPanel();
  else panel.hide();
  if (previous) map.focusPlace(previous.id);
}

byId('legend-open').addEventListener('click', () => {
  if (panel.isOpen) return closePanel();
  renderPanel();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !about.open && (selected || !desktop.matches)) closePanel();
});
desktop.addEventListener('change', () => {
  if (selected || desktop.matches) renderPanel();
  else panel.hide();
});

const about = byId<HTMLDialogElement>('about');
fillAbout(about);
byId('about-open').addEventListener('click', () => about.showModal());

setYear(year);
if (desktop.matches) renderPanel();
