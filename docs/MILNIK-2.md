# Milník 2: události, filtry a sdílitelná adresa

**Hotovo v prosinci 2026.** Text níže je příprava, platná data jsou v `data/`. Příprava z prosince 2026. Zadání: kapitoly 3.1 (filtry), 3.3 a 8 v `ZADANI.md`.

**Hotovo, když:** odkaz `?rok=1318&misto=loket` otevře mapu ve stejném stavu, události zvoleného roku
jsou vidět na mapě i v seznamu a jde filtrovat podle držitele a druhu místa.

Legenda je hotová z Milníku 1. Plány měst, trasy postav a Morava sem nepatří.

## Návrh řešení

### 1. Data událostí (`data/events.json`)

- Schéma, typ `HistoricalEvent` i kontroly ve `scripts/validateData.ts` už existují, soubor je zatím prázdný.
- Událost má `place` (id místa z `places.json`), nebo `coords`. K `coords` přidat nové pole `placeName`
  („Vratislav“), aby bylo co napsat do seznamu. Validace: buď `place`, nebo `coords` s `placeName`, ne obojí.
- `date` je `RRRR`, `RRRR-MM`, nebo `RRRR-MM-DD`. Řadit jako text, zobrazovat česky („7. února 1311“, „duben 1318“).
- Do `src/data/index.ts` doplnit `events` a `eventsByYear`, formátování data jako samostatnou funkci s testem.

### 2. Události na mapě a v seznamu

- Na mapě vlastní značka odlišná od měst (například hvězda). U události s `place` se připojí k místu
  a musí respektovat jeho posunutou polohu z `spread()` v `src/map/layout.ts`.
- Událost mimo podklad (`borders.json` → `bounds`) se na mapu nekreslí. Týká se to jen Špýru (49.32, 8.44).
  V seznamu zůstane s poznámkou „mimo mapu“.
- Seznam: zadání ho chce pod posuvníkem. Na mobilu tam není místo, proto použít stávající panel
  (`src/panel/panel.ts`) jako třetí režim vedle legendy a detailu. Pod posuvníkem stačí řádek
  s počtem událostí roku, který panel otevře. Na desktopu je seznam v bočním sloupci nad legendou.
- Klepnutí na událost posune mapu na místo. V detailu místa ukázat jeho události ze všech let.
- Míra jistoty a zdroje stejně jako u držby; `createCitations` vyjmout z `placeDetail.ts` do sdíleného souboru.

### 3. Filtry

- Podle držitele a podle druhu místa, více hodnot najednou. Nejpřirozenější je udělat klikací řádky legendy.
- Místo, které filtru neodpovídá, se ztlumí, nezmizí. Filtr podle držitele platí pro zvolený rok.
- Musí být vidět, že je filtr zapnutý, i když je panel zavřený, a musí jít jedním klepnutím zrušit.
- „Jen místa z knih“ zatím nedělat: žádné místo nemá vyplněné `inBooks`. Doplní se, až uživatel dodá údaje.

### 4. Sdílitelná adresa

- `?rok=1318&misto=loket`, filtry jako `&drzitel=kral,cirkev&typ=hrad`. Výchozí hodnoty se nevypisují.
- Neplatné hodnoty tiše ignorovat (rok oříznout na rozsah, neznámé id vynechat).
- Posun roku měnit přes `history.replaceState`, aby tlačítko Zpět neprocházelo rok po roce.
- Čtení a zápis jako čisté funkce `parseState` / `formatState` v `src/state.ts` s testy. Stav dnes drží
  proměnné `year` a `selected` v `src/main.ts`.
- Tlačítko „Sdílet“ v detailu: `navigator.share`, jinak zkopírovat odkaz do schránky.

### Na co si dát pozor

- Rok u držby znamená stav na konci roku, událost má vlastní datum uvnitř roku. V UI to nesmí působit rozporně.
- Dotykové plochy značek se překrývají, výběr řeší `nearest()` v `src/map/map.ts`. Značky událostí tam zapojit.
- Testovat na 375 px i na desktopu, ovládání klávesnicí a `aria` popisky.

## Události: doklady

Texty prací jsou v `podklady/` (viz `CLAUDE.md`). Strany jsou ověřené při přípravě, popisy napsat vlastními slovy.

Zkratky: Žalud = `src-001`, Schmied = `src-002`, Sejtková = `src-003`, Procházková = `src-005`.
Do `sources.json` přibudou:

- Jan Šulc: *Dějiny cisterciáckého kláštera na Zbraslavi do husitské revoluce*, bakalářská práce,
  UK, Katolická teologická fakulta, 2021, <https://dspace.cuni.cz/handle/20.500.11956/152588>
- Lucie Tomanová: *Obraz Elišky Přemyslovny v kronikách, beletrii a dramatu*, bakalářská práce,
  UK, Pedagogická fakulta, 2010, <https://dspace.cuni.cz/handle/20.500.11956/37106>
- Jitka Friedlová: *Obraz Elišky Rejčky v historiografii*, bakalářská práce,
  UK, Filozofická fakulta, 2012, <https://dspace.cuni.cz/handle/20.500.11956/44082>

