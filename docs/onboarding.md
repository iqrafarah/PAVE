# Onboarding through AYLA

After authentication (including MFA and, on iOS, the PIN), AYLA asks once per device whether the person wants a short introduction. The question uses the existing chat message bubble with Yes/No choices at the chat bar. It appears when an empty chat is ready and does not dim the page, open a modal or move keyboard focus. Yes starts fourteen steps on web and nine on iOS. The shared overview covers Welcome, AYLA, Vault, Vacancies, Plan, Messages, Profile, Settings and “Beginnen met AYLA”. On web, all four detailed chat explanations follow “Dit is AYLA”, opening the AYLA page when necessary to highlight its composer, shortcuts and history control. On web, Notifications follows Settings (13/14), highlighting the bell on desktop and in the mobile menu. No restores the normal composer and shows no tour. Skip is in the top-right corner of every card; Previous and Next remain at the bottom. A refresh or reopening the app resumes an active tour at its saved step.

The final step offers three example questions about education/work, making a plan and using the vault. Choosing one completes the tour and opens a new AYLA chat with that question in the composer, ready to edit and send. “Naar AYLA” completes the tour without choosing an example. Onboarding never sends a question automatically or calls an AI. Web holds the chosen question in memory until the home chat has mounted; iOS uses the existing chat draft.

The tour highlights the existing menu controls, opening the mobile menu when necessary. It restores the menu and chat-panel state when dismissed. Web uses a native modal dialog for keyboard focus and background isolation; iOS isolates the overlay for VoiceOver. Both adapt to small screens and larger text, and avoid moving animations.

Settings → General has an “Uitleg opnieuw bekijken” button. A confirmation explains the introduction; Cancel leaves progress unchanged, and “Start uitleg” restarts at Welcome (1/14 on web, 1/9 on iOS), including after declining, skipping or completing a previous tour. Restarting keeps the device marked as introduced, so it never re-enables the automatic invitation.

Design references: [Welcome](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1356-3), [AYLA](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-2714), [Vault](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-3035), [Plan](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4113), [Profile](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4458), [Settings](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4754). The Settings design repeats the Profile heading; the implementation uses the matching heading. The inserted Vacancies (4/9) and Messages (6/9) steps and the final AYLA step use the same card styling. Vacancies explains finding and saving jobs and tracking applications. Messages explains sending and receiving e-mails with employers and applicants. Each highlights its own menu item on desktop and mobile.

## Storage on each device

The invitation is marked as seen when it is actually rendered in the chat, before an answer is given. Reloading without answering, leaving the chat, signing out or switching accounts on the same device does not offer it again. Opening another device offers that device its own invitation, regardless of earlier choices elsewhere. Web checks the flag again when rendering so another open tab cannot display a second invitation.

| Platform | Invitation already shown | Progress |
| --- | --- | --- |
| Web | `pave-onboarding-invitation-seen` in localStorage | `pave-onboarding:<user-id>` in localStorage |
| iOS | `onboarding.invitationSeen` in UserDefaults | `onboarding.progress.<account-id>` in UserDefaults |

The device flag contains no account data. Progress stays separate per account so another account never sees someone else's tour. Existing local progress from the earlier format is preserved and also marks the device as already introduced. On web, a device means this browser profile; on iOS, the app's local storage. Clearing that storage allows the invitation to appear again.

Web progress is `{"version":6,"status":"inProgress","step":0}`, with steps 0–13. iOS keeps version 3 and steps 0–8. Status is `inProgress`, `completed`, `declined` or `skipped`. Earlier progress is migrated on read to keep the person at the same destination: version 1 first shifts indexes from 3 for Vacancies, then versions 1 and 2 shift indexes from 5 for Messages. On web, versions 1–3 then shift indexes from 2 by three for the original detailed chat explanations. Versions 1–4 then shift indexes from 4 by one for the shortcuts explanation. Versions 1–5 then shift indexes from 12 by one for Notifications. Version 6 saves are read without shifting again. Earlier completed tours stay completed. Unknown versions or invalid steps show a load message instead of replacing the saved choice. The iOS value model is `OnboardingProgress` in PAVECore with `OnboardingModel` in the app.

## Detailed page explanations (web)

