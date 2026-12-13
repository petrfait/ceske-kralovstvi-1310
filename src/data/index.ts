import bordersJson from '../../data/geo/borders.json';
import labelsJson from '../../data/geo/labels.json';
import riversJson from '../../data/geo/rivers.json';
import holdersJson from '../../data/holders.json';
import placesJson from '../../data/places.json';
import sourcesJson from '../../data/sources.json';
import type { Borders, Holder, Place, River, Source } from './types.ts';

// Tvar dat hlídá `npm run validate` proti JSON schématům, proto tu stačí přetypování.
export const holders = holdersJson as Holder[];
export const places = placesJson as unknown as Place[];
export const sources = sourcesJson as Source[];
export const rivers = riversJson as unknown as River[];
export const borders = bordersJson as unknown as Borders;
export const landLabels = labelsJson as unknown as { name: string; coords: [number, number] }[];

export const holderById = new Map(holders.map((h) => [h.id, h]));
export const placeById = new Map(places.map((p) => [p.id, p]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));