| Datum | Událost | Místo | Doklad |
|---|---|---|---|
| 1310-08-31 až 09-01 | svatba Jana Lucemburského a Elišky Přemyslovny | Špýr (mimo mapu) | Žalud 36, Šulc 61, Tomanová 11 |
| 1310-12-03 | Janovo vojsko vniká lstí na Staré Město, Jindřich Korutanský odchází | praha-stare-mesto | Žalud 39, Šulc 62 |
| 1311-02-07 | korunovace Jana a Elišky ve sv. Vítu | Pražský hrad (50.0909, 14.4005) | Žalud 42, Šulc 62 |
| 1315-10-26 | zatčení Jindřicha z Lipé, začíná válka s Ronovci | místo zatčení dohledat | Žalud 305, 61 |
| 1316-04-12 | smlouva o propuštění Jindřicha z Lipé | Praha | Žalud 64 |
| 1316-05-14 | narození Václava, pozdějšího Karla IV. | Praha | Tomanová 34, křest 30. 5.: Žalud 65 |
| 1317-06-20 | královna Eliška odchází s dětmi na Loket | loket | Žalud 68 |
| 1318-03 (po 20. 3.) | Vilém Zajíc přepadá krále na cestě do Chebu | zatec | Žalud 71, 305 |
| 1318-04 | domažlický smír krále s pány | domazlice | Žalud 72 |
| 1318-11 | Eliška Rejčka se vzdává věnných měst, král potvrzuje výsady Hradci | nymburk | Žalud 76–77, Sejtková 28 |
| 1319-02 | král obsazuje Loket a odděluje děti od královny | loket | Žalud 78 |
| 1319-07 | povstání Pražanů s královnou, příměří 27. 7. | praha-stare-mesto | Žalud 80–81, Tomanová 14 |
| 1319-08-31 | král získává Žitavsko výměnou s Jindřichem z Lipé | zitava | Žalud 82, Friedlová 20 |
| 1319-09 | tažení do Lužice, zisk Budyšínska | Budyšín (51.181, 14.424) | Žalud 82 |
| 1321-02 | turnaj na Staroměstském náměstí, král je zraněn | praha-stare-mesto | Žalud 86, 246, Tomanová 14 |
| 1322-09-28 | bitva u Mühldorfu, zajat Jindřich Habsburský | Mühldorf (48.246, 12.522) | Žalud 92; přesný den ještě doložit |
| 1322-10 | Cheb slibuje věrnost králi | cheb | Schmied 44 |
| 1323-04-04 | malý Václav odjíždí z Křivoklátu do Francie | krivoklat | Žalud 93 |
| 1323-08-19 | Petr z Rožmberka dostává Zvíkov do doživotní zástavy | zvikov | Procházková 13–14 |
| 1327-04-04 | král přijíždí do Vratislavi, jedná s Jindřichem VI. | Vratislav (51.11, 17.033) | Žalud 107 |
| 1329-05-19 | Zhořelec připojen k České koruně | Zhořelec (51.156, 14.991) | Žalud 115 |
| 1329-08-26 | smrt Jindřicha z Lipé | Brno (49.191, 16.612), místo úmrtí ověřit | Friedlová 21 |
| 1330-09-28 | smrt Elišky Přemyslovny na Vyšehradě | Vyšehrad (50.0645, 14.4178) | Šulc 47, Tomanová 16 |

Rozpory, které je potřeba v textu přiznat:

- **Korunovace:** Zbraslavská kronika má 4. února, historici to opravují na 7. února (Tomanová 33).
- **Turnaj 1321:** Žalud ho klade 15 dní po králově návratu 9. února, Tomanová uvádí 21. února.
  Bezpečné je jen „únor 1321“.
- **Domažlický smír:** nedochovala se listina, jen vyprávění kronik (Žalud 72).

## Data k prověření

- **Kadaň (vyřešeno):** zásnubní smlouva z 22. května 1322 slibovala Kadaň do zástavy za věno královy dcery Jitky
  (Žalud 91, Jilemnická 43). Smlouva z 24. ledna 1323 ale předchozí úmluvy zrušila (Jilemnická 44). Zda zástava
  vůbec začala platit, zdroje neříkají. Držitelem proto zůstává král a zástava je v poznámce.
- **Žitava (opraveno):** listina z 31. srpna 1319 o potvrzení zemských práv se týká Budyšínska, ne Žitavska
  (Žalud 82). Směnu Žitavska dokládají listiny z 31. srpna a 3. září (Friedlová 20).
- **Dvůr Králové (zbývá):** roku 1329 ho měl spolu s Trutnovem dostat Jindřich Javorský náhradou za Zhořelecko
  (Ulman 37). Mapa ho od roku 1319 vede jako královský s jistotou `nejiste`. Dohledat, zda a do kdy ho kníže držel.

## Upřesnění při ověřování

- Místo zatčení Jindřicha z Lipé zdroje neuvádějí, hvězda je u Týřova, kde byl vězněn (Friedlová 18).
- Domažlický smír má datum 23. dubna 1318 (Friedlová 20), tedy Velikonoce, o kterých píše Žalud 72.
- Den bitvy u Mühldorfu dokládá Jilemnická 23 a 32.
- Jindřich z Lipé zemřel v Brně (Internetová encyklopedie dějin Brna).
- Odjezd Václava: 4. dubna 1323 vyjel, nebo už dorazil do Francie, historici se neshodují (Jilemnická 39).
- Místo narození Karla IV. použité práce neuvádějí, Praha je odvozená.
