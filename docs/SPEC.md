# Shopping buddy – specifikation

> Utkast 2026-11-28. Mobil-först PWA i samma familj som Task buddy, Fitness buddy, Budget buddy och Football, not soccer: helt lokal, ingen server, inga konton, svenska och engelska, Material 3 (`../STIL.md`).

## Idé
Inköpslistor per **tillfälle eller butik**: "Lördag – Coop" med tio matvaror, "Lager 157" med jeans, "Apoteket" med tandkräm. Varje lista är liten och tydlig, varorna står i den ordning man går genom butiken, och det man brukar köpa kommer som förslag. Allt ligger på telefonen.

## Mål
- En ny lista på några sekunder: skriv namn eller välj butik, lägg till varor med sökning och förslag.
- I butiken: bocka av med ett tryck, avbockat flyttas ner, listan sorteras efter butikens gångordning.
- Flera listor samtidigt (Coop, Lager 157, Apoteket), var och en med valfritt datum.
- Lära sig: varor man skriver själv får en kategori en gång och kommer ihåg den; vanliga köp föreslås.
- Fungera offline, utan nätanrop. Backup som i de andra apparna (STANDARD 5, U5).

## Icke-mål
- Ingen produktdatabas med märkesvaror och streckkoder (se Framtida idéer), inga priser från butiker, ingen synk mellan telefoner via server.
- Ingen receptapp – men en lista kan fyllas från en mall (t.ex. "Tacokväll").

## Begrepp
- **Lista:** ett inköpstillfälle. Har namn, valfri butik, valfritt datum, varor och status (aktiv/klar).
- **Butik:** ett ställe man handlar på, t.ex. Coop Kungsholmen, Lager 157, Apoteket. Har namn, **typ** (mat, kläder, apotek, bygg, övrigt) och sin egen **gångordning** av kategorier.
- **Vara:** en rad i en lista: namn, antal och enhet (valfritt), kategori, anteckning (t.ex. "blå, strl 32"), avbockad eller inte.
- **Kategori:** var i butiken varan finns: Frukt & grönt, Bröd, Mejeri, Kött & fisk, Chark, Skafferi, Fryst, Dryck, Godis & snacks, Hygien, Städ & tvätt, Barn, Djur, Kläder, Skor, Hem, Apotek, Övrigt. Ikon + namn, fast lista som går att ordna per butik.
- **Varukatalog:** inbyggd lista med ca 400 vanliga varor (sv + en) med kategori, plus de varor användaren själv skrivit. Inga märken: "Tandkräm", inte "Colgate Total".
- **Mall:** en sparad uppsättning varor ("Veckohandling", "Tacokväll", "Resa") som kan läggas till i en lista.

## Skärmar (bara mobil, 390 px)
```
┌──────────────────────────────┐
│ Shopping buddy       v0.1.0 │
│ Listor                       │
│ ▌🛒 Coop          lör 29/11 │  färgad kant = butikstyp
│ ▌   4 av 11 kvar            │
│ ▌👖 Lager 157               │
│ ▌   jeans, strumpor  0/2    │
│ ▌💊 Apoteket                │
│               [+ Ny lista]   │
├──────────────────────────────┤
│ Listor  Handla  Historik  Inst. │
└──────────────────────────────┘
```
1. **Listor** (startvy): aktiva listor grupperade efter datum – **Idag, Imorgon, Den här veckan, Senare, Utan datum** (tomma grupper visas inte). Ingen egen kalendervy (beslut 2026-11-28). Varje rad: butikens ikon, namn, datum, "x av y kvar". Tryck = öppna listan. **+ Ny lista** öppnar ett lager: namn (förslag: senaste butikerna), butik (välj eller skapa), datum (Idag, Imorgon, Lördag, eget, inget). En lista utan namn heter som butiken.
2. **Lista** (lager, Bakåt stänger):
   - Överst sökfältet **Lägg till vara**: skriver man "tand" kommer "Tandkräm 🪥 Hygien" direkt, sedan egna tidigare varor. Enter lägger till det man skrivit; okänd vara frågar kategori en gång (förvald gissning).
   - Under sökfältet **Förslag**: det man brukar köpa i den här butiken och inte har på listan ("Mjölk – köps varje vecka"), max 8 som chips.
   - Varorna grupperade per kategori i butikens gångordning. Tryck på raden = bocka av (flyttas ner till Avbockat, med Ångra). Tryck på antal/anteckning = ändra. Svep åt vänster = ta bort.
   - Längst ner: **Klar** (listan flyttas till Historik; ej avbockade varor kan flyttas till en ny eller annan lista), **Dela som text**, **Spara som mall**.
3. **Handla** (genväg): den lista som har dagens datum eller senast öppnades, i butiksläge – stor text, skärmen hålls tänd (Wake Lock om det finns), bara bocka av.
4. **Historik:** klara listor, senast först, under månadsrubriker ("November 2026"), sök på vara ("när köpte jag tandkräm?"). En gammal lista kan **handlas igen** (kopieras som ny lista).
5. **Inställningar:** Butiker (namn, typ, ikon, gångordning – dra kategorierna i den ordning du går), Kategorier (dölj sådana du aldrig använder), Mallar, Egna varor (byt namn, kategori, ta bort), Allmänt (Språk, Data, Hjälp).

## Smarta förslag (lokalt, ingen AI-tjänst)
- **Butikens vanliga:** varor köpta i minst 3 av de 6 senaste listorna i samma butik, som inte står på listan.
- **Takt:** för varor köpta minst 3 gånger: snittintervallet mellan köpen. Har det gått längre än intervallet föreslås varan ("Tandkräm – brukar köpas var 5:e vecka").
- **Glömt sist:** varor som stod på förra listan men inte bockades av.
- Förslagen visas som chips; tryck = lägg till. Inget läggs till automatiskt.

