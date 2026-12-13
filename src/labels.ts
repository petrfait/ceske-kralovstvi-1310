import { YEAR_FROM, YEAR_TO } from './config.ts';
import type { Certainty, Place, PlaceType } from './data/types.ts';

export const UNKNOWN_COLOR = '#9a958c';
export const UNKNOWN_HOLDER = 'Neznámý držitel';

export const TYPE_LABEL: Record<PlaceType, string> = {
  'kralovske-mesto': 'Královské město',
  'poddanske-mesto': 'Poddanské město',
  cirkevni: 'Klášter',
  hrad: 'Hrad',
};

export const PLACE_TYPES = Object.keys(TYPE_LABEL) as PlaceType[];

/** „1 místo“, „3 místa“, „12 míst“ */
export const placeCount = (n: number) => `${n} ${n === 1 ? 'místo' : n > 1 && n < 5 ? 'místa' : 'míst'}`;

export const CERTAINTY_LABEL: Record<Certainty, string> = {
  jiste: 'jisté',
  pravdepodobne: 'pravděpodobné',
  nejiste: 'nejisté',
};

/** Název do mapy bez dnešního jména v závorce: „Žitava (Zittau)“ → „Žitava“. */
export const mapLabel = (place: Place) => place.name.replace(/ \(.*\)$/, '');

/** Cheb se stal „královským“ městem českého krále až zástavou, do té doby byl říšský. */
export function typeLabel(place: Place, holder: string | undefined): string {
  return place.type === 'kralovske-mesto' && holder === 'rise' ? 'Říšské město' : TYPE_LABEL[place.type];
}

export function periodLabel(from: number, to: number | null): string {
  const toEnd = to === null || to >= YEAR_TO;
  if (from === YEAR_FROM && toEnd) return 'celé období';
  if (toEnd) return `od ${from}`;
  return from === to ? String(from) : `${from}–${to}`;
}
