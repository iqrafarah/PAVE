# Web en iOS gelijktrekken

Stand van 2026-11-27. Een vergelijking van de code van `web/` en `ios/` op `dev` (4f3f6c2), met alle documenten in `docs/`. Dit is wat het webteam nog moet aanpassen, met per punt waar het op iOS staat. Teksten staan in [`ui-teksten.md`](ui-teksten.md); gebruik die woorden letterlijk.

## Besluiten

| Punt | Besluit |
| --- | --- |
| Plan in de chat | Op web geen Dynamic Bar, maar de stappen van het plan op de plek van de chats in het chatpaneel, met een pil "Chats" erboven (Figma FEDDIES 1173-18657). |
| Serverwijzigingen voor web | Het webteam past `shared/supabase/functions/ayla` zelf aan, in dezelfde pull request, en het iOS-team keurt die goed. |
| Bewijs toevoegen vanuit de chat | Combineren: de conceptkaart van iOS met de keuzes van web. |
| "Gebaseerd op" onder Ayla's antwoord | Tonen, zoals iOS, na afstemming met de product owner. Staat op web nog uit (`AylaCanvas.vue`). |
| Filter in de kluis | Vorm per platform houden (iOS één Filter-menu, web chips). Alleen de woorden gelijk: "Volgorde" in plaats van "Datum". |
| Privacypagina in Instellingen | Zo laten; vergrendelen en Spotlight bestaan alleen op de iPhone. |

## Sinds 24 november op web

Meldingen (inbox, groepen, Recent verwijderd, beoordelen, beurs, seintje van de browser), een echte verificatieaanvraag via `vault-review` met de status van de aanvraag en de reden bij afwijzen, de pagina Plan (sjablonen, stappen van Ayla, plan voor een vacature, project), e-mail in Meldingen via de webserver, taal en lettertype, en de pagina's voor ontvangers (`/gedeeld`, `/werkgever`, `/inbox`, `/beurs`).

## Wat web moet aanpassen, belangrijkste eerst

### 1. Plan in de chat (branch `feat/web/plan-in-chat`)
- **Gebouwd:**
  - Vraag je Ayla om een (stappen)plan, dan maakt ze het en zoekt ze in die beurt geen vacatures.
  - Het plan wordt meteen bewaard met de chat erin, zoals op iOS. Stuurt de server (nog) geen `createPlan`, dan maakt web het uit de genummerde stappen van haar antwoord (`createFromAnswer` in `usePlans`).
  - De stappen staan op de plek van de chats, met boven de stappen een pil "Chats" (en in de chats een pil "Stappen" terug). Terwijl Ayla het plan maakt staat daar "Ayla maakt je plan…".
  - "Plan toevoegen" met het plusje en onder het tekstveld: een bestaand plan kiezen of een nieuw plan maken zoals bij Plan (`PlanPickerDialog`).
  - De stappen als tijdlijn, zoals Figma FEDDIES 1363:2656 (`PlanChatPanel`, `PlanStepMark`): een rondje per stap (klaar, bezig, nog te doen) met een lijntje naar de volgende, de datum waarop een stap klaar was, de titel en een regel eronder. Een klik op het rondje rondt de stap af of zet hem terug.
  - Ayla's antwoord wordt gevolgd: een plan dat ze maakt (`createPlan`), een stap die ze afvinkt (`updatePlan`) en de kaart "Pas plan aan" (`planEdit`, `PlanEditCard`).
  - De server stuurt `newPlan` en `planEdit` nu ook naar `web` (`makesPlans` in `plan.ts`).
- **Gebouwd op `feat/web/parity-vault`:** "Laat Ayla nakijken" op de pagina van een plan (iOS `PlanMessages.reviewPlan`): de vraag gaat meteen naar Ayla, in het laatste gesprek van het plan of een nieuw gesprek erin.
- **Nog te doen:**
  - De keuze bij een voorstel naar het account (`account_state`, `planEdit/decisions`) zodra die tabel er is; nu blijft die in de browser.

