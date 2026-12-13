import { describe, expect, it } from 'vitest';
import { countEvents, formatDate, inBounds, isRealDate, sortEvents } from '../src/data/events.ts';
import { eventPlaceName, events, eventsInYear, isOnMap } from '../src/data/index.ts';

describe('události', () => {
  it('datum vypíše česky podle přesnosti', () => {
    expect(formatDate('1311-02-07')).toBe('7. února 1311');
    expect(formatDate('1318-04')).toBe('duben 1318');
    expect(formatDate('1322')).toBe('1322');
  });

  it('pozná neexistující den, v juliánském kalendáři je rok 1300 přestupný', () => {
    expect(isRealDate('1318-04-31')).toBe(false);
    expect(isRealDate('1319-02-29')).toBe(false);
    expect(isRealDate('1300-02-29')).toBe(true);
    expect(isRealDate('1318-04')).toBe(true);
  });

  it('řadí podle data', () => {
    const dates = ['1319-07', '1318-11', '1319-02-05'].map((date) => ({ date }));
    expect(sortEvents(dates).map((e) => e.date)).toEqual(['1318-11', '1319-02-05', '1319-07']);
  });

  it('skloňuje počet', () => {
    expect([0, 1, 2, 4, 5].map(countEvents)).toEqual(['Bez událostí', '1 událost', '2 události', '4 události', '5 událostí']);
  });

  it('mez mapy počítá včetně okraje', () => {
    const bounds = [[47, 11], [51, 18]] as const;
    expect(inBounds([47, 11], bounds)).toBe(true);
    expect(inBounds([49.3, 8.4], bounds)).toBe(false);
  });

  it('mimo mapu leží jen Špýr a každá událost má jméno místa', () => {
    expect(events.filter((e) => !isOnMap(e)).map(eventPlaceName)).toEqual(['Špýr']);
    expect(events.every((e) => eventPlaceName(e) !== '')).toBe(true);
    expect(eventsInYear(1319)).toHaveLength(4);
  });
});
