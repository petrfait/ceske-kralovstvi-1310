# Zadání: Interaktivní mapa Českého království 1310–1330

Verze 1 · prosinec 2026

## 1. Cíl

Interaktivní webová mapa Českého království v době nástupu Jana Lucemburského. Inspirací je série
*Rytíři z Vřesova* (František Niedl), jejíž děj začíná roku 1310.

Uživatel může:

- posuvníkem měnit rok a sledovat, jak se mění držitelé měst a hradů,
- kliknout na město a zobrazit jeho detail: držitele v daném roce, historii, zajímavosti,
- u vybraných měst otevřít podrobný plán města a procházet ho po jednotlivých místech,
- prohlížet události na časové ose (sněmy, obléhání, smlouvy) a mít je vyznačené na mapě.

Cílovým publikem jsou čtenáři historických románů a zájemci o české dějiny. Web je v češtině.

## 2. Rozsah

### Časové období

- Výchozí rozsah 1310–1330, nastavitelný v jednom konfiguračním souboru (`src/config.ts`).
- Krok posuvníku: 1 rok. U událostí se navíc uvádí přesné datum, pokud je známé.
- Rozsah 1310–1330 je potvrzený (prosinec 2026).

### Území

1. **Fáze 1: Čechy.** Včetně Kladska, Chebska (zástava od roku 1322) a Loketska.
2. **Fáze 2: Morava** (Brno, Olomouc, Znojmo, Jihlava…). Důležitá je kvůli Jindřichovi z Lipé a královně Elišce Rejčce v Brně.
3. **Fáze 3 (volitelná): vedlejší země.** Budyšínsko (od 1319), Zhořelecko (od 1329).

Hranice zemí jsou přibližné a musí to být v mapě viditelně uvedeno.

## 3. Funkce

### 3.1 Mapa království (Milník 1)

- Podklad bez moderních popisků a bez moderních sídel, například stínovaný reliéf a řeky.
  Zdarma, bez API klíče, s řádnou atribucí.
- Celkový styl „pergamen / dobová mapa“: teplé barvy, patkové písmo, decentní textura.
- Města jako značky. **Barva** určuje držitele v právě zvoleném roce, **tvar** typ sídla:
  - královské město,
  - poddanské (šlechtické) město,
  - církevní město nebo klášter,
  - hrad.
- Legenda držitelů a typů.
- Posuvník roku, který je dobře vidět a ovládat i na mobilu.
- Filtry: podle držitele, podle typu sídla, „jen místa z knih“.
- Při najetí nebo klepnutí se zobrazí název a držitel v daném roce.
- Klepnutí otevře panel detailu. Na mobilu je to spodní vysouvací panel, na desktopu boční panel.

### 3.2 Detail města

- Název (dobový a dnešní, liší-li se), typ, držitel ve zvoleném roce.
- Tabulka všech období držby s vyznačením toho aktuálního.
- Krátký popis (vlastní text, 3–6 vět) a seznam zajímavostí.
- Míra jistoty u každého údaje: `jisté` / `pravděpodobné` / `nejisté`.
- Zdroje.
- Odkaz „Otevřít plán města“, pokud plán existuje.
- Poznámka „v knihách“: vlastními slovy, ve kterém díle a v jaké souvislosti se místo objevuje. Nikdy ne citace.

### 3.3 Časová osa událostí (Milník 2)

- Události s datem, místem (vazba na město nebo souřadnice), popisem a zdrojem.
- Zobrazení na mapě: události zvoleného roku se objeví jako zvýrazněné body.
- Seznam událostí pod posuvníkem, klepnutí přesune mapu na místo.
- Volitelně později: trasy postav (cesty krále, tažení).

### 3.4 Plány měst a procházení (Milník 3 a dál)

- Každý plán je vlastní SVG kresba, tedy rekonstrukce: hradby, brány, náměstí, kostely, hrad, ulice.
- Body zájmu jsou klikací místa v SVG. Každý má název, typ, popis a volitelně obrázek a souvislost s knihami.
- **Procházení:** z každého bodu vedou odkazy na sousední místa („← Horní brána · Rynek → · Kostel sv. Víta ↑“).
  Uživatel tak může městem „chodit“ jako po trase.
- Plán podporuje přiblížení a posun (pinch-zoom na mobilu).
- Pilotní město: **Český Krumlov** (sídlo Rožmberků, Petr I. z Rožmberka). Další kandidáti: Praha (Staré Město a Malá Strana), Loket, Kutná Hora, Hradec Králové.
- Plány jsou dobová rekonstrukce. V aplikaci musí být uvedeno, že nejde o přesný stav roku 1310.

