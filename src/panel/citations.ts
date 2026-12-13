import { sourceById } from '../data/index.ts';
import { mergePages, parseSourceRef } from '../data/sourceRef.ts';
import type { Certainty } from '../data/types.ts';
import { h } from '../dom.ts';
import { CERTAINTY_LABEL } from '../labels.ts';

export const badge = (certainty: Certainty) =>
  h('span', { class: `badge badge--${certainty}` }, CERTAINTY_LABEL[certainty]);

export type Cite = (refs: string[]) => HTMLElement | null;

/** Očísluje zdroje v pořadí, v jakém se v panelu objeví, a sesbírá jejich strany. */
export function createCitations() {
  const pages = new Map<string, string[]>();
  const cite: Cite = (refs) => {
    const numbers: number[] = [];
    for (const ref of refs) {
      const { id, pages: page } = parseSourceRef(ref);
      const list = pages.get(id) ?? [];
      if (page && !list.includes(page)) list.push(page);
      pages.set(id, list);
      const n = [...pages.keys()].indexOf(id) + 1;
      if (!numbers.includes(n)) numbers.push(n);
    }
    if (numbers.length === 0) return null;
    return h('sup', { class: 'cite', 'aria-label': `zdroj ${numbers.join(', ')}` }, `[${numbers.join(', ')}]`);
  };
  const list = () =>
    h(
      'ol',
      { class: 'sources', 'aria-label': 'Zdroje' },
      ...[...pages].map(([id, pageList]) => {
        const source = sourceById.get(id)!;
        const sorted = mergePages(pageList);
        const tail = [source.publisher, source.year, sorted.length > 0 && `s. ${sorted.join(', ')}`]
          .filter(Boolean)
          .join(', ');
        const title = source.url
          ? h('a', { href: source.url, target: '_blank', rel: 'noopener' }, source.title)
          : h('cite', {}, source.title);
        return h('li', {}, source.author ? `${source.author}: ` : null, title, `. ${tail}.`);
      }),
    );
  return { cite, list };
}
