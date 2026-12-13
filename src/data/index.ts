import bordersJson from '../../data/geo/borders.json';
import labelsJson from '../../data/geo/labels.json';
import riversJson from '../../data/geo/rivers.json';
import eventsJson from '../../data/events.json';
import holdersJson from '../../data/holders.json';
import placesJson from '../../data/places.json';
import sourcesJson from '../../data/sources.json';
import { eventYear, inBounds, sortEvents } from './events.ts';
import type { Borders, HistoricalEvent, Holder, Place, River, Source } from './types.ts';

// Tvar dat hlídá `npm run validate` proti JSON schématům, proto tu stačí přetypování.
export const holders = holdersJson as Holder[];
export const places = placesJson as unknown as Place[];
export const events = sortEvents(eventsJson as unknown as HistoricalEvent[]);
export const sources = sourcesJson as Source[];
export const rivers = riversJson as unknown as River[];
export const borders = bordersJson as unknown as Borders;
export const landLabels = labelsJson as unknown as { name: string; coords: [number, number] }[];

export const holderById = new Map(holders.map((h) => [h.id, h]));
export const placeById = new Map(places.map((p) => [p.id, p]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));

export const eventsInYear = (year: number) => events.filter((e) => eventYear(e) === year);
export const eventsAtPlace = (id: string) => events.filter((e) => e.place === id);
/** Událost mimo podklad (Špýr) se na mapě neukáže, zůstává jen v seznamu. */
export const isOnMap = (event: HistoricalEvent) =>
  event.place !== undefined || (event.coords !== undefined && inBounds(event.coords, borders.bounds));
export const eventPlaceName = (event: HistoricalEvent) =>
  (event.place && placeById.get(event.place)?.name) || event.placeName || '';
