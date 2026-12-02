# End-to-end tests van PAVE (iOS)

Hoe we de iOS-app van begin tot eind testen zoals een gebruiker hem gebruikt: tikken, typen, schermen wisselen, met een echte server erachter. Wat we testen, hoe het werkt, hoe je het draait, wat eruit kwam en hoe je zelf een route toevoegt.

Dit hoort bij [Testen van PAVE](test.md): daar staan de drie manieren van testen (tijdens de ontwikkeling, automatisch, met de doelgroep). De E2E-tests zijn het bovenste deel van "automatisch".

## Inhoud
- [Waarom E2E-tests](#waarom-e2e-tests)
- [Hoe het werkt](#hoe-het-werkt)
- [Draaien](#draaien)
- [De vier routes](#de-vier-routes)
- [Resultaten](#resultaten)
- [Wat de E2E-tests opleverden](#wat-de-e2e-tests-opleverden)
- [Wat we niet testen](#wat-we-niet-testen)
- [Een route toevoegen](#een-route-toevoegen)
- [Problemen oplossen](#problemen-oplossen)

## Waarom E2E-tests

We hadden al veel automatische tests, maar geen enkele bediende de app zelf. Een knop die achter een melding verdwijnt, een veld dat VoiceOver niet kan vinden of een scherm dat vanzelf openspringt, zie je alleen als je de app echt gebruikt.

| Laag | Wat het test | Hoeveel | Waar |
|---|---|---|---|
| **Unit tests** | Losse onderdelen: regels, berekeningen, teksten | 550+ | `ios/PAVECore/Tests`, `ios/PAVETests` |
| **Server tests** | Ayla's regels op de server, met nagemaakte antwoorden | 200+ | `shared/supabase/functions/*/tests` |
| **Integratietests** | PAVECore tegen een echte (lokale) Supabase: inloggen, kluis, opslag, Ayla | 4 suites | `ios/PAVECore/Tests/PAVEIntegrationTests` |
| **E2E-tests** (nieuw) | **De app zelf**, zoals een gebruiker: van inloggen tot de cv-maker | 4 routes × 2 toestellen | `ios/PAVEUITests` |
| **Evals** | Of het echte AI-model goed antwoordt (kost geld per run) | 40+ situaties | `shared/supabase/functions/ayla/evals` |

Elke laag vangt iets anders. Een unit test ziet niet dat een systeemmelding over de pincode valt; een E2E-test ziet niet of Ayla een goed advies geeft. Daarom doen we ze allemaal, en trianguleren we zoals in [test.md](test.md).

## Hoe het werkt

```mermaid
flowchart LR
    T["PAVEUITests<br/>(XCUITest)"] -- "tikt en typt" --> A["PAVE<br/>(debug-build)"]
    T -- "maakt vooraf een<br/>testaccount met<br/>authenticator" --> S
    A -- "PAVE_E2E_SUPABASE_URL" --> S["Lokale Supabase<br/>(Docker, productieschema)"]
    S --> F["Edge functions<br/>ayla, ayla-document"]
    F -- "OPENROUTER_BASE_URL" --> O["Nep-OpenRouter<br/>(vaste antwoorden)"]
```

- **De app** is een gewone debug-build. Alleen in debug leest hij twee instellingen uit de omgeving (`ios/PAVE/App/PaveE2E.swift`):
  - `PAVE_E2E_SUPABASE_URL` en `PAVE_E2E_SUPABASE_KEY`: praat met de lokale Supabase in plaats van het echte project.
  - `PAVE_E2E_RESET=1`: begin schoon, alsof de app net geïnstalleerd is (sleutelhanger, instellingen en bestanden leeg).

  Een release-build heeft dit niet.
- **De server** is een lokale Supabase met hetzelfde schema, dezelfde beveiligingsregels (RLS) en dezelfde edge functions als het echte project (`shared/supabase/local`). Niets raakt de gedeelde database.
- **Ayla** is de echte edge function `ayla`, maar achter haar staat een nep-OpenRouter (`ios/scripts/fake-openrouter.mjs`). Die geeft altijd hetzelfde antwoord, kost niets en heeft geen sleutel nodig:
  - "zoek een vacature" → Ayla zoekt, en het zoeken op internet geeft drie vaste voorbeeldvacatures;
  - "maak een plan" → een plan met vier stappen;
  - "nee" op de vraag om de kluis → een kort antwoord;
  - al het andere → het vaste testantwoord van de integratietests.

  Ayla's eigen regels (zoals de cv-maker openen) draaien dus echt.
- **Elke test maakt zijn eigen account**, zoals een echte student: aanmelden en een authenticator instellen (tweestapsverificatie). De test rekent de 6-cijferige code zelf uit. Tests zien elkaars gegevens dus nooit.
- **Bij elke stap een screenshot**, met een naam als "05 Pincode kiezen". **Per route een video.** Ze komen in `docs/e2e/<toestel>/<route>/`.
- **Eigen simulators** ("PAVE E2E iPhone" en "PAVE E2E Duo"), zodat andere projecten op dezelfde Mac de run niet storen.

## Draaien

Nodig: Docker (aan), Node, Xcode. ffmpeg is optioneel; daarmee worden de video's kleiner.

```sh
ios/scripts/e2e-tests.sh                       # alle routes op iPhone 17 en de dichte iPhone Duo (± 25 min)
ios/scripts/e2e-tests.sh SignInTests           # één route
E2E_DEVICES=iphone ios/scripts/e2e-tests.sh    # één toestel (iphone of duo)
```

Het script doet alles zelf:
1. Het start de lokale Supabase en de nep-OpenRouter.
2. Een echte OpenRouter-sleutel in `shared/supabase/functions/.env` (voor de evals) zet het opzij en daarna terug.
3. Het maakt de simulators aan als die er nog niet zijn.
4. Het bouwt de app één keer.
5. Het draait elke route apart, met een video eromheen.
6. Het zet de screenshots, de video's en `docs/e2e/results.json` in `docs/e2e/`.

In Xcode kan het ook: kies de scheme **PAVE-E2E** en druk op ⌘U. Start dan wel eerst zelf de lokale Supabase en de nep-OpenRouter (zie [Problemen oplossen](#problemen-oplossen)). De gewone scheme **PAVE** draait de E2E-tests niet, zodat ⌘U daar snel blijft.

## De vier routes

Elke route volgt een user story uit [test.md](test.md). De stappen zijn de acceptatiecriteria: lukt een stap niet, dan faalt de test, met een screenshot en een video van het moment.

### Route 1: de hoofdreis van Ravi (`MainJourneyTests`)

*Als student wil ik met wat ik al gedaan heb een passende vacature vinden en meteen een cv maken, zodat ik snel kan solliciteren.*

| # | Stap | Wat we controleren |
|---|---|---|
| 1 | Inloggen met tweestapsverificatie | Account, code uit de authenticator-app, pincode kiezen, en Ayla staat klaar |
| 2 | Werkervaring in de kluis gezet | Bewijs toevoegen zonder bestand: titel, organisatie, beschrijving, periode, en de vier stappen tot Afronden |
| 3 | Terug in het gesprek met Ayla | De kluis sluit, het gesprek is er weer |
| 4 | Ayla gevraagd om vacatures | "Zoek een vacature als planner in Breda" |
| 5 | Ayla vond vacatures; de kaart blijft in de chat | "3 vacatures gevonden" staat in de chat, en het vacaturescherm springt **niet** vanzelf open |
| 6 | Vacatures geopend | Pas na een tik op de kaart opent de lijst, met Planner logistiek |
| 7 | Vacature bekeken | "Bekijken" opent de vacature van Kade Logistiek |
| 8 | Terug in het gesprek, Ayla vraagt nog om de kluis | Ja / Kies zelf / Nee staan klaar |
| 9 | Nee op de kluis | Ayla respecteert het, en Ravi kan verder typen |
| 10 | Ayla gevraagd om een cv voor die vacature | "Maak een cv voor de vacature bij Kade Logistiek" |
| 11 | Ayla opent de cv-maker | "Ik open de cv-maker voor Planner logistiek bij Kade Logistiek", en "Solliciteren bij Kade Logistiek" opent |
| 12 | Een ontwerp kiezen | De cv-maker staat op stap 1, Ontwerp |

### Route 2: inloggen en pincode (`SignInTests`)

*Als student wil ik veilig inloggen met de code uit mijn authenticator-app, en PAVE daarna snel openen met mijn pincode.*

| # | Stap | Wat we controleren |
|---|---|---|
| 1 | Inlogscherm | Het scherm staat er na het laadscherm |
| 2 | E-mailadres en wachtwoord ingevuld | De velden zijn te vinden op hun naam (zoals VoiceOver ze leest) |
| 3 | Code uit de authenticator-app gevraagd | Na Inloggen: "Open je authenticator-app" |
| 4 | Code ingevuld | De 6 cijfers, en door naar de pincode |
| 5 | Pincode kiezen | 6 cijfers op het eigen toetsenblok van PAVE |
| 6 | Pincode herhalen | Dezelfde 6 cijfers |
| 7 | Ingelogd, Ayla staat klaar | "Wat wil je vandaag doen, Ravi?" |
| 8 | PAVE opnieuw geopend en vergrendeld | Na sluiten en openen: "Vul je pincode in" |
| 9 | Foute pincode | "Onjuiste pincode. Nog … pogingen." |
| 10 | Goede pincode, weer in PAVE | Het gesprek met Ayla staat er weer |

### Route 3: de kluis beheren (`VaultTests`)

*Als student wil ik mijn ervaring in mijn kluis zetten, ordenen en weer weghalen, zodat mijn kluis klopt.*

| # | Stap | Wat we controleren |
|---|---|---|
| 1 | Inloggen | Zoals route 2 |
| 2 | De kluis is nog leeg | "Je kluis is nog leeg", met een knop om bewijs toe te voegen |
| 3 | Bewijs toevoegen, zonder bestand | Toevoegen → Bewijs toevoegen → "Voeg een ervaring toe zonder bestand" |
| 4 | Basis ingevuld | Titel, organisatie, beschrijving en periode ("Ik doe dit nog") |
| 5 | Documenten, vaardigheden en toestemming | Door de vier stappen tot "Toevoegen" |
| 6 | Toegevoegd en meteen geopend, nog niet geverifieerd | Het bewijsstuk opent, met de status "Niet geverifieerd" |
| 7 | Terug in de kluis | Het bewijsstuk staat in de kluis |
| 8 | Map Werk aangemaakt | Toevoegen → Map aanmaken → naam → "Map aangemaakt" |
| 9 | In de nieuwe map, nog leeg | "Werk is nog leeg" |
| 10 | Bewijsstuk opnieuw geopend | Vanuit de kluis |
| 11 | Bewijsstuk verwijderd | Meer → Verwijderen → bevestigen, en het staat er niet meer |

### Route 4: een plan met Ayla (`PlanTests`)

*Als student wil ik met Ayla een plan maken en daarin bijhouden wat ik gedaan heb.*

| # | Stap | Wat we controleren |
|---|---|---|
| 1 | Inloggen | Zoals route 2 |
| 2 | Ayla gevraagd om een plan | "Maak een plan om mijn Scrum-certificaat te halen" |
| 3 | Ayla zet het plan klaar | "Je plan staat klaar bovenaan dit gesprek" |
| 4 | Het plan staat bovenin het gesprek | De planbalk met "0 van 4 afgerond" |
| 5 | Plan uitgeklapt, met de stappen | Alle vier de stappen en "Open plan" |
| 6 | Plan geopend | De pagina van het plan |
| 7 | Eerste stap afgerond | Tik op de stap → Afronden → "1 van 4" |
| 8 | Plan verwijderd | Meer → Plan verwijderen → bevestigen, en het plan is weg |

## Resultaten

<!-- e2e-results -->
Laatste run: **2026-11-30**, op iPhone 17 (iOS 27.0) en de dichte iPhone Duo (iOS 27.2), tegen de lokale Supabase met de nep-OpenRouter.

| Route | Stappen | iPhone 17 | Dichte Duo |
|---|---|---|---|
| 1. Hoofdreis van Ravi | 12 | ✅ geslaagd in 193 s · [video](e2e/iphone/MainJourneyTests/video.mp4) · [stappen](e2e/iphone/MainJourneyTests/) | ✅ geslaagd in 155 s · [video](e2e/duo/MainJourneyTests/video.mp4) · [stappen](e2e/duo/MainJourneyTests/) |
| 2. Inloggen en pincode | 10 | ✅ geslaagd in 89 s · [video](e2e/iphone/SignInTests/video.mp4) · [stappen](e2e/iphone/SignInTests/) | ✅ geslaagd in 89 s · [video](e2e/duo/SignInTests/video.mp4) · [stappen](e2e/duo/SignInTests/) |
| 3. Kluis beheren | 11 | ✅ geslaagd in 189 s · [video](e2e/iphone/VaultTests/video.mp4) · [stappen](e2e/iphone/VaultTests/) | ✅ geslaagd in 148 s · [video](e2e/duo/VaultTests/video.mp4) · [stappen](e2e/duo/VaultTests/) |
| 4. Plan met Ayla | 8 | ✅ geslaagd in 90 s · [video](e2e/iphone/PlanTests/video.mp4) · [stappen](e2e/iphone/PlanTests/) | ✅ geslaagd in 81 s · [video](e2e/duo/PlanTests/video.mp4) · [stappen](e2e/duo/PlanTests/) |

**8 van 8 geslaagd.** Elke stap heeft een screenshot in `docs/e2e/<toestel>/<route>/`.

Een paar momenten uit de hoofdreis op de iPhone:

<img src="e2e/iphone/MainJourneyTests/05%20Ayla%20vond%20vacatures%3B%20de%20kaart%20blijft%20in%20de%20chat.jpg" alt="05 Ayla vond vacatures; de kaart blijft in de chat" width="220"> <img src="e2e/iphone/MainJourneyTests/06%20Vacatures%20geopend.jpg" alt="06 Vacatures geopend" width="220"> <img src="e2e/iphone/MainJourneyTests/11%20Ayla%20opent%20de%20cv-maker.jpg" alt="11 Ayla opent de cv-maker" width="220">

<sub>05 Ayla vond vacatures; de kaart blijft in de chat · 06 Vacatures geopend · 11 Ayla opent de cv-maker</sub>
<!-- /e2e-results -->

## Wat de E2E-tests opleverden

Volgens de opbouw van [test.md](test.md): **resultaat → verbetering → effect**.

| Resultaat | Verbetering | Effect |
|---|---|---|
| De invoervelden (e-mailadres, wachtwoord en de velden van bewijs) hadden **geen label voor VoiceOver**. Het woord "Wachtwoord" stond er los boven, dus VoiceOver las alleen de voorbeeldtekst ("Vul je wachtwoord in"). De test kon het veld daardoor niet op zijn naam vinden. | `PaveTextField` geeft het veld zijn label (`accessibilityLabel`). | VoiceOver zegt nu "Wachtwoord, beveiligd tekstveld". De test vindt het veld zoals een VoiceOver-gebruiker. |
| iOS vraagt na het inloggen **"Save Password?"** op een moment dat iOS zelf kiest: soms over het codescherm, soms over de pincode. Wat je dan typt, komt niet aan. | De test tikt de vraag weg en typt opnieuw, zoals een mens. | De test is stabiel. **Voor gebruikerstest 2:** kijken of testers hier last van hebben (de cijfers lijken te verdwijnen). |
| Na een zoekopdracht ligt Ayla's lijstje **"3 dingen gedaan" over de onderkant van de vacaturekaart**. Een tik daar komt op het lijstje terecht, niet op de kaart. | Het gesprek maakt ruimte voor het lijstje, zoals voor de melding dat je offline bent. | De kaart staat boven het lijstje. De test tikt de kaart nu aan terwijl het lijstje er nog is. |
| Na die verbetering **faalde de hoofdreis op de Duo**: als het lijstje na een paar seconden wegging, schoof het gesprek terug omlaag, net op het moment dat de test op de kaart tikte. Een mens kan dat ook overkomen. | De ruimte blijft staan tot je weer iets stuurt. | Niets beweegt meer onder je vinger. Daarna 8 van 8 geslaagd. |
| Het chatveld "Vraag het aan Ayla" had alleen een voorbeeldtekst en geen label. | De chatvelden (in het gesprek, bij praten en op een pagina) heten voor VoiceOver "Bericht aan Ayla". | VoiceOver zegt wat het veld is, ook als er al tekst in staat. De test vindt het veld op die naam. |
| De lokale Supabase **startte niet meer** met de Supabase-CLI 2.58.5: de opslag kende een migratie van het echte project niet. | CLI 2.122.1 in `e2e-tests.sh` en `integration-tests.sh`. | Ook de integratietests draaien weer. |
| Vacatures en opleidingen zoeken op internet ging **altijd naar het echte OpenRouter**, ook lokaal. | Ook die aanroepen gebruiken nu het instelbare adres (`completionsURL`). | Vacatures zoeken is lokaal te testen, gratis. Op de echte server verandert niets. |
| De tests bevestigen dat de fixes van 27 november werken: de vacaturekaart blijft in de chat tot je tikt, "Bekijken" staat op de kaart, en "maak een cv voor de vacature bij …" opent de cv-maker. | — | Dit was eerder alleen met de hand getest op de Duo. |

## Wat we niet testen

| Niet | Waarom | Hoe dan wel |
|---|---|---|
| Of Ayla **goede** antwoorden geeft | De nep-OpenRouter geeft vaste antwoorden | Evals met het echte model ([evals](../shared/supabase/functions/ayla/evals)) |
| Face ID / Touch ID | Niet te bedienen vanuit XCUITest | Met de hand op de Duo; de test kiest "Niet nu" |
| Cameraknop, Dynamic Island, Watch, AirPods | De simulator heeft ze niet | Met de hand op de echte Duo en Watch |
| Open Duo en iPad | Keuze voor deze ronde: iPhone en dichte Duo | Kan als `E2E_DEVICES` erbij |
| Delen met een echte link, e-mail, meldingen | Hebben echte diensten nodig | Integratietests en met de hand |
| De echte productiedatabase | Bewust niet: hij is gedeeld met het web-team | Lokaal hetzelfde schema |

## Een route toevoegen

1. Maak `ios/PAVEUITests/<Naam>Tests.swift` met een klasse die erft van `E2ETestCase`:

   ```swift
   final class ProfileTests: E2ETestCase {
       func testShareProfile() throws {
           let account = try E2EAccount.make("profile")
           signIn(account)
           step("Profiel geopend") {
               tap("Profiel")
               waitFor(text("Snel delen"))
           }
       }
   }
   ```

2. Schrijf elke stap als `step("…")`, in gewoon Nederlands zoals een gebruiker het zou zeggen. Gebruik geen dubbele punt, want die valt uit de bestandsnaam weg.
3. Zoek knoppen en velden op hun **tekst of VoiceOver-label**: `tap("Toevoegen")`, `fill("Titel", with: …)`, `anyContaining("…")`. Lukt dat niet, dan mist het element waarschijnlijk een goed label. Dat is ook voor VoiceOver een probleem, dus los het in de app op.
4. Heeft je route een antwoord van Ayla nodig, voeg dan een scenario toe aan `respond()` in `ios/scripts/fake-openrouter.mjs`.
5. Draai alleen jouw route: `ios/scripts/e2e-tests.sh ProfileTests`.

Hulpmiddelen in `ios/PAVEUITests/Support/`:
- `E2EAccount`: een account met authenticator; `insert(_:_:)` zet vooraf gegevens klaar via de REST-API.
- `E2ETestCase`: `launchClean()`, `relaunch()`, `step(_:)`, `tap`, `fill`, `typeOnKeypad`, `dismissSavePassword`, `signIn`, `ask`, `addEvidence`, `closeSheet`.

## Problemen oplossen

| Probleem | Oplossing |
|---|---|
| "Is local Supabase running?" | Start Docker. Draai via het script, of start zelf: `cd shared && npx -y supabase@2.122.1 start`, en `node ios/scripts/fake-openrouter.mjs`. |
| Ayla geeft overal hetzelfde testantwoord | De nep-OpenRouter herkent de vraag niet: kijk in `respond()` of je scenario er staat. Zet `shared/supabase/functions/.env` op de nep-OpenRouter (het script doet dat). |
| Een stap faalt zonder duidelijke reden | Open het resultaat in Xcode, of kijk in `docs/e2e/<toestel>/<route>/`: de laatste screenshot en de video laten zien wat er in beeld was. In het resultaat zit ook de schermopbouw (UI hierarchy). |
| Tests worden traag of tikken mis | De Mac is zwaar belast (veel simulators, een build). Laat de run alleen lopen; de tests wachten tot iets echt aan te tikken is, maar alles heeft een tijdslimiet. |
| Na de run staat de echte OpenRouter-sleutel niet meer in `.env` | Het script zet hem terug bij het afsluiten. Stopte de run hard, kijk dan in `$TMPDIR/pave-e2e/env.backup`. |
