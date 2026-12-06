import SwiftUI

/// The vacancies picked to compare, as a pill at the bottom: how many, one button to compare when there are two or
/// three, and a way to start over.
struct VacancyCompareBar: View {
    let count: Int
    let onCompare: () -> Void
    let onClear: () -> Void

    var body: some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                Text(AylaMessages.vacancyCompareChosen(count))
                    .textStyle(.bodyMedium)
                    .foregroundStyle(Color.ink)
                if count < 2 {
                    Text(AylaMessages.vacancyCompareHint)
                        .textStyle(.caption)
                        .foregroundStyle(Color.inkMuted)
                }
            }
            .padding(.leading, 8)
            Spacer(minLength: 8)
            if count >= 2 {
                Button(action: onCompare) {
                    Text(AylaMessages.vacancyActionCompare)
                        .textStyle(.button)
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 18)
                        .frame(minHeight: 44)
                        .background(Color.paveAccentFill, in: .capsule)
                }
                .buttonStyle(.pave)
            }
            Button(action: onClear) {
                Image(.iconXMark)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .paveIconFrame(12)
                    .foregroundStyle(Color.inkMuted)
                    .frame(width: 44, height: 44)
                    .background(Color.canvas, in: .circle)
            }
            .buttonStyle(.pave)
            .accessibilityLabel("Niets meer vergelijken")
        }
        .padding(8)
        .background(Color.panel, in: .capsule)
        .overlay { Capsule().strokeBorder(Color.cardBorder, lineWidth: 1) }
        .shadow(color: .black.opacity(0.12), radius: 12, y: 4)
        .accessibilityElement(children: .contain)
        .transition(.move(edge: .bottom).combined(with: .opacity))
    }
}

#Preview {
    VStack(spacing: 16) {
        VacancyCompareBar(count: 1, onCompare: {}, onClear: {})
        VacancyCompareBar(count: 2, onCompare: {}, onClear: {})
    }
    .padding()
    .background(Color.canvas)
}
