import PAVECore
import SwiftUI

struct OnboardingCard: View {
    let progress: OnboardingProgress
    let onPrevious: () -> Void
    let onNext: () -> Void
    let onSkip: () -> Void
    let onChoose: (String) -> Void

    @AccessibilityFocusState private var titleIsFocused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("\(progress.step + 1)/\(OnboardingProgress.stepCount)")
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
                Spacer(minLength: 16)
                Button(OnboardingMessages.skip, action: onSkip)
                    .textStyle(.link)
                    .foregroundStyle(Color.paveAccent)
                    .frame(minHeight: 44)
            }
            Text(OnboardingMessages.titles[progress.step])
                .textStyle(.title)
                .foregroundStyle(Color.ink)
                .accessibilityAddTraits(.isHeader)
                .accessibilityFocused($titleIsFocused)
            Text(OnboardingMessages.descriptions[progress.step])
                .textStyle(.lead)
                .foregroundStyle(Color.inkMuted)
            if progress.step == OnboardingProgress.stepCount - 1 {
                ForEach(OnboardingMessages.starterQuestions, id: \.self) { question in
                    Button { onChoose(question) } label: {
                        Text(question)
                            .textStyle(.bodyMedium)
                            .foregroundStyle(Color.paveAccent)
                            .multilineTextAlignment(.leading)
                            .padding(14)
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                            .background(Color.paveSurfaceTint, in: .rect(cornerRadius: 8))
                    }
                    .buttonStyle(.pave)
                }
            }
            HStack(spacing: 16) {
                if progress.step > 0 {
                    Button(OnboardingMessages.previous, action: onPrevious)
                        .textStyle(.link)
                        .foregroundStyle(Color.paveAccent)
                        .frame(minHeight: 44)
                }
                Spacer(minLength: 0)
                nextButton
            }
            .padding(.top, 16)
        }
        .padding(24)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.panel, in: .rect(cornerRadius: 12))
        .onChange(of: progress.step, initial: true) { titleIsFocused = true }
    }

    private var nextButton: some View {
        Button(action: onNext) {
            Text(progress.step == OnboardingProgress.stepCount - 1 ? OnboardingMessages.finish : OnboardingMessages.next)
                .textStyle(.button)
                .multilineTextAlignment(.center)
                .foregroundStyle(Color.white)
                .padding(.horizontal, 18)
                .padding(.vertical, 12)
                .frame(minHeight: 44)
                .background(Color.paveAccentFill, in: .rect(cornerRadius: 8))
        }
        .buttonStyle(.pave)
    }
}

#Preview {
    OnboardingCard(progress: OnboardingProgress(step: 8), onPrevious: {}, onNext: {}, onSkip: {}, onChoose: { _ in })
        .padding()
        .background(Color.backdrop)
}
