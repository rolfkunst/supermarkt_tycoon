# Supermarkt Tycoon

Supermarkt-managementspel in één zelfstandig HTML-bestand: `index.html`.
Openen in een moderne browser is genoeg, op een computer of een telefoon. Geen server, installatie of internet nodig.
Het spel is er in het Nederlands en het Engels (wisselen onder Opties). English readme: [README.md](README.md).

**Huidige versie: 3.9.0**

## Over dit project

Dit spel is gevibecoded: bedacht, getest en bijgestuurd door Rolf Kunst; alle code, tekeningen en vertalingen zijn in gesprek geschreven door Claude (Anthropic). De code is getest door te spelen en met automatische tests, maar niet regel voor regel door een mens nagelopen.

## Spelen in het kort

1. De winkel is dicht. Bekijk je schappen, bestel voorraad en klik op **Start dag**.
2. Klanten komen vanaf 08:00 met een boodschappenlijst, pakken producten en rekenen af.
3. Klik op een schap om het bij te vullen of het product te wisselen. Klik op een vlek om hem op te ruimen.
4. Aan het einde van de dag betaal je lonen, huur en energie en zie je de dagsamenvatting.
5. Omzet en tevreden klanten leveren XP op. Hogere niveaus geven nieuwe producten, meubels, upgrades en winkelruimte.
6. Een deel van je klanten komt met de auto en heeft een parkeerplek nodig. Bij **Winkel** breid je de parkeerplaats uit.
7. Elke week wisselt het seizoen. Je ziet het aan het gras en de bomen, en klanten vragen dan om andere producten: ijs en fris in de zomer, thee en rookworst in de winter. Bij **Nieuws** staat wat er nu goed loopt.

## Besturing

| Actie | Bediening |
| --- | --- |
| Object, klant of medewerker bekijken, vlek opruimen | klik |
| Beeld verschuiven | slepen |
| Zoomen | muiswiel |
| Pauze | spatie |
| Snelheid | 1, 2, 3 |
| Draaien tijdens bouwen | R |
| Bouwen stoppen, deselecteren | Esc of rechtermuisknop |
| Geselecteerd object verkopen | Delete |
| Schap onder de muis bijvullen | V |
| Menu's openen | B bouwen, O bestellen, P prijzen, T personeel, F financiën, W winkel, M missies |
| Telefoon | slepen = schuiven, knijpen = zoomen, tikken = klikken |

## Opslaan

- Automatisch: elke minuut en aan het begin en einde van elke dag (LocalStorage).
- Van de vorige dag wordt een reservekopie bewaard. Is de opslag beschadigd, dan wordt die geladen.
- Bij Opties kun je de voortgang exporteren naar en importeren uit een `.json`-bestand.
- Opslagsleutels: `supermarktTycoon.save`, `supermarktTycoon.save.backup`.

## Bouwen vanuit de bron

