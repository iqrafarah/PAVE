import Foundation
import Observation

/// What you set for the Camera Control button (Instellingen › Ayla › Cameraknop), kept per account on this iPhone.
@MainActor @Observable
final class CameraControlSettings {
    static let shared = CameraControlSettings()

    /// The pages "Ga naar" offers, in this order; an empty list leaves "Ga naar" out.
    var goToPages: [MainDestination] = CameraControlSettings.allPages { didSet { save() } }
    var showsGoTo = true { didSet { save() } }
    var showsAyla = true { didSet { save() } }
    /// Swiping in "Ga naar" opens the page at once; otherwise a full press opens the page the swipe rests on.
    var swipeOpensAtOnce = false { didSet { save() } }
    /// A full press where no choice was made and the screen has nothing of its own.
    var fullPress = PaveCameraControl.AylaAction.talk { didSet { save() } }
    /// The line at the top that says what a full press does now.
    var showsHints = true { didSet { save() } }
    /// Sliders next to the button, such as scrolling through the conversation.
    var usesSliders = true { didSet { save() } }

    static let allPages: [MainDestination] = [.ayla, .vault, .vacancies, .plan, .profile, .messages, .notifications, .settings]

    private let defaults: UserDefaults
    private var isLoading = false

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
        reload()
    }

    /// The choices of the account that is signed in now.
    func reload() {
        isLoading = true
        defer { isLoading = false }
        let stored = defaults.dictionary(forKey: PaveAccount.key("cameraControl.settings", in: defaults)) ?? [:]
        goToPages = (stored["goToPages"] as? [String])?.compactMap(MainDestination.init(rawValue:)) ?? Self.allPages
        showsGoTo = stored["showsGoTo"] as? Bool ?? true
        showsAyla = stored["showsAyla"] as? Bool ?? true
        swipeOpensAtOnce = stored["swipeOpensAtOnce"] as? Bool ?? false
        fullPress = (stored["fullPress"] as? Int).flatMap(PaveCameraControl.AylaAction.init(rawValue:)) ?? .talk
        showsHints = stored["showsHints"] as? Bool ?? true
        usesSliders = stored["usesSliders"] as? Bool ?? true
    }

    func resetToDefaults() {
        goToPages = Self.allPages
        showsGoTo = true
        showsAyla = true
        swipeOpensAtOnce = false
        fullPress = .talk
        showsHints = true
        usesSliders = true
    }

    private func save() {
        guard !isLoading else { return }
        defaults.set([
            "goToPages": goToPages.map(\.rawValue),
            "showsGoTo": showsGoTo,
            "showsAyla": showsAyla,
            "swipeOpensAtOnce": swipeOpensAtOnce,
            "fullPress": fullPress.rawValue,
            "showsHints": showsHints,
            "usesSliders": usesSliders,
        ], forKey: PaveAccount.key("cameraControl.settings", in: defaults))
    }
}
