import SwiftUI

/// The strip at the bottom while selecting in Berichten or Meldingen, like the one under Chats: select all (or none),
/// and delete what is chosen.
struct NotificationSelectionBar: View {
    let count: Int
    let total: Int
    let hint: String
    let onToggleAll: () -> Void
    let onDelete: () -> Void

    private var allChosen: Bool { total > 0 && count == total }

    var body: some View {
        VStack(spacing: 8) {
            if count == 0 {
                Text(hint)
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
            }
            HStack(spacing: 10) {
                Button(action: onToggleAll) {
                    Text(allChosen ? "Niets selecteren" : "Alles selecteren")
                        .textStyle(.action)
                        .frame(maxWidth: .infinity, minHeight: 50)
                        .contentShape(.capsule)
                }
                .buttonStyle(.pave)
                .foregroundStyle(Color.paveAccent)
                .glassEffect(.regular.interactive(), in: .capsule)
                .disabled(total == 0)

                Button(action: onDelete) {
                    Label(count > 1 ? "Verwijder \(count)" : "Verwijderen", tinted: .iconTrash)
                        .textStyle(.action)
                        .frame(maxWidth: .infinity, minHeight: 50)
                        .contentShape(.capsule)
                }
                .buttonStyle(.pave)
                .foregroundStyle(.white)
                .background(count == 0 ? Color.inkMuted : Color.red, in: .capsule)
                .disabled(count == 0)
            }
        }
        // A solid strip, so the rows never shine through the buttons.
        .padding(.top, 10)
        .padding(.bottom, 4)
        .padding(.horizontal, 16)
        .background(Color.canvas)
        .overlay(alignment: .top) { Rectangle().fill(Color.cardBorder).frame(height: 1) }
    }
}

#Preview {
    VStack {
        Spacer()
        NotificationSelectionBar(count: 0, total: 4, hint: "Tik op de meldingen die je wilt verwijderen.", onToggleAll: {}, onDelete: {})
        NotificationSelectionBar(count: 2, total: 4, hint: "", onToggleAll: {}, onDelete: {})
    }
    .background(Color.canvas)
}
