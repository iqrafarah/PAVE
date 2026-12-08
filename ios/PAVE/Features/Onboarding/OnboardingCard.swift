import PAVECore
import SwiftUI

/// One step of the introduction, the same card as on the web (AylaOnboardingCard): dashes for how far you are, a short
/// title in Sora, one or two sentences and two flat buttons side by side. Overslaan is at the top; the last step offers
/// example questions.
struct OnboardingCard: View {
    let step: Int
    let onPrevious: () -> Void
    let onNext: () -> Void
    let onSkip: () -> Void
    /// Finishes the tour with an example question, or nil to start with an empty chat.
    let onFinish: (String?) -> Void

    @AccessibilityFocusState private var titleIsFocused: Bool

    private var count: Int { OnboardingMessages.titles.count }
    private var isLast: Bool { step == count - 1 }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 20) {
                // Progress as dashes sharing the width: the steps done and this one in the theme colour, the rest grey.
                HStack(spacing: 4) {
                    ForEach(0..<count, id: \.self) { index in
                        Capsule()
                            .fill(index <= step ? Color.paveAccentFill : OnboardingButton.quiet)
                            .frame(maxWidth: .infinity)
                            .frame(height: 4)
                    }
                }
                .accessibilityElement()
                .accessibilityLabel(OnboardingMessages.stepLabel(step))
                // On the last step every choice finishes the tour, so there is nothing left to skip.
                if !isLast {
                    Button(OnboardingMessages.skip, action: onSkip)
                        .textStyle(.link)
                        .foregroundStyle(Color.paveAccent)
                }
            }
            .frame(minHeight: 44)
            Text(OnboardingMessages.titles[step])
                .textStyle(.emptyTitle)
                .foregroundStyle(Color.ink)
                .accessibilityAddTraits(.isHeader)
                .accessibilityFocused($titleIsFocused)
            Text(OnboardingMessages.descriptions[step])
                .textStyle(.bodyMedium)
                .foregroundStyle(Color.inkMuted)
                .fixedSize(horizontal: false, vertical: true)
            if isLast {
                // One quiet list, like a list in the settings: the questions are choices, not buttons that compete
                // with Naar Ayla.
                VStack(spacing: 0) {
                    ForEach(Array(OnboardingMessages.starterQuestions.enumerated()), id: \.element) { index, question in
                        if index > 0 { Divider().overlay(Color.cardBorder) }
                        Button { onFinish(question) } label: {
                            HStack(spacing: 12) {
                                Text(question)
                                    .textStyle(.bodyMedium)
                                    .foregroundStyle(Color.ink)
                                    .multilineTextAlignment(.leading)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                Image(.iconChevronRightSolid)
                                    .renderingMode(.template)
                                    .resizable()
                                    .scaledToFit()
                                    .paveIconFrame(14)
                                    .foregroundStyle(Color.inkMuted)
                                    .accessibilityHidden(true)
                            }
                            .padding(.horizontal, 14)
                            .padding(.vertical, 12)
                            .frame(minHeight: 52)
                            .contentShape(.rect)
                        }
                        .buttonStyle(.pave)
                    }
                }
                .overlay(RoundedRectangle(cornerRadius: 7).strokeBorder(Color.cardBorder))
                .padding(.top, 12)
            }
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 10) { buttons }
                VStack(spacing: 10) { buttons }
            }
            .padding(.top, 16)
        }
        .padding(24)
        .padding(.top, -8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.panel, in: .rect(cornerRadius: 16))
        .onChange(of: step, initial: true) { titleIsFocused = true }
    }

    @ViewBuilder private var buttons: some View {
        if step > 0 {
            OnboardingButton(title: OnboardingMessages.previous, isMain: false, action: onPrevious)
        }
        if isLast {
            OnboardingButton(title: OnboardingMessages.finish, isMain: true) { onFinish(nil) }
        } else {
            OnboardingButton(title: OnboardingMessages.next, isMain: true, action: onNext)
        }
    }
}

/// The flat buttons of the web card (LayoutConfirmSheet): grey for Vorige, the accent for the way forward, slightly
/// rounded corners, sharing the width. 44 points high, the touch size of iOS.
private struct OnboardingButton: View {
    static let quiet = Color(uiColor: .dynamic(light: UIColor(hex: 0xE9E9E9), dark: UIColor(hex: 0x2A2A2A)))

    let title: String
    let isMain: Bool
    let action: () -> Void

    var body: some View {
        Button {
            PaveHaptics.tap(.light)
            action()
        } label: {
            Text(title)
                .textStyle(.link)
                .lineLimit(1)
                .foregroundStyle(isMain ? Color.white : Color.ink)
                .padding(.horizontal, 16)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(isMain ? Color.paveAccentFill : Self.quiet, in: .rect(cornerRadius: 7))
                .contentShape(.rect(cornerRadius: 7))
        }
        .buttonStyle(.pave)
    }
}

#Preview {
    VStack {
        OnboardingCard(step: 4, onPrevious: {}, onNext: {}, onSkip: {}, onFinish: { _ in })
        OnboardingCard(step: 10, onPrevious: {}, onNext: {}, onSkip: {}, onFinish: { _ in })
    }
    .padding()
    .background(Color.backdrop)
}