## Bra detaljer
- **Flytta vara mellan listor:** håll inne på en vara → Flytta till (t.ex. jeans från Coop-listan till Lager 157).
- **Antal och enhet** förstås direkt i sökfältet: "2 mjölk", "500 g köttfärs", "jeans strl 32" → antal 2, mängd 500 g, anteckning "strl 32".
- **Dubbletter:** lägger man till något som redan står på listan ökas antalet i stället.
- **Butikstyp styr katalogen:** i en klädbutik visas kläder och skor först i sökningen, i en matbutik livsmedel.
- **Dela som text:** listan som vanlig text i kategoriordning (✓ för avbockat), så den kan skickas i sms eller WhatsApp. **Importera text:** klistra in en lista (en vara per rad) så kategoriseras raderna.
- **Ångra** på allt som tar bort eller bockar av. Papperskorg för borttagna listor (30 dagar), som Task buddy.
- **Kalender-koppling (senare):** en lista med datum kan visas i Task buddy – bara om apparna någon gång får dela data; inte i första versionen.

## Datamodell (förslag)
`localStorage`-nyckel `sb.data` (prefix `sb.`), validerad med `validate()` i `store.js`. Cache-prefix `sb-`.
```
{ version: 1,
  stores: [{ id, name ≤ 40, type: "food"|"clothes"|"pharmacy"|"diy"|"other", icon ≤ 4, order?: [kategori-id] }],
  lists:  [{ id, name ≤ 60, store?: butik-id, date?: ÅÅÅÅ-MM-DD, c: skapad, u: ändrad, x?: klar datum,
             items: [{ id, name ≤ 60, cat: kategori-id, n?: antal, unit?: "st"|"g"|"kg"|"l"|"dl"|"förp", note? ≤ 80, done?: 1, ref?: katalog-id }] (≤ 200) }],
  own:    [{ id, name ≤ 60, cat }],              // egna varor (utöver katalogen), ≤ 2 000
  tpls:   [{ id, name ≤ 60, items: [{ name, cat, n?, unit?, note? }] }],
  hidden: [kategori-id],                          // dolda kategorier
  trash:  [lista + del], trashDays,
  backup: { remind, last?, asked? } }
```
Köphistoriken för förslagen räknas fram ur klara listor (`x`), inget extra lagras. Gränser: 500 aktiva listor, 5 000 klara (äldst rensas), 200 varor per lista.

## Varukatalog
- `data/items.js` (vanligt skript, genererat): `[{ id, sv, en, cat, words? }]`, ca 400 varor: livsmedel (kan hämtas en gång ur Livsmedelsverkets lista i Fitness buddy och grupperas om), hygien, städ, apotek (receptfritt), kläder, skor, hem, barn, djur.
- Sökning: början av ord först, sedan delord, svenska och engelska, sökord (`words`, t.ex. "tandkräm" ← "tandkram").
- Egna varor vinner över katalogen när namnet är lika.

## Teknik (samma regler som de andra apparna)
- Inga beroenden, inget byggsteg; ES-moduler som Task buddy (`app.js`, `ui.js`, `store.js`, `nav.js`, `views/`), `version.js`, `backup.js`, `i18n.js` + `i18n-en.js` (samma filer som i de andra). `CONFIG` överst i `app.js`.
- Rendering bara med `el()`/`textContent`. Aldrig blank skärm vid fel. `connect-src 'none'`.
- Bakåt: flikbyte = `pushState`, varje lager (lista, Ny lista, dialoger) = ett steg (`nav.js`, test i `tools/tests/nav.node.mjs`).
- Single-HTML `shopping-buddy.html` byggs av `tools/build-single.mjs`; GitHub Pages från `main`.
- Tester: `unit.test.js` (store.js: validate, tolkning av "2 mjölk", förslag, sortering), `nav.node.mjs`, `ui.test.js` med `ui-seed.json` och låst datum.

## Acceptanskriterier
- Skapa "Coop" (mat) och "Lager 157" (kläder). Gör en lista för varje, lägg till "2 mjölk", "bröd", "tandkräm" i Coop och "jeans strl 32" i Lager 157 – varorna hamnar i rätt kategori och ordning.
- Ändra Coops gångordning (Bröd före Frukt & grönt) – listan sorteras om.
- Bocka av med ett tryck, Ångra fungerar, Klar flyttar listan till Historik; ej avbockat kan flyttas till en ny lista.
- Efter tre klara Coop-listor med mjölk föreslås mjölk i nästa Coop-lista.
- Dela som text och importera text ger samma varor.
- Bakåt stänger listan innan fliken byts. Export → import ger samma data; ogiltig data hoppas över utan krasch.

## Framtida idéer
- **Streckkod** via kameran (BarcodeDetector) mot Open Food Facts / Open Beauty Facts – kräver ett nätverksundantag som U6 i Football, därför inte i första versionen.
- **Koppling till Budget buddy** (kategori Mat). Pris per vara och summa per lista finns sedan 2026-12-08 (`p` i öre).
- **Delad lista** utan server: dela som text eller QR-kod; sedan 2026-12-08 läser Importera text QR-koden med kameran (BarcodeDetector, där webbläsaren har den).
- **Ingredienser från Fitness buddy-rätter:** sedan 2026-12-08 via 🛒 Kopiera som inköpslista i Fitness buddy och Importera text här.
