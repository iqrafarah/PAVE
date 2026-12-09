# PAVE – Personal Achievement & Vision Environment

PAVE is een **prototype** van een digitaal ontwikkelportfolio voor studenten, gemaakt in opdracht van **Npuls en SURF**. Het werkt scenario 3 uit, **Ravi + AI**: AI-assistent Ayla helpt bij loopbaanoriëntatie, vacatures, cv en brief, en persoonlijke ontwikkeling. De gebruiker beslist zelf en geeft per gegeven toestemming.

PAVE bestaat uit een webapp (Nuxt) en een iOS-app (SwiftUI) met één gedeelde Supabase-backend. PAVE is niet productieklaar.

**Live:** [pave.iqrafarah.nl](https://pave.iqrafarah.nl) · **Figma:** [FEDDIES](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=906-5248) · **Notion:** [PAVE Home](https://app.notion.com/p/Home-30a966164b7082409b2001f290d1025e)

## Inhoud

[Functionaliteiten](#functionaliteiten) · [Tech stack](#tech-stack) · [Architectuur](#architectuur) · [Projectstructuur](#projectstructuur) · [Installatie](#installatie) · [Environment variables](#environment-variables) · [Database en backend](#database-en-backend) · [Ayla](#ayla) · [Beveiliging en privacy](#beveiliging-en-privacy) · [Testing](#testing) · [Git-workflow](#git-workflow) · [Deployment](#deployment) · [Bekende beperkingen](#bekende-beperkingen) · [Team](#team)

## Functionaliteiten

**Werkend op web en iOS**
- Account aanmaken met e-mailcode, inloggen met verplichte tweestapsverificatie (TOTP), wachtwoord vergeten met e-mailcode
- Ayla: chat met streaming, spraakmodus, geheugen, projecten, chatgeschiedenis
- Kluis: bewijs toevoegen (ook door Ayla laten invullen), mappen, bestanden, verificatie aanvragen
- Vacatures zoeken en bewaren, cv en brief met Ayla, sollicitaties bijhouden, oefengesprek
- Plan: doelen met stappen, ook voorgesteld door Ayla
- Profiel delen via link of QR-code, met logboek van wie keek
- Instellingen, onboarding, Nederlands / Engels / Papiamentu

**Alleen iOS:** pincode en Face ID, Apple Watch-app, widgets, Siri en Live Activities.

**Gedeeltelijk of gesimuleerd**

| Onderdeel | Status |
| --- | --- |
| Banenbeurs | Gesimuleerd: de werkgevers doen niet echt mee, de recruiter wordt nagespeeld |
| Wallet (iOS) | Gesimuleerd: een verzonnen wallet, zonder koppeling met een echte wallet |
| Meldingen | Geen echte push; de app ververst zelf |
| E-mail (Berichten) | Alleen iCloud Mail |
| Apple Watch | Afhankelijk van `ayla-listen`, niet getest op een echte Watch |

iOS loopt op een aantal punten voor op web, zie [docs/web-gelijktrekken.md](docs/web-gelijktrekken.md).

## Tech stack

| | |
| --- | --- |
| **Web** | Nuxt 4, Vue 3, TypeScript, Tailwind CSS 4, `@nuxtjs/supabase`, npm |
| **iOS** | SwiftUI, Swift 6, iOS/watchOS 26, Swift-package `PAVECore`, `supabase-swift` |
| **Backend** | Supabase: Postgres, Auth, Storage, Realtime, Edge Functions (Deno) |
| **AI** | Mistral-modellen via OpenRouter (optioneel via de Fontys-gateway), `gpt-audio-mini` voor de stem |
| **Vacatures** | Adzuna, Jooble |

## Architectuur

```
  Web (Nuxt)      iPhone/iPad      Apple Watch
       └──────────────┼───────────────┘
                 Supabase
   Auth · Postgres + RLS · Storage · Realtime
        Edge Functions (Ayla e.a.)
                      │
       OpenRouter / Fontys · Adzuna · Jooble
```

- Eén backend en één Ayla per account: gesprekken, geheugen en kluis zijn op elk toestel gelijk.
- De apps bevatten geen prompts of API-sleutels. Alle AI loopt via Edge Functions, met de sessie van de gebruiker.
- Web heeft één eigen serverroute: `web/server/api/email` (een browser kan geen IMAP/SMTP gebruiken).

## Projectstructuur

```
web/                 Nuxt-app (pages, components, composables per feature)
ios/                 Xcode-project: PAVE (app), PAVECore, PAVEWatch, PAVEWidgets, tests
shared/ayla/         API-contract van Ayla
shared/supabase/     migrations/, functions/, local/ (schema-dump), seed/ (testdata)
docs/                Documentatie per onderwerp
Conventions.md       Teamafspraken
```

Meer detail: [web/guidance.md](web/guidance.md), [ios/README.md](ios/README.md), [docs/auth.md](docs/auth.md), [docs/ayla.md](docs/ayla.md), [docs/vault.md](docs/vault.md).

## Installatie

Nodig: toegang tot het Supabase-project en een testaccount met een authenticator-app.

**Web** (Node.js 22.13+ of 24):

```sh
cd web
npm ci
cp .env.example .env   # waarden invullen
npm run dev            # http://localhost:3000
```

**iOS** (Xcode 26+):

1. Kopieer `ios/Config/Local.xcconfig.example` naar `ios/Config/Local.xcconfig`.
2. Vul `DEVELOPMENT_TEAM` en de Supabase-waarden in. Laat je die leeg, dan start de app in de demomodus (zie [ios/README.md](ios/README.md)).
3. Open `ios/PAVE.xcodeproj`, kies het scheme **PAVE** en start de app.

**Lokale Supabase** (optioneel, voor tests; Docker nodig): `cd shared && npx -y supabase@2.122.1 start`.

## Environment variables

Echte waarden staan nooit in Git.

| Waar | Variabele | Uitleg |
| --- | --- | --- |
| `web/.env` | `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` | Project-URL en publieke sleutel (nooit de service-role-sleutel) |
| `web/.env` | `NUXT_EMAIL_SECRET` | Optioneel, minimaal 32 tekens; versleutelt de e-mailwachtwoorden |
| `Local.xcconfig` | `DEVELOPMENT_TEAM`, `APP_BUNDLE_IDENTIFIER` | Signing |
| `Local.xcconfig` | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `PAVE_WEB_URL` | Dezelfde Supabase-waarden als web; schrijf `https:/$()/…` |
| Supabase secrets | `OPENROUTER_API_KEY` | Taal- en spraakmodellen |
| Supabase secrets | `FONTYS_API_KEY`, `FONTYS_BASE_URL` | Optioneel, de Fontys-gateway |
| Supabase secrets | `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `JOOBLE_API_KEY`, `JOOBLE_HOST` | Vacatures zoeken |

## Database en backend

- **Migraties** staan in `shared/supabase/migrations/` en worden in de SQL Editor van het gehoste project uitgevoerd. Ze bouwen het schema niet vanaf nul op; het volledige schema staat in `shared/supabase/local/public.sql` (te verversen met `local/refresh.sh`).
- **Storage:** de buckets `pave-vault` (kluisbestanden), `pave-avatars` en `profile-shares`.
- **Auth:** e-mail en wachtwoord met verplichte TOTP. De dashboardinstellingen staan in [docs/auth.md](docs/auth.md).
- **Edge Functions** (`shared/supabase/functions/`): `ayla` (het brein), `ayla-voice`, `ayla-listen`, `ayla-evidence`, `ayla-skills`, `ayla-document`, `ayla-plan`, `ayla-practice`, `company-about`, `company-logo`, `vault-review`, `vault-wallet`, `share-view`, `fair-inbox`, `qr`.
- Wijzigingen aan schema, RLS, storage of functies stem je af tussen web en iOS.

## Ayla

- De apps sturen een vraag naar de Edge Function `ayla`. Die controleert de sessie, bouwt de prompt, roept het model aan en geeft een gestructureerd antwoord terug. Het contract staat in [shared/ayla/](shared/ayla/).
- **Geheugen:** Ayla stelt feiten voor en bewaart ze pas na bevestiging. Gevoelige onderwerpen slaat ze nooit op. De gebruiker kan notities bekijken, wijzigen, verwijderen of het geheugen uitzetten.
- **Toestemming:** per kluisitem ("Ayla mag dit bekijken") en per gesprek. De server controleert dit. Wijzigingen doet Ayla alleen na bevestiging.
- **Spraak** wordt op het toestel herkend; alleen tekst gaat naar de server.

Meer in [docs/ayla.md](docs/ayla.md).

## Beveiliging en privacy

- Verplichte tweestapsverificatie, afgedwongen met RLS (`is_mfa_verified()`) en in de Edge Functions.
- RLS op alle tabellen met gebruikersdata. De apps gebruiken alleen de publieke sleutel.
- iOS: de pincode staat als hash in de Keychain, met optioneel Face ID.
- E-mailwachtwoorden op web worden versleuteld (AES-256-GCM).
- **Niet geschikt voor echte persoonsgegevens:** er is geen AVG-toets gedaan en er zijn geen verwerkersovereenkomsten. OpenRouter garandeert geen verwerking binnen de EU.

## Testing

| Wat | Commando |
| --- | --- |
| Web | `cd web && npm run typecheck && npm run test:onboarding && npm run test:auth && npm run test:vault-date` |
| Edge Functions | `node --test shared/supabase/functions/<functie>/tests/` |
| PAVECore | `swift test --package-path ios/PAVECore` |
| iOS unit tests | Xcode, scheme **PAVE**, ⌘U |
| Integratie / E2E (Docker) | `ios/scripts/integration-tests.sh`, `ios/scripts/e2e-tests.sh` |

Er is geen CI. De resultaten van gebruikerstests staan in [docs/test.md](docs/test.md).

## Git-workflow

- `main` is de stabiele versie, `dev` de integratiebranch.
- Werk op een branch vanuit `dev` (`feat/web/…`, `feat/ios/…`, `fix/…`, `docs/…`).
- Een pull request naar `dev` heeft minimaal één goedkeuring nodig. `dev` gaat pas naar `main` als hij stabiel is.

Zie [Conventions.md](Conventions.md).

## Deployment

- **Database:** migratie uitvoeren in de SQL Editor van Supabase.
- **Edge Functions:** vanuit `shared/`: `supabase functions deploy <functie> --project-ref <ref>`. Secrets zet je met `supabase secrets set`.
- **Web:** `npm run build` (een Node-server is nodig vanwege de e-mailroutes). TODO: hostingprovider vastleggen.
- **iOS:** bouwen via Xcode. Voor TestFlight is een betaald Apple Developer-account nodig.
- **Toegang tot Supabase:** via een uitnodiging van de projecteigenaar, Iqra Farah. De sleutels staan niet in de repo.

## Bekende beperkingen

- Prototype: geen echte push, geen CI, geen AVG-toets.
- Banenbeurs, wallet, organisaties en beoordelaars zijn demo- of testgegevens.
- Ayla deelt een cv niet zelf met een werkgever en plant geen gesprekken in (zie [docs/gap-analyse.md](docs/gap-analyse.md)).
- De Papiamentse vertaling is niet door een moedertaalspreker gecontroleerd.
- Modellen kunnen zonder aankondiging verdwijnen; controleer dat met `shared/supabase/functions/ayla/evals/run.ts`.
- TODO: per migratie bevestigen of die op het gehoste project is uitgevoerd.

## Team

| Naam | Rol |
| --- | --- |
| Yassine Airad | Web |
| Gianna Beenen | Web |
| Daaf Heijnekamp | iOS |
| Iqra Farah | iOS, eigenaar Supabase-project |

Bij de start werkten Iqra en Yassine aan web en Daaf en Gianna aan iOS; tijdens het project wisselden Iqra en Gianna van platform.
