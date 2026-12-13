import { describe, expect, it } from 'vitest';
import { placeBeside, placeLabels, spread } from '../src/map/layout.ts';

describe('rozmístění značek', () => {
  it('rozestrčí blízké i totožné body a vzdálené nechá být', () => {
    const [a, b, c] = spread([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 200, y: 0 }], () => 25);
    expect(Math.hypot(a!.x - b!.x, a!.y - b!.y)).toBeGreaterThanOrEqual(24);
    expect(c).toEqual({ x: 200, y: 0 });
  });

  it('další značku postaví vedle a s ostatními nehne', () => {
    const taken = [{ x: 0, y: 0 }, { x: 0, y: -25 }];
    const at = placeBeside({ x: 2, y: 0 }, taken, 25);
    for (const t of taken) expect(Math.hypot(at.x - t.x, at.y - t.y)).toBeGreaterThanOrEqual(24);
    expect(taken).toEqual([{ x: 0, y: 0 }, { x: 0, y: -25 }]);
    expect(placeBeside({ x: 100, y: 0 }, taken, 25)).toEqual({ x: 100, y: 0 });
  });

  it('popisku vybere volnou stranu a přednost má první v pořadí', () => {
    const sides = placeLabels(
      [{ x: 0, y: 0 }, { x: 30, y: 0 }],
      [{ index: 0, width: 60 }, { index: 1, width: 60 }],
      12,
      15,
    );
    expect(sides.get(0)).toBe('left');
    expect(sides.get(1)).toBe('right');
  });

  it('popisek nepřesáhne zadané meze', () => {
    const limit = { x0: -20, x1: 30, y0: -100, y1: 100 };
    const label = { index: 0, width: 36 };
    expect(placeLabels([{ x: 0, y: 0 }], [label], 12, 15, limit).get(0)).toBe('bottom');
    expect(placeLabels([{ x: 0, y: 0 }], [{ ...label, width: 90 }], 12, 15, limit).size).toBe(0);
  });
});
