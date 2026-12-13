import { holderAt } from './ownership.ts';
import type { Place, PlaceType } from './types.ts';

/** Hodnota filtru pro místa, u kterých držitele v daném roce neznáme. */
export const UNKNOWN_HOLDER_ID = 'neznamy';

/** Prázdný seznam nic neomezuje. Uvnitř skupiny stačí jedna shoda, mezi skupinami musí platit obě. */
export interface Filter {
  holders: readonly string[];
  types: readonly PlaceType[];
}

export const isFiltered = (filter: Filter) => filter.holders.length + filter.types.length > 0;

export function matchesFilter(place: Pick<Place, 'periods' | 'type'>, year: number, filter: Filter): boolean {
  const holder = holderAt(place, year) ?? UNKNOWN_HOLDER_ID;
  return (
    (filter.holders.length === 0 || filter.holders.includes(holder)) &&
    (filter.types.length === 0 || filter.types.includes(place.type))
  );
}

export const toggle = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
