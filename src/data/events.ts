import type { HistoricalEvent } from './types.ts';

const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MONTHS_GENITIVE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];

export const eventYear = (event: Pick<HistoricalEvent, 'date'>) => Number(event.date.slice(0, 4));

/** Datum podle přesnosti údaje: `1311-02-07` → „7. února 1311“, `1318-04` → „duben 1318“. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  if (!month) return String(year);
  if (!day) return `${MONTHS[month - 1]} ${year}`;
  return `${day}. ${MONTHS_GENITIVE[month - 1]} ${year}`;
}

/** Odmítne třeba 31. duben. Přestupné roky počítá podle juliánského kalendáře. */
export function isRealDate(date: string): boolean {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const days = [31, year % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}

/** Datum je RRRR, RRRR-MM nebo RRRR-MM-DD, takže se dá řadit jako text. */
export const sortEvents = <T extends Pick<HistoricalEvent, 'date'>>(events: readonly T[]): T[] =>
  [...events].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

export const inBounds = (
  [lat, lon]: readonly [number, number],
  [[south, west], [north, east]]: readonly [readonly [number, number], readonly [number, number]],
) => lat >= south && lat <= north && lon >= west && lon <= east;

/** „Bez událostí“, „1 událost“, „3 události“, „5 událostí“ */
export function countEvents(count: number): string {
  if (count === 0) return 'Bez událostí';
  if (count === 1) return '1 událost';
  return `${count} ${count < 5 ? 'události' : 'událostí'}`;
}