## 4. Datový model

Klíče v datech jsou anglicky, hodnoty česky. Všechna data jsou v `data/`, jako JSON a ručně čitelná.
Ke každému souboru patří JSON Schema v `data/schema/` a skript na validaci (`npm run validate`).

### `data/holders.json`: držitelé

```json
[
  {
    "id": "kral",
    "name": "Král (komorní majetek)",
    "short": "Král",
    "color": "#b8862b",
    "note": "Jan Lucemburský, od prosince 1310"
  },
  {
    "id": "rozmberkove",
    "name": "Páni z Rožmberka",
    "short": "Rožmberkové",
    "color": "#b03a2e"
  }
]
```

### `data/places.json`: města a hrady

```json
[
  {
    "id": "cesky-krumlov",
    "name": "Český Krumlov",
    "historicalName": "Krumlov",
    "type": "poddanske-mesto",
    "coords": [48.8106, 14.3152],
    "region": "cechy",
    "periods": [
      {
        "from": 1302,
        "to": null,
        "holder": "rozmberkove",
        "certainty": "jiste",
        "sources": ["src-001"]
      }
    ],
    "description": "Vlastní text…",
    "highlights": ["Hrad Rožmberků", "…"],
    "inBooks": "Vlastními slovy: kde a proč se místo objevuje v sérii.",
    "plan": "cesky-krumlov"
  }
]
```

- `periods[].to = null` znamená, že období trvá přes konec sledovaného rozsahu.
- Období se nesmějí překrývat (kontroluje validační skript). Mezera v datech = „neznámý držitel“ a v mapě se zobrazí šedě.
- Hodnoty `type`: `kralovske-mesto`, `poddanske-mesto`, `cirkevni`, `hrad`.

### `data/events.json`: události

```json
[
  {
    "id": "domazlicka-dohoda",
    "date": "1318-04",
    "title": "Domažlická dohoda",
    "place": "domazlice",
    "description": "Vlastní text…",
    "certainty": "jiste",
    "sources": ["src-002"]
  }
]
```

### `data/sources.json`: zdroje

Bibliografické záznamy (autor, název, rok, strana nebo URL). Údaje odkazují na `id` zdroje.

### `data/plans/<id>.json` + `public/plans/<id>.svg`: plány měst

```json
{
  "place": "cesky-krumlov",
  "svg": "plans/cesky-krumlov.svg",
  "disclaimer": "Rekonstrukce podle pozdějších plánů, nikoli přesný stav roku 1310.",
  "points": [
    {
      "id": "hrad",
      "svgId": "poi-hrad",
      "name": "Hrad",
      "type": "hrad",
      "description": "…",
      "neighbors": ["most", "latran"],
      "sources": ["src-010"]
    }
  ]
}
```

`svgId` odpovídá atributu `id` prvku v SVG. Klikací oblast je tedy přímo kresba.

## 5. Obsah: výchozí seznam k ověření

**Nic z tohoto seznamu se nesmí převzít bez ověření ve zdroji.** Je to jen pracovní výchozí bod.

### Kostra časové osy

| Datum | Událost |
|---|---|
| 1310, září | Sňatek Jana Lucemburského s Eliškou Přemyslovnou (Špýr) |
| 1310, prosinec | Jan obsazuje Prahu, Jindřich Korutanský opouští Čechy |
| 1311, únor | Korunovace Jana a Elišky; inaugurační diplomy |
| 1315–1316 | Uvěznění Jindřicha z Lipé a jeho propuštění |
| 1318, duben | Domažlická dohoda mezi králem a panstvem |
| 1319 | Spor krále s Eliškou Přemyslovnou, Loket; zisk Budyšínska |
| 1322 | Zástava Chebska českému králi |
| 1329 | Smrt Jindřicha z Lipé; zisk Zhořelecka |
| 1330 | Smrt Elišky Přemyslovny |

### Kandidáti pro Milník 1 (cca 25 míst)

- **Královská města:** Praha (Staré Město, Malá Strana), Kutná Hora, Kolín, Čáslav, Chrudim, Vysoké Mýto, Polička, Hradec Králové, Jaroměř, Dvůr Králové, Litoměřice, Ústí nad Labem, Most, Žatec, Louny, Kadaň, Loket, Domažlice, Klatovy, Písek, Plzeň, Beroun, Mělník, Nymburk, Kouřim, Cheb (od 1322).
- **Šlechtická sídla:** Český Krumlov a Rožmberk (Rožmberkové), Jindřichův Hradec (páni z Hradce), Lipá (páni z Lipé), Strakonice (Bavorové ze Strakonic).
- **Církev:** Zbraslav (cisterciácký klášter, pohřebiště Přemyslovců), Zlatá Koruna, Sedlec, Vyšší Brod.