`index.html` wordt gegenereerd; pas het niet met de hand aan. De bron staat in `src/` (gegevens, spelregels, tekenen, sprites, menu's) en is in het Nederlands geschreven. De Engelse versie ontstaat bij het bouwen: elke tekst die een speler ziet wordt opgezocht in `i18n/en.json` en vervangen.

```
npm install          # eenmalig: installeert acorn, de JavaScript-parser voor de vertaalstap
python3 build.py index.html
```

- Voor het bouwen heb je Python 3 en Node.js nodig.
- Na het wijzigen of toevoegen van teksten: bouw en open `i18n/missing.json`. Daarin staan de teksten zonder Engelse vertaling. Zet ze in `i18n/en.json` (Nederlandse tekst → Engelse tekst; `{0}`, `{1}` staan voor waarden die het spel invult) en bouw opnieuw.
- Korte woorden in kleine letters die ook als interne code dienen, worden vertaald via `i18n/words.json`.

## Changelog

### 3.9.0 (13-12-2026) – Auto's en parkeerplaats

- **Klanten komen ook met de auto.** Ze rijden over de straat aan, draaien een parkeervak in, stappen uit, pakken een mandje, doen boodschappen, lopen terug naar de auto en rijden weer weg.
- **Parkeerplaats** tussen de stoep en de straat, voor de winkel. Je begint met 3 plekken.
- **Uitbreiden** kan bij **Winkel**, in zeven stappen: 5, 8, 12, 17, 23, 30 en 38 plekken (€ 300 tot € 20.000). Elke stap komt vrij bij een groter winkelformaat.
- Hoe groter je winkel, hoe meer klanten met de auto komen: van 12% bij de marktkraam tot 54% bij de hypermarkt. Wie met de auto komt, koopt ongeveer een derde meer.
- **Vol is vol**: is er geen plek, dan parkeert de helft verderop en komt lopen; de andere helft rijdt door (je ziet 🅿️ Vol!). Het dagoverzicht meldt hoeveel auto's doorreden.
- **Parkeergeld** (vanaf Grote supermarkt): gratis, € 0,50, € 1, € 1,50 of € 2 per auto. Elke euro kost ongeveer 10% van de autoklanten, dus het loont vooral als je parkeerplaats vaak vol staat. De opbrengst staat in het dagoverzicht.
- Een opgeslagen spel van een eerdere versie krijgt een parkeerplaats die bij het formaat past.
- **Weer**: elk seizoen heeft nu minstens één regendag (in de winter: een sneeuwdag). Een tweede natte dag in hetzelfde seizoen komt af en toe voor. Een hittegolf valt nooit samen met regen.
- De straat ligt nu onder de parkeerplaats; het beeld is daarop aangepast.

### 3.8.0 (11-12-2026) – Seizoenen

- **Seizoenen zijn nu te zien.** Elk seizoen duurt een week (lente, zomer, herfst, winter; na 28 dagen begint het opnieuw).
  - Lente: fris gras met madeliefjes, bomen in bloesem.
  - Zomer: vol groen blad.
  - Herfst: oranje, rode en gele bomen, blad op het gras en op de stoep, dwarrelend blad.
  - Winter: sneeuw op het gras, de struiken en de stoep; kale bomen met sneeuw op de takken. Sparren blijven groen.
- **Bomen rond de winkel**: loofbomen, berken en sparren naast en achter de winkel en aan de overkant van de straat. Ze schuiven mee als de winkel groeit.
- **Gewone producten lopen per seizoen anders.** Voorbeelden: roomijs +80% in de zomer en −50% in de winter, bronwater +50% en bier +45% in de zomer, thee +50% en rookworst +60% in de winter, eieren +50% in de lente, appels +35% in de herfst. Klanten kopen niet meer in totaal: de verdeling over de producten verschuift.
- Achter de productnaam in **Prijzen** (Assortiment & prijzen) en **Bestellen** staat een labeltje als een product dit seizoen beter of slechter loopt (bijvoorbeeld ☀️ +45%).
- **Nieuws** toont wat er dit seizoen meer en minder gevraagd wordt, en kondigt twee dagen van tevoren het volgende seizoen aan. Ook het dagoverzicht meldt de wissel.
- Het **besteladvies** houdt rekening met een seizoen dat morgen begint.
- **Weer per seizoen**: een hittegolf komt vooral in de zomer, regen het meest in de herfst. In de winter valt er **sneeuw** in plaats van regen (Sneeuwdag): minder bezoekers en een vieze vloer, net als bij regen. (Sinds 3.9.0 heeft elk seizoen minstens één natte dag.)
- **Seizoensdecoratie**: helpt nu ook gewone producten die in het seizoen goed lopen (+15%); echte seizoensproducten blijven +30%.

### 3.7.1 (11-12-2026)

- Readme: uitleg over hoe het spel gemaakt is, en een Engelse readme.

### 3.7.0 (11-12-2026) – Nederlands en Engels

- **Tweetalig.** Het spel is er in het Nederlands en het Engels. Onder Opties staat een knop om te wisselen (🌐 English / 🌐 Nederlands); het spel slaat op, herlaadt en gaat verder waar je was.
- **Standaardtaal volgt de browser:** een Nederlandse browser start in het Nederlands, elke andere in het Engels. Je keuze onder Opties wordt onthouden. Met `?lang=en` of `?lang=nl` achter het adres dwing je een taal af.
- **Alles is vertaald:** menu's, producten, meubels, upgrades, missies, gebeurtenissen, meldingen, het dagoverzicht en de teksten op de gevel. In het Engels staan bedragen als € 1,234.50.
- Eigennamen blijven zoals ze zijn: de titel Supermarkt Tycoon, de namen van personeel en leverancier Van Dijk. Meldingen die al in het logboek stonden, blijven in de taal waarin ze geschreven zijn.
- Het blijft één bestand; het is wel groter geworden (ongeveer 690 KB), omdat beide talen erin zitten.

### 3.6.1 (11-12-2026)

- **Mandje terugzetten.** Na het afrekenen lopen klanten met hun tas en het lege mandje (of de lege kar) naar buiten, zetten het terug bij de ingang en lopen dan pas weg.

### 3.6.0 (11-12-2026)

- **Mandjes bij de ingang.** Links van de ingang staan buiten de winkelmandjes: rode handmandjes, na de upgrade blauwe rolmanden en uiteindelijk een rek met winkelwagens. Klanten lopen er eerst langs om er een te pakken en gaan dan pas naar binnen; tot dat moment lopen ze met lege handen.

### 3.5.2 (10-12-2026)

- Telefoon: het beeld schuift niet meer mee als je iets aantikt. Het blad valt er gewoon overheen en na het sluiten staat het speelveld nog precies waar het stond.

### 3.5.1 (10-12-2026)

- **Statusbalk op de telefoon in twee rijen** (staand): boven kas, niveau, reputatie, tevredenheid, klanten en gebeurtenissen; daaronder de dag, de klok en Start dag of de snelheidsknoppen. Alles past nu zonder vegen.
- **Geflikker op de telefoon aangepakt.** Alle sprites staan nu samen op een paar grote bladen in plaats van elk op een eigen plaatje. Een telefoon hoeft daardoor per beeld nog maar een handvol plaatjes te verwerken in plaats van honderden. Blijft het flikkeren, zet dan onder Opties de sprites uit en laat het weten.

### 3.5.0 (10-12-2026) – mobiel

- **Telefoonindeling.** Op een smal of laag scherm schakelt het spel vanzelf over: een smalle statusbalk boven (42 px), de knoppen in één rij onderaan (52 px, opzij te vegen) en daartussen alleen speelveld. Liggend staan de knoppen links en het paneel rechts.
- **Panelen als blad.** Een paneel schuift van onderen over de helft van het scherm; met ⇕ maak je het groot of klein.
- **Aanraakbediening.** Slepen met één vinger schuift het beeld, knijpen met twee vingers zoomt, tikken is klikken.
- **Bouwen op een telefoon.** Het blad verdwijnt en je krijgt een bouwbalk: tik waar het meubel moet komen, en tik op *Plaats* (of nog eens op dezelfde plek). *Draai* draait, *Klaar* stopt.
- **Statusbalk.** Kas en niveau staan vooraan; de rest (reputatie, tevredenheid, klanten, gebeurtenissen, dag) vind je door de balk opzij te vegen. Vóór de dag begint staat er Start dag, daarna de snelheidsknoppen.
- Op een computer is niets veranderd.

### 3.4.1 (10-12-2026)

- **Sneltoetsen erbij:** V vult het schap onder je muis bij (of het geselecteerde schap). O bestellen, P prijzen, T personeel, F financiën, W winkel, M missies. Het hele lijstje staat onder Opties.

### 3.4.0 (10-12-2026)

- **Klanten winkelen slimmer.** Ze werken hun lijstje niet meer op volgorde af, maar pakken steeds het product dat het dichtst bij is. Koelwaren komen daarna en diepvries als laatste. Wat op dat moment op is, bewaren ze tot het eind, zodat het intussen bijgevuld kan zijn. Een logische indeling (wat vaak samen gekocht wordt bij elkaar, koeling en vriezer richting de kassa) levert nu kortere looproutes op.
- **Niveaus gaan langzamer.** Een nieuw niveau komt nu kort vóór het geld voor de volgende stap, in plaats van dagen eerder. In de testruns: niveau 3 rond dag 9–10 (was dag 4), niveau 5 rond dag 18–19 (was dag 13), niveau 7 rond dag 36 (was dag 25). Je huidige niveau blijft staan; alleen het volgende duurt langer.

### 3.3.0 (30-11-2026)

- **Magazijn uitbreiden.** Magazijnstelling, koelcel en vriescel zijn net als de schappen twee keer uit te breiden. Klik erop en kies *Uitbreiden*: stelling 160 → 256 → 384 stuks, koelcel 200 → 320 → 480, vriescel 160 → 256 → 384. De eerste stap kan vanaf niveau 3, de tweede vanaf niveau 6, voor 60% en daarna 120% van de aanschafprijs. Het kost geen extra vloer en elke stap geeft een gouden ster.

### 3.2.1 (30-11-2026)

- Annuleren geeft je bestelruimte van vandaag nu ook terug bij een bestelling die je in een oudere versie had geplaatst.

### 3.2.0 (30-11-2026)

- **Bestelling annuleren.** Onder Bestellen staat bij elke bestelling die nog onderweg is een knop *Annuleren*. Je krijgt de inkoopwaarde terug min 15% annuleringskosten (minstens € 10); de bezorgkosten ben je kwijt. Had je vandaag besteld, dan komt ook je bestelruimte van vandaag weer vrij.
- **Ruimere levertijden bij de gewone leveranciers.** Vóór 08:00 besteld komt om 09:00 binnen, ook als je de dag al gestart hebt (dat kon eerst alleen vóór het starten). Tussen 08:00 en 11:00 besteld komt drie uur later. Daarna wordt het morgen 07:00. Spoed blijft 45 minuten.
- Het besteladvies rekent met de dag waarop de levering echt binnenkomt.

### 3.1.1 (29-11-2026)

- Bouwmenu: Reuzenproduct en Seizoensdecoratie tonen nu direct hun plaatje (dat verscheen pas na een klik).

### 3.1.0 (29-11-2026) – decoratie en verlichting

- **Reuzenproduct** (Bouwen → decoratie, niveau 3, € 350): een reusachtige banaan, kaas of fles op een podium. Klik erop en kies het product; dat verkoopt 35% beter. Sfeer +2.
- **Spot boven een schap** (klik op een schap, niveau 4, € 180): het product in dat schap verkoopt 20% beter en de sfeer stijgt met 1.
- **Seizoensdecoratie** (niveau 3, € 260): verandert vanzelf mee: paastakken in de lente, een strandparasol in de zomer, pompoenen in de herfst en een kerstboom in de winter. Seizoensproducten verkopen 30% beter. Sfeer +3.
- **Lichtreclame** (upgrade, niveau 4, € 1.800): neonbuizen rond het naambord. 8% meer bezoekers, na 17:00 20%.
- **Deurmat** (upgrade, niveau 2, € 150): op regendagen komt er veel minder modder binnen.
- **Achtergrondmuziek** (upgrade, niveau 3, € 900): klanten hebben meer geduld in de rij. Je hoort een zacht deuntje zolang de winkel open is; onder Opties zet je dat uit zonder het effect te verliezen.

### 3.0.0 (29-11-2026) – één product per schap

- **Elk schap bevat één product.** Er zijn zes schappen, allemaal één tegel groot: Schap droge waren, Drankenschap (nieuw, blauw), Broodschap, Groente- en fruitkrat, Koeling en Vrieskist. Dranken horen voortaan in het drankenschap. De middelgrote en grote schappen en de groentekraam zijn vervallen.
- **Schappen uitbreiden.** Klik op een schap en kies *Uitbreiden*: van 30 naar 48 stuks (vanaf niveau 4) en daarna naar 72 stuks (vanaf niveau 8). Koeling en vrieskist gaan van 28 naar 45 en 67, het broodschap van 24 naar 38 en 58. Het kost 60% en daarna 120% van de aanschafprijs. Uitgebreide schappen krijgen een gouden ster per stap en liggen zichtbaar voller.
- **Mandjes, grote manden, winkelwagens.** Klanten beginnen met een rood handmandje (hooguit 4 verschillende producten). Met de upgrade *Grote winkelmanden* (niveau 3, € 500) nemen ze er tot 8 mee, met *Winkelwagens* (niveau 6, € 2.200) tot 16. Je ziet het verschil in de winkel.
- **Oude opslag wordt omgezet.** Een schap met meerdere producten wordt op dezelfde plek vervangen door losse schappen, met de voorraad erin. Had een schap meer producten dan tegels (groot schap, grote koeling, vrieskist), dan gaat de voorraad van het product dat niet meer past terug naar het magazijn en moet je er één schap bij kopen. Wie al niveau 3 of 6 was, krijgt de manden en wagens cadeau.

### 2.4.0 (29-11-2026)

- **Regendagen maken de vloer vies.** Op een regendag (ongeveer eens per twee weken, en je ziet hem een dag vooraf in de voorspelling) komen klanten met natte, modderige schoenen binnen. Bij de ingang verschijnen natte voetstappen en er wordt ook verder in de winkel meer geknoeid. In de testdagen gaf dat 11 tot 18 vlekken op een dag, tegen 2 tot 6 op een droge dag. Een schoonmaker of zelf klikken houdt het bij.
- **Regen in beeld:** buiten valt regen, de stoep spettert en klanten lopen met een paraplu naar de ingang.
- **Bubbelgeluid bij schoonmaken**, zowel als je zelf een vlek wegklikt als wanneer de schoonmaker dat doet.

### 2.3.0 (29-11-2026)

- **Twee nieuwe producten:** Thee (dranken) en Roomboter (zuivel). Beide afdelingen hebben nu zes producten, zodat ze netjes in gelijke schappen passen. In totaal zijn er 51 producten; de Hypermarkt mag ze alle 51 voeren.
- **Klanten vragen niet meer om iets anders als je assortiment vol is.** Voer je zoveel producten als je formaat toelaat, dan komt niemand meer voor een product dat je niet hebt. Voer je er minder, dan zoekt af en toe een klant iets wat je wel zou kunnen bestellen (nooit iets wat nog op slot zit).

### 2.2.2 (29-11-2026)

- Grafiek onder Financiën: de bedragen staan nu in een eigen kolom links, zodat de balken van de eerste dag er niet meer doorheen lopen.

### 2.2.1 (28-11-2026)

- Het grote productplaatje midden op elk schapvak is weg; je ziet nu alleen de voorraad zelf. Is een vak leeg, dan staat er een vaag plaatje van het product, zodat je nog ziet wat er hoort te liggen.

### 2.2.0 (28-11-2026) – alles als sprites

- **Eigen productplaatjes.** Alle 49 producten hebben een eigen tekening: de banaan is een banaan, de wortel een wortel, en ook kaas, croissant, wc-papier, pizza, tulpen en de rest. Ze staan op de schappen, in de tekstballonnen van klanten en in de menu's (bestellen, prijzen, schap inrichten, klant- en personeelspaneel, dagoverzicht).
- **Kassa's, zelfscankassa, magazijnstelling, koelcel, vriescel, plant, afvalbak, actiebord en sfeerlamp** zijn nu ook sprites.
- De knop **Sprites aan/uit** onder Opties schakelt alles tegelijk, ook de plaatjes in de menu's.
- Nog emoji: de knoppen links, de categorieën, meldingen en missies. De vloer, muren en gevel zijn nog getekend met code.

### 2.1.0 (28-11-2026) – proef met sprites

- **Klanten en personeel als sprites.** Elk poppetje is nu een SVG-tekening in plaats van losse getekende vormen: drie kijkrichtingen (voor, achter, opzij), een loopanimatie, zes kapsels, een gezicht, en voor personeel een pet en schort. Dieven houden hun capuchon en zonnebril.
- **Schappen als sprites.** Gondelschap met prijsrail, houten krat en kraam, broodrek met rieten manden, koeling en vriezer. De voorraad bestaat uit productplaatjes per soort (fruit, brood, fles, pak, zak, schaaltje, doos) in de kleur van het product.
- **Aan/uit-knop** onder Opties ("Sprites aan/uit"), zodat je oud en nieuw kunt vergelijken. De keuze wordt met je spel opgeslagen.
- Nog niet omgezet: kassa's, magazijnstellingen, decoratie, de winkel zelf en de emoji op de schappen en in de menu's.
- Het spel blijft één HTML-bestand; de sprites zitten erin.

### 2.0.0 (28-11-2026)

Grote ronde op basis van een paar uur speelervaring.

- **Klein beginnen, 9 formaten.** Je start als marktkraam met vijf producten en groeit in acht stappen door: Marktkraam → Kiosk → Buurtwinkel → Buurtsuper → Supermarkt → Grote supermarkt → Stadssupermarkt → Megamarkt → Hypermarkt. Elk formaat heeft een eigen uiterlijk, huur, klantenstroom en personeelsplafond. Het overzicht staat onder **Winkel**.
- **Maximaal aantal producten per formaat:** 5, 8, 12, 17, 23, 30, 37, 44 en 49 (alles). De teller staat bij **Prijzen**. Een product wisselen mag altijd.
- **Schappen in drie maten:** klein (1 vak), middelgroot (2 vakken) en groot (4 vakken). Koelingen ook in klein, middelgroot en groot.
- **Groentekrat per groente:** een losse krat van één tegel met één soort groente of fruit. De grote groentekraam (2×2, vier soorten) blijft bestaan vanaf niveau 3.
- **Minder snel rijk.** Formaten, meubels, upgrades en lonen zijn duurder, de bank leent minder en uitbreiden kost echt sparen. In de testruns haalt een goede speler de Supermarkt rond dag 35 en de Stadssupermarkt rond dag 70; het volledige assortiment kan pas in de Hypermarkt.
- **Missies:** 41 stuks met hogere doelen en kleinere beloningen. Alle missies tellen altijd mee, ook als ze nog niet in beeld staan.
- **Winkeldieven herkenbaar:** donkere hoodie met capuchon en een zonnebril. Zodra iemand met een volle kar langs de kassa loopt krijg je een melding en een ❗ boven het hoofd (🚨 met camera's). Dieven lopen iets langzamer weg, zodat je tijd hebt om te klikken. Af en toe draagt een gewone klant ook een capuchon, dus kijk naar de zonnebril.
- **Drukte geleidelijker.** De klantenstroom loopt vloeiend op en af in plaats van in pieken, en mensen die een lange rij zien lopen door ("voorbijgangers" in het dagoverzicht) in plaats van boos in de winkel te gaan staan. Klanten hebben meer geduld in de rij en de kassa's werken sneller.
- **85% tevredenheid is haalbaar.** Klanten kiezen hun boodschappen uit wat jij voert; alleen af en toe zoekt iemand iets wat je niet hebt, vaker als je minder voert dan je formaat toelaat. Sfeer (planten, lampen, renovatie), volle schappen en een schone vloer tillen je boven de 85%.
- **Jij staat zelf in de zaak.** De eigenaar (gouden pet) doet gratis de kassa en het vullen tot je personeel aanneemt.
- **Oude opslag blijft werken.** Een spel uit versie 1 wordt ingeladen als Supermarkt (formaat 5 van 9) met de inrichting zoals je die had. Wil je de marktkraam zien, begin dan een nieuw spel via Opties.

### 1.1.0 (26-11-2026)

- **Klanten aanklikken:** een klik op een klant opent een paneel dat open blijft staan terwijl de klant doorloopt. Je ziet wat hij doet, zijn boodschappenlijst met per product de uitkomst (gepakt, uitverkocht, te duur, niet in assortiment), zijn mandje, budget, geduld, wachttijd en klachten. De gekozen klant krijgt een gele ring en een pijl.
- **Medewerkers aanklikken:** paneel met wat de medewerker nu doet, energie, ervaring, wat hij draagt en wat hij vandaag gedaan heeft. Je kunt daar direct de functie wijzigen, opslag geven, trainen, met pauze sturen of ontslaan.
- **Magazijninhoud:** klik op een magazijnstelling, koelcel of vriescel en je ziet per product hoeveel er ligt (alle stellingen samen, de voorraad wordt niet per meubel bijgehouden), de houdbaarheid van de oudste partij en wat er onderweg is.
- **Winkeldieven betrappen:** een dief laadt meer in dan zijn budget en loopt met een volle kar langs de kassa's naar de uitgang. Klik hem aan en kies *Aanspreken op diefstal*: de spullen gaan terug en je int € 50 boete. Zenuwachtige klanten tonen af en toe 👀, maar dat is geen bewijs: een eerlijke klant beschuldigen kost reputatie.
- **Nieuwe functie Beveiliger** (vanaf niveau 3): loopt wacht bij de uitgang en rent achter vluchtende dieven aan.
- **Beveiligingscamera's aangepast:** 60% minder dieven (was 80%) en vluchtende dieven worden rood gemarkeerd met een melding.
- Dieven komen vanaf dag 2 en iets vaker dan voorheen (2,5% van de klanten, was 2%); elke ontsnapte dief wordt nu gemeld. De dagsamenvatting toont hoeveel dieven betrapt en ontsnapt zijn.
- Nieuwe missie: betrap 5 winkeldieven.
- Poppetjes zijn makkelijker aan te klikken (ruimere marge, de dichtstbijzijnde wint).

### 1.0.2 (26-11-2026)

- Eigen favicon: een wit winkelwagentje met boodschappen op een oranjerood vlak. Het icoon zit in het HTML-bestand zelf, dus er is geen los bestand nodig.

### 1.0.1 (25-11-2026)

- Bovenbalk compacter, zodat de knop Start dag ook in een smal venster (vanaf 980 px) in beeld blijft. XP staat nu als percentage in de balk; de exacte stand staat in de tooltip.

### 1.0.0 (25-11-2026)

- Eerste versie.
- Winkel bouwen op een raster: schappen, groentekraam, broodrek, koelingen, vrieskist, kassa's, zelfscankassa's, magazijnstellingen, koel- en vriescel, decoratie en verlichting. Verplaatsen, draaien en verkopen.
- 49 producten in 10 categorieën met inkoopprijs, verkoopprijs, houdbaarheid, populariteit en marge.
- Bestellen bij 4 leveranciers met levertijd, bestelcapaciteit en besteladvies.
- Klanten met boodschappenlijst, budget, voorkeur, geduld en wachttolerantie die zichtbaar door de winkel lopen.
- Bemande kassa's en zelfscankassa's met wachtrijen.
- Personeel: kassamedewerkers, vakvullers, magazijnmedewerkers, schoonmakers en managers met loon, tempo, ervaring, energie en tevredenheid.
- Financiën: omzet, kosten, resultaat, cashflow, grafiek, leningen en faillissement.
- Dagcyclus met openingstijden, weekdagen, seizoenen, pauze en drie snelheden.
- 15 upgrades, 4 winkeluitbreidingen, 4 marketingcampagnes, 13 soorten gebeurtenissen en 27 missies.
- Opslaan, laden, reservekopie, exporteren, importeren en resetten.
