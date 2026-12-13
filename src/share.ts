/** Otevře systémové sdílení, jinak zkopíruje odkaz. Vrací text, který se má uživateli ukázat. */
export async function share(url: string, title: string): Promise<string> {
  // Na počítači je rychlejší rovnou kopírovat, systémové okno dává smysl hlavně na telefonu.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, url });
      return '';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return '';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'Odkaz zkopírován';
  } catch {
    // Schránka je zakázaná, stejný odkaz je ale v adresním řádku.
    return 'Zkopírujte adresu stránky';
  }
}
