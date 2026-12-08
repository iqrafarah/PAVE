/// A shortcut under Ayla on the home screen (Instellingen › Weergave), kept in profiles.home_shortcuts so every device
/// shows the same. The names are the same as on the web (`web/app/utils/ayla/homeShortcuts.ts`).
public enum PaveHomeShortcut: String, CaseIterable, Sendable {
    // In the order of the menu (MainDestination.main).
    case vault
    case vacancies
    case plan
    case messages
    case profile

    /// Kluis, Plan and Profiel, until you choose others.
    public static let defaults: [PaveHomeShortcut] = [.vault, .plan, .profile]

    /// Known shortcuts, each once, in the order of the menu. No list (nothing chosen yet): the defaults.
    public static func normalised(_ names: [String]?) -> [PaveHomeShortcut] {
        guard let names else { return defaults }
        return allCases.filter { names.contains($0.rawValue) }
    }
}
