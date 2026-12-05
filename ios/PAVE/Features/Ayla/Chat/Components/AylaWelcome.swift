import PAVECore
import SwiftUI

/// The empty chat: greeting (typed out), explanation and the shortcuts chosen in Instellingen › Weergave (Kluis, Plan
/// and Profiel until you choose others). Kluis, Plan and Profiel open over the chat, so you can look at them and keep
/// asking Ayla about it; Vacatures and Berichten go to their place in the menu.
struct AylaWelcome: View {
    let firstName: String?
    var isAvailable = true
    /// The title types itself out once this is true.
    var isTyping = true
    var shortcuts: [PaveHomeShortcut] = PaveHomeShortcut.defaults
    let onShortcut: (PaveHomeShortcut) -> Void
    /// An application whose deadline is close, to open from here.
    var deadline: ApplicationDraft?
    var onOpenDeadline: () -> Void = {}

    private struct Starter {
        let icon: ImageResource
        let title: String
        /// The widths from Figma for the first three; the others are as wide as their text.
        let width: CGFloat?
        let opensOverChat: Bool
    }

    private static func starter(_ shortcut: PaveHomeShortcut) -> Starter {
        switch shortcut {
        case .vault: Starter(icon: .iconFolder, title: "Kluis", width: 96, opensOverChat: true)
        case .vacancies: Starter(icon: .iconBriefcaseSolid, title: "Vacatures", width: nil, opensOverChat: false)
        case .plan: Starter(icon: .iconMap, title: "Plan", width: 93, opensOverChat: true)
        case .messages: Starter(icon: .iconEnvelopeSolid, title: "Berichten", width: nil, opensOverChat: false)
        case .profile: Starter(icon: .iconPerson, title: "Profiel", width: 99, opensOverChat: true)
        }
    }

    private var title: String {
        if let firstName { "Wat wil je vandaag doen, \(firstName)?" } else { "Wat wil je vandaag doen?" }
    }

    /// 313 pt at the standard text size, growing with it.
    @ScaledMetric(relativeTo: .body) private var textWidth: CGFloat = 313

    var body: some View {
        VStack(spacing: 0) {
            AylaTypingTitle(text: title, isTyping: isTyping)

            MaxWidthLayout(maxWidth: textWidth) {
                Text(isAvailable ? "Ontdek kansen, krijg persoonlijk advies en werk met AI direct in jouw PAVE-omgeving. Van je kluis en ontwikkelplan tot vacatures en sollicitaties." : AylaMessages.notAvailableInDemo)
                    .textStyle(.bodyMedium)
                    .foregroundStyle(Color.inkMuted)
                    .multilineTextAlignment(.center)
            }
            .padding(.top, 16)

            if isAvailable, !shortcuts.isEmpty {
                // Up to five chips: they go on to a next line when they do not fit next to each other.
                FlowLayout(spacing: 14.5, alignment: .center) {
                    ForEach(shortcuts, id: \.self) { shortcut in
                        let starter = Self.starter(shortcut)
                        PaveChip(icon: starter.icon, title: starter.title, width: starter.width) { onShortcut(shortcut) }
                            .accessibilityHint(starter.opensOverChat ? "Opent \(starter.title.lowercased()) boven het gesprek" : "Opent \(starter.title.lowercased())")
                    }
                }
                .padding(.top, 26)
                .onboardingElement("ayla-shortcuts")
            }
            if isAvailable, let deadline {
                AylaDeadlineCard(draft: deadline, action: onOpenDeadline)
                    .padding(.top, 22)
                    .transition(.opacity)
            }
        }
        .padding(.horizontal, 24)
    }
}

#Preview {
    AylaWelcome(firstName: "Daaf", shortcuts: PaveHomeShortcut.allCases) { _ in }
        .frame(maxHeight: .infinity)
        .background(Color.canvas)
}
