import { describe, expect, it } from 'vitest';
import { matchesFilter, toggle } from '../src/data/filter.ts';
import type { Period } from '../src/data/types.ts';

const period = (from: number, to: number | null, holder: string): Period => ({ from, to, holder, certainty: 'jiste', sources: [] });
const hrad = { type: 'hrad' as const, periods: [period(1310, 1317, 'zajicove'), period(1319, null, 'kral')] };

describe('filtr míst', () => {
  it('prázdný filtr pustí všechno', () => {
    expect(matchesFilter(hrad, 1318, { holders: [], types: [] })).toBe(true);
  });

  it('držitel platí pro zvolený rok', () => {
    const filter = { holders: ['kral'], types: [] };
    expect(matchesFilter(hrad, 1315, filter)).toBe(false);
    expect(matchesFilter(hrad, 1320, filter)).toBe(true);
  });

  it('mezera v držbě odpovídá neznámému držiteli', () => {
    expect(matchesFilter(hrad, 1318, { holders: ['neznamy'], types: [] })).toBe(true);
  });

  it('ve skupině stačí jedna shoda, mezi skupinami musí platit obě', () => {
    expect(matchesFilter(hrad, 1320, { holders: ['cirkev', 'kral'], types: ['hrad'] })).toBe(true);
    expect(matchesFilter(hrad, 1320, { holders: ['kral'], types: ['cirkevni'] })).toBe(false);
  });

  it('přepnutí hodnotu přidá a podruhé odebere', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});
