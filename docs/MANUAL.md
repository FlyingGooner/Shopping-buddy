# Shopping buddy – så använder du appen

Hjälp i appen (Inställningar → Hjälp och manual) byggs från den här filen med `node tools/build-help.mjs`. Ändra bara här.

## Kom igång
- Tryck + Ny lista. Välj butik (eller skapa en med + Ny butik och välj typ: mat, kläder, apotek, bygg eller övrigt) och datum: Idag, Imorgon, Lördag, eget eller inget. Namnet är valfritt – utan namn heter listan som butiken.
- Skriv en vara i fältet Lägg till vara. Redan efter några bokstäver kommer förslag: tand → Tandkräm. Tryck på förslaget eller tryck Enter för att lägga till det du skrivit.
- Antal och anteckning förstås direkt: 2 mjölk, 500 g köttfärs, jeans strl 32 eller tröja (blå).

## Listor
- Fliken Listor visar aktiva listor grupperade efter datum: Idag, Imorgon, Den här veckan, Senare och Utan datum. Listor med passerat datum står under Idag med rött datum.
- Varje rad visar butikens ikon, namn, datum och hur många varor som är kvar. Kanten till vänster har butikstypens färg.
- + Ny lista finns nere till höger. Har du inga listor kan du börja med en snabbstart (Veckohandling, Apotek, Kläder) eller en mall.
- Tryck på en lista för att öppna den. Ändra namn, butik och datum med Ändra uppe till höger; där kan du också bocka ur alla varor (för att handla samma lista igen), ta bort de avbockade eller ta bort listan. Markera flera varor: tryck på varorna och flytta dem till en annan lista eller ta bort dem på en gång (Ångra finns).

## Varor
- Varorna grupperas per kategori i butikens gångordning. Tryck på en vara för att bocka av den – den flyttas ner till Avbockat. Ångra finns direkt efteråt.
- Tryck på ⋯ (eller håll inne på varan) för att ändra namn, antal, enhet, anteckning eller kategori, flytta varan till en annan lista eller ta bort den. Svep åt vänster på en vara för att ta bort den.
- Lägger du till något som redan står på listan ökas antalet i stället.
- En vara som inte finns i katalogen frågar efter kategori en gång (med en gissning förvald). Appen kommer sedan ihåg den under Egna varor.
- I en klädbutik visas kläder och skor först i sökningen, i en matbutik livsmedel. Det du brukar köpa kommer före annat som stämmer lika bra. En vara som redan står i listan märks med ”i listan”, och sist finns alltid Lägg till ”det du skrev”.

## Förslag
- Under sökfältet står förslag som chips. Tryck på ett för att lägga till det – inget läggs till automatiskt.
- Glömdes sist: varor som stod på förra listan i samma butik men inte bockades av.
- Butikens vanliga: varor som köpts i minst 3 av de 6 senaste listorna i butiken.
- Takt: varor du köpt minst 3 gånger, när det gått längre än vanligt sedan sist.
- Förslagen räknas fram på telefonen ur dina klara listor. Ingen AI-tjänst, inget skickas iväg.

## Klar, dela och mallar
- Tryck ✓ Klar när du handlat. Listan flyttas till Historik. Finns det varor kvar kan du flytta dem till en ny lista eller en annan aktiv lista.
- Dela som text skickar listan som vanlig text i kategoriordning (✓ för avbockat), t.ex. i sms. Utan delning kopieras texten.
- Importera text: klistra in en lista med en vara per rad, så får varje rad en kategori. Punkter, kryssrutor (☐ ☑) och numrering (1.) från anteckningsappar förstås; avkryssade rader blir avbockade.
- Spara som mall sparar listans varor (t.ex. Tacokväll). Mallarna står under sökfältet i varje lista: tryck för att lägga till alla varor.

## Handla
- Fliken Handla visar listan med dagens datum, annars den du senast öppnade, med stor text. Har du flera listor väljer du överst, eller sveper åt sidan för nästa lista. Stapeln under rubriken visar hur mycket som är avbockat.
- Tryck för att bocka av. Skärmen hålls tänd medan du handlar (om telefonen stöder det).

## Historik
- Klara listor står under månadsrubriker, senast först. Sök på en vara, t.ex. tandkräm, för att se när du köpte den.
- Handla igen gör en ny lista med samma butik och samma varor.

## Butiker och kategorier
- Under Inställningar → Butiker och varor → Butiker lägger du till butiker och ändrar namn, typ och ikon.
- Gångordning: flytta kategorierna upp och ner i den ordning du går genom butiken. Listan sorteras om direkt. Standardordning återställer.
- Kategorier: dölj kategorier du aldrig använder.
- Egna varor: byt namn eller kategori på varor du skrivit själv, eller ta bort dem.
- Papperskorg: borttagna listor ligger kvar i 30 dagar (ändra under Papperskorg) och kan återställas.

## Bakåt
- Bakåt stänger det som är öppet (en fråga i en ruta, en vara, en lista, Ny lista, en butik eller papperskorgen) och går sedan tillbaka genom flikarna du besökt.

## Språk
- Appen är på svenska från början. Byt språk under Inställningar → Allmänt → Språk. Katalogens varor visas på valt språk; det du själv skriver översätts inte.

## Backup och flytt
- Under Inställningar → Allmänt → Data: tryck Spara backup-fil. Filen krypteras alltid med din kod, som appen skapar åt dig. Under Din kod finns Visa, Kopiera och Ny kod – spara koden i din lösenordshanterare.
- För att läsa tillbaka: tryck Läs in backup-fil, kontrollera sammanfattningen och tryck Ersätt. All nuvarande data ersätts – Ångra finns direkt efteråt.
- Appen påminner om backup varje månad (ändra under Data). Radera all data ligger sist under Fler val.

## Installera som app
![Android: Chrome-menyn ⋮ → Installera app](manual/install-android.png)
- Android (Chrome): öppna appens länk, tryck ⋮ uppe till höger och välj Installera app.
![iPhone: Safari → Dela → Lägg till på hemskärmen](manual/install-ios.png)
- iPhone (Safari): öppna länken i Safari, tryck Dela och välj Lägg till på hemskärmen → Lägg till.

## Integritet
- Appen gör inga anrop – ingen server, ingen analys, inget konto. Allt du skriver finns bara i den här telefonen.
