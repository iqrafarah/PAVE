import SwiftUI

/// How well a vacancy matches, as a small ring and a percentage. An estimate, and VoiceOver says so.
struct VacancyMatchBadge: View {
    let percent: Int

    /// A low match is quiet instead of the accent of a good one: 0% is not a failure, it is what is not in your vault yet.
    private var tint: Color { percent >= 40 ? .paveAccent : .inkMuted }

    var body: some View {
        HStack(spacing: 6) {
            ZStack {
                Circle().stroke(tint.opacity(0.18), lineWidth: 3)
                Circle()
                    .trim(from: 0, to: CGFloat(percent) / 100)
                    .stroke(tint, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
            .frame(width: 16, height: 16)
            Text(AylaMessages.vacancyMatch(percent))
                .textStyle(.chip)
                .foregroundStyle(tint)
                .monospacedDigit()
        }
        .padding(.horizontal, 10)
        .frame(minHeight: 28)
        .background(Color.panel.opacity(0.9), in: .capsule)
        .fixedSize()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(AylaMessages.vacancyMatch(percent))
        .accessibilityHint(AylaMessages.vacancyMatchHint)
    }
}

#Preview {
    VStack(alignment: .leading, spacing: 8) {
        VacancyMatchBadge(percent: 67)
        VacancyMatchBadge(percent: 33)
        VacancyMatchBadge(percent: 0)
    }
    .padding()
    .background(Color.cardTintRose)
}
