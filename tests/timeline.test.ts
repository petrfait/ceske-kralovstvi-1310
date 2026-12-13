import { describe, expect, it } from 'vitest';
import { changeSummary } from '../src/timeline/timeline.ts';

// Intl vkládá za „a“ nezlomitelnou mezeru, což je správně; pro porovnání ji sjednotíme.
const summary = (names: string[]) => changeSummary(names).replaceAll('\u00a0', ' ');

describe('souhrn změn', () => {
  it('vypíše krátký seznam celý a dlouhý zkrátí se správným tvarem', () => {
    expect(summary([])).toBe('Beze změny držitele');
    expect(summary(['Cheb'])).toBe('Nový držitel: Cheb');
    expect(summary(['A', 'B', 'C', 'D'])).toBe('Nový držitel: A, B, C a D');
    expect(summary(['A', 'B', 'C', 'D', 'E'])).toBe('Nový držitel: A, B, C a 2 další');
    expect(summary(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])).toBe('Nový držitel: A, B, C a 5 dalších');
  });
});
