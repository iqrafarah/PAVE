# Onboarding through AYLA

After authentication (including MFA and, on iOS, the PIN), AYLA asks once per device whether the person wants a short introduction. The question uses the existing chat message bubble with Yes/No choices at the chat bar. It appears when an empty chat is ready and does not dim the page, open a modal or move keyboard focus. Yes starts eight steps: Welcome, AYLA, Vault, Vacancies, Plan, Profile, Settings and “Beginnen met AYLA” (8/8); No restores the normal composer and shows no tour. Skip is in the top-right corner of every card; Previous and Next remain at the bottom. A refresh or reopening the app resumes an active tour at its saved step.

The final step offers three example questions about education/work, making a plan and using the vault. Choosing one completes the tour and opens a new AYLA chat with that question in the composer, ready to edit and send. “Naar AYLA” completes the tour without choosing an example. Onboarding never sends a question automatically or calls an AI. Web holds the chosen question in memory until the home chat has mounted; iOS uses the existing chat draft.

The tour highlights the existing menu controls, opening the mobile menu when necessary. It restores the menu and chat-panel state when dismissed. Web uses a native modal dialog for keyboard focus and background isolation; iOS isolates the overlay for VoiceOver. Both adapt to small screens and larger text, and avoid moving animations.

Settings → General has an “Uitleg opnieuw bekijken” button. A confirmation explains the eight steps; Cancel leaves progress unchanged, and “Start uitleg” restarts at Welcome (1/8), including after declining, skipping or completing a previous tour. Restarting keeps the device marked as introduced, so it never re-enables the automatic invitation.

Design references: [Welcome](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1356-3), [AYLA](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-2714), [Vault](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-3035), [Plan](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4113), [Profile](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4458), [Settings](https://www.figma.com/design/BUWfw1yK963U7h2eQd9OCS/FEDDIES?node-id=1406-4754). The Settings design repeats the Profile heading; the implementation uses the matching heading. The inserted Vacancies step (4/8) and the final AYLA step use the same card styling. Vacancies explains finding and saving jobs and tracking applications, highlighting the Vacancies menu item on desktop and mobile.

## Storage on each device

The invitation is marked as seen when it is actually rendered in the chat, before an answer is given. Reloading without answering, leaving the chat, signing out or switching accounts on the same device does not offer it again. Opening another device offers that device its own invitation, regardless of earlier choices elsewhere. Web checks the flag again when rendering so another open tab cannot display a second invitation.

| Platform | Invitation already shown | Progress |
| --- | --- | --- |
| Web | `pave-onboarding-invitation-seen` in localStorage | `pave-onboarding:<user-id>` in localStorage |
| iOS | `onboarding.invitationSeen` in UserDefaults | `onboarding.progress.<account-id>` in UserDefaults |

The device flag contains no account data. Progress stays separate per account so another account never sees someone else's tour. Existing local progress from the earlier format is preserved and also marks the device as already introduced. On web, a device means this browser profile; on iOS, the app's local storage. Clearing that storage allows the invitation to appear again.

Progress has the same local format in both versions: `{"version":2,"status":"inProgress","step":0}`. Status is `inProgress`, `completed`, `declined` or `skipped`; step is 0–7. Version 1 progress is migrated on read: saved indexes from 3 onward move up by one, keeping the person at the same destination after Vacancies was inserted. Version 2 saves are read without shifting again. Earlier completed tours stay completed. Unknown versions or invalid steps show a load message instead of replacing the saved choice. The iOS value model is `OnboardingProgress` in PAVECore with `OnboardingModel` in the app.

## Cross-platform impact

Onboarding uses local storage only. It does not read or write `account_state`, and does not require a Supabase migration, network connection or API change. Earlier account-wide onboarding rows are ignored, so a choice on one device cannot start or suppress the introduction on another.

Web positions the tooltip and spotlight using measured element rectangles. These dynamic inline positions are the exception to the Tailwind-only rule; their values depend on window size, scrolling, text size and the mobile menu. Colours, typography and fixed visual styling use existing design tokens.

## Verification

- Web: `npm run test:onboarding`, `npm run typecheck`, `npm run build`.
- PAVECore on macOS: `swift test --package-path ios/PAVECore --filter OnboardingProgressTests`.
- Xcode: run `OnboardingModelTests` and test the invitation and eight steps on iPhone, iPad and the folded layouts, including VoiceOver and the largest text size.
- Manual: fresh device → question at the chat bar → No → reload; fresh device → show question → reload without answering; fresh device → Yes → Previous/Next → reload → top-right Skip; finish → AYLA; choose each example → new chat with an editable draft and no automatic send; Settings → General → Uitleg opnieuw bekijken → Cancel (no change), then confirm (Welcome 1/8); sign in with a different account on the same device; open the same account on a fresh device; test blocked local storage.

The deterministic web tests run the composable with Vue refs and local storage, covering devices, tabs, account changes, unanswered invitations and the previous local format. They also check the Dutch step wording against iOS. Native builds require macOS and Xcode.
