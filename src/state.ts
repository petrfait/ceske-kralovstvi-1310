import type { Filter } from './data/filter.ts';
import type { PlaceType } from './data/types.ts';

/** Stav, který se ukládá do adresy: `?rok=1318&misto=loket&drzitel=kral,cirkev&typ=hrad`. */
export interface AppState extends Filter {
  year: number;
  place?: string;
}

/** Povolené hodnoty. Co mezi nimi není, se z adresy tiše vynechá. */
export interface Known {
  yearFrom: number;
  yearTo: number;
  yearDefault: number;
  places: readonly string[];
  holders: readonly string[];
  types: readonly PlaceType[];
}

export function parseState(search: string, known: Known): AppState {
  const params = new URLSearchParams(search);
  const list = <T extends string>(key: string, allowed: readonly T[]): T[] => {
    const wanted = params.getAll(key).flatMap((v) => v.split(','));
    return allowed.filter((v) => wanted.includes(v));
  };
  const rawYear = params.get('rok')?.trim() ?? '';
  const year = /^-?\d+$/.test(rawYear)
    ? Math.min(known.yearTo, Math.max(known.yearFrom, Number(rawYear)))
    : known.yearDefault;
  const place = params.get('misto');
  return {
    year,
    ...(place !== null && known.places.includes(place) ? { place } : {}),
    holders: list('drzitel', known.holders),
    types: list('typ', known.types),
  };
}

/** Výchozí hodnoty se nevypisují, takže úvodní stav má adresu bez parametrů. */
export function formatState(state: AppState, yearDefault: number): string {
  const parts: string[] = [];
  if (state.year !== yearDefault) parts.push(`rok=${state.year}`);
  if (state.place) parts.push(`misto=${state.place}`);
  if (state.holders.length > 0) parts.push(`drzitel=${state.holders.join(',')}`);
  if (state.types.length > 0) parts.push(`typ=${state.types.join(',')}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}
