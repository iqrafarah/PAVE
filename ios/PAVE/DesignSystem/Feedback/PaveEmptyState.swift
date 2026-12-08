import SwiftUI

/// What a screen shows while there is nothing in it yet.
struct PaveEmptyState: View {
    let icon: ImageResource
    let title: String
    /// Nil shows only the title.
    var message: String? = nil

    var body: some View {
        VStack(spacing: 0) {
            Image(icon)
                .renderingMode(.template)
                .resizable()
                .scaledToFit()
                .paveIconFrame(30)
                .foregroundStyle(Color.paveAccent)
                .paveIconFrame(72)
                .background(Color.paveSurfaceTint, in: .rect(cornerRadius: 22))
                .padding(.bottom, 22)
            Text(title)
                .textStyle(.emptyTitle)
                .foregroundStyle(Color.ink)
            if let message {
                Text(message)
                    .textStyle(.bodyMedium)
                    .foregroundStyle(Color.inkMuted)
                    .padding(.top, 8)
            }
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: 313)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    PaveEmptyState(icon: .iconFolder, title: "Je kluis is nog leeg", message: "Hier bewaar je straks je diploma's, certificaten, projecten en ervaringen.")
        .padding()
}
