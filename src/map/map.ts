import L from 'leaflet';
import { ALL_LABELS_ZOOM, FULL_NAMES_ZOOM, MAX_ZOOM, YEAR_FROM } from '../config.ts';
import { eventYear, formatDate } from '../data/events.ts';
import { type Filter, matchesFilter } from '../data/filter.ts';
import { borders, events, eventsInYear, holderById, isOnMap, landLabels, places, rivers } from '../data/index.ts';
import { holderAt, periodAt } from '../data/ownership.ts';
import type { HistoricalEvent, Place } from '../data/types.ts';
import { mapLabel, typeLabel, UNKNOWN_COLOR, UNKNOWN_HOLDER } from '../labels.ts';
import { eventIcon, placeIcon } from './icons.ts';
import { placeBeside, placeLabels, spread, type XY } from './layout.ts';

/** Velikost značky v pixelech: v přehledu celé země menší, aby se vešly popisky. */
const markerSize = (zoom: number) => (zoom < 7.75 ? 20 : 25);
const LABEL_HEIGHT = 15;
const LABEL_FONT = '600 13px Georgia, serif';

/** Co je na mapě zvýrazněné: místo, nebo událost, která k žádnému místu nepatří. */
export type Target = { place: Place } | { event: HistoricalEvent };

export interface KingdomMap {
  update(year: number, filter: Filter): void;
  select(target: Target | undefined): void;
  /** Posune mapu tak, aby cíl nezakryl panel vysoký `covered` pixelů. */
  reveal(target: Target, covered: number): void;
  release(): void;
  focus(target: Target): void;
}

const TIP_OPTIONS: L.TooltipOptions = { direction: 'top', offset: [0, -14], className: 'place-tip' };

function tip(title: string, lines: string[]): HTMLElement {
  const root = document.createElement('span');
  const strong = document.createElement('strong');
  strong.textContent = title;
  root.append(strong, ...lines.flatMap((line) => [document.createElement('br'), line]));
  return root;
}

const textWidth = (() => {
  const ctx = document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = LABEL_FONT;
  return (text: string) => (ctx ? ctx.measureText(text).width : text.length * 7) + 6;
})();