**Důležité:** u věnných měst královny (např. Hradec Králové, Mělník, Jaroměř, Chrudim, Vysoké Mýto, Polička, Dvůr Králové) ověřit,
zda se mají vést jako samostatný držitel „věno královny“. Týká se to Elišky Rejčky (vdova po Václavovi II. a Rudolfovi Habsburském).

### Zdroje k použití

- *Historický atlas měst České republiky* (Historický ústav AV ČR): plány měst.
- *Velké dějiny zemí Koruny české*, sv. IV (Lenka Bobková a kol.): události a politický vývoj.
- Josef Šusta: *Král cizinec*, *Soumrak Přemyslovců a jejich dědictví*.
- Encyklopedie hradů a měst, Wikipedie: pouze jako rozcestník, ne jako jediný zdroj.

Podklady jsou na Google Drive ve složce `Můj disk/projects/ceske-kralovstvi-1310`. **Do repozitáře se nekopírují.**

## 6. Technické řešení

- **Stack:** Vite + TypeScript, bez těžkého frameworku. Pokud UI naroste, je možné přejít na Preact/React.
- **Mapa:** Leaflet. Pro plány měst `L.CRS.Simple` s SVG overlay, nebo vlastní SVG s pan/zoom.
  O variantě rozhodne Claude Code podle prototypu.
- **Hosting:** GitHub Pages, nasazení přes GitHub Actions při pushi do `main`.
- **Bez backendu.** Všechna data jsou statická.
- **Mobil jako první.** Projekt se často bude prohlížet na telefonu. Ovládací prvky musí mít aspoň 44 px.
- **Výkon:** první načtení do 1 MB bez plánů měst. Plány se načítají až při otevření.
- **Přístupnost:** ovládání klávesnicí, kontrast, `aria` popisky u značek.

### Struktura

```
/
├── CLAUDE.md
├── README.md
├── docs/ZADANI.md
├── data/
│   ├── schema/
│   ├── holders.json
│   ├── places.json
│   ├── events.json
│   ├── sources.json
│   └── plans/
├── public/plans/          SVG plány měst
├── scripts/validate.ts
└── src/
    ├── config.ts
    ├── main.ts
    ├── map/
    ├── timeline/
    ├── panel/
    └── plan/
```

## 7. Pravidla obsahu

1. **Autorská práva:** žádné citace z knih, žádné skeny map a atlasů, žádné cizí ilustrace bez volné licence.
   Texty jsou vlastní, plány jsou vlastní kresby. Zdroje se uvádějí, nekopírují.
2. **Historická poctivost:** každý údaj o držbě a každá událost má zdroj a míru jistoty.
   Nejisté věci se v UI zobrazují jako nejisté, nevymýšlejí se.
3. **Fikce vs. historie:** místa, která existují jen v knihách (např. Vřesov), na mapě nejsou.
   Pokud se v datech objeví smyšlená postava nebo místo, označí se `"fictional": true` a v UI se odliší.

## 8. Milníky

| # | Obsah | Hotovo, když |
|---|---|---|
| 1 | Kostra projektu, mapa Čech, ~25 míst, posuvník roku, panel detailu, nasazení na GitHub Pages | Web běží na veřejné adrese, posuvník mění barvy značek, data projdou validací |
| 2 | Události na časové ose, filtry, legenda, sdílitelná URL (`?rok=1318&misto=loket`) | Odkaz otevře mapu ve stejném stavu |
| 3 | Pilotní plán Českého Krumlova s 8–12 body a procházením | Městem se dá projít od brány k hradu |
| 4 | Morava a další plány (Praha, Loket, Kutná Hora) | Dle domluvy |
| 5 | Volitelně: trasy postav, vedlejší země, pokročilejší vizualizace | Dle domluvy |

## 9. Rozhodnutí a otevřené otázky

### Rozhodnuto (prosinec 2026)

- Časová osa končí rokem 1330.
- Vřesov a další místa, která existují jen v knihách, se na mapu nedávají.
- Podklady jsou na Google Drive: `Můj disk/projects/ceske-kralovstvi-1310`.
- Věno královny se vede zvlášť pro Elišku Rejčku a Elišku Přemyslovnu.

### Zbývá

- Ve kterých dílech a souvislostech se místa objevují v knihách (pole `inBooks`)? Doplní uživatel, nic se nevymýšlí.
- Vlastní doména, nebo stačí `petrfait.github.io/ceske-kralovstvi-1310`?
