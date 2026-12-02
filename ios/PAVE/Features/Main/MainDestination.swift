/// The places you can open yourself from the menu, the same as in the web sidebar.
/// Ayla, the A, always brings you back to the chat.
enum MainDestination: String, CaseIterable, Identifiable {
    case ayla
    case vault
    case vacancies
    case plan
    case profile
    case settings
    case notifications
    /// Your e-mail conversations with people: its own place, apart from Ayla's chats and from Meldingen.
    case messages

    /// At the top of the menu. Settings open from your account, notifications from the bell.
    static let main: [MainDestination] = [.ayla, .vault, .vacancies, .plan, .messages, .profile]

    var id: String { rawValue }

    var title: String {
        switch self {
        case .ayla: "Ayla"
        case .vault: "Kluis"
        case .vacancies: "Vacatures"
        case .plan: "Plan"
        case .profile: "Profiel"
        case .settings: "Instellingen"
        case .notifications: "Meldingen"
        case .messages: "Berichten"
        }
    }

    var icon: MainMenuIcon {
        switch self {
        case .ayla: .aylaLetter
        case .vault: .image(.iconFolder)
        case .vacancies: .image(.iconBriefcaseSolid)
        case .plan: .image(.iconMap)
        case .profile: .image(.iconPerson)
        case .settings: .image(.iconSettings)
        case .notifications: .bell
        // A filled envelope: mail, never a speech bubble, so it is not mistaken for Ayla's chats.
        case .messages: .image(.iconEnvelopeSolid)
        }
    }
}
