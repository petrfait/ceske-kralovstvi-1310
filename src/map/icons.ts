import type { PlaceType } from '../data/types.ts';

const SHAPES: Record<PlaceType, string> = {
  // Kruh s korunou
  'kralovske-mesto':
    '<circle cx="16" cy="19" r="9.5"/><path d="M8.5 10.5V3l4 3.2L16 2l3.5 4.2 4-3.2v7.5z"/>',
  // Dům se štítem
  'poddanske-mesto': '<path d="M6 28V13.5L16 5l10 8.5V28z"/>',
  // Kříž
  cirkevni: '<path d="M12.5 3h7v7H26v7h-6.5v12h-7V17H6v-7h6.5z"/>',
  // Věž s cimbuřím
  hrad: '<path d="M6 28V5h5v4.5h2.5V5h5v4.5H21V5h5v23z"/>',
};

export function placeIcon(type: PlaceType, color: string, uncertain = false): string {
  const dash = uncertain ? ' stroke-dasharray="3 2.4"' : '';
  return (
    `<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">` +
    `<g fill="${color}" stroke="#2a1a0a" stroke-width="2" stroke-linejoin="round"${dash}>${SHAPES[type]}</g></svg>`
  );
}

/** Hvězda události. Nikdy nemá barvu držitele, aby se nepletla se sídly. */
export const eventIcon = () =>
  '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
  '<path d="M16 2.5l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.4L16 23.6l-8.4 4.6 1.8-9.4-6.9-6.5 9.4-1.2z" ' +
  'fill="#8c2f1b" stroke="#fffbe9" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/></svg>';
