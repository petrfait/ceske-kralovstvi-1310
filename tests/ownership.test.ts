import { describe, expect, it } from 'vitest';
import { changedIn, holderAt, periodAt, rowsInRange } from '../src/data/ownership.ts';
import type { Period } from '../src/data/types.ts';

const period = (from: number, to: number | null, holder: string): Period => ({
  from,
  to,
  holder,
  certainty: 'jiste',
  sources: ['src-001'],
});
const place = { periods: [period(1307, 1317, 'eliska'), period(1320, null, 'kral')] };

describe('držba podle roku', () => {
  it('zahrnuje první i poslední rok období', () => {
    expect(holderAt(place, 1310)).toBe('eliska');
    expect(holderAt(place, 1317)).toBe('eliska');
    expect(holderAt(place, 1320)).toBe('kral');
    expect(holderAt(place, 1400)).toBe('kral');
  });

  it('v mezeře vrací neznámého držitele', () => {
    expect(periodAt(place, 1318)).toBeUndefined();
  });

  it('najde místa, kde se držitel změnil', () => {
    expect(changedIn([place], 1318)).toEqual([place]);
    expect(changedIn([place], 1319)).toEqual([]);
    expect(changedIn([place], 1320)).toEqual([place]);
  });

  it('rozdělí rozsah na období a mezery', () => {
    expect(rowsInRange(place, 1310, 1330).map((r) => [r.from, r.to, r.period?.holder])).toEqual([
      [1310, 1317, 'eliska'],
      [1318, 1319, undefined],
      [1320, 1330, 'kral'],
    ]);
  });
});