A normal click or keyboard activation of a destination in the desktop rail or mobile menu requests a deeper tour. The seven destinations are Kluis, Vacatures, Plan, Berichten, Profiel, Instellingen and Meldingen. AYLA has no separate page tour because its four explanations are already part of the introductory tour. The tour starts after the destination has loaded, using the existing card, spotlight, focus handling and top-right Skip. Previous and Next move through the page's controls; the last button is “Klaar”. It does not open a menu, create evidence, send mail or call AYLA on the person's behalf.

Each page is offered once per browser profile, including when skipped or left unfinished. Refresh, direct links, browser history and links in page content do not trigger it. Modified clicks that open another tab do not mark a page as seen. A second tab rechecks the saved history before opening the same explanation. Navigating away cancels any active or pending page tour.

The introduction and its invitation take priority over page tours. An explicit No to the invitation also suppresses automatic page explanations for that account. Settings → General → “Uitleg opnieuw bekijken” confirms that both the fourteen-step introduction and the seven page explanations become available again. AYLA's explanations are replayed only as part of the introduction; clicking the AYLA tab never opens a separate tour, including after resetting. Cancel preserves all progress.

Page explanations use `pave-page-onboarding` in localStorage, with `{"version":1,"seen":["vault","plan"]}`. It holds page IDs only and is shared by accounts in this browser. An earlier `ayla` ID is ignored when reading saved history. A page is marked when its tour actually starts, rather than when navigation begins. Invalid saved data and unavailable storage show a recoverable message instead of opening a tour that cannot be remembered.

The page exposes a readiness marker after loading. Specific controls expose stable tour targets; optional steps are included only when their controls are visible. For example, Berichten explains account linking before an account is connected, and composing/searching/managing email after connection. Kluis covers folders, adding evidence and filters. Other tours cover the page's tabs, lists, actions and preferences. Texts are recorded in [UI texts](./ui-teksten.md#verdiepende-pagina-uitleg-web).

## Cross-platform impact

Onboarding uses local storage only. It does not read or write `account_state`, and does not require a Supabase migration, network connection or API change. Earlier account-wide onboarding rows are ignored, so a choice on one device cannot start or suppress the introduction on another. Detailed page explanations are web-only; the iOS introduction is unchanged by them.

Web positions the tooltip and spotlight using measured element rectangles. The composer spotlight targets its bounded card or tray, excluding the full-width floating background and earlier answers. Tooltip placement uses the natural content height; if the full card cannot fit beside, above or below a target, it is centered with the whole viewport available. Overflow is reserved for content taller than the viewport, such as large accessibility text. These dynamic inline positions are the exception to the Tailwind-only rule; their values depend on window size, scrolling, text size and the mobile menu. Colours, typography and fixed visual styling use existing design tokens.

## Verification

- Web: `npm run test:onboarding`, `npm run typecheck`, `npm run build`.
- PAVECore on macOS: `swift test --package-path ios/PAVECore --filter OnboardingProgressTests`.
- Xcode: run `OnboardingModelTests` and test the invitation and nine steps on iPhone, iPad and the folded layouts, including VoiceOver and the largest text size.
- Manual: fresh device → question at the chat bar → No → reload; fresh device → show question → reload without answering; fresh device → Yes → Previous/Next → reload → top-right Skip; finish → AYLA; choose each example → new chat with an editable draft and no automatic send; Settings → General → Uitleg opnieuw bekijken → Cancel (no change), then confirm (Welcome 1/14 on web); sign in with a different account on the same device; open the same account on a fresh device; test blocked local storage.

The deterministic web tests run the composables with Vue refs and local storage, covering devices, tabs, account changes, unanswered invitations and the previous local format. Page-tour tests cover navigation intent, per-page history, optional email controls, leaving, completion, resetting and blocked/invalid storage. They also check the Dutch introductory step wording against iOS. Native builds require macOS and Xcode.

For page explanations, check all seven destinations from the navigation menu, Previous/Next/Skip/Escape, a repeat visit and refresh, empty and populated pages, email linked/unlinked, delayed loading, desktop and mobile layouts, and restarting/cancelling from Settings. Check that the AYLA tab never opens a separate page tour, including after resetting, while its four introductory steps still appear. Check keyboard focus and that no page action runs during the explanation.