export function createMap(container: HTMLElement, onSelect: (target: Target) => void): KingdomMap {
  const bounds = L.latLngBounds(borders.bounds);
  // Celkový pohled určují značky; cípy hranic smějí na úzkém displeji kousek přesahovat.
  const overview = L.latLngBounds(places.map((p) => p.coords));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const map = L.map(container, {
    zoomSnap: 0.25,
    zoomDelta: 0.75,
    maxZoom: MAX_ZOOM,
    maxBounds: bounds,
    maxBoundsViscosity: 1,
    zoomControl: false,
    zoomAnimation: !calm,
    fadeAnimation: !calm,
  });
  L.control.zoom({ position: 'topleft', zoomInTitle: 'Přiblížit', zoomOutTitle: 'Oddálit' }).addTo(map);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  map.attributionControl.addAttribution(
    'Reliéf: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>, ' +
      'řeky: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  );

  const pane = (name: string, z: number) => {
    map.createPane(name).style.zIndex = String(z);
    map.getPane(name)!.style.pointerEvents = 'none';
    return name;
  };
  pane('relief', 300);
  pane('rivers', 310);
  pane('mask', 320);
  pane('lands', 330);
  pane('leaders', 450);

  const fit = () => {
    map.setMinZoom(0);
    const zoom = map.getBoundsZoom(overview, false, L.point(36, 60));
    // Jinak by setMinZoom spustil animaci, která by po sdíleném odkazu vrátila mapu zpátky.
    if (map.getZoom() < zoom) map.setView(map.getCenter(), zoom, { animate: false });
    map.setMinZoom(zoom);
    return zoom;
  };
  map.setView(overview.getCenter(), 7);
  map.setView(overview.getCenter(), fit(), { animate: false });

  L.imageOverlay(`${import.meta.env.BASE_URL}basemap/relief.webp`, bounds, { alt: '', pane: 'relief' }).addTo(map);

  for (const river of rivers) {
    L.polyline(river.lines, {
      pane: 'rivers',
      interactive: false,
      color: '#5c7f8a',
      opacity: 0.8,
      weight: [2.4, 1.6, 0.9][river.rank - 1],
      smoothFactor: 1.2,
    }).addTo(map);
  }

  for (const { name, coords } of landLabels) {
    L.marker(coords, {
      interactive: false,
      keyboard: false,
      pane: 'lands',
      icon: L.divIcon({ className: 'land-label', html: `<span>${name}</span>`, iconSize: [0, 0] }),
    }).addTo(map);
  }

  // Území mimo království se zesvětlí. Od roku 1322 k němu patří i Chebsko.
  const outer: L.LatLngTuple[] = [[40, 0], [40, 30], [60, 30], [60, 0]];
  const mask = L.polygon([], {
    pane: 'mask',
    interactive: false,
    color: '#6b3f1d',
    weight: 2,
    dashArray: '7 5',
    fillColor: '#f3e9cf',
    fillOpacity: 0.55,
  }).addTo(map);

  // --- Značky ---------------------------------------------------------------
  const hoverable = matchMedia('(hover: hover)').matches;
  const leaders = L.layerGroup().addTo(map);
  const markers = places.map((place) => {
    const marker = L.marker(place.coords, {
      keyboard: true,
      icon: L.divIcon({
        className: 'place',
        html:
          `<span class="place__icon"></span><span class="place__event">${eventIcon()}</span>` +
          '<span class="place__label" aria-hidden="true"></span>',
        iconSize: [44, 44],
      }),
    }).addTo(map);
    const el = marker.getElement()!;
    el.dataset.place = place.id;
    listen(marker, el, { place });
    return { place, marker, el, label: el.querySelector('.place__label')!, dimmed: false };
  });
  // Události mimo sídla mají vlastní značku, ukáže se jen ve svém roce.
  const eventMarkers = events
    .filter((event) => event.coords && isOnMap(event))
    .map((event) => {
      const marker = L.marker(event.coords!, {
        keyboard: true,
        zIndexOffset: 500,
        icon: L.divIcon({
          className: 'place place--event',
          html: `<span class="place__icon">${eventIcon()}</span><span class="place__label" aria-hidden="true"></span>`,
          iconSize: [44, 44],
        }),
      });
      const label = event.placeName!;
      marker.on('add', () => {
        const el = marker.getElement()!;
        el.setAttribute('aria-label', `Událost, ${label}: ${event.title}, ${formatDate(event.date)}`);
        el.querySelector('.place__label')!.textContent = label;
        // Leaflet prvek při odebrání zahodí, posluchače se proto přidávají pokaždé znovu.
        listenKeys(el, { event });
      });
      listenClick(marker, { event });
      if (hoverable) marker.bindTooltip(tip(label, [`★ ${event.title}`]), TIP_OPTIONS);
      return { event, marker, label };
    });

  function listenClick(marker: L.Marker, target: Target) {
    marker.on('click', (e) => onSelect(nearest(e.originalEvent) ?? target));
  }
  function listenKeys(el: HTMLElement, target: Target) {
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopPropagation();
      onSelect(target);
    });
  }
  function listen(marker: L.Marker, el: HTMLElement, target: Target) {
    listenClick(marker, target);
    listenKeys(el, target);
    if (hoverable) marker.bindTooltip('', TIP_OPTIONS);
  }

  const shownEvents = () => eventMarkers.filter((m) => map.hasLayer(m.marker));

  /** Dotykové plochy (44 px) se překrývají, proto rozhoduje značka nejblíž prstu. */
  function nearest(event: MouseEvent): Target | undefined {
    const at = map.mouseEventToContainerPoint(event);
    const distance = (marker: L.Marker) => map.latLngToContainerPoint(marker.getLatLng()).distanceTo(at);
    const candidates: { target: Target; distance: number }[] = [
      // Ztlumené místo se dá otevřít, ale přednost mají ta, která filtru odpovídají.
      ...markers.map((m) => ({ target: { place: m.place }, distance: distance(m.marker) + (m.dimmed ? 14 : 0) })),
      ...shownEvents().map((m) => ({ target: { event: m.event }, distance: distance(m.marker) })),
    ];
    return candidates.reduce((a, b) => (b.distance < a.distance ? b : a)).target;
  }

  let selected: string | undefined;
  let selectedEvent: string | undefined;
  let year = YEAR_FROM;
  let fittedZoom = map.getZoom();

  const markerOf = (target: Target) =>
    'place' in target
      ? markers.find((m) => m.place === target.place)?.marker
      : shownEvents().find((m) => m.event === target.event)?.marker;

  function arrange() {
    const zoom = map.getZoom();
    const exact: XY[] = markers.map(({ place }) => map.project(place.coords, zoom));
    const size = markerSize(zoom);
    container.style.setProperty('--marker', `${size}px`);
    // Kolem místa s povinným popiskem (Praha) se nechá místo i na text.
    const isPinned = (i: number) => markers[i]!.place.labelPriority === 1;
    const shown = spread(exact, (i, j) => (isPinned(i) || isPinned(j) ? size + LABEL_HEIGHT + 3 : size));
    leaders.clearLayers();
    /** Posune značku a čárkou ukáže, kam doopravdy patří. */
    const move = (marker: L.Marker, coords: [number, number], to: XY) => {
      const at = map.unproject(L.point(to.x, to.y), zoom);
      marker.setLatLng(at);
      const from = map.project(coords, zoom);
      if (Math.hypot(to.x - from.x, to.y - from.y) <= 4) return;
      const style = { pane: 'leaders', interactive: false, color: '#2a1a0a' };
      L.polyline([coords, at], { ...style, weight: 1.2 }).addTo(leaders);
      L.circleMarker(coords, { ...style, radius: 2, fillOpacity: 1 }).addTo(leaders);
    };
    markers.forEach(({ place, marker }, i) => move(marker, place.coords, shown[i]!));

    const stars = shownEvents();
    const all = [...shown];
    for (const { event, marker } of stars) {
      const at = placeBeside(map.project(event.coords!, zoom), all, size);
      all.push(at);
      move(marker, event.coords!, at);
    }

    const rank = (p: Place) => (p.id === selected ? 0 : (p.labelPriority ?? 3));
    const wanted = markers
      .map(({ place, label }, index) => {
        const name = mapLabel(place);
        // Při malém přiblížení stačí „Praha“, obě pražská města se rozliší až zblízka.
        label.textContent = zoom >= FULL_NAMES_ZOOM || place.id === selected ? name : name.split(' – ')[0]!;
        return {
          place,
          index,
          width: textWidth(label.textContent),
          force: place.id === selected,
          side: isPinned(index) ? ('bottom' as const) : undefined,
        };
      })
      .filter(({ index }) => !markers[index]!.dimmed || markers[index]!.place.id === selected)
      .filter(({ place }) => rank(place) < 3 || zoom >= ALL_LABELS_ZOOM)
      .sort((a, b) => rank(a.place) - rank(b.place));
    // Místa událostí jdou hned za povinnými popisky: bez jména by hvězda nic neříkala.
    const pinned = wanted.filter(({ place }) => rank(place) < 2);
    const labels = [
      ...pinned,
      ...stars.map(({ event, label }, i) => ({
        index: shown.length + i,
        width: textWidth(label),
        force: event.id === selectedEvent,
        side: undefined,
      })),
      ...wanted.slice(pinned.length),
    ];
    // V celkovém pohledu se popisky drží uvnitř okna, aby je neuřízl okraj.
    let limit;
    if (Math.abs(zoom - fittedZoom) < 0.01) {
      const center = map.project(overview.getCenter(), zoom);
      const half = map.getSize().x / 2 - 2;
      limit = { x0: center.x - half, x1: center.x + half, y0: -Infinity, y1: Infinity };
    }
    const sides = placeLabels(all, labels, size / 2, LABEL_HEIGHT, limit);
    markers.forEach(({ el }, i) => {
      el.dataset.label = sides.get(i) ?? 'none';
    });
    stars.forEach(({ event, marker }, i) => {
      const el = marker.getElement()!;
      el.dataset.label = sides.get(shown.length + i) ?? 'none';
      el.classList.toggle('place--selected', event.id === selectedEvent);
    });
  }

  map.on('zoomend', arrange);
  map.on('resize', () => {
    const atMinimum = Math.abs(map.getZoom() - fittedZoom) < 0.01;
    fittedZoom = fit();
    if (atMinimum) map.setView(overview.getCenter(), fittedZoom, { animate: false });
    arrange();
  });
  arrange();

  return {
    update(value, filter) {
      year = value;
      for (const { event, marker } of eventMarkers) {
        if (eventYear(event) === year) marker.addTo(map);
        else marker.remove();
      }
      const current = eventsInYear(year);
      const region = borders.regions.find((r) => (r.from ?? -Infinity) <= year && year <= (r.to ?? Infinity));
      mask.setLatLngs(region ? [outer, region.ring] : []);
      for (const entry of markers) {
        const { place, marker, el } = entry;
        entry.dimmed = !matchesFilter(place, year, filter);
        el.classList.toggle('place--dimmed', entry.dimmed);
        const here = current.filter((e) => e.place === place.id);
        el.classList.toggle('place--has-event', here.length > 0);
        const period = periodAt(place, year);
        const holder = period && holderById.get(period.holder);
        const holderName = holder?.name ?? UNKNOWN_HOLDER;
        const icon = el.querySelector('.place__icon')!;
        icon.innerHTML = placeIcon(
          place.type,
          holder?.color ?? UNKNOWN_COLOR,
          !period || period.certainty === 'nejiste',
        );
        el.classList.toggle('place--changed', year > YEAR_FROM && holderAt(place, year) !== holderAt(place, year - 1));
        const name = mapLabel(place);
        el.setAttribute(
          'aria-label',
          [
            `${name}, ${typeLabel(place, period?.holder).toLowerCase()}. ${holderName}`,
            ...here.map((e) => `Událost: ${e.title}`),
            ...(entry.dimmed ? ['Neodpovídá filtru'] : []),
          ].join('. '),
        );
        if (hoverable) marker.setTooltipContent(tip(name, [holderName, ...here.map((e) => `★ ${e.title}`)]));
      }
      arrange();
    },
    select(target) {
      selected = target && 'place' in target ? target.place.id : undefined;
      selectedEvent = target && 'event' in target ? target.event.id : undefined;
      for (const m of markers) {
        const active = m.place.id === selected;
        m.el.classList.toggle('place--selected', active);
        m.marker.setZIndexOffset(active ? 1000 : 0);
      }
      arrange();
    },
    reveal(target, covered) {
      const marker = markerOf(target);
      if (!marker) return;
      if (covered > 0) {
        // Pod panelem může být i okraj podkladu, proto se meze dočasně uvolní k jihu.
        const south = map.unproject(
          map.project(bounds.getSouthWest(), map.getZoom()).add([0, covered]),
          map.getZoom(),
        );
        map.setMaxBounds(L.latLngBounds(bounds.getSouthWest(), bounds.getNorthEast()).extend(south));
      }
      map.panInside(marker.getLatLng(), {
        paddingTopLeft: [60, 50],
        paddingBottomRight: [60, covered + 64],
        animate: !calm,
      });
    },
    release() {
      map.setMaxBounds(bounds);
    },
    focus(target) {
      markerOf(target)?.getElement()?.focus({ preventScroll: true });
    },
  };
}
