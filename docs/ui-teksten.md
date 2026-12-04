# UI-teksten

## Onboarding via AYLA (web en iOS)

| Onderdeel | Tekst |
| --- | --- |
| Uitnodiging | Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden. |
| Keuzes | Ja, graag / Nee, bedankt |
| Instellingen › Algemeen | Uitleg opnieuw bekijken |
| Bevestiging herstarten | Wil je de uitleg opnieuw bekijken? |
| Uitleg bij bevestiging (iOS) | AYLA laat je in negen stappen zien waar je alles kunt vinden in PAVE en helpt je met je eerste vraag. |
| Uitleg bij bevestiging (web) | AYLA laat je in veertien stappen zien waar je alles kunt vinden in PAVE, hoe de chat werkt en hoe je je eerste vraag stelt. |
| Keuzes bij herstarten | Annuleren / Start uitleg |
| Knoppen | Vorige / Volgende / Overslaan |
| Laatste knop | Naar AYLA |
| Stap | {stap}/14 (web) / {stap}/9 (iOS) |
| Ophalen mislukt | Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw. |
| Opslaan mislukt | Je keuze kon niet worden bewaard. Probeer het opnieuw. |
| Opnieuw proberen | Opnieuw proberen |
| Melding sluiten | Sluiten (toegankelijke naam: Melding sluiten) |

| Stap | Titel | Tekst |
| --- | --- | --- |
| 1 | Welkom bij PAVE | In PAVE verzamel je jouw ontwikkelgegevens, maak je plannen en ontdek je kansen voor studie en werk. We laten je kort zien waar je alles kunt vinden. |
| 2 | Dit is AYLA | AYLA is je AI-assistent binnen PAVE. Ze helpt je met vragen, inspiratie en persoonlijke suggesties op basis van jouw doelen en gegevens. |
| 3 | Dit is je Kluis | Hier bewaar je certificaten, bewijsstukken en andere ontwikkelgegevens. Zo heb je alles op één plek en kun je snel terugvinden wat je nodig hebt. |
| 4 | Dit zijn je vacatures | Hier vind je vacatures die bij je passen. Bewaar interessante vacatures en houd je sollicitaties bij. Zo zie je welke kansen je wilt volgen en hoe je sollicitaties ervoor staan. |
| 5 | Dit is je Plan | In Plan werk je gericht toe naar een doel, zoals een opleiding of sollicitatie. Je kunt hier stappen aanmaken en je voortgang bijhouden. |
| 6 | Dit zijn je berichten | Hier kun je e-mails sturen naar en ontvangen van werkgevers en sollicitanten. Zo houd je contact en vind je gesprekken over sollicitaties op één plek terug. |
| 7 | Dit is je Profiel | In je profiel beheer je welke informatie je over jezelf laat zien. Zo bepaal je zelf wat je deelt en hoe je jezelf presenteert. |
| 8 | Dit zijn je instellingen | Via de instellingen kun je jouw PAVE-omgeving personaliseren. Denk aan voorkeuren, meldingen en hoe jouw dashboard eruitziet. |
| 9 | Beginnen met AYLA | AYLA helpt je op weg met je volgende stap. Kies een voorbeeldvraag om klaar te zetten in de chat. Je kunt de vraag daar aanpassen en versturen, of zelf iets vragen. |

