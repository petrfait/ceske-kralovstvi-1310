import type { Period, Place } from './types.ts';

/** Období držby platné v daném roce. Rok vyjadřuje stav na jeho konci. */
export function periodAt(place: Pick<Place, 'periods'>, year: number): Period | undefined {
  return place.periods.find((p) => p.from <= year && (p.to === null || year <= p.to));
}

export function holderAt(place: Pick<Place, 'periods'>, year: number): string | undefined {
  return periodAt(place, year)?.holder;
}

/** Místa, která mají v daném roce jiného držitele než o rok dřív. */
export function changedIn<T extends Pick<Place, 'periods'>>(places: T[], year: number): T[] {
  return places.filter((p) => holderAt(p, year) !== holderAt(p, year - 1));
}

/** Období a mezery („neznámý držitel“) oříznuté na sledovaný rozsah, v pořadí podle času. */
export function rowsInRange(
  place: Pick<Place, 'periods'>,
  from: number,
  to: number,
): { from: number; to: number; period?: Period }[] {
  const rows: { from: number; to: number; period?: Period }[] = [];
  let next = from;
  for (const period of [...place.periods].sort((a, b) => a.from - b.from)) {
    const start = Math.max(period.from, from);
    const end = Math.min(period.to ?? to, to);
    if (start > end) continue;
    if (start > next) rows.push({ from: next, to: start - 1 });
    rows.push({ from: start, to: end, period });
    next = end + 1;
  }
  if (next <= to) rows.push({ from: next, to });
  return rows;
}
