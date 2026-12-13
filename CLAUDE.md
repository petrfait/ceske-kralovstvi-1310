# CLAUDE.md

Interaktivní mapa Českého království 1310–1330 (inspirace: série *Rytíři z Vřesova*).
**Úplné zadání je v `docs/ZADANI.md`. Před prací ho přečti.**

## Jak pracovat

- Postupuj po milnících ze zadání (kapitola 8). Neskákej dopředu.
- Na začátku každého milníku napiš krátký plán. Na konci shrň, co je hotovo a co zbývá.
- Uživatel komunikuje česky. Odpovídej česky.
- Uživatel často pracuje z mobilu: odpovědi piš stručně, UI testuj i na úzké obrazovce (375 px).

## Kde co je

- Stav: Milníky 1 a 2 jsou hotové. Další je Milník 3 (plán Českého Krumlova, kapitola 3.4 zadání).
- `docs/MILNIK-2.md`: návrh událostí, filtrů a adresy, doklady k událostem a rozpory v datování.
- `src/main.ts` drží stav (`AppState`: rok, místo, filtry) a propojuje mapu, panel a časovou osu.
  Adresu čte a zapisuje `src/state.ts`, filtruje `src/data/filter.ts`, události řeší `src/data/events.ts`.
- `podklady/`: místní kopie textů odborných prací, na které odkazují zdroje. Složka je v `.gitignore`,
  repozitář je **veřejný**, nikdy ji necommituj. Přehled je v `podklady/00-PREHLED.md`. Stejný
  obsah je na Google Drive, nové podklady přidávej na obě místa.
- Hledání v podkladech: `python3 podklady/hledej.py podklady/zalud-2007.txt 'Domažlic'`. Vypíše okolí
  nálezu a stranu PDF. Texty mají chyby OCR, hledej i bez diakritiky a podle kořene slova.

## Konvence

- UI texty a hodnoty v datech: česky. Klíče v JSON, identifikátory a názvy souborů v kódu: anglicky.
- `id` v datech: malá písmena bez diakritiky, slova oddělená pomlčkou (`cesky-krumlov`).
- Data patří jen do `data/`. Nikdy je nezapisuj natvrdo do kódu.
- Po každé změně dat spusť `npm run validate`.

## Pravidla obsahu (nepřekročitelná)

1. Žádné citace z knih Františka Niedla ani jiných děl. Vždy vlastními slovy.
2. Do repozitáře nepatří skeny map, stránky z atlasů ani cizí obrázky bez volné licence.
   Podklady leží na Google Drive (`Můj disk/projects/ceske-kralovstvi-1310`). Do repozitáře jdou
   jen vlastní texty, vlastní SVG kresby a podklad mapy vyrobený z otevřených dat.
3. Každý údaj o držbě nebo události má zdroj (`sources`) a míru jistoty (`certainty`).
   Když zdroj chybí, označ údaj jako `nejiste` a uveď to ve shrnutí. Nevymýšlej.
4. Místa, která existují jen v knihách (Vřesov), na mapu nepatří. Smyšlené postavy označ `"fictional": true`.

## Příkazy

- `npm run dev`: vývojový server
- `npm run build`: validace dat, kontrola typů a produkční build do `dist/`
- `npm run validate`: validace dat proti schématům a vzájemných vazeb
- `npm test`: testy (Vitest)
- `npm run typecheck`: jen kontrola typů

Na Macu uživatele je Node v `~/.local/node/bin` a nemusí být v `PATH`.

## Zásady dat

- Rok vyjadřuje stav **na konci roku**. Když se držitel změní v dubnu 1318, nové období začíná `1318`.
- Odkaz na zdroj může mít stranu: `src-001:77` nebo `src-001:77–79`.
- Zdroj druhu `encyklopedie` (Wikipedie) sám nestačí na vyšší jistotu než `nejiste`. Hlídá to validace.
- Událost má `date` (`RRRR`, `RRRR-MM`, nebo `RRRR-MM-DD` podle toho, co je doložené) a buď `place`
  (id místa), nebo `coords` s `placeName`. Rozpory mezi zdroji přiznej v popisu.
- Když doklad chybí, nech mezeru v `periods`. Mapa místo ukáže šedě.
- Podklad mapy (`public/basemap/`, `data/geo/borders.json`, `data/geo/rivers.json`) vyrábí
  `scripts/basemap/build_basemap.py`. Needituj ho ručně.
