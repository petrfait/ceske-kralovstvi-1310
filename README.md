# České království 1310–1330

Interaktivní mapa Českého království v době nástupu Jana Lucemburského.

- Posuvníkem roku můžete sledovat, komu patřila města a hrady.
- Na časové ose jsou události: sněmy, obléhání, smlouvy.
- U vybraných měst je podrobný plán, kterým se dá procházet.

Inspirací je knižní série *Rytíři z Vřesova* od Františka Niedla. Projekt není s autorem ani nakladatelem nijak spojen.

Zadání projektu: [docs/ZADANI.md](docs/ZADANI.md)

Web: <https://petrfait.github.io/ceske-kralovstvi-1310/>

## Stav

Hotový je Milník 1: mapa Čech se 41 místy, posuvník roku, legenda a panel s detailem.
Následuje Milník 2: události, filtry a sdílitelná adresa ([plán](docs/MILNIK-2.md)).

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
| `data/events.json` | události (naplní Milník 2) |
| `data/geo/` | řeky, přibližné hranice a názvy okolních zemí |

Rok na mapě znamená stav na konci roku. Každý údaj o držbě má zdroj a míru jistoty.

## Podklad mapy

Reliéf, řeky a hranice vyrábí skript `scripts/basemap/build_basemap.py` z otevřených dat:

- výšky: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) (SRTM, GMTED2010, ETOPO1, EU-DEM),
- řeky: © přispěvatelé [OpenStreetMap](https://www.openstreetmap.org/copyright); soubor `data/geo/rivers.json` je pod licencí ODbL,
- dnešní hranice: [Natural Earth](https://www.naturalearthdata.com/), volné dílo.

Historické hranice jsou doplněné ručně a jen přibližné.
