# České království 1310–1330

Interaktivní mapa Českého království v době nástupu Jana Lucemburského.

- Posuvníkem roku můžete sledovat, komu patřila města a hrady.
- Na časové ose jsou události: sněmy, obléhání, smlouvy.
- U vybraných měst je podrobný plán, kterým se dá procházet.

Inspirací je knižní série *Rytíři z Vřesova* od Františka Niedla. Projekt není s autorem ani nakladatelem nijak spojen.

Zadání projektu: [docs/ZADANI.md](docs/ZADANI.md)

Web: <https://petrfait.github.io/ceske-kralovstvi-1310/>

## Stav

Hotové jsou Milníky 1 a 2:

- mapa Čech se 41 místy, posuvník roku, legenda a panel s detailem,
- 23 událostí na mapě (hvězdy), v seznamu roku a v detailu míst,
- filtry podle držitele a druhu místa,
- adresa, která otevře mapu ve stejném stavu, a tlačítko Sdílet.

Následuje Milník 3: plán Českého Krumlova.

## Adresa

`?rok=1318&misto=loket&drzitel=kral,cirkev&typ=hrad`

| Parametr | Hodnoty |
|---|---|
| `rok` | 1310 až 1330, výchozí je 1310 |
| `misto` | `id` z `data/places.json` |
| `drzitel` | jedno nebo více `id` z `data/holders.json`, případně `neznamy` |
| `typ` | `kralovske-mesto`, `poddanske-mesto`, `cirkevni`, `hrad` |

Neznámé hodnoty se vynechají, výchozí se nevypisují.

## Vývoj

Potřebujete Node.js 22.12 nebo novější.

```bash
npm install
npm run dev
```

Další příkazy: `npm run validate` (kontrola dat), `npm test`, `npm run build`.
Po pushi do `main` se web sám sestaví a nasadí na GitHub Pages.

## Data

| Soubor | Obsah |
|---|---|
| `data/places.json` | města, hrady a kláštery s obdobími držby |
| `data/holders.json` | držitelé a jejich barvy |
| `data/sources.json` | použitá literatura |
| `data/events.json` | události s datem, místem, zdroji a mírou jistoty |
| `data/geo/` | řeky, přibližné hranice a názvy okolních zemí |

Rok na mapě znamená stav na konci roku. Událost má vlastní datum uvnitř roku. Každý údaj o držbě i událost má zdroj a míru jistoty.

## Podklad mapy

Reliéf, řeky a hranice vyrábí skript `scripts/basemap/build_basemap.py` z otevřených dat:

- výšky: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (SRTM, GMTED2010, ETOPO1, EU-DEM),
- řeky: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright); soubor `data/geo/rivers.json` je pod licencí ODbL,
- dnešní hranice: [Natural Earth](https://www.naturalearthdata.com/), volné dílo.

Historické hranice jsou doplněné ručně a jen přibližné.
