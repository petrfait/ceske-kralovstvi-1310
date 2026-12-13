/** Seřadí strany a vynechá ty, které už pokrývá širší rozsah: 82, 36, 81–82 → 36, 81–82. */
export function mergePages(pages: string[]): string[] {
  const range = (p: string) => {
    const [from = 0, to = from] = p.split('–').map(Number);
    return { from, to };
  };
  return [...new Set(pages)]
    .filter((p, _, all) => {
      const a = range(p);
      return !all.some((q) => q !== p && range(q).from <= a.from && a.to <= range(q).to);
    })
    .sort((a, b) => range(a).from - range(b).from);
}

/** Rozloží odkaz na zdroj: `src-001:77–79` → id a strany. */
export function parseSourceRef(ref: string): { id: string; pages?: string } {
  const [id = ref, pages] = ref.split(':');
  return pages ? { id, pages } : { id };
}