### 2. Profiel en delen (branch `feat/web/parity-profile`)
- **Gebouwd** (`pages/profiel.vue`, `components/share/`, `composables/share/useSharing.ts`):
  - de profielkaart met Snel delen, en het ene deelscherm: je profiel, een selectie of een soort ontvanger, "Pas aan" per bewijsstuk en bestand, met wie, hoe lang, "Meer opties" en "Bekijk wat zij zien";
  - eerst "Controleer en deel", dan pas bestaat de link, met QR-code, het moment dat iemand kijkt en "Stop met delen";
  - Selecties (`share_profiles`): maken, aanpassen, verwijderen en delen;
  - beheren (`profile_shares`): pauzeren, hervatten, verlengen, intrekken, en het voorbeeld voor de ontvanger;
  - "Wie keek er" (`profile_share_views`), "Zo gaan we met je gegevens om" en Mijn beursdag (`fair_applications`) met antwoorden op een uitnodiging.
- **Gebouwd op `feat/web/round-work`:** een sollicitatie delen met cv en brief ("Of een sollicitatie" in het deelscherm en "Deel je sollicitatie" in Mijn sollicitatie). De browser maakt de pdf's van dezelfde pagina's als de editor (een afbeelding per A4-pagina, `applyPdfFile.ts`) en zet ze zoals iOS in `profile-shares/{gebruiker}/{share}/cv.pdf` en `letter.pdf`, met de paden in `content.documents`.
- **Nog te doen:**
  - de voorstellen bij een afgeronde sollicitatie ("Toegang intrekken?"); nu alleen "Verloopt binnen een dag";
  - "Alles pauzeren" en "Alles intrekken" in één keer.
- Alleen op iOS: een QR-code scannen, snel solliciteren op de beurs en de stands die je vandaag scande.

### 3. Vacatures (branch `feat/web/parity-vacancies`)
- **Gebouwd:**
  - De pagina Vacatures (`/vacatures`, in het menu) met de tabs Gevonden, Bewaard en Sollicitaties. Gevonden leest het nieuwste antwoord met vacatures uit `ayla_messages`, omdat een browsertab na herladen geen open chat heeft.
  - Het detail met "Past bij jou" en "Wat je nog mist", in het middenvlak, op de pagina en in de chat (`VacancyDetail`, `VacancyChatBoard`).
  - Bewaren in `saved_vacancies`, de vier knoppen (`context.task`), het oefengesprek dat doorloopt tot Stoppen, de statusregels `vacancySearch` en `vacancyMatch`, logo's (`company-logo`), filters, "Wat werkgevers vragen" en "Over {bedrijf}" (`company-about`).
  - Solliciteren zet de vacature in `sessionStorage` (`pave:apply:vacancy`) en opent `/sollicitatie/nieuw` (punt 4).
- **Nog te doen:**
  - "Kies" en "Wijzig" bij welke gegevens Ayla gebruikte (hangt aan punt 5, "Kies zelf").
  - "Je deelt met {naam}" bij Over {bedrijf} (hangt aan punt 2).
  - Het verslag na een oefengesprek (punt 7).

### 4. Sollicitaties: cv, brief en Mijn sollicitatie
- Staat nog niet op web (`application_drafts`).
- Eerst beslissen of web de cv-maker zelf bouwt (vraag 2 in [`voorstel-concepten-in-account.md`](voorstel-concepten-in-account.md)).
- Voorstel: begin met de lijst en Mijn sollicitatie (status, deadline, notitie), de editor later.
- iOS: `ios/PAVE/Features/Apply/`.

### 5. Ayla doet dingen in de app (branch `feat/web/ios-parity`)
- **Gebouwd:**
  - Web voert Ayla's acties uit (`useAylaActions`): pagina's, mappen, chats en plannen openen, instellingen zetten, mappen en bewijs in de kluis, stappen van een plan, en na Ja verwijderen, uitloggen en alles vergeten. De stappen staan boven haar antwoord ("2 dingen gedaan", `AylaActivityPill`).
  - Wat niet lukt gaat terug naar Ayla (`results`), die dan zelf verder gaat, hooguit drie rondes.
  - "Kies zelf" opent de kiezer; wat je kiest is alles wat ze in dat gesprek gebruikt.
  - De server geeft web alleen wat web uitvoert (`WEB_ACTIONS` in `brain.ts`, `WEB_ACTIONS_PROMPT` in `prompt.ts`) en stuurt "Kies zelf" ook naar web.
