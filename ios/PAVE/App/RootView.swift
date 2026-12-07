import CoreSpotlight
import PAVECore
import SwiftUI

struct RootView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage(PaveAppearance.displayModeKey) private var displayModeRaw = PaveDisplayMode.auto.rawValue
    /// Set only when the app leaves or returns, not when it is unlocked: Face ID makes the app inactive for a moment,
    /// and the logo should not flash over the app right after it opens.
    @State private var showsPrivacyCover = false

    private var colorScheme: ColorScheme? {
        switch PaveDisplayMode(rawValue: displayModeRaw) ?? .auto {
        case .auto: nil
        case .light: .light
        case .dark: .dark
        }
    }

    var body: some View {
        Group {
            switch appState.phase {
            case .loading:
                LoadingView()
            case .signedOut:
                AuthFlowView(service: appState.authService, onSignedIn: appState.signIn(accountID:))
            case .sessionEnded:
                SessionEndedView(onSignInAgain: appState.signInAgain)
            case .pinSetup:
                PinSetupView()
            case .locked:
                PinLockView()
            case .main:
                MainView(
                    service: AylaServiceFactory.make(auth: appState.authService),
                    vaultService: VaultServiceFactory.make(auth: appState.authService),
                    devicesService: DevicesServiceFactory.make(auth: appState.authService),
                    profileService: ProfileServiceFactory.make(auth: appState.authService),
                    notificationsService: NotificationsServiceFactory.make(auth: appState.authService),
                    shareService: ShareServiceFactory.make(auth: appState.authService),
                    planService: PlanServiceFactory.make(auth: appState.authService)
                )
                    // Back after being away too long: the PIN screen over the app, which stays as it was.
                    .overlay {
                        // At once when it locks, so nothing of the app shows before it; fading only when it opens.
                        if appState.isRelocked {
                            PinLockView()
                                .transition(.asymmetric(insertion: .identity, removal: .opacity))
                        }
                    }
            }
        }
        // The theme colour reaches the shared parts too: the logo, the PAVE mark and Ayla's orb.
        .environment(\.paveAccentColor, Color.paveAccent)
        .environment(\.paveOrbPalette, PaveAppearance.orbPalette)
        .tint(Color.paveAccent)
        // Dates and numbers in the language of Instellingen › Taal; the texts translate themselves.
        .environment(\.locale, PaveLanguageStore.shared.language.locale)
        .onChange(of: appState.phase) { _, phase in
            if phase != .signedOut { PaveThemeStore.shared.usesEduID = false }
        }
        // Licht or Donker as chosen in Instellingen, from the very first screen.
        .onAppear {
            PaveAppearance.apply(PaveAppearance.displayMode)
            PaveAppearance.applyContrast()
        }
        // Automatisch gives nil: the setting of the device, also when it changes while PAVE is open.
        .preferredColorScheme(colorScheme)
        .animation(.easeInOut(duration: 0.4), value: appState.phase)
        .animation(.easeOut(duration: 0.2), value: appState.isRelocked)
        // In the app switcher and under Control Center only the logo shows.
        .overlay {
            if showsPrivacyCover {
                PavePrivacyCover()
            }
        }
        // While the app is open, check every minute whether the session still exists, so a password change on
        // another device sends you to sign in again straight away.
        .task(id: SessionCheck(isActive: scenePhase == .active, phase: appState.phase)) {
            guard scenePhase == .active else { return }
            while !Task.isCancelled {
                await appState.checkSession()
                try? await Task.sleep(for: .seconds(60))
            }
        }
        .onChange(of: scenePhase) { _, phase in
            switch phase {
            case .background: appState.didEnterBackground()
            case .inactive:
                // Coming back, iOS makes the app inactive before active: the PIN screen is decided here, under the
                // logo, so the app itself never shows before it.
                appState.didReturn()
            case .active:
                appState.didReturn()
                WatchBridge.shared.update()
            @unknown default: break
            }
            showsPrivacyCover = phase != .active && appState.isOpen
        }
        // The Watch follows: signed in here means signed in there, signed out means out there too.
        .onChange(of: appState.phase) { WatchBridge.shared.update() }
        // Also while the app is locked: the chat opens once it is unlocked.
        .onContinueUserActivity(CSSearchableItemActionType) { activity in
            appState.conversationToOpen = AylaSpotlight.conversationID(in: activity)
        }
        .onContinueUserActivity(AylaHandoff.activityType) { activity in
            appState.conversationToOpen = AylaHandoff.conversationID(in: activity)
        }
        .onContinueUserActivity(AylaHandoff.planActivityType) { _ in
            appState.link = .plan
        }
        .onOpenURL { url in
            switch ShareLinks.scanned(url.absoluteString) {
            case .employer?, .vacancy?, .inbox?:
                appState.fairToOpen = ShareLinks.scanned(url.absoluteString)
            default:
                appState.link = PaveLink(url: url)
            }
        }
        .paveAnimationsSwitch()
    }
}

private struct SessionCheck: Equatable {
    let isActive: Bool
    let phase: AppPhase
}

#Preview {
    RootView()
        .environment(AppState())
}
