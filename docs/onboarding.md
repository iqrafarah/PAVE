# Onboarding through AYLA

After authentication (including MFA and, on iOS, the PIN), Ayla asks once per device whether the person wants a short introduction. The question is a normal chat bubble with Yes/No at the chat bar. It does not dim the page, open a modal or move focus. No restores the composer and shows nothing else.

Yes starts a short tour: thirteen steps on iOS, eleven on web (web has no search step, because search sits in the chats panel there rather than in the menu, and no chats step, because the iOS chat buttons beside the menu do not exist on web). It first shows the button that opens and closes the menu (the PAVE logo on web, the menu button on iOS), then goes through the menu from top to bottom. On iOS that is search and the bell, the places, then your profile with Instellingen; on web the places, then the bell and Instellingen (as in the rail). Each step opens its page and lights up the place it explains, with a small arrow from the card when the card sits beside it:

| Step | Lights up | Page behind it | What it explains |
| --- | --- | --- | --- |
| 1 Welkom bij PAVE | nothing (centred) | Ayla (new chat) | What PAVE is for; you decide who sees what |
| 2 Het menu | the PAVE button (menu still closed) | Ayla | Opening and closing the menu |
| 3 Zoeken (iOS only) | search, next to the bell in the iOS menu | Ayla | Finding chats, evidence, documents and images |
| 4 Meldingen (iOS; on web step 9, before Instellingen) | the bell | Meldingen | What notifications cover; the unread count |
| 5 Ayla | Ayla in the menu | Ayla (new chat) | Asking in your own words; the paperclip |
| 6 Gesprekken (iOS only) | the chats and new-chat buttons beside the open menu (iPhone), the new-chat button in the sidebar (iPad) | Ayla | Opening earlier chats; starting a new one with the pencil |
| 7 Kluis | Kluis in the menu | Kluis | Kinds of evidence; the plus, where Ayla fills in the details and you check them |
| 8 Vacatures | Vacatures in the menu | Vacatures | Finding, saving and following applications |
| 9 Plan | Plan in the menu | Plan | Goals as small steps; Ayla suggests steps |
| 10 Berichten | Berichten in the menu | Berichten | iCloud Mail with employers inside PAVE |
| 11 Profiel | Profiel in the menu | Profiel | Deciding what to share; who viewed; stopping |
| 12 Instellingen | iOS and phones: your profile, whose dropdown is the only way to Instellingen; wide web screen: the gear in the rail (own text) | Instellingen | Where to find settings; colour, language, notifications; restarting the tour |
| 13 Beginnen met Ayla | nothing (centred) | Ayla (new chat) | Three example questions in a quiet list, or “Naar Ayla” for an empty chat |

The menu button, the menu and the chat each appear once. The chat box, the shortcuts and dragging in the Kluis are not steps: they explain themselves on the page, and a new Kluis has nothing to drag yet.

On a phone step 2 shows the closed menu button; from then on the menu opens for every place in it (search on iOS, Ayla to Profiel, the bell, the profile), over its page, because the menu is how people get there. On an iPhone that is the side menu; on an iPad the sidebar stays docked. On a wide screen the place lights up in the menu next to the page. Choosing an example question finishes the tour and starts a new chat with the question in the chat box, ready to send; nothing is sent by itself.

The card shows the progress as dashes across the top (steps done and the current one in the theme colour, the rest grey), a short title, one or two sentences and the usual buttons. “Overslaan” is at the top of every step but the last (Escape on web). Refreshing or reopening the app resumes at the saved step. The tour never adds evidence, sends anything or calls Ayla. There are no separate tours per page.

The card has the same shape as PAVE's other windows (LayoutConfirmSheet buttons on web, PavePrimaryButton/PaveSecondaryButton on iOS). Web uses a native modal dialog for focus and background isolation; iOS isolates the overlay for VoiceOver. Both adapt to small screens and larger text, without moving animations.

Settings → Algemeen → “Uitleg opnieuw bekijken” asks for confirmation and restarts at Welcome on the start page (Ayla), including after declining, skipping or finishing. Restarting keeps the device marked as introduced, so the automatic question never comes back.

## Storage on each device

The question is marked as seen when it is actually shown, before an answer. Reloading without answering, leaving the chat, signing out or switching accounts on the same device does not ask again. Another device asks again, whatever was chosen elsewhere. Web checks the flag again while showing it, so a second tab cannot show the question twice.

| Platform | Question already shown | Progress |
| --- | --- | --- |
| Web | `pave-onboarding-invitation-seen` in localStorage | `pave-onboarding:<user-id>` in localStorage |
| iOS | `onboarding.invitationSeen` in UserDefaults | `onboarding.progress.<account-id>` in UserDefaults |

Progress is `{"version":11,"status":"inProgress","step":0}` on iOS (steps 0–12) and `{"version":12,…}` on web (steps 0–10). iOS version 10 put Meldingen right after the menu button and search, as at the top of the iOS menu, and version 11 added the chats step; web version 12 keeps it just before Instellingen, as in the rail. Status is `inProgress`, `completed`, `declined` or `skipped`. Earlier versions (iOS 1–10, web 1–11) belonged to earlier tours: their status is kept, and an unfinished one starts again at Welcome. Unknown versions or invalid steps show a load message instead of replacing the saved choice. The iOS value model is `OnboardingProgress` in PAVECore with `OnboardingModel` in the app.

Onboarding uses local storage only. It does not touch `account_state`, so it needs no migration, network or API change.

## Verification

- Web: `npm run test:onboarding`, `npm run build`.
- PAVECore: `swift test --package-path ios/PAVECore --filter OnboardingProgressTests`.
- Xcode: `OnboardingModelTests`, then try all steps on iPhone, iPad and the folded layouts, with VoiceOver and the largest text size.
- Manual: fresh device → question → No → reload (no question); fresh device → Yes → every step opens its page (with its place lit up in the rail on desktop; on a phone the page itself) → an example question and “Naar Ayla” (new chat, question ready to send); Overslaan on each step; reload halfway (resumes); Settings → Uitleg opnieuw bekijken → Annuleren (no change), then Start uitleg (Welcome); an empty and a full Kluis; desktop and mobile web.

The web tests also check that every step and message matches the iOS texts, and that every place is in the rail and in the phone menu.