Op web komen na “Dit is AYLA” de vier stappen “Je gesprek met AYLA”, “Stel je vraag”, “Je snelkoppelingen” en “Je eerdere gesprekken”. “Je snelkoppelingen” is stap 5 en licht de knoppen Kluis, Plan en Profiel op het startscherm uit. De teksten staan bij [AYLA-uitleg in de basisrondleiding](#ayla-uitleg-in-de-basisrondleiding-web). Deze uitleg verschijnt alleen in de basisrondleiding, ook na Uitleg opnieuw bekijken. De Kluis is daardoor stap 7, Vacatures stap 8, Plan stap 9, Berichten stap 10, Profiel stap 11, Instellingen stap 12, Meldingen stap 13 en Beginnen met AYLA stap 14. De overzichtsteksten hierboven blijven gelijk.

| Extra stap (web) | Titel | Tekst |
| --- | --- | --- |
| 13 | Dit zijn je meldingen | Hier vind je updates over je gesprekken, werk en bewijs. Open een melding om te lezen wat er is gebeurd of welke actie je kunt uitvoeren. Het cijfer bij de bel laat zien hoeveel meldingen je nog niet hebt gelezen. |

### AYLA-uitleg in de basisrondleiding (web)

| Stap | Titel | Uitleg |
| --- | --- | --- |
| 3 | Je gesprek met AYLA | Vertel waar je hulp bij wilt, bijvoorbeeld een opleiding kiezen, werk zoeken of een plan maken. Je hoeft je vraag niet perfect te formuleren. |
| 4 | Stel je vraag | Typ hier je vraag en verstuur hem met de verzendknop. Je kunt doorvragen op het antwoord van AYLA. Met de plus voeg je een bestand, bewijsstuk of plan toe. |
| 5 | Je snelkoppelingen | Met deze snelkoppelingen open je direct je Kluis, Plan of Profiel. In je Kluis bewaar je bewijs, in Plan werk je aan je doelen en via Profiel kies je wat je deelt. |
| 6 | Je eerdere gesprekken | Via het PAVE-logo linksboven open je het menu of de chatgeschiedenis. Zo vind je eerdere gesprekken terug en kun je een nieuw gesprek beginnen. |

Voorbeeldvragen bij de laatste stap:

- Help me ontdekken welke opleiding of welk werk bij me past.
- Hoe maak ik een plan voor mijn volgende stap?
- Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?

## Statussen van bewijs (web en iOS)

Na een testronde (november 2026) vond een docent de statussen onduidelijk: de app gebruikte "bevestigen" en "verifiëren" door elkaar, en nergens stond wat een status betekent of hoe je verder komt. Daarom gebruiken we voor bewijs **overal één werkwoord: verifiëren**. "Bevestigen" blijft alleen voor inloggen en codes ("Code bevestigen").

| Status (database) | Label | Uiterlijk (iOS) | Uitleg |
| --- | --- | --- | --- |
| `toVerify` | Niet geverifieerd | Grijs, leeg keurmerk | Dit heb je zelf toegevoegd. Nog geen school, opleiding of werkgever heeft gecontroleerd dat het klopt. |
| `toVerify` met een lopende aanvraag | Wordt geverifieerd | Oranje, klokje | Je aanvraag ligt bij {organisatie}. Je krijgt een melding zodra je bewijs is beoordeeld. |
| `verified` | Geverifieerd | Groen, vol keurmerk | Een school, opleiding of werkgever heeft gecontroleerd dat dit klopt. Pas je iets aan, dan moet het opnieuw geverifieerd worden. |
| `rejected` | Afgewezen | Rood, uitroepteken | De organisatie kon niet verifiëren dat dit klopt. Kijk of alles klopt, pas het zo nodig aan en vraag het opnieuw aan. |

| Onderdeel | Tekst |
| --- | --- |
| Knop | Laten verifiëren |
| Knop na afwijzing | Opnieuw laten verifiëren |
| Vraag bij aanpassen van geverifieerd bewijs | Opnieuw laten verifiëren? |
| Na toevoegen | Het staat als Niet geverifieerd in je kluis, tot een school of werkgever het verifieert. |

### Uitleg bij het label (iOS: tik op het label in de bewijsbeschrijving; web: klik)

Naast het label staat een (i). Een tik opent een kleine popup met het label, de uitleg hierboven, de drie stappen (de huidige gemarkeerd) en, als dat de volgende stap is, de knop Laten verifiëren.

| Stap | Titel | Tekst |
| --- | --- | --- |
| 1 | Niet geverifieerd | Je zet het zelf in je kluis. |
| 2 | Wordt geverifieerd | Je vraagt een school, opleiding of werkgever om het te controleren. |
| 3 | Geverifieerd | Zij hebben gecontroleerd dat het klopt. Scholen en werkgevers kunnen erop vertrouwen. |
| 3 (afgewezen) | Afgewezen | Zij konden niet verifiëren dat het klopt. Pas het aan en vraag het opnieuw aan. |

| Onderdeel | Tekst |
| --- | --- |
| Hint voor VoiceOver | Tik voor uitleg |
| Naam van de stappen (VoiceOver) | De stappen van verifiëren |

**Web:** dezelfde woorden (`web/app/utils/vault/vaultMessages.ts`). Het label met de (i) staat op het bewijs zelf; een klik opent dezelfde uitleg met de stappen en de knop Laten verifiëren (`VaultStatusInfo.vue`). Op web heet de hint "Klik voor uitleg" en heet het venster van de aanvraag "Laten verifiëren". Niet geverifieerd is grijs met een leeg keurmerk, alleen Wordt geverifieerd heeft het oranje klokje. Zonder logo toont een kaart een icoon (het soort bestand, anders een gebouw), nooit een letter.

## Verificatieaanvraag (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Titel | Verificatie aanvraag |
| Intro | Laat je bewijs verifiëren. |
| Organisatiegroep | School of opleiding / Bedrijf |
| Organisatieveld | Naam bedrijf |
| Organisatieplaceholder | Kies een organisatie |
| Vestigingsveld | Locatie van het bedrijf |
| Vestigingsplaceholder | Typ of kies een vestigingsplaats |
| Afdelingsveld | Afdeling of opleiding (bij een bedrijf: Afdeling) |
| Afdelingsplaceholder | Kies een afdeling of opleiding (bij een bedrijf: Kies een afdeling) |
| Ontbrekende afdeling | Kies een afdeling of opleiding. |
| Functiefilter (optioneel) | Functie (optioneel) |
| Functieplaceholder | Alle functies |
| Functie: alles tonen | Alle functies — Laat alle personen zien |
| Functie: aantal | 1 persoon / {n} personen |
| Contactveld | Contactpersoon (bij een school: Docent of contactpersoon) |
| Contactplaceholder | Kies één persoon |
| Gekozen persoon | {naam} · {functie} |
| Zoeken | Zoeken |
| Geen organisatie gevonden | Geen organisaties gevonden. Probeer een andere zoekopdracht. |
| Geen vestigingen | Er zijn nog geen vestigingen voor deze organisatie ingesteld. |
| Geen afdelingen | Er zijn geen afdelingen of opleidingen voor deze vestiging. |
| Geen contacten | Er zijn geen actieve contactpersonen voor deze keuze. |
| Laden organisaties mislukt | De organisaties konden niet worden geladen. Probeer het opnieuw. |
| Laden vestigingen mislukt | De vestigingen konden niet worden geladen. Probeer het opnieuw. |
| Laden afdelingen mislukt | De afdelingen of opleidingen konden niet worden geladen. Probeer het opnieuw. |
| Laden contacten mislukt | De contactpersonen konden niet worden geladen. Probeer het opnieuw. |
| Ontbrekende organisatie | Kies een organisatie. |
| Ontbrekende vestiging | Kies een vestigingsplaats. |
| Ontbrekend contact | Kies de persoon die je bewijs kan verifiëren. |
| Knop | Aanvraag versturen |
| Verzenden | Aanvraag versturen… |
| Routeringsuitleg | Je aanvraag gaat naar de gekozen contactpersoon. |
| Succes | Je aanvraag is doorgestuurd. Je krijgt een melding zodra het bewijs is beoordeeld. |
| Ongeldige keuze | Deze organisatie-, vestigings- of contactkeuze is niet meer geldig. Kies de gegevens opnieuw. |
| Al aangevraagd | Voor dit bewijs staat al een verificatieaanvraag open. |

## Beoordelaar heeft geverifieerd (iOS)

| Onderdeel | Tekst |
| --- | --- |
| In plaats van de knoppen, en voorgelezen | Geverifieerd |

## Bewijs uit je wallet (web en iOS, demo)

Een eigen route binnen Bewijs toevoegen, met de stappen Kiezen, Controleren en Toestemming. Op web staat "Demo" ook naast de keuze bij Bewijs toevoegen en staat de demo-uitleg op alle drie de stappen.

| Onderdeel | Tekst |
| --- | --- |
| Keuze bij Bewijs toevoegen | Haal bewijs uit je wallet |
| Uitleg bij die keuze | Diploma's, certificaten en badges die je school of werkgever al ondertekende. Ze komen geverifieerd in je kluis. |
| Titel, met label | Uit je wallet · Demo |
| Stappen | Kiezen / Controleren / Toestemming |
| Kiezen, bovenaan | Kies wat je in je kluis zet. Het komt erin als Geverifieerd, omdat je school of werkgever het al ondertekende. |
| Kiezen, onderaan | Dit is een demo: de wallet en de controle zijn nagemaakt, met verzonnen bewijs. Er gaat niets naar of uit een echte wallet. |
| Laden (voorgelezen) | Je wallet openen… |
| Alles al in de kluis | Alles uit je wallet staat al in je kluis. |
| Kaart, voorgelezen (web) | Gekozen / Niet gekozen / In je kluis |
| Knop zonder keuze | Kies eerst iets |
| Knop | Voeg {n} toe |
| Controleren, bovenaan | PAVE kijkt bij elk bewijsstuk of het echt is: wie het ondertekende, of die uitgever bekend is en of het nog geldt. |
| Label op de kaart tijdens de controle | Controleren (wordt Geverifieerd) |
| Regel op de kaart | Handtekening controleren… / Uitgever opzoeken… / Kijken of het nog geldt… |
| Knop tijdens de controle | Controleren… |
| Toestemming, titel | In je kluis |
| Toestemming, onder de titel | 1 bewijsstuk staat geverifieerd in je kluis. / {n} bewijsstukken staan geverifieerd in je kluis. |
| Toestemming, kaart | Ayla mag dit bewijs bekijken en gebruiken / Ayla mag deze bewijsstukken bekijken en gebruiken |
| Knop | Klaar |
| Bron bij het bewijs | Uit je wallet (demo) |
| Wallet laadt niet | Je wallet kon niet geopend worden. Probeer het zo nog eens. |
| Functie staat nog niet aan | De demowallet staat nog niet aan. Vraag het team om de functie vault-wallet te zetten. |
| Toevoegen mislukt | Het lukte niet om dit in je kluis te zetten. Probeer het zo nog eens. |
| Knop na een fout | Opnieuw proberen |

## Status van een aanvraag in de kluis (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Label terwijl een aanvraag loopt | Wordt geverifieerd |
| Uitleg terwijl een aanvraag loopt | Je aanvraag ligt bij {organisatie}. Je krijgt een melding zodra je bewijs is beoordeeld. |
| Uitleg zonder organisatie | Je aanvraag is verstuurd. Je krijgt een melding zodra je bewijs is beoordeeld. |
| Kop boven de reden | Reden van {organisatie} (zonder organisatie: Reden van afwijzing) |
| Knop na afwijzing | Opnieuw laten verifiëren |

## Aanvraag afwijzen (iOS, beoordelaar)

| Onderdeel | Tekst |
| --- | --- |
| Titel | Aanvraag afwijzen |
| Vraag | Waarom wijs je {bewijs} af? |
| Placeholder | Bijvoorbeeld: De datum op het certificaat klopt niet met je stageperiode. |
| Uitleg | De lerende ziet deze reden bij het bewijs in de kluis en kan daarna opnieuw een aanvraag doen. |
| Knoppen | Annuleren / Afwijzen / Bezig… |
| Reden ontbreekt | Schrijf waarom je de aanvraag afwijst. |
| Al beoordeeld | Deze aanvraag is al beoordeeld of niet meer beschikbaar. Vernieuw je meldingen. |
| Detail laden mislukt | Opnieuw proberen |

## Meldingen verwijderen (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Veegactie en menu | Verwijderen |
| Menu bij een ongelezen melding | Markeer als gelezen |
| Balk na verwijderen | Melding verwijderd · Ongedaan maken |
| Link onderaan de lijst | Recent verwijderd {aantal} |
| Hint bij beslissingen | Bekijk bewijs |
| Titel prullenbak | Recent verwijderd |
| Uitleg prullenbak | Verwijderde meldingen blijven 7 dagen staan. Daarna zijn ze definitief weg. |
| Per melding | Nog 1 dag / Nog {n} dagen |
| Terugzetten (tik, veeg, menu) | Terugzetten |
| Prullenbak leeg | Niets verwijderd — Meldingen die je verwijdert, staan hier nog een week. |
| Verwijderen mislukt | De melding kon niet worden verwijderd. Probeer het opnieuw. |
| Terugzetten mislukt | De melding kon niet worden teruggezet. Probeer het opnieuw. |

## E-mail in Meldingen (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Kaart in Meldingen | Je e-mail ook hier? — Koppel iCloud Mail en beantwoord e-mails als een chat. · Koppel |
| Menu (⋯) | E-mailaccount koppelen / E-mailaccounts |
| Soort melding | E-mail |
| Scherm | E-mail |
| Kopjes | E-mailaccount koppelen / Gekoppeld |
| iCloud | iCloud Mail — Je @icloud.com-adres, ook in Mail op je Mac |
| Uitleg | Je e-mails verschijnen bij je meldingen. Je kunt ze daar lezen en beantwoorden. |
| Privacy | PAVE haalt je e-mail live op bij je provider en bewaart die niet op een server. Je inloggegevens staan alleen in de sleutelhanger van deze iPhone en blijven daar tot je ontkoppelt. |
| iCloud koppelen, titel | iCloud Mail koppelen |
| iCloud koppelen, kopje | Je iCloud-e-mailadres en een app-specifiek wachtwoord |
| iCloud koppelen, uitleg | Je doet dit maar één keer: PAVE onthoudt het veilig op deze iPhone. Gebruik niet je gewone Apple-wachtwoord. Maak in je browser bij account.apple.com › Inloggen en beveiliging › App-specifieke wachtwoorden een nieuw wachtwoord voor PAVE en plak het hier. · Ga naar account.apple.com |
| Knoppen | Annuleren / Koppelen / Bezig… / Ontkoppelen |
| Ontkoppelen, vraag | {adres} ontkoppelen? |
| Ontkoppelen, uitleg | PAVE vergeet je wachtwoord. Je e-mails blijven gewoon in je mailbox. Trek het app-specifieke wachtwoord ook in bij account.apple.com als je het niet meer gebruikt. |
| Filter, kopje | Welke e-mails zie je? |
| Filter | Je ziet alleen gesprekken met mensen die je eerder mailde of die in je contacten staan. Nieuwsbrieven en automatische berichten komen er niet in. |
| Contacten | Gebruik ook je contacten / Mensen uit je contacten komen er ook in / PAVE mag niet in je contacten kijken. Je kunt dat aanzetten in de Instellingen van je iPhone. |
| Vraag van iOS (contacten) | PAVE kijkt welke e-mails van mensen uit je contacten komen, zodat alleen die bij je meldingen staan. Je contacten blijven op je iPhone. |
| Menu ⋯ in Meldingen | Nieuw bericht — Alles als gelezen markeren · Recent verwijderd — E-mailaccounts |
| Tabbladen in Meldingen | Alles · Gesprekken (e-mail) · Bewijs |
| Banner bij nieuwe e-mail | {foto} {naam} · nu / {begin van het bericht} |
| Leeg, Gesprekken | Geen gesprekken — E-mails van mensen die je kent staan hier. Begin een gesprek via ⋯ › Nieuw bericht. (zonder account: Koppel je e-mail via ⋯ om je gesprekken hier te zien.) |
| Leeg, Bewijs | Niets over je bewijs |
| E-mailrij | {naam} · {tijd} / {onderwerp} / {laatste bericht} (eigen bericht: Jij: …, alleen een bestand: Bijlage / {n} bijlagen) |
| Nieuw bericht | Nieuw bericht · Aan (naam@voorbeeld.nl) · Kies uit Contacten · Onderwerp · Je bericht · Bijlage toevoegen · Annuleren / Verstuur / Bezig… |
| Nieuw bericht, onder Aan | Je verstuurt vanaf {adres}. |
| Gesprek, tijd tussen berichten | Vandaag 21:59 / Gisteren 14:02 / di 14:02 / 24 nov. 14:02 |
| Onder je laatste bericht | Verstuurd |
| Antwoordveld | Bericht |
| Plusknop (bijlage) | Foto's / Bestand / Uit kluis halen |
| Uit kluis halen | Uit kluis halen · Voeg toe ({aantal}) · {soort} · {n} bestand(en) |
| Kluis zonder bestanden | Geen bestanden in je kluis — Voeg eerst bewijs met een document toe aan je kluis. |
| Kluisbestand ophalen mislukt | {bestand} kon niet uit je kluis worden gehaald. Probeer het opnieuw. |
| Info (tik op de naam) | Info · Foto's · Bestanden · Gesprekken |
| Info, groep | {n} mensen · Mensen |
| Vastzetten (vegen naar rechts, vasthouden) | Vastzetten / Losmaken |
| Gesprek verwijderen (vegen naar links, vasthouden) | Verwijderen · balk: Gesprek verwijderd · Ongedaan maken |
| Bericht vasthouden | Antwoord / Allen antwoorden / Doorsturen / Kopiëren / Bekijk opgemaakt / Verwijderen |
| Bijlage vasthouden | Openen / Bewaar in kluis / Doorsturen / Verwijderen |
| Kluisknop naast een bijlage | {bestand} bewaren in je kluis (opent Bewijs toevoegen met het bestand erin) |
| Aan wie je antwoordt (alleen na Antwoord of Allen antwoorden) | Aan: iedereen / Aan: {naam} · Aan iedereen / Alleen aan {naam} · Terug naar antwoorden aan iedereen |
| Menu ⋯ in een gesprek | Laat Ayla samenvatten / Laat Ayla een antwoord voorstellen · Gesprek doorsturen / Dempen / Dempen opheffen / Vergrendelen / Ontgrendelen |
| Gedempt | Gedempt · Je krijgt geen banner voor dit gesprek. |
| Vergrendeld gesprek (rij, banner) | Vergrendeld gesprek · E-mail |
| Vergrendeld, pincode | Typ je pincode om dit gesprek te openen. · eerste keer: Kies 4 cijfers. Daarmee open je je vergrendelde chats en e-mails. |
| Vergrendelen, titel | Gesprek vergrendelen |
| Doorsturen | Doorsturen · Doorgestuurd bericht / Doorgestuurd gesprek · {n} berichten · {naam of Jij} · {n} bijlage(n) · Je bericht (mag leeg) · Bijlagen ophalen… |
| Doorsturen, bijlagen mislukt | De bijlagen konden niet worden opgehaald. Je kunt het bericht zonder ze doorsturen. |
| Doorgestuurde tekst | ---------- Doorgestuurd bericht ---------- / Van: / Datum: / Onderwerp: / Aan: / Cc: |
| Opgemaakt bekijken | Bekijk opgemaakt · Klaar |
| Afbeeldingen in opgemaakte mail | Afbeeldingen staan uit, zodat de afzender niet ziet dat je de mail opent. · Laden |
| ✨ in het antwoordveld (leeg veld) | Vraag Ayla · Stel een antwoord voor / Vat samen · tijdens schrijven: Ayla schrijft een antwoord… |
| ✨ in het antwoordveld (met tekst) | Beter formuleren met Ayla — Ayla maakt van je tekst een net antwoord op deze mail |
| Ayla, toestemming (eenmalig) | De mail aan Ayla laten zien? — Hiervoor gaat de tekst van dit gesprek naar Ayla, met de namen en adressen erin. Ze gebruikt hem alleen hiervoor; er komt geen chat van bij je chats. Ayla kan fouten maken, dus lees na wat ze schrijft. · Vraag Ayla / Annuleren |
| Samenvatting | Samenvatting van Ayla · {tekst} · Ayla kan fouten maken. · Samenvatting sluiten |
| Ayla niet beschikbaar | Ayla kon nu niet helpen. Probeer het opnieuw. |
| Terugzetten mislukt (e-mail) | Terugzetten lukte niet — Dit gesprek staat niet meer in de prullenmand van iCloud. Het is definitief verwijderd en kan niet meer terug. |
| Melding op het toestel (nieuwe e-mail) | {naam} / {onderwerp} · vergrendeld: Nieuwe e-mail / In een vergrendeld gesprek |
| Bericht verwijderen, vraag | Dit bericht verwijderen? — Het gaat naar de prullenmand van je iCloud-mailbox. Daar kun je het in Mail nog terugzetten. · Verwijderen / Annuleren |
| Info, leeg | Nog geen foto's gedeeld. / Nog geen bestanden gedeeld. |
| Geen onderwerp | (niets: de onderwerpregel valt weg; bij Info staat dan het begin van het laatste bericht) |
| Gesprek weg | Gesprek niet gevonden — Het staat niet meer in je mailbox. |
| Hotmail- of Outlook-adres | Dit is een Hotmail- of Outlook-adres. PAVE werkt alleen met iCloud Mail: een @icloud.com-, @me.com- of @mac.com-adres. |
| iCloud met ander adres | iCloud Mail werkt alleen met een @icloud.com-, @me.com- of @mac.com-adres. Je gewone Apple-inlogadres werkt hier niet als het van een andere provider is. |
| Verkeerd wachtwoord | Het e-mailadres of het app-specifieke wachtwoord klopt niet. |
| Toegang verlopen | Je toegang tot je e-mail is verlopen. Koppel je account opnieuw. |
| Geen verbinding | Je e-mail kon niet worden opgehaald. Controleer je internetverbinding en probeer opnieuw. |
| Te grote bijlage | {bestand} is te groot om te versturen. Kies een kleiner bestand. |
| Versturen mislukt | Je antwoord kon niet worden verstuurd. Probeer opnieuw. |

## Meldingen en laten verifiëren (web)

Web doet hetzelfde als iOS, met dezelfde teksten (zie de iOS-secties hierboven). Wat op web anders staat:

| Onderdeel | Tekst |
| --- | --- |
| Indeling | De lijst links, de geopende melding rechts (op een klein scherm één tegelijk). Een gesprek opent meteen de chat. |
| Groepen | Actie nodig ({aantal}) / Vandaag / Deze week / Eerder |
| Gesprek met meer meldingen | Ayla · {n} berichten |
| Tabbladen | Alles / Gesprekken (e-mail) / Werk / Bewijs, zoals iOS — Zoek in meldingen |
| Van de beurs | Inklapbaar (Van de beurs · {n}) — Gesprek: {vacature} · {werkgever} · {moment} · Kan niet / Ik kom — Je hebt gezegd dat je komt. · Zet in je agenda (.ics) |
| Leeg (lerende) | Je bent helemaal bij — Zodra een organisatie je bewijs beoordeelt, zie je dat hier. |
| Leeg (beoordelaar) | Je bent helemaal bij — Nieuwe verificatieaanvragen en beslissingen verschijnen hier. |
| Na beoordelen | Je hebt het bewijs geverifieerd. / Je hebt de aanvraag afgewezen. |
| Banner bij een nieuwe melding | {titel} — {wie of wat} (of: Nieuwe melding), met ✕ Sluiten |
| Bel | Cijfer met het aantal ongelezen, 9+ boven de negen |
| Kaart bovenaan Meldingen | Een seintje bij nieuwe meldingen? — Je ziet het ook als PAVE in een ander tabblad staat. Alleen de titel, nooit je bewijs. — Niet nu / Zet aan |
| Kaart als de browser blokkeert | Meldingen staan uit in je browser — Zet ze aan in de instellingen van je browser. |
| Instellingen › Meldingen | Seintje bij nieuwe meldingen — Een melding van je browser als je bewijs is beoordeeld of er een verificatieaanvraag binnenkomt, ook als PAVE in een ander tabblad staat. Er staat alleen een titel in, nooit je bewijs of je gesprekken. |
| Onder de schakelaar | Dit werkt zolang PAVE ergens in je browser open staat. Het geldt alleen voor deze browser. |
| Laten verifiëren: organisatie zoeken | Organisatie kiezen — Organisatie, plaats of adres — Alles / Onderwijs / Bedrijven / Overheid / Overig — één rij per vestiging (McDonald's · Westermarkt, Tilburg, met adres) — Gereed |
| Laten verifiëren: organisatie | Zoek een organisatie of plaats / Kies een vestiging van {naam} / Andere zoeken — Bij deze vestiging kan niemand dit soort bewijs verifiëren. — Zoek op naam of functie — filters Afdeling en Functie (op naam, alleen van deze vestiging) — met profielfoto's |
| Laten verifiëren: lijsten | Meer laden ({getoond} van {totaal}) |
| Persoon mag het niet | Deze persoon mag dit soort bewijs niet verifiëren. Kies iemand anders. |
| Melding na een beslissing (web) | {organisatie} heeft je bewijs geverifieerd. Het staat nu als Geverifieerd in je kluis. / {organisatie} kon je bewijs niet verifiëren. Lees de reden, pas het zo nodig aan en laat het opnieuw verifiëren. |

### Taal en lettertype (web)

Zoals iOS (Instellingen › Taal, Instellingen › Weergave › Lettertype). Web vertaalt met dezelfde tabel als de app
(`web/scripts/translations-from-ios.mjs` → `web/public/i18n/en.json`, `pap.json`), aangevuld met de web-eigen teksten in
`web/public/i18n/web-en.json` en `web-pap.json` (`node web/scripts/untranslated-texts.mjs` toont wat nog ontbreekt).
Wat mensen zelf maakten staat in de code met `translate="no"` en blijft zoals het is.
Een tekst met een waarde erin staat in de code als hele zin per geval (zoals op iOS), zodat elke zin in de tabel staat.
Datums volgen de taal (Engels: en-NL; Papiamentu: de Nederlandse vorm van Curaçao, zoals iOS). Wat op je cv en in je
brief staat (titels, omschrijvingen, perioden, de brief zelf) is van jou en blijft in de taal waarin het staat; de koppen
van het cv vertalen wel mee.

| Onderdeel | Tekst |
| --- | --- |
| Taal | Nederlands / English / Papiamentu (elk in de eigen taal, met vlag) — PAVE verandert meteen van taal. … — Deze keuze volgt je account op al je apparaten. (zonder kolom: Deze keuze geldt alleen voor deze browser.) |
| Lettertype | PAVE / Systeem / Rond / Schreef / Leesbaar, elk met "Aa" — Leesbaar is Atkinson Hyperlegible: letters die je minder snel door elkaar haalt. Je keuze blijft in deze browser. |

### Plan (web)

Zoals iOS (PlanScreen, PlanDetailView, PlanEditor, PlanStepProposalSheet, VacancyPlanLink, ProjectPlansList): Actief /
Voltooid, Nieuw plan met dezelfde sjablonen (Leeg plan, Stappen van Ayla, …), per stap een menu (Bespreken met Ayla,
Afronden, Hier verder, Nog te doen, Overslaan, Open je kluis/profiel/Meldingen, Omhoog/Omlaag, Stap aanpassen), Project,
Gesprekken met Ayla, en "Maak een plan voor deze vacature" op een vacature. Niet op web: toegangsscherm en Dynamic Bar.

In plaats van de Dynamic Bar staan op web de stappen van het plan in het chatpaneel, op de plek van de chats. Vraag je Ayla om een plan, dan maakt ze het meteen, zoals op iOS (geen kaart, geen extra vraag).

| Onderdeel | Tekst |
| --- | --- |
| Pil boven de stappen | Chats (VoiceOver: Naar je chats) — in de chats terug: Stappen (VoiceOver: Naar de stappen van {plannaam}) |
| Terwijl Ayla het plan maakt | Ayla maakt je plan… |
| Per stap | {datum, als de stap klaar is: 15 jan 2024, 09:00} / {titel} / {omschrijving, of de soort stap} — zonder stappen: Dit plan heeft nog geen stappen. |
| Rondje (VoiceOver en tooltip) | {titel}: nog te doen / nu bezig / afgerond / overgeslagen — Afronden of Nog te doen |
| Stap klaar (voorgelezen) | Stap afgerond: {stap} |
| Voorstel van Ayla onder haar antwoord | Zo haal je je doel beter · {plannaam} — Nieuwe stap · na {stap} / aan het begin, Kan weg, Verplaatsen — Nog niet / Pas plan aan — daarna: Plan aangepast · Open plan |
| Plan toevoegen (plusje en de rij onder het tekstveld) | Kies een plan — Ayla helpt je in deze chat met de stappen van het plan. — Nu in deze chat — Nieuw plan (het formulier van Plan) — Uit plan halen |
### E-mail in Meldingen (web)

Zoals iOS: je eigen iCloud Mail, gesprekken als chat in Meldingen. Een browser kan geen IMAP of SMTP, dus de webserver
(`web/server/api/email`) logt in namens de lerende. Het app-specifieke wachtwoord staat versleuteld (AES-256-GCM, sleutel
`NUXT_EMAIL_SECRET`, alleen op de webserver) in `email_accounts`; de mails zelf worden nergens bewaard.

| Onderdeel | Tekst |
| --- | --- |
| Kaart bovenaan Meldingen | Je e-mail ook hier? — Koppel iCloud Mail en beantwoord e-mails als een chat. — Koppel / ✕ Niet nu |
| Werkbalk | Nieuw bericht (als er een account is) / E-mail |
| Koppelen | E-mailaccount koppelen — E-mailadres — App-specifiek wachtwoord — Ga naar account.apple.com — Koppelen |
| Privacy (web) | PAVE haalt je e-mail live op bij iCloud en bewaart je e-mails niet. Je app-specifieke wachtwoord wordt versleuteld opgeslagen, zodat PAVE je e-mail ook in de browser kan ophalen. Als je ontkoppelt, wordt het gewist. |
| Ontkoppelen | Ontkoppelen? — PAVE wist je wachtwoord. Je e-mails blijven gewoon in je mailbox. … |
| Gesprek | Aan iedereen / Alleen aan {naam} — Aan: {namen} — Bericht — Versturen (⌘/Ctrl + Enter) |
| Verwijderen | Dit gesprek verwijderen? — Het gaat naar de prullenmand van je iCloud-mailbox. … — Gesprek verwijderd · Ongedaan maken |
| Nieuw bericht | Aan (meerdere met een komma) — Onderwerp — Je bericht — Bijlage toevoegen — Je verstuurt vanaf {adres}. — Verstuur |
| Nog niet op web | Vastzetten, dempen, vergrendelen met je pincode, doorsturen, hulp van Ayla, bewijs uit de kluis meesturen, inspreken, contacten van je telefoon |

## Vacatures in de Ayla-chat (iOS)

Vacatures staan niet in het menu. Je zoekt ze in de chat met Ayla; ze openen in een paneel over de chat, net als de kluis.

| Onderdeel | Tekst |
| --- | --- |
| Kaart in de chat | 1 vacature gevonden / {n} vacatures gevonden |
| Titel paneel | Vacatures |
| Uitleg paneel | Vraag Ayla hieronder iets over deze vacatures. |
| Tabs | Gevonden {n} / Bewaard {n} |
| Knoppen | Bewaren / Bewaard / Vraag Ayla |
| Vacature (titel) | Vacature |
| Stukje tekst | Uit de vacaturetekst |
| Uitleg bij het stukje (Adzuna, Jooble) | Een stukje van de tekst, zoals {Adzuna/Jooble} het geeft. De hele vacature lees je bij de werkgever. |
| Uitleg bij het stukje (internet) | Een stukje van de pagina waar Ayla deze vacature vond. Controleer de hele vacature op die site. |
| Wat past | Past bij jou |
| Wat ontbreekt | Wat je nog mist |
| Uitleg vergelijking | Ayla vergeleek je kluis met een stukje van de vacaturetekst. Het is een inschatting, geen oordeel. |
| Nog niet vergeleken | Ayla heeft deze vacature nog niet met je kluis vergeleken. Vraag het haar hieronder. |
| Link naar de werkgever | Lees de hele vacature |
| Bron | Vacatures via Adzuna / Vacatures via Jooble / Gevonden op internet |
| Bewaard leeg | Nog niets bewaard - Tik op Bewaren bij een vacature om hem hier terug te vinden, ook op je andere apparaten. |
| Gevonden leeg | Nog geen vacatures - Vraag Ayla hieronder bijvoorbeeld: zoek vacatures die bij me passen. |
| Vraag bij een ontbrekende vaardigheid | Hoe kan ik {vaardigheid} halen voor {functie} bij {bedrijf}? |
| Bewaren mislukt | Bewaren lukte niet. Probeer het opnieuw. |
| Laden mislukt | Je bewaarde vacatures konden niet worden geladen. |
| Ayla zoekt (één regel, waar "Ayla denkt na…" staat) | Ayla zoekt vacatures: {zoekwoorden} (en {verwante functie}) in {plaats}… |
| Ayla vergelijkt (met gekozen gegevens) | Ayla vergelijkt {n} vacatures met wat je koos… |
| Vraag om de kluis (iPhone) | Ja / Kies zelf / Nee |
| Ayla als je zelf wilt kiezen | Kies maar. Ik gebruik alleen wat je kiest. |
| Bol terwijl je met de hand kiest | Ayla wacht tot je klaar bent |
| Na "Kies zelf" (jouw bericht) | Gebruik het item dat ik koos. / Gebruik de {n} gegevens die ik koos. |
| Boven de gevonden vacatures | Gezocht op: {zoekwoorden} (en {verwante functie}) in {plaats} |
| Welke gegevens Ayla gebruikte (rij) | Uit je kluis: {categorieën} / Met {n} gekozen gegevens / Met 1 gekozen item / Zonder je kluis |
| Rechts in die rij | Wijzig / Kies |
| Op de kaart | {n} van {m} vaardigheden passen |
| Datum in de vacature | Geplaatst op {dag} {maand} |
| Ayla vergelijkt (met kluis) | Ayla vergelijkt {n} vacatures met je kluis… |
| Ayla bekijkt (zonder kluis) | Ayla bekijkt {n} vacatures… |

## Iets doen met een vacature (iOS, chat en praten met Ayla)

Onder een vacature staan vier acties. Tik je erop, dan komt de vraag als jouw bericht in de chat en antwoordt Ayla. Vergelijken doe je door 2 of 3 vacatures te kiezen.

| Onderdeel | Tekst |
| --- | --- |
| Knoppen | Wat mis ik? / Solliciteren / Oefen gesprek / Vergelijk |
| Vergelijk gekozen | Gekozen |
| Knop met 2 of 3 gekozen | Vergelijk {n} vacatures |
| Met 1 gekozen | Kies nog een vacature om te vergelijken |
| Al 3 gekozen | Je kunt er 3 tegelijk vergelijken |
| Jouw bericht: vergelijken | Vergelijk {functie} bij {bedrijf} met {functie} bij {bedrijf}. Welke past het best bij mij? |
| Jouw bericht: wat mis ik | Wat mis ik nog voor {functie} bij {bedrijf}, en hoe kom ik daar? |
| Jouw bericht: solliciteren | Help me solliciteren op {functie} bij {bedrijf}. |
| Jouw bericht: oefenen | Oefen een sollicitatiegesprek met mij voor {functie} bij {bedrijf}. |
| Tijdens het oefenen | Oefengesprek · {bedrijf} / Stoppen |
| Jouw bericht bij Stoppen | Ik wil stoppen met oefenen. |

## Bewijs toevoegen vanuit de chat (web en iOS)

Besloten op 2026-11-24: de conceptkaart van iOS met de keuzes van web. Ayla bouwt het bewijs op in een kaart; daaronder kies je hoe het de kluis in gaat. Zonder logo of omslag vraagt PAVE daarna eerst die, en pas als dat klaar is hoort Ayla dat het in de kluis staat.

| Onderdeel | Tekst |
| --- | --- |
| Knoppen onder de kaart | Zet in de kluis / Zelf invullen |
| Zet in de kluis | Gaat er meteen in met wat Ayla invulde (op web: "Ayla vult het in"); mist er iets, dan opent het formulier |
| Zelf invullen | Het formulier, leeg, met de bestanden uit de chat |
| Geen logo en geen omslag | Ayla vond geen logo of omslag. Wil je er zelf een kiezen? |
| Geen logo | Ayla vond geen logo. Wil je er zelf een kiezen? |
| Geen omslag | Nog geen omslag. Wil je er een kiezen? |
| Knoppen daarbij | Logo kiezen / Omslag kiezen / Klaar |
| Afbeelding lukt niet | Die afbeelding kon niet bij je bewijs worden gezet. Kies een JPG of PNG. |
| Wat Ayla daarna hoort | Toegevoegd aan mijn kluis: {titel}. |

## Cv en motivatiebrief (iOS, vanuit een vacature)

"Solliciteren" bij een vacature opent eerst een galerij met ontwerpen, al ingevuld met je eigen gegevens. Daarna kies je wat erin komt: Ayla's voorstel voor deze vacature staat al aangevinkt, met per bewijsstuk waarom, en mikt op één pagina. Dan kies je hoe je begint: Ayla vult het in, of je vult het zelf in (je profiel en brief schrijf je dan zelf, met hints). Daarna pas je elk onderdeel aan door erop te tikken; via Inhoud kies je opnieuw wat erop staat. Ayla schrijft alleen met het bewijs dat ze mag bekijken. Cv en brief hebben altijd hetzelfde ontwerp.

Het cv volgt wat op een cv gebruikelijk is: elk onderdeel met het nieuwste bovenaan, bij een diploma of certificaat alleen de naam, de school en het jaar, en een beschrijving alleen bij werk en projecten. Past het niet op één A4, dan loopt het door op een volgende pagina; een blok wordt nooit doormidden geknipt.

| Onderdeel | Tekst |
| --- | --- |
| Galerij | Kies een ontwerp / Voor {functie} bij {bedrijf}. Al ingevuld met jouw gegevens; wisselen kan later altijd. / Gebruik {ontwerp} |
| Filters | Alle / Met foto / Zakelijk / Creatief / Minimalistisch / Elegant |
| Ontwerpen, van eenvoudig naar uitgesproken | Helder / Kader / Lijn / Salie / Nacht / Zuil / Tegel / Koraal / Kring / Schuin |
| Kleuren | PAVE / Salie / Oceaan / Petrol / Nacht / Koraal / Roos / Lavendel / Zwart-wit |
| Mijn sollicitatie (opent als je al een cv voor de vacature hebt) | Mijn sollicitatie / {functie} · {bedrijf} / Status: Concept, Verstuurd, Gesprek, Aanbod, Afgewezen / Dit houd je zelf bij. PAVE stuurt niets naar het bedrijf. / Deadline / Notitie / Bijvoorbeeld: contactpersoon of wat je nog wilt doen / Je cv en brief / Cv bewerken / Brief bewerken / Laatst gewijzigd op {datum} |
| Herinneringen en geschiedenis (in Mijn sollicitatie) | Herinner me / Je krijgt een melding de dag voor je deadline en een week nadat je Verstuurd zet. De meldingen blijven op dit toestel. / Meldingen staan uit voor PAVE. Zet ze aan in de Instellingen van je iPhone om herinneringen te krijgen. / Geschiedenis / {status} · {datum} |
| Delen vanuit cv en brief (knop Delen in de editor, blok in Mijn sollicitatie) | Delen / Delen met {bedrijf} / Je kiest zelf wat {bedrijf} ziet en hoe lang. Je kunt het altijd pauzeren of intrekken. / Deel met {bedrijf} / Nog een keer delen / Terug naar je sollicitatie (na het delen) / Zet je sollicitatie op Verstuurd? / Je hebt gedeeld met {bedrijf}. Dit houd je zelf bij; PAVE stuurt niets naar het bedrijf. / Op Verstuurd zetten / Niet nu. Vanuit de editor staat alleen het document aan dat je bekijkt; vanuit Mijn sollicitatie de brief alleen als die tekst heeft. |
| Terug en stoppen in de studio | Pijl terug: Terug naar je sollicitatie / Brief (in de schakelaar Cv – Brief) / Stoppen met deze sollicitatie? / Je gekozen ontwerp en inhoud worden niet bewaard. / Stoppen / Doorgaan |
| Na een taak voor je sollicitatie (in de Ayla-chat) | Terug naar je sollicitatie bij {bedrijf} |
| Deadline | Vandaag / Morgen / Over {n} dagen / Verlopen, {n} dag(en) geleden |
| Meldingen | Morgen is de deadline / Vandaag is de deadline: Je sollicitatie voor {functie} bij {bedrijf} staat nog op concept. / Al iets gehoord?: Je solliciteerde een week geleden op {functie} bij {bedrijf}. Zet de status bij als er nieuws is. |
| Menu Vacatures (iOS, onder Kluis) | Vacatures / Wat Ayla laatst vond, wat je bewaarde en je sollicitaties. / Vraag Ayla om vacatures te zoeken die bij je passen. Wat ze vindt, staat daarna ook hier. / Zoek met Ayla |
| Deadline uit de vacature | In de vacature staat een sluitingsdatum / “{zin uit de vacature}” / Gebruik {datum} als deadline / Zet in je agenda (agenda-item: Deadline sollicitatie {functie} bij {bedrijf}, notitie: Bijgehouden in PAVE.) |
| Op Ayla's start | Je deadline is vandaag / Je deadline is morgen / Je deadline is over {n} dagen, met {functie} bij {bedrijf} |
| Tabblad Sollicitaties (in het vacaturepaneel, naast Gevonden en Bewaard) | Sollicitaties / Concept · {n}, Verstuurd · {n}, Gesprek · {n}, Aanbod · {n}, Afgewezen · {n} / Gewijzigd op {datum} / Nog geen sollicitaties / Tik bij een vacature op Solliciteren, of maak er zelf een. Hier houd je bij hoe het ermee staat. / Nieuwe sollicitatie / (lang indrukken) Verwijder sollicitatie / Sollicitatie bij {bedrijf} verwijderen? / Je cv, brief en wat je bijhield gaan weg van deze iPhone. Wat je al deelde, beheer je bij Profiel. |
| Volgende stappen | Volgende stappen / {n} eis(en) staan nog niet op je cv / Wat kan ik doen? / Oefen het gesprek / Alles wat de vacature vraagt staat op je cv. |
| Wat komt erin | Wat komt erin? / Ayla's voorstel voor {functie} bij {bedrijf}. Zet aan of uit wat je wilt laten zien. / (in de editor) Zet aan of uit wat op je cv staat. |
| Lengte | Past op 1 pagina / {n} pagina's / Maak passend op 1 pagina / Terug naar Ayla's voorstel |
| Waarom aan of uit | Past bij {vaardigheid} en {vaardigheid} / Loopt nog / Recent / Hoort op elk cv / Lang geleden en past minder bij deze vacature / Uit, zodat je cv op 1 pagina past |
| Bij een bewijsstuk | (de status uit de kluis) / Ayla mag dit niet bekijken en schrijft er niet over |
| Wat de vacature vraagt (ingeklapt, tik om te openen) | Wat de vacature vraagt / {n} van de {m} staan op je cv / {n} van de {m} staan op je cv, {k} kun je aanzetten |
| Per eis | Staat op je cv bij {titel} / Staat op je cv bij {titel} en {n} andere / Staat bij je vaardigheden, zonder bewijs erachter / Staat in je kluis, maar niet op je cv (met de knop Zet aan) / Staat nog niet in je kluis |
| Nadruk | Waar wil je de nadruk op leggen? / Hoeft niet. Ayla legt hier de nadruk op in je profiel en brief, voor zover je bewijs dat laat zien. / Bijvoorbeeld: samenwerken met klanten |
| Hoe beginnen | Zelf invullen / Ayla vult het in / Ayla gebruikt alleen de {n} bewijsstukken die ze mag bekijken. |
| Hints (alleen tijdens bewerken, niet in de pdf) | Schrijf hier in 2 of 3 zinnen wie je bent en wat je zoekt. / Waarom deze vacature en dit bedrijf? / Wat breng je mee? Noem een voorbeeld uit je kluis. / Sluit af en nodig uit tot een gesprek. / Telefoon / Woonplaats (zolang die leeg zijn) |
| Meer dan één pagina | Je cv is {n} pagina's. Eén pagina leest het prettigst. (met de knop Maak passend op 1 pagina) / Je brief is {n} pagina's. Een brief past het best op één pagina. / Pagina {n} van {totaal} (VoiceOver) |
| Bovenaan | Cv / Motivatiebrief |
| Knoppen | Ontwerp / Inhoud (cv) / Alinea (brief) / Ayla schrijft / Klaar |
| Ontwerp | Sjabloon / Kleur / Profielfoto tonen / Vinkje bij geverifieerd bewijs / Onderdelen |
| Geverifieerd op het cv | (onderaan de laatste pagina) In PAVE geverifieerd door de organisatie zelf. / Op je cv staat een vinkje bij bewijs dat door de organisatie is geverifieerd. Pas je de titel, organisatie of periode aan, dan vervalt het vinkje. / Er staat nog geen geverifieerd bewijs op je cv. |
| Ayla vraagt door | Ayla heeft 1 vraag / Ayla heeft {n} vragen / Vragen van Ayla / Je antwoord komt in dat onderdeel van je cv. Ayla gebruikt alleen wat je hier schrijft en wat ze al mocht bekijken. / Bij {titel} / Je antwoord, in één zin / Verwerk in je cv / Sla over / Verwerkt in je cv / Ongedaan maken / Ayla heeft nu geen vragen. / Laat Ayla doorvragen / Ayla leest je cv… |
| Antwoord in de kluis | Bewaar ook in je kluis / Bewaard in je kluis / Je antwoord komt bij de beschrijving van dit bewijsstuk. / Dit bewijsstuk is geverifieerd. Als je het aanvult, moet het opnieuw geverifieerd worden en vervalt het vinkje op je cv. / Het bewaren in je kluis lukte niet. Probeer het zo opnieuw. |
| Geen profielfoto | Voeg een profielfoto toe bij Instellingen › Account om hem hier te tonen. |
| Paneel (iPad, Duo open liggend) | Inhoud / Ontwerp / Tik op een onderdeel om het aan te passen. |
| Kopjes op het cv | Profiel / Werkervaring / Opleiding / Certificaten / Projecten / Vaardigheden / Contact |
| Ayla | Ayla schrijft mee / Laat Ayla je profiel schrijven / Laat Ayla de brief schrijven / Ayla schrijft… |
| Wat Ayla gebruikt | Ayla gebruikt alleen de {n} bewijsstukken die ze mag bekijken. |
| Ayla mag niets zien | Ayla mag nog geen bewijs uit je kluis bekijken, dus ze schrijft algemeen. Zet bij een bewijsstuk "Ayla mag dit bekijken en gebruiken" aan. |
| Ayla mag niets zien: ze vraagt het (web, 2026-12-01; iOS volgt) | Mag ik in je kluis kijken om je cv en brief te schrijven? / Ja / Kies zelf / Nee / Dank je. Ik gebruik de {n} bewijsstukken op je cv. / Prima, dan kijk ik niet in je kluis en schrijf ik algemeen. / Dat lukte nu niet. Probeer het zo opnieuw, of kies Nee. |
| Herschrijven | Korter / Sterker voor deze vacature / In het Engels / Formeler / Persoonlijker / Ongedaan maken |
| Waar een regel vandaan komt | Uit je kluis: {titel} (met de status) / Zelf toegevoegd |
| Alinea weghalen | Alinea verwijderen / Deze alinea verwijderen? / Annuleer |
| Fouten | Ayla kon nu niet schrijven. Probeer het zo opnieuw. / De pdf kon niet worden gemaakt. Probeer het opnieuw. |
| Pdf | Cv {naam} {bedrijf}.pdf / Motivatiebrief {naam} {bedrijf}.pdf |

## Zelf een sollicitatie maken (iOS)

| Waar | Tekst |
|---|---|
| Scherm | Nieuwe sollicitatie / Voor een vacature die je zelf vond, of een open sollicitatie bij een bedrijf. Daarna kies je een ontwerp voor je cv en brief. |
| Velden | Bedrijf * (Bijvoorbeeld Albert Heijn) / Functie (Leeg laten voor een open sollicitatie) / Plaats (Bijvoorbeeld Eindhoven) / Link naar de vacature (Bijvoorbeeld werkenbij.ah.nl/…) / Tekst van de vacature (Plak hier de vacature, dan kan Ayla je brief erop afstemmen) |
| Onder de tekst | Alleen voor jouw cv en brief. PAVE stuurt niets naar het bedrijf. |
| Fouten | Vul het bedrijf in. / Dit lijkt geen link. Controleer hem of laat het veld leeg. |
| Knop | Maak cv en brief |
| Open sollicitatie | Titel: Open sollicitatie / Brief: Betreft: open sollicitatie / Graag stel ik mij voor bij {bedrijf}. Ik ben benieuwd of er bij jullie een plek is waar ik kan bijdragen. |
| Mijn sollicitatie | De vacature / Lees meer / Minder / Bekijk de vacature / Deel je sollicitatie |
| Fouten | Dat lukte niet (titel) / Je kluis kon niet worden geladen, dus je cv zou leeg blijven. Probeer het zo opnieuw. / Ayla is nu niet bereikbaar. Je kunt alles zelf invullen. |

## Sollicitaties: cv, brief en Mijn sollicitatie (web)

Web gebruikt de woorden van "Cv en motivatiebrief" en "Zelf een sollicitatie maken" hierboven. De cv-maker heeft op web de vorm van de Ayla-chat: links de stappen (Ontwerp, Inhoud, Schrijven) met eronder wat er gezegd is, in het midden de vacature en het werk, daaronder het veld van Ayla met de taak en de keuzes, en rechts het paneel om een onderdeel, het ontwerp of de inhoud aan te passen. Delen met een werkgever gaat op web via Profiel en is geen stap. Alleen wat op web anders of nieuw is, staat hieronder.

| Waar | Tekst |
| --- | --- |
| Lijst | Sollicitaties / Je sollicitaties worden geladen… / Je sollicitaties konden niet worden geladen. / Opnieuw proberen / Sollicitaties zijn hier nog niet beschikbaar. / Klik bij een vacature op Solliciteren, of maak er zelf een. Hier houd je bij hoe het ermee staat. |
| Herkomst in de lijst | Alles / Ayla / Zelf |
| Verwijderen | Verwijder sollicitatie / Sollicitatie bij {bedrijf} verwijderen? / Je cv, brief en wat je bijhield gaan weg uit je account, ook op je iPhone. Wat je al deelde, beheer je bij Profiel. / Verwijderen lukte niet. Probeer het zo opnieuw. |
| Niet gevonden | Deze sollicitatie is er niet meer / Ze is verwijderd, of hoort bij een ander account. / Terug naar Sollicitaties |
| Mijn sollicitatie | Deadline weghalen / Zet in je agenda (bewaart een agendabestand) / Bekijk de vacature / Demo (label bij de nagespeelde uitnodiging) |
| Bewaren | Bewaren… / Bewaard in je account / Je wijziging kon niet worden bewaard. Controleer je verbinding; we proberen het opnieuw zodra je verder typt. |
| Stappen links | Ontwerp: Kies een ontwerp / {ontwerp}. Inhoud: Kies wat erop komt / {n} onderdelen op je cv. Schrijven: Cv en brief schrijven en nalezen / Klik op een onderdeel of vraag het Ayla. Terug: Sollicitaties / Mijn sollicitatie |
| Vacature boven het werk | Wat je nog mist / Wat Ayla mag gebruiken: {n} van de {m} bewijsstukken op je cv |
| Veld van Ayla | Cv maken / Brief schrijven / Vraag het aan Ayla / Verstuur / Bijvoorbeeld: maak mijn profiel korter, schrijf de brief, of leg de nadruk op samenwerken. |
| Snelle vragen | Schrijf mijn profiel / Schrijf de brief / Stel me vragen over mijn cv / Maak passend op 1 pagina / Korter / Sterker voor deze vacature / In het Engels / Formeler / Persoonlijker / Ongedaan maken |
| Wat Ayla zegt (vaste zinnen van de app) | Kies een ontwerp voor je cv en brief. Ze zijn al ingevuld met wat in je kluis staat; wisselen kan later altijd. / Dit is mijn voorstel voor wat erop komt, zodat je cv op één pagina past. Zet aan of uit wat je wilt laten zien. / Ayla maakt een voorstel… / Hier is je sollicitatie bij {bedrijf}. Klik op een onderdeel om het aan te passen, of vraag het mij. / Je cv staat klaar met wat in je kluis staat. De teksten schrijf je zelf: klik op een onderdeel, of vraag het mij. / Ik schrijf je profiel, wat je deed bij je werk en projecten, en je brief. Dit kan even duren. / Je cv en brief staan klaar. Lees ze na en pas aan wat niet klopt. |
| Na een vraag | Ik heb je profiel geschreven. Lees het na; met Ongedaan maken komt je eigen tekst terug. / Ik heb je profiel (je brief) geschreven met de nadruk op "{woorden}", voor zover je bewijs dat laat zien. / Ik heb je brief geschreven. Lees hem na en pas aan wat niet klopt. / Ik heb de tekst herschreven: {manier}. Met Ongedaan maken komt de vorige terug. / De vorige tekst staat er weer. / Ik heb weggelaten wat het minst bij de vacature past. Je cv past nu op 1 pagina. / Je cv past al op 1 pagina. |
| Als Ayla niet kan schrijven | Ayla kon nu niet schrijven. Probeer het zo opnieuw. / Ayla kon nu niet schrijven. Wat uit je kluis komt, staat er al; de teksten kun je zelf invullen of je vraagt het Ayla zo opnieuw. |
| Bewerken | Klik op een onderdeel om het aan te passen. / {onderdeel} aanpassen (naam van een blok voor de schermlezer) / Omhoog / Omlaag (volgorde van onderdelen) / Paneel sluiten / Stappen en gesprek openen |
| Pdf | Cv als pdf / Brief als pdf / Kies in het afdrukvenster "Opslaan als pdf". |

## Animaties uitzetten (web en iOS, Instellingen › Weergave)

| Onderdeel | Tekst |
| --- | --- |
| Schakelaar | Animaties uitzetten |
| Uitleg (web) | Alles in PAVE blijft stil staan: geen bewegende overgangen, laders of golven. Geldt alleen voor deze browser. |
| Uitleg (iOS) | Alles in PAVE blijft stil staan: geen bewegende overgangen, laders of golven. Geldt alleen op dit apparaat. |

## Chatlijst (web en iOS)

| Onderdeel | Tekst |
| --- | --- |
| Groep met vastgezette projecten en chats | Vastgezet |
| Groep met projecten | Projecten |
| Groep met de andere chats | Recent |
| Onder een chat die op de iPhone begon | Op iPhone |
| Meerdere chats kiezen (iOS: Selecteren bij lang indrukken; web: Selecteren in het menu van een chat, daarna vinkjes) | Selecteren / Tik op de chats die je wilt vastzetten of verwijderen. (web: Kies de chats die je wilt vastzetten of verwijderen.) / Vastzetten, Losmaken / Verwijderen, Verwijder {n} |
| Meerdere chats kiezen, alleen web | 1 chat gekozen, {n} chats gekozen / Klaar / {titel} selecteren (vinkje, voorgelezen) / {n} chats verwijderen? — De {n} gekozen chats worden voor altijd verwijderd. Dit kan niet terug. / Niet alle chats konden worden verwijderd. Probeer het opnieuw. |

## Bijlagen plakken en slepen (web)

Een foto of bestand op het klembord plak je in het tekstveld van de chat; een bestand van je computer sleep je erop. Het komt erbij als bijlage, net als via het plusje.

| Onderdeel | Tekst |
| --- | --- |
| Tijdens het slepen, onder het veld | Laat los om het bestand toe te voegen |
| Naam van een geplakte schermafdruk | Geplakte foto.png, Geplakte foto 2.png |

## Sessie elders beëindigd (web en iOS)

iOS `SessionEndedView`, web `/uitgelogd`. Alleen als de sessie ergens anders eindigde (nieuw wachtwoord, uitgelogd vanaf een ander apparaat); wie zelf uitlogt, gaat naar het inlogscherm.

| Onderdeel | Tekst |
| --- | --- |
| Boven de titel | Uitgelogd |
| Titel | Log opnieuw in |
| Uitleg | Je bent op dit apparaat uitgelogd. Dat gebeurt bijvoorbeeld als je wachtwoord is gewijzigd. |
| Kader | Was jij dit niet? — Kies bij het inloggen 'Wachtwoord vergeten?' en stel een nieuw wachtwoord in. Zo kan alleen jij nog bij je account. |
| Knop | Opnieuw inloggen |

## Plan laten nakijken (web en iOS)

Op de pagina van een plan dat niet af is en stappen heeft: in het menu en onder de stappen. De vraag gaat naar Ayla in het laatste gesprek van het plan, of in een nieuw gesprek in het plan.

| Onderdeel | Tekst |
| --- | --- |
| Knop | Laat Ayla nakijken |
| Wat Ayla wordt gevraagd | Kijk mijn plan na: haal ik zo mijn doel? Stel voor wat erbij moet of weg kan. |

## Wat Ayla zelf doet in de app (iOS)

Ayla zegt in haar eigen woorden wat ze doet. Deze vaste teksten komen van de app zelf.

| Onderdeel | Tekst |
| --- | --- |
| Vraag vooraf: gesprek verwijderen | Zal ik dit gesprek verwijderen? |
| Vraag vooraf: bewijs verwijderen | Zal ik "{titel}" uit je kluis verwijderen? Dat kan niet ongedaan worden gemaakt. |
| Vraag vooraf: meer bewijs verwijderen | Zal ik "{titel}" en "{titel}" uit je kluis verwijderen? Dat kan niet ongedaan worden gemaakt. |
| Vraag vooraf: uitloggen | Zal ik je uitloggen? |
| Vraag vooraf: alles vergeten | Zal ik alles vergeten wat ik over je onthoud? Dat kan niet ongedaan worden gemaakt. |
| Na Ja | Ik heb het gesprek verwijderd. / Ik heb {titel} uit je kluis verwijderd. / Ik heb alles vergeten wat ik over je onthield. / Ik log je uit. |
| Map niet gevonden | Ik kon de map {naam} niet vinden. |
| Staat al zo | Dat staat al zo. |
| Iets vergeten wat Ayla niet onthoudt | Dat onthoud ik niet, dus er is niets om te vergeten. |
| Iets vergeten terwijl het geheugen uit staat | Ik onthoud niets tussen gesprekken, dus er is niets om te vergeten. |
| Bewijs niet gevonden | Ik kon {naam} niet vinden in je kluis. |
| Gesprek niet gevonden | Ik kon geen gesprek vinden over {naam}. |
| Gesprek nog niet in de lijst | Dit gesprek staat nog niet in je lijst, dus dat lukt nu nog niet. Probeer het zo opnieuw. |
| Onbekende keuze | Dat kon ik niet instellen: die keuze ken ik niet. |
| Lukt niet | Dat lukt nu niet. |
| Map bestond al | De map {naam} bestond al. Ik open hem. |
| Vraag vooraf: Ayla toegang geven | Mag ik "{titel}" voortaan bekijken en gebruiken? |
| Vraag vooraf: Ayla toegang geven tot meer bewijs | Mag ik "{titel}" en "{titel}" voortaan bekijken en gebruiken? |
| Vacatures gevonden, maar Ayla kon er niets over zeggen | Dit heb ik gevonden. Er meer over vertellen lukte me nu niet; vraag gerust door over een van deze vacatures. |
| Na Ja op toegang | Ik mag {titel} nu bekijken en gebruiken. |
| Statuspil als ze klaar is | {n} dingen gedaan / {n} dingen gedaan, {m} niet gelukt / Dat lukte niet |
| Statuspil, voortgang | {stap} van {aantal} |
| Buiten de app (vergrendelscherm, Dynamic Island) | Ayla is bezig - Stap {n} van {m} / Zoekt vacatures / Vergelijkt vacatures / Gaat verder |
| Ayla gaat zelf verder | Ayla gaat verder… / Verder gaan lukte nu niet. Probeer het zo opnieuw. |
| Stappen (voorbeelden) | Donker aanzetten / Map {naam} openen / Chat {titel} noemen / Chat vastzetten / Map {naam} maken / {bewijs} in de map {naam} zetten |
| Kleine bol op een pagina | Ayla luistert… / Ayla denkt na… / Ayla praat / Je microfoon staat uit |
| Stappen bij vacatures zoeken | Vacatures zoeken / {n} vacatures gevonden / Vergelijken met je kluis / Vacatures bekijken / Lijst openen |

## Wat Ayla zelf doet op de website (web)

Dezelfde woorden als op iOS ("Wat Ayla zelf doet in de app"); alleen wat hieronder staat is van web zelf. De server geeft web alleen de acties die web echt uitvoert (`WEB_ACTIONS` in `ayla/brain.ts`).

| Onderdeel | Tekst |
| --- | --- |
| Stappen boven Ayla's antwoord (dicht; een klik opent ze) | {stap} · {n} van {m} / {n} dingen gedaan / {n} dingen gedaan, {stap} lukte niet |
| Voor schermlezers | Ayla doet dit voor je / Ayla deed dit voor je / Stappen tonen / Stappen verbergen |
| Stappen die iOS niet apart benoemt | Meldingen openen / Sollicitaties openen / Sollicitatie {naam} openen / Laten zien wat je deelt / Project {naam} openen / Lettertype veranderen / Taal veranderen / {titel} terugzetten / {vaardigheid} bij {titel} zetten / Plan {naam} openen / Verder met plan {naam} / Stap {titel} toevoegen / Stap {titel} afronden / Stap {titel} bijwerken / Stap {titel} hernoemen / Omschrijving van stap {titel} aanpassen / Stap {titel} weghalen / Agendabestand klaarzetten voor {titel} |
| Formulier om te laten verifiëren | Formulier openen om {titel} te laten verifiëren / Het formulier staat open. Kies zelf wie het verifieert en verstuur het zelf. |
| Kan niet op web | Dat kan ik op de website niet zelf doen. In de app op je iPhone kan het wel. / Die pagina is er op de website nog niet. |
| Na Ja op een stap weghalen | Ik heb de stap {titel} uit je plan gehaald. |
| Vraag om de kluis (web) | Ja / Kies zelf / Nee, daarna de kiezer "Kies uit je kluis" |
| Afspraak voor je agenda (kaart onder het antwoord) | Voor je agenda / {titel} / {dag} om {tijd} · Elke dag, Elke week, Elke maand / Zet in je agenda / Je krijgt een agendabestand (.ics). Open het om de afspraak met een herinnering in je eigen agenda te bewaren. PAVE zet zelf niets in je agenda. |
| Opleidingen en bronnen (kaarten onder het antwoord) | Zoals op iOS: {n} opleidingen gevonden / Bekijk de site / Zet in plan / In je plan / Maak er een plan van / Staat als stap in {plan}. / Plan {plan} gemaakt. / Toelating, kosten en open dagen staan op de site van de school. / Bronnen |
| Een wens ("ik wil piloot worden", alle apparaten) | Wat mooi dat je {doel} wilt worden. Zal ik een plan maken met de stappen daarheen, of eerst opleidingen of vacatures zoeken? / Plan maken / Opleidingen zoeken / Vacatures zoeken |
| Stappen die web sinds 2026-12-01 ook doet | Een stap terug / Sluiten / Vacature openen / Vacature bewaren / Plan voor de vacature maken / Oefengesprek voor {naam} starten / Status van {naam} bijwerken / Delen met {naam} klaarzetten / Delen met {naam} openen / Selectie {naam} klaarzetten / {werkgever} laten weten dat je komt / {werkgever} laten weten dat je niet kunt / Agendabestand klaarzetten voor het gesprek bij {werkgever} / Formulier openen om {titel} aan te passen / In de bestanden van {titel} kijken / Bestand bij {titel} zetten / {titel} als bron van het project toevoegen / {bewijs} aan stap {titel} koppelen / Deadline voor stap {titel} zetten / Deadline van stap {titel} weghalen / Stap {titel} verplaatsen / Mail van {naam} openen / Nieuwe mail klaarzetten |
| Wat ze erbij zegt (zoals iOS) | Er zijn nog geen vacatures in dit gesprek. Vraag me eerst vacatures te zoeken. / Zo veel vacatures zijn er niet. Er zijn er {n}. / Welke vacature wil je bewaren? Zeg bijvoorbeeld: bewaar de tweede. / {functie} bij {bedrijf} had je al bewaard. / Het plan {naam} staat klaar bij Plan. / Ik weet niet voor welke vacature. Open de vacature of zeg welke van de getoonde vacatures je bedoelt. / Ik kon geen sollicitatie of vacature vinden bij {naam}. / Ik kon geen uitnodiging vinden van {naam}. / Zeg eerst dat je komt, dan zet ik het gesprek in je agenda. / Ik heb {werkgever} laten weten dat je komt. / Ik heb {werkgever} laten weten dat je niet kunt. / Dit gesprek hoort niet bij een project. Zeg in welk project het moet. / Ik zie geen bestand in dit gesprek. Stuur de foto of het bestand eerst hier. / Bij {titel} staan geen bestanden om in te kijken. / Ik kon de bestanden van {titel} nu niet lezen. / Ik kijk in de bestanden van {titel}. / Ik kon geen mail vinden van of over {naam}. / De mail staat klaar. Lees hem na en verstuur hem zelf. |
| Alleen op web | Je deelt nu niets met {naam}. / Het formulier staat open met de wijziging erin. Kijk het na en bewaar het zelf. / {titel} is nu een bron van het project. Ik mag het bekijken en gebruiken. / Ik heb het bestand bij {titel} gezet. / Er is nog geen e-mail gekoppeld. Dat doe je bij Meldingen, met de knop E-mail. |
| Onder een stap van een plan (zoals iOS) | Voor {dag} {maand} · 1 bewijsstuk / {n} bewijsstukken |
| Conceptkaart bewijs (web) | Bewijs in opbouw / Bewijs / Toegevoegd aan je kluis / Soort, Titel, Organisatie, Periode, Beschrijving, Vaardigheden / nog niet bekend / Bestanden hierbij / Vertel verder en Ayla vult het aan. / Ayla vult het in / Zelf invullen |

## Profiel en delen (iOS)

Delen is tijdelijk, per onderdeel te kiezen, te pauzeren en in te trekken (kick-off p. 10, 36; schetsboek p. 4–5). De ontvanger opent een link of QR-code op de website, zonder account. Toestemming voor Ayla en delen met anderen blijven twee aparte dingen.

| Onderdeel | Tekst |
| --- | --- |
| Pagina | Profiel / Jij bepaalt wat je deelt, met wie en hoe lang. Je kunt het altijd pauzeren of intrekken. |
| Secties | Nu gedeeld / Iets delen / Meer / Eerder gedeeld |
| Leeg | Je deelt nu niets / Kies hieronder voor wie je iets wilt delen. Jij kiest per onderdeel wat erin staat. |
| Voor wie | Werkgever: Cv, brief en wat je hebt gedaan, voor een sollicitatie. / Onderwijs: Diploma's, certificaten en projecten, voor een opleiding. / Gemeente: Wat je hebt behaald en gewerkt, voor de gemeente. / Banenbeurs: Een korte kaart om te laten scannen op een beurs. |
| Rij | {ontvanger} ({organisatie}) / Nog {n} dagen, Nog {n} uur, Gepauzeerd, Verlopen, Ingetrokken / Nog niet bekeken, {n} keer bekeken |
| Stappen | Wat deel je? / Met wie en waarvoor? / Hoe lang? / Controleer en deel / Volgende / Terug / Annuleer / Weggooien / Wil je stoppen met delen? Er is nog niets gedeeld. |
| Wat | Over jou: Naam, E-mail, Regel onder je naam / Cv en brief: Geen sollicitatie, Uit Mijn sollicitatie, zoals je ze hebt gemaakt. / Niet nodig voor deze ontvanger |
| Met wie | Naam van de ontvanger / Organisatie / Naam van wat je deelt / Waarvoor / Bezoekers van mijn stand (beurs) |
| Hoe lang | 1 dag / 1 week / 2 weken / 1 maand / 3 maanden / Mag downloaden / Zet je dit aan, dan kan de ontvanger je cv en brief als pdf bewaren. Bewaren kun je daarna niet meer terugdraaien. Staat het uit, dan kan de ontvanger alleen kijken; helemaal tegenhouden dat iemand een schermafbeelding maakt, kan geen enkele app. |
| Controleren | {ontvanger} van {organisatie} kan {wat} zien tot en met {datum}, en mag ze alleen bekijken / mag ze bekijken en downloaden. Je ziet wanneer iemand kijkt, en je kunt het altijd intrekken. / Deel met Face ID / Bevestig dat je deelt met {ontvanger} |
| Gedeeld | Gedeeld / Laat {ontvanger} de QR-code scannen of stuur de link. / Kopieer link / Stuur link / Toon op Apple Watch / Staat op je Apple Watch |
| Beheren | Pauzeer / Hervat / Verleng (+ 1 dag, 1 week, 2 weken, 1 maand) / Intrekken / Delen met {ontvanger} intrekken? / De link werkt dan niet meer, ook niet als je opnieuw deelt. Wat de ontvanger al heeft gedownload, kan PAVE niet terughalen. |
| Logboek | Wie keek er / Nog niemand heeft gekeken. / Bekeken door {naam}, Gedownload door {naam} / Een naam die de bezoeker zelf heeft ingevuld, niet gecontroleerd. |
| Voorstellen | Je sollicitatie is afgewezen. Toegang intrekken? / Je sollicitatie is afgerond. Toegang intrekken? / De deadline is voorbij en je sollicitatie is niet verstuurd. Toegang intrekken? / Verloopt binnen een dag. Verlengen? |
| Meldingen | {ontvanger} bekeek je gegevens / {ontvanger} downloadde je gegevens / Delen met {ontvanger} stopt morgen / knoppen Intrekken, Verleng met een week |
| Delen-rapport | Wie wat de afgelopen 30 dagen heeft bekeken. / Actief, Bekeken, Gedownload / Meest bekeken |
| Uitleg | Zo gaan we met je gegevens om: Wat delen betekent / Wat de ontvanger mag / Wat er bewaard blijft / Wie er keek / Ayla en delen zijn twee dingen / Wie PAVE maakt |
| Scannen | Scan een QR-code / Van een werkgever op een beurs, of een gedeeld profiel. / Voorbeeldwerkgever: verzonnen voor de demo van de banenbeurs. / Deel je profiel met {werkgever} |
| Website | De webpagina draait nu alleen op deze computer. Zodra de site online staat, werkt de link ook voor anderen. / De webpagina voor ontvangers staat nog niet online, dus de link werkt nog niet buiten PAVE. |
| Siri en Opdrachten | Wie kan mijn gegevens zien? / Wat deel ik? / Stop met delen (opent PAVE achter je pincode) |
| Bedieningspaneel | Stop met delen: Open PAVE en pauzeer of trek alles in wat je deelt. |
| Alles stoppen | Stoppen met delen? / Je deelt nu {n} keer iets. Pauzeren kun je terugdraaien, intrekken niet. / Alles pauzeren / Alles intrekken / Je deelt nu niets. |
| Ayla | Ik zet het klaar voor {organisatie}. Controleer wat erin staat en bevestig het; ik deel niets zelf. / Ik open het delen met {organisatie}. Tik op Intrekken om het te stoppen. / Hier zie je wat je nu deelt, met wie en hoe lang nog. |
| Apple Watch | QR-code voor {ontvanger} (in het menu) / Voor {ontvanger}, tot {datum} |
| Web, gedeeld profiel | Iemand deelt gegevens met je / Via PAVE, tijdelijk en alleen wat diegene heeft gekozen. Je bezoek wordt bijgehouden, zodat diegene ziet dat je hebt gekeken. Je naam invullen hoeft niet. / Je naam / Je organisatie / Bekijk / Je kijkt tijdelijk mee tot en met {datum}. / Je mag het cv en de brief downloaden. Je mag alleen kijken, niet downloaden. / Geverifieerd, Niet geverifieerd / Even niet te zien, Niet meer gedeeld, Niet meer te zien, Deze link bestaat niet |
| Web, beurs | Banenbeurs / Scan de code van een stand met PAVE: je ziet de werkgever en zijn vacatures, en je kunt je profiel met hem delen. Deze werkgevers zijn verzonnen voor de demo. |
| Na het delen | Bekijk wat je deelt (vanuit Profiel, opent het nieuwe deel) / Terug naar Ayla (als Ayla het delen klaarzette) / Opnieuw scannen (na het scannen van een werkgever) |

### Uitleg bij een grijze knop en fouten (iOS, delen)

| Waar | Tekst |
|---|---|
| Lege kluis | Je kluis is nog leeg / Voeg eerst bewijs toe, zoals een diploma, stage of project. Daarna kies je hier wat je deelt. / Naar je kluis |
| Profiel bewaren | Geef je profiel een naam. / Kies minstens één bewijsstuk. |
| Delen, stap Wat | Kies minstens één bewijsstuk, of je cv of brief. |
| Delen, stap Met wie | Vul de naam van de ontvanger en de naam van wat je deelt in. / Naam van wat je deelt (Bijvoorbeeld: mijn cv voor Kade) |
| Geen cv of brief | Je hebt nog geen cv of brief. Maak een sollicitatie, dan deel je hem daarna vanuit Mijn sollicitatie. / Nieuwe sollicitatie |
| Pdf mislukt | Gedeeld, maar je cv of brief kon niet mee. Deel opnieuw vanuit Mijn sollicitatie als je ze erbij wilt. |
| Snel solliciteren | Laat je kaartje achter / Vul je naam in. / Schrijf kort waarom je hier wilt werken, of spreek het in. |
| Beurs | Vacatures / Deel je profiel / Opnieuw proberen / Meer |
| Uitnodiging (melding) | Je bent uitgenodigd: {bedrijf} wil je spreken over {functie} op {moment}. |
| Scannen | Dit is geen code van PAVE. Scan de QR-code op de stand of de poster. / Dit gedeelde profiel kan hier niet worden geopend. Open de link in je browser. / Scannen lukt hier niet. Geef PAVE toegang tot je camera bij Instellingen, of gebruik de Camera-app. |

### Snel delen (iOS, Profiel)

| Waar | Tekst |
|---|---|
| Scherm | Snel delen / Laat iemand een QR-code scannen of stuur een link. Het werkt meteen en stopt vanzelf. |
| Keuzes | Wat deel je? / Je profiel ({n} bewijsstukken, kort) of een van je profielen / Met wie? (mag leeg) (Bijvoorbeeld: Sanne van Jumbo) / E-mail / Hoe lang? 1 dag, 1 week, 1 maand / Bekijk wat zij zien |
| Knop | Maak QR-code (met Face ID) |
| Daarna | Nog niet bekeken / Bekeken door {naam} om {tijd} / Stopt vanzelf op {moment} / Stop met delen / Gestopt. De link en de QR-code werken niet meer. |
| Leeg | Er is nog niets om te delen. Voeg eerst bewijs toe aan je kluis. |
| Chats selecteren | Tik op de chats die je wilt vastzetten of verwijderen. |

### Selecties en de tijdlijn (iOS)

| Waar | Tekst |
|---|---|
| Selecties | Selecties / je eigen selecties, daarna Werkgever, Onderwijs, Gemeente en Banenbeurs als je daar nog geen selectie voor hebt / Delen / Nieuwe selectie / Selectie aanpassen / Naam van de selectie / Bewaar selectie / Verwijder selectie / Over jou (niet verplicht): Twee of drie zinnen die ze als eerste lezen / Hoe lang? / {n} onderdelen · {m} met bestand · {k} kort / Een selectie is wat je één keer kiest voor een soort ontvanger. Tik op een rij om hem samen te stellen of aan te passen, met Delen deel je hem. |
| Tijdlijn | Tijdlijn / Komt eraan / Op {status} gezet / Gedeeld met {ontvanger} / {naam} heeft je sollicitatie bekeken / {naam} heeft je cv of brief gedownload / Delen met {ontvanger} gestopt / Uitnodiging voor een kennismaking (demo) / Kennismakingsgesprek / Deadline om te versturen / Vandaag, Gisteren, Morgen {tijd} / Toon alles ({n}) |
| Watch | Volgende stap / Gesprek bij {bedrijf} / Uitnodiging van {bedrijf} / Deadline {bedrijf} / {dag} {tijd} · antwoord op je iPhone / Je kaartje / Tot {moment} |

### Delen: één scherm, bewijs inzien en één lijst sollicitaties (iOS en web)

| Waar | Tekst |
|---|---|
| Deelscherm | Snel delen (vanaf je profiel) of Delen / Wat deel je? Je profiel, je selecties / Of een sollicitatie: Solliciteren bij {bedrijf}, {functie} · cv en brief / Toon alle {n} / Cv en brief / Meer opties |
| Bestanden | Met bestand / Met de {n} bestanden (standaard aan bij elk bewijsstuk met een bestand) / Bestanden: Bestanden die ze kunnen openen: {namen} / Er gaan geen bestanden mee. Ze zien alleen wat er over je bewijs staat. |
| Ontvanger (web /gedeeld) | Geverifieerd door {organisatie} op {datum} / Bekijk {bestandsnaam} / Een bestand bekijken werkt een paar minuten; laad de pagina opnieuw als de link verlopen is. |
| Sollicitaties | Alles / Ayla / Zelf / Beurs (filter en label) / Achtergelaten, Uitgenodigd, Je komt, Afgezegd, Niet gekozen (beurs) |

### Wat de ontvanger ziet, en aanpassen bij Snel delen (iOS en web)

| Waar | Tekst |
|---|---|
| Snel delen | Je deelt {n} bewijsstukken, {m} met bestand. Pas aan / Wat deel je? (Zet aan wat ze mogen zien. Met bestand kunnen ze het bewijs zelf openen, zoals je cijferlijst of diploma.) / Je profielfoto |
| Gestopt | Gestopt met delen / De link en de QR-code werken niet meer. Wie ze nu opent, ziet niets van je. / Klaar / Opnieuw delen |
| Ontvanger | {n} geverifieerd / {n} bewijsstukken / {n} bestanden om te openen / Gedeeld met {ontvanger} · nog {tijd} · alleen bekijken / Bestand / Bestanden / Open / Geverifieerd door {organisatie} / Hier gaat geen bestand mee. Vraag het aan degene die dit deelde als je meer wilt zien. |
| Sollicitatie openen | Terug naar Sollicitaties (pijl terug in plaats van een kruisje, binnen de app naast het menu) |

### Profiel en delen (web)

De pagina Profiel op web gebruikt dezelfde woorden als iOS hierboven. Alleen wat op web anders of nieuw is, staat hier.

| Waar | Tekst |
|---|---|
| Vorm | Links de lijst (profielkaart, Nu gedeeld, Selecties, Meer, Eerder gedeeld), rechts wat je opent. Zonder keuze staat rechts Wie keek er. / Terug naar Profiel (klein scherm) |
| Deelscherm | Maak QR-code leidt eerst naar Controleer en deel; pas na Deel bestaat de link (web heeft geen Face ID). / Over jou: Naam, regel onder je naam, e-mail en profielfoto / Kies minstens één bewijsstuk. / Annuleer / Klaar |
| Meer opties | Organisatie / Naam van wat je deelt / Waarvoor / Mag downloaden: Zet je dit aan, dan kan de ontvanger de bestanden bewaren. Bewaren kun je daarna niet meer terugdraaien. Staat het uit, dan kan de ontvanger alleen kijken; helemaal tegenhouden dat iemand een schermafbeelding maakt, kan geen enkele app. |
| Link | Kopieer link / Gekopieerd / Stuur link (alleen als de browser dat kan) / QR-code voor {ontvanger} |
| Selectie | Hoeveel laat je zien: Uitgebreid, Kort / Kort: alleen titel, organisatie, periode en status. Uitgebreid: ook de beschrijving en vaardigheden. Een bestand gaat alleen mee als je dat aanzet. / De selectie kon niet worden verwijderd. Probeer het opnieuw. / Klik op een rij (in plaats van Tik) |
| Eén gedeeld profiel | Je hebt dit ingetrokken. De link werkt niet meer en wat erbij bewaard was, is gewist. / Dit is verlopen. De link werkt niet meer. / Niet meer gevonden: Dit staat niet meer in je lijst. |
| Voorbeeld | Voorbeeld: zo ziet de ontvanger je gegevens op de webpagina. / Geverifieerd, Niet geverifieerd / Dit bewijs staat niet meer in je kluis, dus de ontvanger ziet het niet. |
| Wie keek er | Wat nog te zien is, stop je hier in één klik. |
| Mijn beursdag | Waar je solliciteerde op de beurs en wie je uitnodigde / Uitnodigingen / Hier liet je je kaartje achter / {werkgever} · Achtergelaten op {datum} / Je profiel ging mee. Stoppen kan hier bij Profiel, onder Nu gedeeld. / Nog niets van de beurs: Scan op de beurs een stand of een poster met PAVE op je iPhone en laat je kaartje achter. Alles van je beursdag komt hier. / Bekijk de banenbeurs |

## Terug en sluiten (iOS)

Een flow met stappen heeft linksboven een pijl terug naar de vorige stap, en op de eerste stap Annuleer. Een blad dat je in één keer invult, heeft rechtsboven een kruisje. Met iets ingevuld vraagt PAVE eerst of je wilt stoppen, ook als je het blad naar beneden veegt.

| Onderdeel | Tekst |
| --- | --- |
| Algemeen | Terug (pijl, voor VoiceOver) / Sluiten (kruisje) / Annuleer |
| Bewijs toevoegen | Stoppen (kruisje rechtsboven) / na Toevoegen: Afronden opent het nieuwe bewijs, Bevestiging aanvragen opent meteen de aanvraag |
| Bevestiging aanvragen | Annuleer / na versturen: Bekijk in meldingen / Sluiten |
| Meldingen, beoordelen | Je hebt het bewijs geverifieerd. / Je hebt de aanvraag afgewezen. |
| Delen, overzicht en beheren | Nog niet ingevuld bij Instellingen › Account (als je naam ontbreekt) / Regel onder je naam, bijvoorbeeld: student HBO-ICT / Wat de ontvanger mag / Controleer en deel: Wat, Met wie, Waarvoor, Tot en met, Mag (Alleen bekijken / Bekijken en downloaden) / Je ziet wanneer iemand kijkt, en je kunt het altijd pauzeren of intrekken. / Beheren: Pauzeer of Hervat, Verleng, Zo ziet de ontvanger het, Intrekken / {n} keer bekeken · laatst {tijd} |

## Overzicht en filters (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Nieuwe sollicitatie, stappen | Ontwerp / Inhoud / Schrijven |
| Editor | Bewaard op dit toestel (kort na elke wijziging) |
| Mijn sollicitatie, kaart bovenaan | {functie} / {bedrijf} · {plaats} / status: Concept, Verstuurd, Gesprek, Aanbod, Afgewezen / Over {n} dagen, Morgen, Vandaag, Verlopen / Gedeeld, nog niet bekeken / Gedeeld, {n} keer bekeken |
| Profiel, kaart bovenaan | {naam} of Jij / Student {diploma} / {n} bewijsstukken · {n} geverifieerd / Snel delen (met je beursprofiel als je dat hebt) |
| Vacatures, filteren | {n} vacatures / {n} van {totaal} vacatures / Zoals gevonden / Beste match eerst / Filter, Filter ({n}) / Plaats, Uren, Werkgever / Alle, Fulltime, Part-time / Direct bij het bedrijf, Uitzendbureau of bemiddelaar / Herkend aan de naam van het bedrijf; dat kan een keer mis zijn. / Wis filters / Toon {n} vacatures / Geen vacature past bij deze filters. / Zet een filter weer op Alle om meer te zien. |
| Vacaturekaart | {n}% match (VoiceOver: Een inschatting uit een stukje van de vacaturetekst) |
| Over de werkgever (vacature en Mijn sollicitatie) | Over {bedrijf} / {bedrijf} · {plaats} / Uitzendbureau of bemiddelaar (herkend aan de naam) / Je deelt met {naam}, nog niet bekeken / Je deelt met {naam}, {n} keer bekeken / Laat Ayla opzoeken / Ayla zoekt op het web wat er voor een sollicitant toe doet. Alleen de naam en de plaats van het bedrijf gaan mee, niets over jou. / Ayla zoekt op wat er over {bedrijf} te vinden is… / Ayla vond niets betrouwbaars over {bedrijf}. Kijk anders op de website van het bedrijf. / Opnieuw opzoeken / Bronnen / Opgezocht door Ayla op {datum}. Controleer het bij de bronnen. |
| Vervolg na solliciteren (demo, een paar minuten na Verstuurd) | Uitnodiging kennismaking / Demo / {bedrijf} wil je graag spreken over {functie}. Kies een moment dat je uitkomt. / {dag datum} om {tijd} / Je gesprek is op {dag datum} om {tijd} / Zet in je agenda / Voorbereiden: Lees de vacature nog eens door, Lees wat er over {bedrijf} bekend is, Oefen het gesprek met Ayla, Bedenk twee vragen voor hen, Plan je reis of test je videoverbinding / {n} van {totaal} gedaan / Dit bericht is nagespeeld voor de demo; er is geen echte werkgever bij betrokken. / Meldingen: Van werkgevers · demo / melding: Uitnodiging voor een kennismaking — {bedrijf} wil je spreken over {functie}. Dit is een demo in PAVE. / agenda: Kennismaking {bedrijf} |
| Bewaarde profielen (Profiel) | Je profielen / Stel een profiel één keer samen, en deel het daarna in twee tikken. / Voor werkgevers, Voor school, Voor de gemeente, Voor de banenbeurs / {n} onderdelen · {n} kort / Delen / Nieuw profiel / Profiel aanpassen / Naam van het profiel / Voor wie / Wat erin staat / Kort: alleen titel, organisatie, periode en status. Uitgebreid: ook de beschrijving en vaardigheden. Bestanden uit je kluis deel je niet. / Kort, Uitgebreid / Bewaar profiel / Bewaren… / Verwijder profiel / {naam} verwijderen? / Wat je met dit profiel al deelde, blijft gedeeld tot je het intrekt. / Het profiel kon niet worden bewaard. Probeer het opnieuw. |
| Widget Mijn sollicitaties | Mijn sollicitaties / Je deadlines en wie keek naar wat je deelde. / Nog geen sollicitaties / Solliciteer vanuit een vacature in PAVE. / Vandaag, Morgen, Over {n} dagen, Verlopen / Gedeeld, nog niet bekeken / {n} keer bekeken |
| Banenbeurs, echte werkgevers | Echte vacatures van {bedrijf}, opgehaald op {datum}. {bedrijf} doet niet mee aan PAVE en ziet niets van wat je hier doet. / Bekijk de vacature / web: Lees de hele vacature / pdf: Banenbeurs · demo van PAVE, Stand A–E, Scan met PAVE: Profiel › Scan een QR-code |
| Beurs, code gevonden | Gevonden / Even laden… / {bedrijf} / {stand} / Niet gevonden / Deze werkgever kon niet worden geladen. Probeer het opnieuw. / De beurs werkt alleen met een echt account, niet in de demo. / pdf: Scan met je camera of in PAVE (Profiel › Scan een QR-code) |
| Snel solliciteren (beurs, poster) | Snel solliciteren / Naam / School of opleiding (Bijvoorbeeld: havo 4, Lorentz Casimir Lyceum) / Waarom deze bijbaan (Twee of drie zinnen, in je eigen woorden) / Ayla schrijft mee, Ayla schrijft… / Wanneer kun je werken: ma–zo, Hoeveel uur per week, hoogstens: 8–32 uur / Vertel het liever? (niet verplicht): Spreek je pitch in, Stop — Vertel in een halve minuut wie je bent. Het wordt tekst die je kunt aanpassen; de opname zelf wordt niet bewaard. / Je kaartje blijft in PAVE. {bedrijf} doet niet echt mee: in de demo bekijkt een medespeler het als werkgever. / Laat achter bij {bedrijf} / Achtergelaten — Je kaartje voor {vacature} staat klaar bij {bedrijf}. Je krijgt een melding als je wordt uitgenodigd; alles staat in Mijn beursdag. |
| Mijn beursdag | Mijn beursdag / Wat je vandaag scande en waar je solliciteerde / Uitnodigingen: Gesprek: {vacature}, {moment}, Ik kom, Kan niet, Je hebt gezegd dat je komt., Oefen met Ayla / Hier liet je je kaartje achter: Achtergelaten, Uitgenodigd, Je komt, Afgezegd / Nog te doen: Je scande {bedrijf} (Stand X), maar solliciteerde nog niet / Nog niets vandaag / melding: Je bent uitgenodigd — Voor een gesprek over {vacature} op {moment}. |
| Werkgever-modus (demo, app en web /inbox/{slug}?sleutel=) | Werkgever-modus · demo / Zo ziet de werkgever wie er bij de stand solliciteerde. In de demo speelt een medespeler de recruiter. / Nog niemand / Uitnodigen voor een gesprek / Wanneer, Bericht (Bijvoorbeeld: meld je bij de servicebalie), Verstuur / Uitgenodigd voor {moment}, wacht op antwoord / Komt op {moment} / Kan niet op dat moment / Deze werkgeverssleutel klopt niet. |
| Posters (pdf) | Wij zoeken jou! / Scan met je camera en solliciteer in één minuut met PAVE / Geen cv nodig: laat je kaartje achter, met wanneer je kunt werken. |

## Plannen en de Dynamic Bar (iOS)

| Onderdeel | Tekst |
| --- | --- |
| Leeg scherm | Je hebt nog geen plan |
| Uitleg leeg scherm | Maak een plan voor een doel waar je naartoe wilt werken. Ayla helpt je stap voor stap. |
| Knop | Nieuw plan |
| Velden | Naam / Doel / Beginnen met |
| Uitleg doel | Waar wil je naartoe werken? Ayla gebruikt dit in de gesprekken van dit plan. |
| Sjablonen | Leeg plan / Een baan vinden / Een stage vinden / Mijn loopbaan ontdekken / Een vervolgopleiding kiezen / Een vaardigheid ontwikkelen / Een certificaat behalen / Een carrièreswitch maken |
| Uitleg leeg plan | Begin met een doel en voeg zelf stappen toe. |
| Soort stap | Algemeen / Gesprek met Ayla / Uitzoeken / Bewijs in je kluis / Laten verifiëren / Schrijven / Profiel / Contact / Zelf doen / Terugkijken / Mijlpaal |
| Knop bij een stap | Open je kluis / Open je profiel / Open Meldingen |
| Overgeslagen | Overgeslagen stappen tellen niet mee. |
| Stap klaar (Dynamic Bar) | Stap afgerond |
| Dynamic Bar ingeklapt | {plannaam} · {huidige stap}  {afgerond}/{totaal} |
| Dynamic Island (iPhone met eiland) | compact: ring en {afgerond}/{totaal}; even open: {plannaam} / {huidige stap} of Stap afgerond / {stap} |
| Tip bij het eiland (eerste keer) | Je plan staat hier — Tik net onder het eiland of veeg omlaag voor je stappen. Houd vast om het hele plan te openen. |
| Plan voltooien | Voltooien / Weer openen / Actief / Voltooid |
| Plan verwijderen met gesprekken | Verwijderen, gesprekken bewaren / Verwijderen met gesprekken / Wil je de {n} gesprekken met Ayla van dit plan bewaren? Ze komen dan in je gewone chats. Bewijs in je kluis blijft altijd bewaard. |
| Plan in Ayla (plusknop) | Plan toevoegen / Nu: {plannaam} / Kies een plan / Ayla helpt je in deze chat met de stappen van het plan. |
| Toegangsscherm (menu) | Toegangsscherm en Dynamic Island / Volg op toegangsscherm / Niet meer volgen / Naam en stap tonen |
| Live Activity | Je plan / Stap {n} van {totaal} · {soort stap} / {afgerond}/{totaal} / Klaar / Alle stappen afgerond |
| Nog niet beschikbaar | Plannen zijn nog niet beschikbaar. Probeer het later nog eens. |
| Plan verwijderen | Plan verwijderen? — De stappen van dit plan verdwijnen. Bewijs in je kluis blijft altijd bewaard. |
| Voortgang | {x} van {y} afgerond / Stap {n} van {totaal} (overgeslagen stappen tellen niet mee) |
| Plan klaar | Klaar! Je hebt alle stappen afgerond. |
| Acties bij een stap | Bespreken met Ayla / Afronden / Hier verder / Nog te doen / Overslaan / Gesprek van deze stap openen / Stap aanpassen |
| Gesprekken | Gesprekken met Ayla / Nog geen gesprekken in dit plan. / Uit plan halen |
| Knoppen plan | Verder met Ayla / Nieuw gesprek |
| Dynamic Bar | Open plan / {n} gesprekken |
| Tekst bij een nieuw gesprek voor een stap | Help me met de stap "{stap}". |
| Fout | Je plan kon niet worden bewaard. Probeer het nog eens. |
| Snel solliciteren, beschikbaarheid | Tik op de dagen dat je kunt en kies hoeveel uur. / {dagen} of Alle dagen, hoogstens {n} uur per week |
| Snel solliciteren, meedelen | Wat ze verder mogen zien / Je profiel met bewijs / Ze kunnen je {n} bewijsstukken en de bestanden inzien, twee weken lang. Stoppen kan altijd bij Profiel. / Je kluis is nog leeg, dus er is geen profiel om te laten zien. / Kaartje bij {bedrijf} |
| Postvak werkgever | Bekijk profiel / web: Bekijk profiel en bewijs |
| Meldingen, beurs | Van de beurs |
| Werkgever op de beurs, kop in eigen stijl | OGD: > werken bij ogd / Start je ict-carrière_ · Sioux: // engineering / Engineers gezocht · Catharina: Werken in de zorg? · Jumbo: Kom bij Jumbo · Eindhoven: Werk aan je eigen stad (zelfde regels als op de posters) |
| Sollicitatie, stappen | Ontwerp / Inhoud / Schrijven / Delen (ook boven het overzicht en het deelscherm) / in de editor: Solliciteren bij {bedrijf} · stap 3 van 4: schrijven |
| Sollicitatie van de beurs (uit de lijst Sollicitaties) | Sollicitatie van de beurs / Uitnodiging / Wat je achterliet / Waarom deze bijbaan / Je pitch / Wanneer kun je werken / Je profiel met bewijs: Meegestuurd. Stoppen kan bij Profiel, onder wat je deelt. of Niet meegestuurd. / Achtergelaten op {datum}. Alles van je beursdag staat bij Profiel › Mijn beursdag. / Niet meer gevonden — Deze sollicitatie staat niet meer in je lijst. |
| Delen, per bestand | Met de {n} bestanden, daaronder elk bestand met zijn naam en een vinkje (VoiceOver: Bestand {naam} meesturen) |
| Instellingen › Weergave, lettertype | Lettertype / PAVE, Systeem, Rond, Schreef, Leesbaar / Leesbaar is Atkinson Hyperlegible: letters die je minder snel door elkaar haalt. Je keuze blijft op dit toestel. |
| Meldingen, filters en groepen | Alles / Gesprekken / Werk / Bewijs — Werk: Geen uitnodigingen, Nodigt een werkgever je uit, dan staat dat hier. / Van de beurs en Van werkgevers klappen in: {titel} · {n} (VoiceOver: Ingeklapt, {n} / Uitgeklapt) / rij van de beurs opent je sollicitatie |
| Zonder het woord demo | Van werkgevers / Uitnodiging voor een kennismaking / Dit bericht is nagespeeld: er is geen echte werkgever bij betrokken. / Kennismakingsgesprek, gepland in PAVE. Neem je cv mee. / Werkgever-modus — Hier speelt een medespeler de recruiter. / Knopmodus / Voorbeeldaccount. Er wordt geen echte verificatiecode gemaakt. / Geen kluis bij dit voorbeeldaccount / Geen apparaten bij dit voorbeeldaccount / Delen werkt alleen met een echt account. / De beurs werkt alleen met een echt account. |
| Plan, stappen van Ayla | Laat Ayla stappen voorstellen / Voorstel van Ayla / Ayla denkt na over je stappen… / Voeg {n} stappen toe / Andere stappen voorstellen / Probeer opnieuw / Ayla kon nu geen stappen voorstellen. Probeer het opnieuw. / Ayla heeft geen nieuwe stappen voor dit plan. Vul je doel aan en probeer het opnieuw, of voeg zelf een stap toe. / Ayla gebruikt de naam en het doel van je plan (en de vacature waar het om gaat). Van je kluis ziet ze alleen de titels van de {n} bewijsstukken die ze mag bekijken. Er wordt niets toegevoegd tot jij kiest. / Ze ziet geen bewijs uit je kluis: daar gaf je geen toestemming voor. / nieuw plan: Stappen van Ayla — Ayla stelt stappen voor bij je doel. Jij kiest welke je houdt. |
| Plan en vacature | Maak een plan voor deze vacature / Open je plan voor deze vacature / {n} van {m} stappen afgerond / stappen: Lees de vacature goed, Werk aan {vaardigheid}, Zet passend bewijs in je kluis, Schrijf je cv en brief, Deel je sollicitatie, Oefen het gesprek met Ayla / Open cv en brief / Open Vacatures en sollicitaties |
| Plan en project | Koppel aan een project / Geen project / Nieuwe gesprekken van dit plan gebruiken (dan) de instructies en bronnen van dit/dat project. / op het project: Plan in dit project, Plannen in dit project |
| Project, bronnen, fouten | Geen verbinding. Kijk of je internet hebt en probeer het opnieuw. / Je bent te lang ingelogd geweest. Log opnieuw in en probeer het dan nog eens. / Dit is niet gelukt. Probeer het opnieuw. |
| Ayla doet het zelf, als het niet lukt | Ik kon het plan {naam} niet vinden. / Ik weet niet welk plan je bedoelt. Noem de naam van het plan. / Ik kon de stap {titel} niet vinden in je plannen. / De stap {titel} staat al in dat plan. / Ik kon het project {naam} niet vinden. / Ik kon geen sollicitatie vinden voor {naam}. Open eerst de vacature, dan begin ik er een. / Ik weet niet voor welke vacature. Open de vacature of zeg welke van de getoonde vacatures je bedoelt. / Het plan {naam} staat klaar bij Plan. |
| Plan in een project | De gesprekken van dit plan staan in dit project en gebruiken de instructies en bronnen ervan. / De gesprekken van dit plan komen dan in dat project en gebruiken de instructies en bronnen ervan. |
| Ayla vraagt eerst | Zal ik de stap "{titel}" uit je plan halen? / Zal ik {werkgever} laten weten dat je komt? / Zal ik {werkgever} laten weten dat je niet kunt? / Zal ik "{bewijs}" als bron toevoegen aan {project}? Dan mag ik het bekijken en gebruiken in dat project. |
| Ayla, uitnodigingen | Ik heb {werkgever} laten weten dat je komt. / Ik heb {werkgever} laten weten dat je niet kunt. / Ik kon geen uitnodiging vinden van {naam}. / Zeg eerst dat je komt, dan zet ik het gesprek in je agenda. / Dit gesprek hoort niet bij een project. Zeg in welk project het moet. |
| Werkgever op de beurs, profiel achterlaten | Laat je profiel achter / {werkgever} ziet je kaartje en je profiel in de postbus van de stand, ook zonder vacature. / Of deel met een QR-code / Profiel achterlaten / Open sollicitatie / Wat zoek je? (niet verplicht) / Laat achter bij {werkgever} |
| Ayla en mail | Ik weet niet welke mail je bedoelt. Noem de naam of het onderwerp. / Ik kon geen mail vinden van of over {woorden}. / Er is nog geen e-mail gekoppeld. Dat doe je bij Meldingen, onder de drie puntjes. |
| Wie keek er (Profiel) | Wie keek er / Wie wat van je zag en wanneer, en wat nog te zien is. / Nu gedeeld, Bekeken, Gedownload / Iedere keer dat iemand iets opende wat je deelde, de afgelopen 30 dagen. Wat nog te zien is, stop je hier in één tik. / Vandaag, Gisteren, {dag} / Bekeek {titel} / Downloadde je cv of brief · {titel} / Noemde zichzelf zo; je deelde dit met {ontvanger}. / Nog te zien: Tot {datum} · {n} keer bekeken, Stop / Stoppen met delen? — {ontvanger} kan het daarna niet meer openen. Wat al gedownload is, kan PAVE niet terughalen. / Nog niemand keek — Zodra iemand opent wat je deelde, zie je hier wie, wat en wanneer. |
| Wat werkgevers vragen (Vacatures) | Wat werkgevers vragen / Meest gevraagd wat je mist: {vaardigheid} ({n} van {m}) / Over de {n} vacatures die je vond, bewaarde of waarop je solliciteert: wat ze vragen, wat je al kunt laten zien en wat je nog mist. / Hier haal je het meest uit / Gevraagd in {n} van de {m} vacatures, en nog niet in je kluis. / Wat je nog mist / Wat je al kunt laten zien / Geverifieerd: {bewijs} / Bewijs: {bewijs} / Past volgens de vacature; zet er bewijs van in je kluis. / Zet in een plan, In je plan, Nieuw plan, Vraag Ayla / stap: Werk aan {vaardigheid} — {n} vacatures die je bekeek vragen hierom. |
| Oefengesprek, verslag | Oefengesprek klaar · Bekijk verslag / Verslag van je oefengesprek / Oefengesprek voor {functie} bij {bedrijf} / Wat goed ging / Wat beter kan / Zo kun je het zeggen / Ayla schrijft je verslag… / Ayla kon nu geen verslag maken. Probeer het opnieuw. / Bewaar bij je sollicitatie / Bewaard bij je sollicitatie / op de sollicitatie: Oefengesprekken |
| Watch, wat er op je iPhone gebeurt | Er kijkt iemand — {wie} · Opent nu {wat} / Uitnodiging — {werkgever}: {functie} · Gesprek {moment}. Kom je? · Nee / Ja · Je komt. Het staat op je iPhone. / Doorgegeven dat je niet kunt. / Gaat mee zodra je iPhone in de buurt is. / Gescand — {werkgever} · Zoekt: {functies} / Op je iPhone — {titel} · Het staat klaar op je iPhone. / Sluit |
| Watch, Ayla zet iets klaar | Op je iPhone / Stap {titel} toevoegen / Stap {titel} afronden / {werkgever} laten weten dat je komt / Je cv en brief voor {bedrijf} klaarzetten / Een plan voor {bedrijf} maken / Plan {naam} openen / Nee, Ja / Niets gedaan / Klaar op je iPhone. |
| Watch, coach en plan | Gesprek-coach / Adem rustig mee / In…, Vast…, Uit… / {n} van 3 / Om te noemen / Ayla zoekt je punten… / Je bent er klaar voor. / Plan · {naam} · {n} van {m} · nu: {stap} |
| iPhone, vanaf de Watch | melding: {titel} — Klaargezet door Ayla, vanaf je Watch. / Je cv en brief voor {bedrijf} / Je plan voor {bedrijf} / Ik vond geen vacature bij {woorden}. Open hem op je iPhone. / Dat kan alleen op je iPhone. |
| Project, chats | lang indrukken: Naam wijzigen, Vastzetten/Losmaken, Uit project halen, Archiveren, Verwijderen / Gesprek verwijderen? — Het gesprek met Ayla verdwijnt. Bewijs in je kluis blijft altijd bewaard. / pijl terug: Terug naar alle chats |
| Ayla zoekt opleidingen | Ayla zoekt opleidingen: {wat} (in {plaats})… / {n} opleidingen gevonden / Bekijk de site / Zet in plan / In je plan / Maak er een plan van / Toelating, kosten en open dagen staan op de site van de school. / Staat als stap in {plan}. / Plan {naam} gemaakt. / Watch: Opleidingen zoeken doe ik op je iPhone. Vraag het daar, dan zie je ze met een link naar de school. |
| Plan voor een opleiding | {opleiding} bij {school} bekijken / Toelatingseisen nakijken — Wat de school vraagt aan vooropleiding, keuring of toets / Naar een open dag of meeloopdag / Bewijs klaarzetten in je kluis — Diploma's en cijferlijsten die de school vraagt / Aanmelden / doel: Beginnen aan {opleiding} bij {school} |
| Plan op het toegangsscherm | Stap klaar (knop, ook in het Dynamic Island) / Je plan / Stap {n} van {m} / Alle stappen afgerond / Klaar — in de taal van de app |
| Oefengesprek met AirPods | Met AirPods of een koptelefoon in start het oefengesprek meteen met praten: Ayla vraagt hardop, jij antwoordt hardop. Stoppen zeg je ("stop"), daarna staat het verslag klaar. |
| Ayla zoekt iets op | Ayla zoekt het op: {vraag}… / Bronnen (links onder het antwoord) |
| Ayla, agenda en mail | addToCalendar opent het agendascherm van de iPhone, notitie: Klaargezet door Ayla in PAVE. / Die datum kon ik niet lezen. Zeg de dag nog eens, bijvoorbeeld 3 december. / writeMail opent Nieuw bericht (of de Mail-app zonder gekoppelde mail): De mail staat klaar. Lees hem na en verstuur hem zelf. |
| Ayla doet meer met bewijs, plan en sollicitaties | Ik kon {titel} niet vinden in het archief. / {vaardigheid} staat er al bij. / Ik kon geen sollicitatie of vacature vinden bij {naam}. / onder een stap: Voor {datum} · {n} bewijsstukken (rood als de deadline voorbij is) / Watch: {titel} in je agenda zetten — Open je iPhone om het in je agenda te bewaren. |
| Ayla: bestand bij bewijs, selectie, herhalen | Zal ik het bestand uit dit gesprek bij "{bewijs}" in je kluis zetten? / Zal ik "{bestand}" bij "{bewijs}" in je kluis zetten? / Ik zie geen bestand in dit gesprek. Stuur de foto of het bestand eerst hier. / De selectie {naam} staat klaar bij Profiel. Kijk hem na en bewaar hem. / agenda herhaalt elke dag, week of maand / Ayla ziet: niet geverifieerd, verificatie aangevraagd bij {organisatie}, wacht op antwoord |
| Plan-eiland op de dichte Duo | Het eiland groeit uit de camera in de zijkolom naar links (ring en {n}/{m}); uitleg: Je plan staat hier — Tik op het eiland of veeg naar links voor je stappen. Houd vast om het hele plan te openen. Open Duo: het balkje onder de kop. |

## Vacatures (web)

De pagina Vacatures (`/vacatures`, in het menu onder Kluis) en de vacatures in de chat gebruiken de woorden van iOS hierboven. Een vacature opent in het middenvlak, waar de kaarten staan. Het iOS-scherm "Skill-kompas" heet "Wat werkgevers vragen". Alleen op web, of anders dan op iOS:

| Onderdeel | Tekst |
| --- | --- |
| Menu en titel | Vacatures |
| Terug | Terug naar Vacatures (pagina) / Terug naar de vacatures (chat) |
| Laden | Vacatures laden… |
| Vacature niet meer gevonden | Deze vacature staat niet meer bij wat Ayla vond of wat je bewaarde. |
| Laden mislukt (Gevonden) | Wat Ayla laatst vond kon niet worden geladen. / Opnieuw proberen |
| Bewaard leeg | Nog niets bewaard - Klik op Bewaren bij een vacature om hem hier terug te vinden, ook op je andere apparaten. |
| Nog niet vergeleken | Ayla heeft deze vacature nog niet met je kluis vergeleken. Vraag het haar met Vraag Ayla. |
| Volgorde (keuzelijst) | Volgorde: Zoals gevonden / Beste match eerst |
| Vergelijken (chat) | Vergelijk / Gekozen / Kies nog een vacature om te vergelijken / Je kunt er 3 tegelijk vergelijken / Vergelijk {n} vacatures / Stop met kiezen |
| Oefengesprek (chat) | Oefengesprek · {bedrijf} / Stoppen (jouw bericht: Ik wil stoppen met oefenen.) |
| Vacatures ingeklapt in de chat | 1 vacature gevonden / {n} vacatures gevonden |
| Voorbeeldvacature | Voorbeeld / Voorbeeldvacature / Een verzonnen vacature, als voorbeeld. |
| Link naar de werkgever (schermlezer) | (opent bij de werkgever, in een nieuw tabblad) |
| Over {bedrijf}, opzoeken mislukt | Opzoeken lukte nu niet. Probeer het opnieuw. |
| Wat werkgevers vragen | Wat werkgevers vragen / Wat de vacatures vragen en wat je al kunt laten zien / Dat lukte niet. Probeer het opnieuw. / nieuw plan: {vaardigheid} leren — Werk aan {vaardigheid}, Zet je bewijs in je kluis (Een certificaat, project of feedback waaruit blijkt dat je het kunt.), Laat het verifiëren (Geverifieerd bewijs weegt zwaarder bij een werkgever.) |

### Strook boven het tekstveld bij vacatures (web)

| Waar | Tekst |
| --- | --- |
| Aantal | 1 vacature / {n} vacatures (of de titel van de open vacature) |
| Knoppen | Plan maken · Solliciteren |
| Bij meer vacatures | Klik op een vacature voor je plan · Klik op een vacature voor je cv en brief |
| Stoppen met kiezen | Niet kiezen |

### Ayla op elke pagina en het startscherm (web)

| Waar | Tekst |
| --- | --- |
| Label in het tekstveld | Kluis · Plan · Profiel · Vacatures |
| Startscherm, uitleg | Ontdek kansen, krijg persoonlijk advies en werk met AI direct in jouw PAVE-omgeving. Van je kluis en ontwikkelplan tot vacatures en sollicitaties. (gelijk aan iOS) |
| Deadlinekaart | Je deadline is vandaag · Je deadline is morgen · Je deadline is over {n} dagen · {vacature} bij {bedrijf} |

### Een sollicitatie delen en de beurspagina's (web)

| Waar | Tekst |
| --- | --- |
| Controleer en deel, Wat | {n} bewijsstukken, je cv en je brief (zoals iOS) |
| Delen, terwijl de pdf's gemaakt worden | Je cv en brief gaan mee… |
| Voorbeeld voor de ontvanger, cv en brief | Cv en brief · Cv · Motivatiebrief · pdf |
| Gedeelde pagina, downloaden zonder cv of brief | Je mag de bestanden downloaden. |
| Mijn sollicitatie, tijdlijn | Gedeeld met {naam} / {naam of Iemand} heeft je sollicitatie bekeken / {naam of Iemand} heeft je cv of brief gedownload / Delen met {naam} gestopt (zoals iOS) |
| /beurs, /werkgever, /inbox | Even laden… / Nog geen werkgevers — Er staan nog geen werkgevers op de beurs. / Niet gevonden — Deze werkgever staat niet op de beurs. / Geen toegang — Deze werkgeverssleutel klopt niet. (ook zonder sleutel in de link) |

## Verdiepende pagina-uitleg (web)

AYLA toont deze uitleg bij het eerste bezoek via het navigatiemenu aan Kluis, Vacatures, Plan, Berichten, Profiel, Instellingen of Meldingen. De AYLA-tab heeft geen aparte pagina-uitleg. Stappen bij ontbrekende knoppen worden overgeslagen.

| Pagina · stap | Titel | Uitleg |
| --- | --- | --- |
| /kluis · 1 | Je bewijs op één plek | In je Kluis verzamel je wat laat zien wat je kunt: bijvoorbeeld diploma’s, certificaten, projecten en werkervaring. Open een bewijsstuk om de gegevens en bestanden te bekijken. |
| /kluis · 2 | Orden je bewijs met mappen | Mappen houden je bewijs overzichtelijk. Open een map om alleen het bewijs daarin te zien. Je kunt ook zelf mappen aanmaken en bewijs naar een andere map verplaatsen. |
| /kluis · 3 | Bewijs toevoegen | Open Toevoegen en kies Item toevoegen om een bewijsstuk vast te leggen. Kies Map aanmaken als je eerst een nieuwe map wilt maken. |
| /kluis · 4 | Vind je bewijs terug | Met Status en Bron beperk je de lijst. Volgorde bepaalt hoe je bewijs wordt gesorteerd. Gebruik het vergrootglas om te zoeken en wissel tussen tegels en een lijst. |
| /vacatures · 1 | Vind je volgende kans | Op deze pagina komen gevonden vacatures, je bewaarde vacatures en je sollicitaties bij elkaar. AYLA kan helpen zoeken naar werk dat bij je past. |
| /vacatures · 2 | Gevonden, bewaard en gesolliciteerd | Wissel tussen Gevonden, Bewaard en Sollicitaties. Zo houd je de vacatures die je verkent apart van de kansen die je bewaart en de sollicitaties die je al bent gestart. |
| /vacatures · 3 | Zoeken met AYLA | Vertel AYLA welk werk je zoekt en waar je wilt werken. De gevonden vacatures verschijnen bij Gevonden. Je kunt je wensen daarna verfijnen in het gesprek. |
| /vacatures · 4 | Open een vacature | Open een vacature om de functie te bekijken, hem te bewaren of een sollicitatie te beginnen. Bij Sollicitaties volg je de voortgang van je sollicitaties. |
| /plan · 1 | Van doel naar stappen | Maak een plan voor iets dat je wilt bereiken, zoals een opleiding starten of solliciteren. In een plan verzamel je de stappen die je daarvoor wilt zetten. |
| /plan · 2 | Een nieuw plan maken | Met Nieuw plan geef je je doel een naam en beschrijf je wat je wilt bereiken. Daarna kun je zelf stappen toevoegen of AYLA om suggesties vragen. |
| /plan · 3 | Je plannen volgen | Open een plan om de stappen te bekijken en af te vinken. Lopende plannen staan bovenaan. Afgeronde plannen vind je onder Voltooid, zodat je kunt terugzien wat je hebt bereikt. |
| /plan · 4 | Hulp bij je volgende stap | De chatbalk hoort bij deze pagina. Vraag AYLA om je doel kleiner te maken, stappen voor te stellen of met je mee te denken als je vastloopt. |
| /berichten · 1 | Je e-mailgesprekken | Hier stuur en ontvang je e-mails van werkgevers en sollicitanten. Je gesprekken staan bij elkaar, zodat je afspraken en vragen over sollicitaties makkelijk terugvindt. |
| /berichten · 2 | Koppel je e-mailaccount | Koppel eerst je e-mailaccount om je berichten te ontvangen en te kunnen versturen. De knop begeleidt je bij het koppelen. |
| /berichten · 3 | Een nieuw bericht sturen | Met de plus schrijf je een nieuwe e-mail. Vul de ontvanger, het onderwerp en je bericht in. Controleer je tekst en eventuele bijlagen voordat je verstuurt. |
| /berichten · 4 | Zoek een gesprek | Zoek in je gesprekken en open een bericht om verder te lezen en te antwoorden. Belangrijke gesprekken kun je vastzetten zodat je ze snel terugvindt. |
| /berichten · 5 | Meer opties voor je berichten | Onder de drie puntjes kun je alle berichten als gelezen markeren, recent verwijderde berichten bekijken en je e-mailaccount beheren. |
| /profiel · 1 | Jij bepaalt wat je deelt | Op je Profiel kies je welke gegevens je aan iemand laat zien. Je deelt alleen wat past bij die ontvanger, bijvoorbeeld een werkgever of een opleiding. |
| /profiel · 2 | Je profiel delen | Je profielkaart geeft een overzicht van jezelf. Via delen kies je welke informatie je wilt meesturen en met wie je die deelt. |
| /profiel · 3 | Bewaar een selectie | Stel een selectie samen voor een bepaald doel of een bepaalde ontvanger. Je kunt die later aanpassen en opnieuw delen, zonder steeds alles opnieuw te kiezen. |
| /profiel · 4 | Houd grip op wat je deelt | Bij je gedeelde gegevens zie je wat nog toegankelijk is. Open een gedeeld profiel om het te beheren. Via Wie keek er zie je wie jouw gedeelde gegevens heeft bekeken. |
| /instellingen · 1 | Maak PAVE passend voor jou | Hier beheer je je account en je voorkeuren. Open een onderdeel om de bijbehorende instellingen te bekijken en aan te passen. |
| /instellingen · 2 | Je account | Via je accountkaart bekijk je je gegevens en pas je je naam of foto aan. Je vindt daar ook de knop om uit te loggen. |
| /instellingen · 3 | Weergave en voorkeuren | Onder Algemeen pas je de weergave en taal aan, beheer je meldingen en bekijk je je ingelogde apparaten. Uitleg opnieuw bekijken start ook de pagina-uitleg opnieuw. |
| /instellingen · 4 | AYLA en je privacy | Bekijk wat AYLA over je onthoudt en beheer je privacykeuzes. Onder Je gegevens bepaal je hoe lang je chats bewaard blijven en vind je het archief. |
| /meldingen · 1 | Wat je aandacht nodig heeft | Hier vind je updates over gesprekken, werk en bewijs. Open een melding om te lezen wat er is gebeurd of welke actie je kunt uitvoeren. |
| /meldingen · 2 | Zoek en filter je meldingen | Gebruik de zoekbalk of kies Alles, Werk of Bewijs. Zo vind je sneller de melding die je zoekt. |
| /meldingen · 3 | Open een melding | Een melding kan een gesprek openen, informatie over werk tonen of je laten reageren op een verzoek over bewijs. Een geopende melding wordt als gelezen gemarkeerd. |
| /meldingen · 4 | Je meldingen beheren | Via de drie puntjes kun je alle meldingen als gelezen markeren en recent verwijderde meldingen terugvinden. |

| Knop of melding |
| --- |
| Klaar |
| Ook de uitleg bij elke pagina wordt opnieuw beschikbaar. |
| De uitleg bij deze pagina kon niet worden geladen. Probeer het opnieuw. |
| Je browser kon niet onthouden welke pagina-uitleg je al hebt gezien. Probeer het opnieuw. |
