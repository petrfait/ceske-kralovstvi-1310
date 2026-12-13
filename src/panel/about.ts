import { YEAR_FROM, YEAR_TO } from '../config.ts';
import { borders } from '../data/index.ts';
import { h } from '../dom.ts';

const link = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

export function fillAbout(dialog: HTMLDialogElement): void {
  dialog.append(
    h('h2', { id: 'about-title' }, 'O mapě'),
    h(
      'p',
      {},
      `Mapa ukazuje, kdo v letech ${YEAR_FROM}–${YEAR_TO} držel vybraná města, hrady a kláštery v Čechách. `,
      'Inspirovala ji knižní série Rytíři z Vřesova od Františka Niedla. S autorem ani nakladatelem není nijak spojena.',
    ),
    h('h3', {}, 'Jak číst údaje'),
    h(
      'p',
      {},
      'Každý údaj o držbě má zdroj a míru jistoty. Jisté údaje jsou přímo doložené v literatuře. Pravděpodobné z ní plynou, ale něco v nich chybí, například přesný rok. Nejisté jsou jen odhad.',
    ),
    h(
      'p',
      {},
      'Věnná města královny patřila formálně králi. Mapa je vede zvlášť, protože je královna spravovala a brala z nich příjmy.',
    ),
    h(
      'p',
      {},
      'Hvězda označuje událost zvoleného roku. Událost má vlastní datum uvnitř roku, barvy míst ukazují stav na jeho konci.',
    ),
    h('h3', {}, 'Hranice a podklad'),
    h('p', {}, borders.note, ' Reliéf i toky řek odpovídají dnešku.'),
    h(
      'ul',
      {},
      h('li', {}, 'Reliéf: ', link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain Tiles (Mapzen)'),
        '. Obsahuje data SRTM a GMTED2010 (USGS), ETOPO1 (NOAA) a EU-DEM vytvořená s využitím dat a informací programu Copernicus financovaných Evropskou unií.'),
      h('li', {}, 'Řeky: © přispěvatelé ', link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), ', licence ODbL.'),
      h('li', {}, 'Dnešní státní hranice: ', link('https://www.naturalearthdata.com/', 'Natural Earth'), ', volné dílo.'),
    ),
    h('form', { method: 'dialog' }, h('button', { class: 'button' }, 'Zavřít')),
  );
  // Klepnutí mimo okno ho zavře.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}