- **Sinds 2026-12-01 ook op web** (`feat/web/finetuning`): vacature openen en bewaren, plan voor een vacature, oefengesprek starten, status van een sollicitatie, cv-maker voor een getoonde vacature, delen met iemand (deelscherm ingevuld), stoppen met delen (je trekt het zelf in), selectie klaarzetten, uitnodiging van de beurs beantwoorden (na Ja) en het gesprek als agendabestand, bewijs aanpassen (formulier met de wijziging), bestand uit de chat bij bewijs, in de bestanden van bewijs kijken en bron van een project (na Ja), deadline, volgorde en bewijs bij een stap, mail openen en een nieuwe mail klaarzetten, een stap terug en sluiten.
- **Alleen op de iPhone:** chats in iPhone-zoeken (Spotlight bestaat niet op web) en een mail laten samenvatten of beantwoorden door Ayla (web heeft nog geen Ayla in een mail; op web opent ze de mail).
- iOS: `AylaAppAction.swift`, `AylaActivityPill`, `AylaPageDriver`.

### 6. Kluis
Gebouwd op `feat/web/parity-vault`: de statuswoorden met de uitleg bij het label en "Laten verifiëren", iconen in plaats van letters, en de wallet-demo in Bewijs toevoegen.
- **Statuswoorden:** web zegt nog "Bevestigd" en "Niet bevestigd" (`vaultMessages.ts`) en "In afwachting" (`verificationMessages.ts`).
  - Wordt: Niet geverifieerd, Wordt geverifieerd, Geverifieerd, Afgewezen.
  - Met de uitleg bij een klik op het label en de knop "Laten verifiëren".
- **Wallet-demo:** staat sinds PR #77 in `dev`, nog niet op web (iOS `Vault/Wallet/`, functie `vault-wallet`).

### 7. Ayla in de chat
- **Opleidingen en bronnen worden weggegooid:**
  - De server zoekt op web wel opleidingen (`educationSearch`) en feiten (`webLookup`).
  - Maar `aylaReply.ts` kent de kaarten `educations` en `sources` niet en laat ze weg. Ayla zegt dan dat ze iets vond, terwijl er niets te zien is.
- **Gebouwd op web:** de kaarten voor opleidingen (met "Zet in plan" en "Maak er een plan van") en bronnen, de conceptkaart "Bewijs in opbouw" met de keuzes van web, en een afspraak als agendabestand (.ics): web kan niet in een agenda schrijven.
- **Nog niet op web:** het verslag van een oefengesprek (web heeft nog geen oefengesprek).

### 8. Kleinere punten
Gebouwd op `feat/web/parity-vault`: chats selecteren, bijlagen plakken en slepen, het scherm voor een sessie die elders eindigde, en "Volgorde" met Weergave in de volgorde van iOS. Nog open: schermroutes, e-mail (de tabel `email_accounts` ontbreekt in de lokale database) en `account_state`.
- **Chatlijst:** meerdere chats selecteren en in één keer verwijderen (iOS `AylaChatList.swift`).
- **Bijlagen:** plakken (foto of pdf) en slepen in het tekstveld van de chat.
- **Sessie elders beëindigd:** iOS heeft een eigen scherm (`SessionEndedView`), web niet.
- **E-mail:** vastzetten, dempen, vergrendelen, doorsturen en hulp van Ayla (zie "E-mail in Meldingen (web)" in `ui-teksten.md`).
- **Filter en weergave:** "Datum" wordt "Volgorde"; Weergave in dezelfde volgorde als iOS.
- **`account_state`:** wacht op akkoord van het webteam ([`supabase-account-state.md`](supabase-account-state.md)).

## Waar web bewust anders is

| iOS | Web |
| --- | --- |
| Dynamic Bar en Dynamic Island voor het plan | De stappen op de plek van de chats, met een pil "Chats" erboven |
| Paneel van onderen (vacatures, kluis) | Middenvlak of eigen pagina; lijst links en detail rechts, zoals Meldingen |
| Vegen en lang indrukken | Menu bij hover of rechtsklik, selecteren met vinkjes |

## Alleen op iOS, met opzet

Face ID en de pincode van de app, Camera Control, Apple Watch, Dynamic Island, het toegangsscherm, Spotlight, de documentscanner, knikken met AirPods, de vacaturekaarten tijdens praten, de indeling voor iPhone Duo en trillingen. Die hoeven niet op web.

## Al gelijk

Streaming van antwoorden, herinneringen, projecten met bronnen, de zoektabs, vastzetten, archiveren, vergrendelen en verval van chats, bewijs toevoegen in stappen met "Laat Ayla invullen", mappen, archief, raster en lijst, account, apparaten, "Gegevens bewaren", inloggen met tweestapsverificatie, wachtwoord vergeten, Meldingen, verificatie aanvragen en de pagina Plan.
