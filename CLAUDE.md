# CLAUDE.md

Interaktivní mapa Českého království 1310–1330 (inspirace: série *Rytíři z Vřesova*).
**Úplné zadání je v `docs/ZADANI.md`. Před prací ho přečti.**

## Jak pracovat

- Postupuj po milnících ze zadání (kapitola 8). Neskákej dopředu.
- Na začátku každého milníku napiš krátký plán. Na konci shrň, co je hotovo a co zbývá.
- Uživatel komunikuje česky. Odpovídej česky.
- Uživatel často pracuje z mobilu: odpovědi piš stručně, UI testuj i na úzké obrazovce (375 px).

## Konvence

- UI texty a hodnoty v datech: česky. Klíče v JSON, identifikátory a názvy souborů v kódu: anglicky.
- `id` v datech: malá písmena bez diakritiky, slova oddělená pomlčkou (`cesky-krumlov`).
- Data patří jen do `data/`. Nikdy je nezapisuj natvrdo do kódu.
- Po každé změně dat spusť `npm run validate`.

## Pravidla obsahu (nepřekročitelná)

1. Žádné citace z knih Františka Niedla ani jiných děl. Vždy vlastními slovy.
2. Do repozitáře nepatří skeny map, stránky z atlasů ani cizí obrázky bez volné licence.
   Podklady leží na Google Drive. Do repozitáře jdou jen vlastní texty a vlastní SVG kresby.
3. Každý údaj o držbě nebo události má zdroj (`sources`) a míru jistoty (`certainty`).
   Když zdroj chybí, označ údaj jako `nejiste` a uveď to ve shrnutí. Nevymýšlej.
4. Fiktivní místa a postavy z knih označ `"fictional": true`.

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
- Když doklad chybí, nech mezeru v `periods`. Mapa místo ukáže šedě.
- Podklad mapy (`public/basemap/`, `data/geo/borders.json`, `data/geo/rivers.json`) vyrábí
  `scripts/basemap/build_basemap.py`. Needituj ho ručně.
