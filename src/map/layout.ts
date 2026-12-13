/** Rozmístění značek a popisků v pixelech. Čisté funkce bez závislosti na mapě. */

export interface XY {
  x: number;
  y: number;
}

/**
 * Rozestrčí značky, které jsou blíž než `gap`, aby na každou šlo klepnout.
 * Posun je souměrný, takže dvojice zůstane kolem své skutečné polohy.
 * Rozestup může být pro každou dvojici jiný.
 */
export function spread(
  points: readonly XY[],
  gapOf: (i: number, j: number) => number,
  rounds = 80,
): XY[] {
  const out = points.map((p) => ({ ...p }));
  for (let round = 0; round < rounds; round++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!;
        const b = out[j]!;
        const gap = gapOf(i, j);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.hypot(dx, dy);
        if (dist >= gap - 0.5) continue;
        if (dist < 0.01) [dx, dy, dist] = [1, 0, 1];
        const push = (gap - Math.hypot(b.x - a.x, b.y - a.y)) / 2;
        a.x -= (dx / dist) * push;
        a.y -= (dy / dist) * push;
        b.x += (dx / dist) * push;
        b.y += (dy / dist) * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}

export type Side = 'right' | 'left' | 'bottom' | 'top';
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const overlapArea = (a: Box, b: Box) =>
  overlaps(a, b)
    ? (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * (Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
    : 0;

/**
 * Vybere popisky, které se vejdou bez překryvu. Pořadí `labels` určuje přednost.
 * Popisek s `force` se ukáže vždy, i když se musí zčásti překrýt; `side` mu stranu určí napevno.
 * Popisek nikdy nepřesáhne `limit`, pokud je zadaný.
 * Vrací stranu, na kterou popisek patří; chybějící klíč = popisek se nezobrazí.
 */
export function placeLabels(
  markers: readonly XY[],
  labels: readonly { index: number; width: number; force?: boolean; side?: Side }[],
  radius: number,
  height: number,
  limit?: Box,
): Map<number, Side> {
  const taken: Box[] = markers.map((m) => ({
    x0: m.x - radius,
    y0: m.y - radius,
    x1: m.x + radius,
    y1: m.y + radius,
  }));
  const result = new Map<number, Side>();
  for (const { index, width, force, side } of labels) {
    const { x, y } = markers[index]!;
    const r = radius + 2;
    const options: [Side, Box][] = [
      ['right', { x0: x + r, y0: y - height / 2, x1: x + r + width, y1: y + height / 2 }],
      ['left', { x0: x - r - width, y0: y - height / 2, x1: x - r, y1: y + height / 2 }],
      ['bottom', { x0: x - width / 2, y0: y + r, x1: x + width / 2, y1: y + r + height }],
      ['top', { x0: x - width / 2, y0: y - r - height, x1: x + width / 2, y1: y - r }],
    ];
    const fits = (b: Box) =>
      !limit || (b.x0 >= limit.x0 && b.x1 <= limit.x1 && b.y0 >= limit.y0 && b.y1 <= limit.y1);
    const inside = options.filter(([, box]) => fits(box));
    let free =
      options.find(([s]) => s === side) ?? inside.find(([, box]) => !taken.some((t) => overlaps(t, box)));
    if (!free && force) {
      const covered = (box: Box) => taken.reduce((sum, t) => sum + overlapArea(t, box), 0);
      free = (inside.length > 0 ? inside : options).reduce((a, b) => (covered(b[1]) < covered(a[1]) ? b : a));
    }
    if (free) {
      taken.push(free[1]);
      result.set(index, free[0]);
    }
  }
  return result;
}

/**
 * Najde nejbližší volné místo pro další značku, aniž by hýbal těmi, které už stojí.
 * Zkouší nejdřív přesnou polohu, pak kruhy kolem ní, směrem nahoru napřed (dole bývají popisky).
 */
export function placeBeside(point: XY, taken: readonly XY[], gap: number): XY {
  const free = (p: XY) => taken.every((t) => Math.hypot(t.x - p.x, t.y - p.y) >= gap - 0.5);
  if (free(point)) return { ...point };
  const turns = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6];
  for (let ring = 1; ring <= 8; ring++) {
    for (const turn of turns) {
      const angle = -Math.PI / 2 + (turn * Math.PI) / 6;
      const p = {
        x: point.x + (Math.cos(angle) * ring * gap) / 2,
        y: point.y + (Math.sin(angle) * ring * gap) / 2,
      };
      if (free(p)) return p;
    }
  }
  return { ...point };
}
