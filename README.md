# PAVE – Personal Achievement & Vision Environment

PAVE is een prototype van een digitaal ontwikkelportfolio voor studenten. Het bestaat uit een webapplicatie (Nuxt) en een iOS-applicatie (SwiftUI, met Apple Watch-app en widgets). Beide apps gebruiken dezelfde Supabase-backend. De AI-assistent Ayla draait als Supabase Edge Function.

> PAVE is een **prototype** en is niet productieklaar. Een deel van de functionaliteit is gesimuleerd of nog niet afgerond (zie [Bekende beperkingen](#14-bekende-beperkingen)).

## Inhoud

1. [Projectomschrijving](#1-projectomschrijving)
2. [Functionaliteiten](#2-functionaliteiten)
3. [Tech stack](#3-tech-stack)
4. [Architectuur](#4-architectuur)
5. [Projectstructuur](#5-projectstructuur)
6. [Installatie](#6-installatie)
7. [Environment variables](#7-environment-variables)
8. [Database en backend](#8-database-en-backend)
9. [AI-assistent Ayla](#9-ai-assistent-ayla)
10. [Beveiliging en privacy](#10-beveiliging-en-privacy)
11. [Testing](#11-testing)
12. [Git-workflow](#12-git-workflow)
13. [Deployment](#13-deployment)
14. [Bekende beperkingen](#14-bekende-beperkingen)
15. [Relevante links](#15-relevante-links)
16. [Team](#16-team)

---

## 1. Projectomschrijving

| | |
| --- | --- |
| **Opdrachtgever** | Npuls en SURF (traject "Ontwikkelgids") |
| **Aanleiding** | Studenten hebben hun bewijs van leren (diploma's, certificaten, stages, feedback) verspreid over systemen en krijgen weinig ondersteuning bij loopbaanoriëntatie. Npuls en SURF verkennen een persoonlijke ontwikkelgids waarin de student zelf de regie heeft. |
| **Doel** | Een klikbaar, testbaar prototype dat één scenario in de diepte uitwerkt: **scenario 3, Ravi + AI**. AI-assistent Ayla helpt Ravi bij loopbaanoriëntatie, passende vacatures, cv en brief, en persoonlijke ontwikkeling. Ayla stelt voor; de gebruiker beslist en geeft per gegeven toestemming. |
| **Doelgroep** | Studenten en scholieren (mbo, hbo, wo) die werken aan hun leer- en loopbaanontwikkeling. Secundair: beoordelaars (docenten, stagebegeleiders, werkgevers) die bewijs verifiëren. |
| **Uitvoering** | TODO: onderwijsinstelling, opleiding en projectperiode bevestigen. |

De achtergrond (bronnen van Npuls/SURF, eisen per bouwsteen en wat er wel en niet is gebouwd) staat in [docs/gap-analyse.md](docs/gap-analyse.md).

## 2. Functionaliteiten

Legenda: **Werkend** = functioneert tegen de echte backend. **Gedeeltelijk** = werkt, maar onvolledig of nog niet op beide platforms gelijk. **Gesimuleerd** = demo met fictieve of nagespeelde gegevens.

| Onderdeel | Web | iOS | Status | Toelichting |
| --- | :-: | :-: | --- | --- |
| Inloggen met e-mail en wachtwoord | ja | ja | Werkend | Supabase Auth. |
| Tweestapsverificatie (TOTP) | ja | ja | Werkend | Verplicht voor elk account. |
| Wachtwoord vergeten met e-mailcode | ja | ja | Werkend | Code van 6 cijfers, daarna authenticator-code. |
| Registreren | ja | nee | Gedeeltelijk | Alleen op web (`/register`). Zie [Bekende beperkingen](#14-bekende-beperkingen). |
| Pincode en Face ID / Touch ID | nee | ja | Werkend | Alleen iOS; hash in de Keychain. |
| Ayla: chat met streaming, chatgeschiedenis, zoeken, vastzetten, archiveren | ja | ja | Werkend | Edge Function `ayla`. |
| Ayla: geheugen ("Wat Ayla over je weet") | ja | ja | Werkend | Alleen na bevestiging van de gebruiker. |
| Ayla: spraakmodus | ja | ja | Werkend | Herkenning op het toestel, stem via `ayla-voice`. |
| Ayla: projecten met bronnen | ja | ja | Werkend | |
| Kluis: bewijs toevoegen, mappen, filters, bestanden | ja | ja | Werkend | Opslag in bucket `pave-vault`. |
| Kluis: "Laat Ayla invullen" en vaardigheden voorstellen | ja | ja | Werkend | `ayla-evidence`, `ayla-skills`. |
| Verificatieaanvragen en beoordelaarsinbox | ja | ja | Werkend | `vault-review`; organisaties en beoordelaars zijn testgegevens. |
| Wallet ("Uit je wallet") | – | ja | Gesimuleerd | `vault-wallet` gebruikt een verzonnen wallet; er is geen koppeling met een echte wallet. |
| Vacatures zoeken, bewaren, matchen | ja | ja | Werkend | Adzuna en Jooble via `ayla`; werkt alleen als de API-sleutels zijn gezet. |
| Cv en motivatiebrief met Ayla, sollicitaties bijhouden | ja | ja | Werkend | `ayla-document`; iOS heeft meer sjablonen en herinneringen. |
| Oefengesprek met rapport | ja | ja | Werkend | `ayla-practice`. |
| Over de werkgever | ja | ja | Werkend | `company-about`, `company-logo`. |
| Plan (doelen met stappen, stappen van Ayla) | ja | ja | Werkend | `ayla-plan`. iOS heeft daarnaast Live Activity / Dynamic Island. |
| Profiel delen via link of QR, met logboek "Wie keek er" | ja | ja | Werkend | Publieke weergave op web `/gedeeld/[code]` via `share-view`. |
| Banenbeurs (QR-codes van werkgevers, kaartje achterlaten) | ja | ja | Gesimuleerd | Werkgevers doen niet mee aan PAVE; in de demo speelt iemand de recruiter via `fair-inbox`. |
| Meldingen (inbox, Recent verwijderd, meerdere selecteren) | ja | ja | Gedeeltelijk | Geen echte push; zie beperkingen. |
| Berichten: e-mail via iCloud Mail | ja | ja | Gedeeltelijk | Alleen iCloud (IMAP/SMTP met app-specifiek wachtwoord). |
| Instellingen (account, apparaten, weergave, personalisatie, privacy, taal, gegevens bewaren) | ja | ja | Werkend | |
| Talen: Nederlands, Engels, Papiamentu | ja | ja | Gedeeltelijk | Papiamentu is nog niet door een moedertaalspreker gecontroleerd. |
| Onboarding en uitleg per pagina | ja | ja | Werkend | Voortgang per toestel. |
| Apple Watch (spraak met Ayla) | – | ja | Gedeeltelijk | Afhankelijk van `ayla-listen`; zie beperkingen. |
| Widgets, Siri, Bedieningspaneel, sneltoetsen, Handoff | – | ja | Werkend | Openen alleen de app; tonen geen persoonsgegevens. |

Gedetailleerde beschrijvingen per scherm staan in [ios/README.md](ios/README.md) en [docs/](docs/). Verschillen tussen web en iOS staan in [docs/web-gelijktrekken.md](docs/web-gelijktrekken.md).

## 3. Tech stack

### Web (`web/`)

| Onderdeel | Gebruikt |
| --- | --- |
| Framework | Nuxt `^4.6.3`, Vue `^3.5.44`, vue-router `^5.4.0` |
| Taal | TypeScript |
| Styling | Tailwind CSS `^4.3.4` (via `@tailwindcss/vite`) |
| Supabase | `@nuxtjs/supabase` `^2.1.0` |
| E-mail (serverroutes) | `imapflow`, `mailparser`, `nodemailer` |
| Documenten | `pdfjs-dist` (tekst uit pdf's lezen) |
| Pakketbeheer | npm (`package-lock.json`) |
| Tests | Node's ingebouwde test runner (`node --test`) |

### iOS (`ios/`)

| Onderdeel | Gebruikt |
| --- | --- |
| UI | SwiftUI, Swift 6 |
| Minimale versie | iOS 26.0, watchOS 26.0 (Xcode 26 of nieuwer) |
| Gedeelde logica | Swift-package `PAVECore` (zonder UI) |
| Supabase | `supabase-swift` vanaf `2.55.0` (product `Auth`) |
| Targets | iPhone/iPad-app `PAVE`, `PAVEWatch`, `PAVEWidgets` (WidgetKit) |
| Apple-frameworks | o.a. WidgetKit, ActivityKit, App Intents, Speech, Vision, PDFKit, Core Spotlight, LocalAuthentication |
| Tests | Swift Testing (`PAVETests`, `PAVECore/Tests`), XCUITest (`PAVEUITests`) |

### Backend en externe diensten

| Onderdeel | Gebruikt |
| --- | --- |
| Backend | Supabase: Postgres, Auth (TOTP-MFA), Storage, Realtime, Edge Functions (Deno/TypeScript) |
| Taalmodellen | Mistral-modellen via OpenRouter (alleen door Mistral gehost); optioneel de Fontys-gateway |
| Spraak | `openai/gpt-audio-mini` (stem), `mistralai/voxtral-small-24b-2507` (spraak naar tekst voor de Watch), beide via OpenRouter |
| Vacatures | Adzuna, Jooble |
| Lokale ontwikkeling | Supabase CLI (via `npx`), Docker |

## 4. Architectuur

```
   Web (Nuxt)            iPhone / iPad (SwiftUI)        Apple Watch
       │                         │                          │
       │  Supabase-sessie (aal2) │                          │ kortlevend token via iPhone
       └──────────────┬──────────┴──────────────┬───────────┘
                      │                         │
               Supabase (gedeeld project)       │
     ┌────────────────┼─────────────────────────┼───────────────┐
     │ Auth (TOTP)    Postgres + RLS    Storage   Realtime       │
     │                                                          │
     │ Edge Functions: ayla, ayla-voice, ayla-listen, ayla-*,   │
     │ vault-review, vault-wallet, share-view, fair-inbox, qr,  │
     │ company-about, company-logo                              │
     └──────────────┬───────────────────────────┬───────────────┘
                    │                           │
          OpenRouter / Fontys-gateway     Adzuna, Jooble
          (Mistral, gpt-audio-mini)       (vacatures)

   web/server/api/email ──► iCloud Mail (IMAP/SMTP)  (alleen web; iOS praat zelf met iCloud)
```

- **Eén backend, één Ayla per account.** Gesprekken, geheugen, kluis, plannen en toestemmingen horen bij het account en zijn op elk toestel gelijk. Wijzigingen komen live binnen via Supabase Realtime.
- **Apps bevatten geen prompts of API-sleutels.** De browser en de iOS-app gebruiken alleen de publieke Supabase-sleutel en de sessie van de gebruiker. Alle AI-aanroepen lopen via Edge Functions.
- **Edge Functions draaien met de sessie van de gebruiker**, zodat RLS en tweestapsverificatie gelden. Alleen `vault-review`, `vault-wallet`, `share-view` en `fair-inbox` gebruiken de service-role-sleutel, na eigen controles.
- **Web heeft één serverfunctie**: `web/server/api/email/` voor e-mail, omdat een browser geen IMAP/SMTP kan gebruiken. Al het andere hoort in Supabase (zie [web/guidance.md](web/guidance.md#6-server-routes)).
- **Contracten** voor Ayla staan in [shared/ayla/](shared/ayla/) (`reply.schema.json`, voorbeelden).

## 5. Projectstructuur

```
PAVE/
├── web/                     Nuxt-webapplicatie
│   ├── app/pages/           Routes (bestandsnaam = URL)
│   ├── app/components/      UI per feature: ayla, vault, plan, share, vacancies, apply, email, notifications, settings, auth, layout, ui
│   ├── app/composables/     State en Supabase-toegang per feature
│   ├── app/utils/           Helpers en teksten per feature
│   ├── app/middleware/      mfa.global.ts (MFA-routing), startPage.global.ts
│   ├── app/plugins/         Sessie, taal, weergave, foutafhandeling
│   ├── server/api/email/    Serverroutes voor e-mail (iCloud)
│   ├── public/i18n/         Vertalingen (EN, PAP)
│   ├── scripts/             Vertalingen overnemen van iOS, ontbrekende vertalingen vinden
│   ├── tests/               Node-tests
│   └── guidance.md          Codeerrichtlijnen voor web
├── ios/
│   ├── PAVE/                iPhone/iPad-app: App/, DesignSystem/, Features/, Resources/
│   ├── PAVECore/            Swift-package met gedeelde logica en tests (incl. integratietests)
│   ├── PAVEWatch/           Apple Watch-app (spraakbot)
│   ├── PAVEWidgets/         Widgets, Live Activities, Bedieningspaneel
│   ├── Shared/              Code en fonts gedeeld door app, Watch en widgets
│   ├── PAVETests/           Unit tests (Swift Testing)
│   ├── PAVEUITests/         End-to-end tests (XCUITest)
│   ├── Config/              Local.xcconfig.example
│   ├── scripts/             Integratie- en E2E-testscripts, nep-OpenRouter
│   └── README.md            Uitgebreide iOS-documentatie
├── shared/
│   ├── ayla/                API-contract van Ayla (JSON-schema, voorbeelden)
│   └── supabase/
│       ├── config.toml      Configuratie lokale Supabase en Edge Functions
│       ├── migrations/      SQL-migraties (alleen manier om het schema te wijzigen)
│       ├── functions/       Edge Functions (Deno) met tests
│       ├── local/           Schema-dump voor de lokale stack + refresh.sh
│       └── seed/            Test- en voorbeelddata (handmatig uitvoeren)
├── docs/                    Projectdocumentatie (auth, ayla, kluis, verificatie, tests, UI-teksten)
├── Conventions.md           Team- en Git-afspraken
└── README.md
```

Belangrijke documentatie:

| Bestand | Onderwerp |
| --- | --- |
| [Conventions.md](Conventions.md) | Naamgeving, Git, Definition of Done |
| [web/guidance.md](web/guidance.md) | Webrichtlijnen, Supabase-regels, cross-platform contract |
| [ios/README.md](ios/README.md) | iOS-structuur, afspraken, demo-accounts, schermgedrag |
| [docs/auth.md](docs/auth.md) | Inloggen, MFA, wachtwoordregels, dashboardinstellingen |
| [docs/ayla.md](docs/ayla.md) | Ontwerp en API van Ayla |
| [docs/vault.md](docs/vault.md), [docs/verificatie.md](docs/verificatie.md) | Kluis, verificatie, organisaties |
| [docs/ui-teksten.md](docs/ui-teksten.md) | Woordenlijst en standaardteksten (web en iOS) |
| [docs/test.md](docs/test.md), [docs/e2e.md](docs/e2e.md) | Testrondes en end-to-end tests |

## 6. Installatie

### Benodigdheden

| Voor | Nodig |
| --- | --- |
| Web | Node.js 22.13+ of 24.x met npm (eis van `pdfjs-dist`) |
| iOS | macOS met Xcode 26 of nieuwer, simulator of toestel met iOS 26+ |
| Beide (echte backend) | Toegang tot het gedeelde Supabase-project (URL en publieke sleutel), een testaccount en een authenticator-app |
| Lokale backend / tests | Docker (draaiend) en Node.js; de Supabase CLI wordt via `npx` gestart |

> De web- en iOS-app maken geen eigen backend aan. Zonder toegang tot het Supabase-project (of een lokale stack, zie hieronder) werkt alleen de iOS-demomodus.

### Web lokaal starten

```sh
cd web
npm ci
cp .env.example .env      # eenmalig; vul de waarden in (zie sectie 7)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), log in met een testaccount en rond de tweestapsverificatie af.

| Commando (in `web/`) | Doel |
| --- | --- |
| `npm run dev` | Ontwikkelserver |
| `npm run typecheck` | TypeScript- en Vue-typecontrole |
| `npm run build` | Productiebuild in `.output/` |
| `npm run preview` | Productiebuild lokaal bekijken |
| `npm run test:onboarding`, `test:auth`, `test:vault-date` | Tests (zie [Testing](#11-testing)) |
| `npm run postinstall` | Nuxt-types opnieuw genereren (`nuxt prepare`) |

### iOS lokaal starten

1. Kopieer `ios/Config/Local.xcconfig.example` naar `ios/Config/Local.xcconfig` (staat in `.gitignore`).
2. Vul `DEVELOPMENT_TEAM` in (Xcode → Settings → Accounts). Is de bundle-id `nl.fontys.pave` al in gebruik, zet dan een eigen `APP_BUNDLE_IDENTIFIER`.
3. Vul `SUPABASE_URL` en `SUPABASE_PUBLISHABLE_KEY` in voor de echte backend. Laat ze leeg voor de demomodus met mock-accounts (zie [ios/README.md](ios/README.md#demo-accounts-mock)); in de demomodus zijn Ayla en de kluis niet beschikbaar.
4. Open `ios/PAVE.xcodeproj`, kies het scheme **PAVE** en een simulator of toestel, en start de app.
5. Op een fysiek toestel: zet de Ontwikkelaarsmodus aan. Met een gratis Apple-account verloopt de installatie na 7 dagen.

Wijzigingen in `PAVECore` worden soms niet opgepikt; gebruik dan Product → Clean Build Folder.

### Lokale Supabase (optioneel)

Voor de integratie- en E2E-tests draait een lokale Supabase-stack vanuit `shared/` (poorten 553xx, zie `shared/supabase/config.toml`). Het schema komt uit een dump van het gehoste project (`shared/supabase/local/`), niet uit de migraties, omdat een deel van de tabellen is aangemaakt voordat migraties werden bijgehouden.

```sh
cd shared
npx -y supabase@2.122.1 start
```

Na een nieuwe migratie op het gehoste project ververs je de dump met `shared/supabase/local/refresh.sh` (vereist `supabase login` en `supabase link`). Testaccounts en voorbeelddata staan in `shared/supabase/seed/`; lees de uitleg bovenaan elk bestand voordat je het uitvoert.

## 7. Environment variables

Echte waarden staan nooit in Git. `.env`, `Local.xcconfig` en `shared/supabase/functions/.env` zijn genegeerd.

### Web – `web/.env`

| Variabele | Verplicht | Uitleg |
| --- | --- | --- |
| `NUXT_PUBLIC_SUPABASE_URL` | ja | URL van het Supabase-project |
| `NUXT_PUBLIC_SUPABASE_KEY` | ja | Publieke anon/publishable key. Nooit de service-role-sleutel. |
| `NUXT_EMAIL_SECRET` | nee | Alleen server. Sleutel (minimaal 32 tekens, bijv. `openssl rand -base64 48`) waarmee de app-specifieke iCloud-wachtwoorden worden versleuteld (AES-256-GCM). Zonder deze waarde is e-mail op web niet beschikbaar. |

### iOS – `ios/Config/Local.xcconfig`

| Variabele | Verplicht | Uitleg |
| --- | --- | --- |
| `DEVELOPMENT_TEAM` | ja (toestel) | Apple Team ID voor signing |
| `APP_BUNDLE_IDENTIFIER` | nee | Eigen bundle-id als de standaard al bezet is |
| `SUPABASE_URL` | nee | Zelfde URL als web. Schrijf `https:/$()/…` (xcconfig ziet `//` als commentaar). Leeg = demomodus. |
| `SUPABASE_PUBLISHABLE_KEY` | nee | Zelfde publieke sleutel als web |
| `PAVE_WEB_URL` | nee | Adres van de website waar een gedeeld profiel opent |

### Edge Functions – Supabase secrets

In te stellen met `supabase secrets set --project-ref <ref> NAAM=…`. `SUPABASE_URL`, `SUPABASE_ANON_KEY` en `SUPABASE_SERVICE_ROLE_KEY` levert Supabase zelf aan de functies.

| Variabele | Gebruikt door | Uitleg |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | `ayla`, `ayla-voice`, `ayla-listen`, overige `ayla-*`, `company-about` | Toegang tot de taal- en spraakmodellen |
| `OPENROUTER_BASE_URL` | idem | Alleen lokaal/tests: verwijst naar de nep-OpenRouter. Niet zetten op het gehoste project. |
| `FONTYS_API_KEY`, `FONTYS_BASE_URL` | `ayla` (via `openrouter.ts`) | Optioneel. Mistral Large/Medium via de gateway van Fontys; zonder deze waarden loopt alles via OpenRouter. |
| `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` | `ayla` | Vacaturezoeker Adzuna. Zonder sleutels meldt Ayla dat vacatures zoeken niet is ingesteld. |
| `JOOBLE_API_KEY`, `JOOBLE_HOST` | `ayla` | Vacaturezoeker Jooble (optioneel) |

TODO: vastleggen welke secrets op het gehoste project zijn gezet en wie het beheer van de bijbehorende accounts (OpenRouter, Adzuna, Jooble, Fontys-gateway) overneemt.

## 8. Database en backend

### Database

Postgres in Supabase. Belangrijkste tabellen (per domein):

| Domein | Tabellen |
| --- | --- |
| Account | `profiles`, `account_state`, `signed_in_devices`, `push_devices` |
| Ayla | `ayla_conversations`, `ayla_messages`, `ayla_memories`, `ayla_settings`, `ayla_projects`, `ayla_project_sources`, `ayla_chat_pins`, `ayla_locked_chats`, `ayla_open_chats` |
| Kluis | `vault_items`, `vault_item_files`, `vault_item_skills`, `vault_folders`, `vault_item_folders`, `vault_category_folders`, `vault_validation_requests` |
| Verificatie | `organizations`, `organization_locations`, `organization_departments`, `organization_contacts`, `organization_*_evidence_types`, `user_notifications` |
| Plan | `plans`, `plan_steps` |
| Vacatures en solliciteren | `saved_vacancies`, `application_drafts`, `fair_employers`, `fair_employer_keys`, `fair_applications` |
| Delen | `share_profiles`, `profile_shares`, `profile_share_views` |
| E-mail | `email_accounts` (versleuteld wachtwoord, alleen web) |

### Migraties

- Alle schemawijzigingen gaan via `shared/supabase/migrations/` (naam: `YYYYMMDDHHMMSS_omschrijving.sql`).
- Migraties zijn tot nu toe handmatig in de SQL Editor van het gehoste project uitgevoerd. `config.toml` zet `db.migrations` uit voor de lokale stack.
- De migraties bouwen de database **niet** vanaf nul op: `profiles`, `organizations` en enkele andere tabellen bestonden al. Gebruik voor een volledig schema `shared/supabase/local/public.sql`.
- Een wijziging aan schema, RLS, storage of Edge Functions is een gedeeld contract: stem af tussen web en iOS en beschrijf de impact in de PR (zie [web/guidance.md §7](web/guidance.md#7-cross-platform-contract)).

TODO: per migratie bevestigen of deze op het gehoste project is uitgevoerd (enkele documenten in `docs/vault.md` noemen rondes als "not applied").

### Storage

| Bucket | Inhoud |
| --- | --- |
| `pave-vault` | Bestanden bij kluisitems (privé, per gebruiker) |
| `pave-avatars` | Profielfoto's |
| `profile-shares` | Bestanden bij gedeelde profielen |

Toegang wordt geregeld met storage-policies op `storage.objects` (zie `shared/supabase/local/extras.sql`).

### Authenticatie

Supabase Auth met e-mail en wachtwoord en verplichte TOTP-tweestapsverificatie. Vereiste dashboardinstellingen (minimaal 12 tekens, tekenklassen, resetmail met code `{{ .Token }}`, TOTP aan, eigen SMTP) staan in [docs/auth.md](docs/auth.md#supabase-dashboard-settings).

### Edge Functions (`shared/supabase/functions/`)

| Functie | JWT | Doel |
| --- | :-: | --- |
| `ayla` | ja | Het "brein": prompt, modelaanroep, geheugen, toestemming, vacatures, opslag van gesprekken |
| `ayla-voice` | ja | Ayla's antwoord voorlezen (gestreamde audio) |
| `ayla-listen` | ja | Spraak naar tekst voor de Watch; bewaart niets |
| `ayla-evidence` | ja | Bewijs invullen op basis van documenten |
| `ayla-skills` | ja | Vaardigheden voorstellen |
| `ayla-document` | ja | Cv en motivatiebrief |
| `ayla-plan` | ja | Stappen voor een plan |
| `ayla-practice` | ja | Rapport na een oefengesprek |
| `company-about`, `company-logo` | ja | Informatie en logo van een werkgever |
| `vault-review` | ja | Verificatieaanvragen en beoordelaarsinbox (service-role na controle) |
| `vault-wallet` | ja | Demo-wallet (service-role na controle) |
| `share-view` | nee | Gedeeld profiel openen met een code, zonder account |
| `fair-inbox` | nee | Werkgeverszijde van de banenbeurs, met geheime sleutel |
| `qr` | nee | QR-code (SVG) voor een PAVE-link |

Gedeelde helpers (CORS, JSON, controle op aal2) staan in `functions/_shared/http.ts`. Deployen: zie [Deployment](#13-deployment).

## 9. AI-assistent Ayla

**Werking.** De apps sturen een vraag met `device` (`watch`, `phone`, `web`), `input` (tekst of spraak) en optioneel context en bijlagen naar de Edge Function `ayla`. Die controleert de sessie (aal2 vereist), bouwt de prompt in lagen (kern, toestel, toegestane gegevens, gesprek), roept het model aan en geeft een gestructureerd antwoord terug (`text`, keuzes, toegangsverzoek, voorgestelde acties, kaarten, navigatie, `usedData`). Met `Accept: text/event-stream` komt het antwoord gestreamd binnen. Contract: [shared/ayla/reply.schema.json](shared/ayla/reply.schema.json); details in [docs/ayla.md](docs/ayla.md).

**Modellen.** Mistral-modellen (`mistral-large-2512`, `mistral-medium-3-5`, `mistral-small-2603`) via OpenRouter, vastgezet op Mistral als provider (`provider.only`). Is de Fontys-gateway ingesteld, dan gaan Large en Medium daarlangs. Is een model traag, dan start een tweede parallel (hedging). Stem: `openai/gpt-audio-mini`.

**Geheugen.** Ayla stelt feiten voor ("Zal ik dit over je onthouden?") en slaat ze alleen op na bevestiging, in `ayla_memories` met een categorie. Gevoelige onderwerpen (gezondheid, religie, politiek, seksualiteit, afkomst, geld, wachtwoorden, andere personen) worden nooit voorgesteld. De nieuwste 40 notities gaan als data mee in de prompt. De gebruiker kan notities bekijken, wijzigen, verwijderen en het geheugen uitzetten (`ayla_settings.memory_enabled`). Onder een antwoord staat "Gebaseerd op" met de gebruikte notities.

**Toestemming en gegevensgebruik.**
- Per kluisitem: "Ayla mag dit bekijken en gebruiken" (`ayla_allowed_at`). De server leest alleen toegestane items.
- Per gesprek vraagt Ayla eerst of ze in de kluis mag kijken (Ja / Kies zelf / Nee); de server controleert dit (`consent.ts`).
- Acties die gegevens wijzigen zijn voorstellen die de gebruiker bevestigt.
- Spraak wordt op het toestel herkend; alleen tekst gaat naar de server (uitzondering: de Watch stuurt een opname naar `ayla-listen`, die niets opslaat).
- Bijlagen worden op het toestel gelezen; de tekst gaat met één bericht mee en wordt niet als bestand bewaard.
- Vacaturezoekers krijgen alleen zoektermen.
- Gebruikers kunnen in Instellingen kiezen voor de modus zonder AI; Ayla verdwijnt dan uit de app.

**Kwaliteit.** `shared/supabase/functions/ayla/evals/run.ts` laat scenario's tegen de echte modellen lopen (kost credits).

## 10. Beveiliging en privacy

| Maatregel | Uitvoering |
| --- | --- |
| Authenticatie | Supabase Auth; wachtwoordregels in Supabase afgedwongen |
| MFA | TOTP verplicht. Restrictieve RLS-policies met `public.is_mfa_verified()` (migratie `20261105120000_require_mfa_aal2.sql`); Edge Functions weigeren zonder aal2 |
| Row Level Security | Op alle tabellen met gebruikersdata; gebruikers zien alleen eigen rijen. Routing in web-middleware en iOS-navigatie is alleen UX. |
| Sleutels | Apps gebruiken alleen de publieke sleutel. De service-role-sleutel staat alleen in Edge Functions die de aanroeper eerst controleren. |
| iOS-toestel | Pincode als PBKDF2-hash in de Keychain (`WhenUnlockedThisDeviceOnly`), Face ID/Touch ID optioneel, automatisch vergrendelen, privacyscherm in de appwisselaar, uitloggen na 5 foute pogingen |
| Watch | Krijgt alleen een kortlevend toegangstoken van de iPhone |
| E-mail | iOS: wachtwoord in de Keychain. Web: AES-256-GCM-versleuteld in `email_accounts`, sleutel alleen op de webserver |
| Delen | Tijdelijke links/QR met code, te pauzeren en in te trekken, met logboek van wie keek |
| AI | Toestemming per item en per gesprek, server-side gecontroleerd; geheugen alleen na bevestiging; geen logging van gebruikersinhoud |

Aandachtspunten voor productie: OpenRouter garandeert geen verwerking binnen de EU en het stemmodel is van OpenAI; een verwerkersovereenkomst en AVG-toets ontbreken. Zie [docs/ayla.md – Privacy](docs/ayla.md#privacy-things-to-be-honest-about).

## 11. Testing

| Wat | Hoe uitvoeren | Opmerking |
| --- | --- | --- |
| Web typecontrole en build | `cd web && npm run typecheck && npm run build` | Geen linter of formatter ingesteld |
| Web unit tests | `cd web && npm run test:onboarding` / `test:auth` / `test:vault-date` | Overige tests: `node --test tests/theme-colours.test.mjs tests/word-text.test.mjs` |
| Edge Functions | `node --test shared/supabase/functions/<functie>/tests/` | Bijv. `ayla`, `ayla-voice`; geen netwerk nodig |
| Ayla-evals | `node shared/supabase/functions/ayla/evals/run.ts` | Echte modellen, kost credits; vereist `OPENROUTER_API_KEY` |
| PAVECore | `swift test --package-path ios/PAVECore` | Zonder simulator |
| iOS unit tests | Xcode, scheme **PAVE**, ⌘U | `PAVETests` |
| Integratietests | `ios/scripts/integration-tests.sh` (`--reset` voor lege database) | Docker; lokale Supabase en nep-OpenRouter |
| End-to-end (XCUITest) | `ios/scripts/e2e-tests.sh` (of één route: `… SignInTests`) | Docker; iPhone 17 en iPhone Duo; resultaten in `docs/e2e/` |

Gebruikerstests en hun uitkomsten staan in [docs/test.md](docs/test.md). Er zijn geen geautomatiseerde end-to-end tests voor web en geen CI-pipeline.

## 12. Git-workflow

Volgens [Conventions.md](Conventions.md):

- `main`: stabiele versie. `dev`: integratiebranch waarin features samenkomen en getest worden.
- Nooit direct pushen naar `main` of `dev`.
- Nieuwe branch vanuit `dev`: `feat/web/<naam>`, `feat/ios/<naam>`, `fix/web/<naam>`, `fix/ios/<naam>`, `docs/<naam>`.
- Pull requests gaan naar `dev` en hebben minimaal één goedkeuring van een ander teamlid nodig.
- `dev` wordt pas naar `main` gemerged als de versie stabiel is.
- Code, commits en PR's in het Engels; de interface in het Nederlands.
- PR's die het gedeelde contract raken (schema, RLS, storage, Edge Functions) bevatten een sectie "Cross-platform impact".

## 13. Deployment

| Onderdeel | Stappen |
| --- | --- |
| **Database** | Migratie uit `shared/supabase/migrations/` uitvoeren in de SQL Editor van het gehoste project (na afstemming web/iOS). Daarna `shared/supabase/local/refresh.sh` voor de lokale dump. |
| **Edge Functions** | Supabase CLI installeren en inloggen. Vanuit `shared/`: `supabase functions deploy <functie> --project-ref <ref>`. Secrets: `supabase secrets set --project-ref <ref> …`. Functies met `verify_jwt = false` staan in `config.toml`. |
| **Supabase Auth** | Dashboardinstellingen volgens [docs/auth.md](docs/auth.md#supabase-dashboard-settings). |
| **Web** | Live op [pave.iqrafarah.nl](https://pave.iqrafarah.nl). `npm run build` levert een Nitro-serverbuild in `.output/`. Vanwege de e-mailroutes is een Node-server nodig (geen statische hosting). Zet `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` en `NUXT_EMAIL_SECRET` bij de hostingprovider. |
| **iOS** | Bouwen en installeren via Xcode. Distributie via TestFlight/App Store vereist een betaald Apple Developer-account. |

TODO: hostingprovider en deploymentproces van de website vastleggen (de code bevat een verwijzing naar Netlify, maar er is geen configuratiebestand in de repository).
TODO: Supabase project-ref, eigenaarschap van het project en overdracht van toegangsrechten vastleggen.
TODO: vastleggen of en hoe de iOS-app is verspreid (TestFlight of alleen via Xcode).

## 14. Bekende beperkingen

| Onderwerp | Beperking |
| --- | --- |
| Prototype | Niet bedoeld voor echte persoonsgegevens; geen AVG-toets, verwerkersovereenkomsten of security-audit. |
| Pushmeldingen | Geen echte push (APNs vereist betaald Apple Developer-account). iOS ververst in de app elke 30 seconden en via achtergrondverversing; `push_devices` is alleen voorbereiding. Web gebruikt browsermeldingen. |
| Banenbeurs | Werkgevers nemen niet echt deel; vacatures zijn op 25 november 2026 overgenomen en kunnen verouderd zijn. De werkgeverszijde wordt in de demo nagespeeld. |
| Wallet | Gesimuleerd met een verzonnen wallet; geen koppeling met eduwallet of EU-wallet. Alleen iOS. |
| Organisaties en beoordelaars | Bestaan alleen als testgegevens (`shared/supabase/seed/`). |
| Apple Watch | Volgens [ios/README.md](ios/README.md#apple-watch) was `ayla-listen` nog niet gedeployed; niet getest op een echte Watch. TODO: status controleren. |
| Registreren | Alleen op web. iOS-documentatie gaat ervan uit dat registratie in Supabase uit staat; [docs/auth.md](docs/auth.md) beschrijft `/register`. TODO: gewenste instelling bevestigen. |
| E-mail | Alleen iCloud Mail met app-specifiek wachtwoord. |
| Gelijkheid web/iOS | iOS loopt op meerdere punten voor; zie [docs/web-gelijktrekken.md](docs/web-gelijktrekken.md). "Gebaseerd op" staat op web nog uit. |
| Scenario Ravi + AI | Ayla deelt cv en brief niet zelfstandig met een werkgever en plant geen gesprek in (stap 5 en 6 uit de kick-off); carrièrepaden alleen in de chat, zonder kaartweergave. Zie [docs/gap-analyse.md](docs/gap-analyse.md). |
| Talen | Papiamentu niet door een moedertaalspreker gecontroleerd; niet elke webtekst is vertaald (`web/scripts/untranslated-texts.mjs`). |
| Modellen | Modellen kunnen zonder aankondiging verdwijnen; controleer met de evals. Geen kostenlimiet behalve het tegoed in OpenRouter. |
| Kwaliteit | Geen linter/formatter op web, geen CI. Toegankelijkheid (VoiceOver), iPad en trage netwerken zijn beperkt getest. |
| Database | Migraties bouwen het schema niet vanaf nul op; status per migratie op het gehoste project is niet overal vastgelegd. |

## 15. Relevante links

| Wat | Link |
| --- | --- |
| GitHub | [github.com/iqrafarah/PAVE](https://github.com/iqrafarah/PAVE) |
| Live webapplicatie | [pave.iqrafarah.nl](https://pave.iqrafarah.nl) |
| Figma | [FEDDIES](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=906-5248) |
| Notion | [PAVE Home](https://app.notion.com/p/Home-30a966164b7082409b2001f290d1025e) |
| Supabase-project | Toegang via een uitnodiging van de projecteigenaar (TODO: naam). Project-ref en sleutels staan bewust niet in deze repository; vraag ze aan de beheerder. |

## 16. Team

| Naam | Uiteindelijke rol |
| --- | --- |
| Yassine Airad | Web |
| Gianna Beenen | Web |
| Daaf Heijnekamp | iOS |
| Iqra Farah | iOS |

Bij de start werkten Iqra en Yassine aan web en Daaf en Gianna aan iOS; tijdens het project is de taakverdeling gewijzigd naar de verdeling hierboven.

TODO: contactgegevens of overdrachtscontactpersoon toevoegen.
