# Shopping buddy – så använder du appen

Hjälp i appen (Inställningar → Hjälp och manual) byggs från den här filen med `node tools/build-help.mjs`. Ändra bara här.

## Kom igång
- Tryck + Ny lista. Välj butik (eller skapa en med + Ny butik och välj typ: mat, kläder, apotek, bygg eller övrigt) och datum: Idag, Imorgon, Lördag, eget eller inget. Namnet är valfritt – utan namn heter listan som butiken.
- Skriv en vara i fältet Lägg till vara. Redan efter några bokstäver kommer förslag: tand → Tandkräm. Tryck på förslaget eller tryck Enter för att lägga till det du skrivit.
- Antal och anteckning förstås direkt: 2 mjölk, 500 g köttfärs, jeans strl 32 eller tröja (blå).

## Listor
- Fliken Listor visar aktiva listor grupperade efter datum: Idag, Imorgon, Den här veckan, Senare och Utan datum. Listor med passerat datum står under Idag med rött datum.
- Varje kort visar butikens ikon i butikens färg, namn, butik, datum, hur många varor som är kvar och en stapel för hur mycket som är avbockat.
- **Markera** (uppe till höger i Listor): tryck på listor för att markera dem, sedan **Ta bort** (till papperskorgen, med Ångra) eller **Till Historik**. Bakåt eller Klar lämnar läget.
- + Ny lista finns nere till höger. Har du inga listor kan du börja med en snabbstart (Veckohandling, Apotek, Kläder) eller en mall.
- Tryck på en lista för att öppna den. Ändra namn, butik och datum med Ändra uppe till höger; där kan du också bocka ur alla varor (för att handla samma lista igen), ta bort de avbockade eller ta bort listan. Markera flera varor: tryck på varorna och flytta dem till en annan lista eller ta bort dem på en gång (Ångra finns).

## Varor
- Varorna grupperas per kategori i butikens gångordning. Rubrikerna visar antal varor. Tryck på en vara för att bocka av den – den bockas direkt och glider sedan ner till Avbockat. Ångra finns direkt efteråt.
- Tryck på ⋯ (eller håll inne på varan) för att ändra namn, antal, enhet, anteckning eller kategori, flytta varan till en annan lista eller ta bort den. Svep åt vänster på en vara för att ta bort den.
- Skriv och tryck Enter: känd vara läggs till som den är, annars den bästa träffen. Fältet står kvar så att du kan skriva nästa vara direkt. Pil ner går till träffarna, Escape tömmer fältet.
- Lägger du till något som redan står på listan ökas antalet i stället.
- Det finns inga färdiga mallar – spara dina egna handlingar som mallar (se Klar, dela och mallar).
- En vara som inte finns i katalogen frågar efter kategori en gång (med en gissning förvald). Appen kommer sedan ihåg den under Egna varor.
- I en klädbutik visas kläder och skor först i sökningen, i en matbutik livsmedel. Det du brukar köpa kommer före annat som stämmer lika bra. En vara som redan står i listan märks med ”i listan”, och sist finns alltid Lägg till ”det du skrev”.
- **Pris** (valfritt) under ⋯ på en vara: skriv vad raden kostar, t.ex. 24,90. Listans rubrik visar då summan (≈ 245 kr) och vad som är kvar att handla.

## Förslag
- Under sökfältet står förslag som chips. Tryck på ett för att lägga till det – inget läggs till automatiskt.
- Glömdes sist: varor som stod på förra listan i samma butik men inte bockades av.
- Butikens vanliga: varor som köpts i minst 3 av de 6 senaste listorna i butiken.
- Takt: varor du köpt minst 3 gånger, när det gått längre än vanligt sedan sist.
- Varför? bredvid rubriken förklarar förslagen, och varje chip visar skälet (t.ex. 3 av 4 senaste, var 7:e dag · 9 d sedan).
- Förslagen räknas fram på telefonen ur dina klara listor. Ingen AI-tjänst, inget skickas iväg.

## Klar, dela och mallar
- Tryck ✓ Klar när du handlat. Listan flyttas till Historik. Finns det varor kvar kan du flytta dem till en ny lista eller en annan aktiv lista.
- Dela som text skickar listan som vanlig text i kategoriordning (✓ för avbockat), t.ex. i sms. Utan delning kopieras texten.
- QR-kod visar listan som en QR-kod som skapas i telefonen (inget skickas iväg). Skanna den med en annan telefon och klistra in texten under Importera text. Mycket långa listor ryms inte – dela dem som text.
- Importera text: klistra in en lista med en vara per rad eller med komman (mjölk, bröd, 6 ägg), eller tryck Klistra in från urklipp. Varje vara får en kategori; mjölk x2 och 2x mjölk blir 2 mjölk. Punkter, kryssrutor (☐ ☑) och numrering (1.) från anteckningsappar förstås; avkryssade rader blir avbockade.
- Spara som mall sparar listans varor (t.ex. Tacokväll). Det går också i Historik: tryck Spara som mall under en klar handling. Mallarna står under sökfältet i varje lista: tryck för att lägga till alla varor.
- I **Importera text** finns **📷 Läs QR-kod** på telefoner som kan läsa QR-koder i webbläsaren (Chrome på Android): rikta kameran mot QR-koden från en annan telefon så hamnar listan i rutan. Bilden lämnar aldrig telefonen.
- Från Fitness buddy: tryck **🛒 Kopiera som inköpslista** i en rätt och klistra in under Importera text.

## Handla
- Fliken Handla visar listan med dagens datum, annars den du senast öppnade, med stor text. Har du flera listor väljer du överst, eller sveper åt sidan för nästa lista. Rubriken och stapeln (i butikens färg) står kvar överst när du skrollar. Avbockat bleknar och hamnar sist. När allt är avbockat visas Klar! – flytta listan till Historik eller visa varorna igen.
- Tryck för att bocka av. Skärmen hålls tänd medan du handlar (om telefonen stöder det).

## Historik
- Klara listor står under månadsrubriker, senast först. Sök på en vara, t.ex. tandkräm, för att se när du köpte den.
- Handla igen gör en ny lista med samma butik och samma varor.
- Statistik överst: klara listor per månad (senaste 6 månaderna), mest köpta varor och antal listor per butik.

## Butiker och kategorier
- Under Inställningar → Butiker och varor → Butiker lägger du till butiker och ändrar namn, typ, ikon (välj bland ikonerna eller skriv en egen emoji) och färg.
- Gångordning: dra i ⠿ eller flytta kategorierna upp och ner med pilarna i den ordning du går genom butiken. Listan sorteras om direkt. Standardordning återställer.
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
![Android: Chrome-menyn ⋮ → Installera app](manual/install-android.webp)
- Android (Chrome): öppna appens länk, tryck ⋮ uppe till höger och välj Installera app.
![iPhone: Safari → Dela → Lägg till på hemskärmen](manual/install-ios.webp)
- iPhone (Safari): öppna länken i Safari, tryck Dela och välj Lägg till på hemskärmen → Lägg till.

## Integritet
- Appen gör inga anrop – ingen server, ingen analys, inget konto. Allt du skriver finns bara i den här telefonen.
