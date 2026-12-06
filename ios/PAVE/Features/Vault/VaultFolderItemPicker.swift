import PAVECore
import SwiftUI

/// "Bestaand bewijs": evidence you already have, put into a folder. Only what is not in that folder yet shows; it also
/// stays in the folders it was in.
struct VaultFolderItemPicker: View {
    let folder: VaultFolder

    @Environment(VaultModel.self) private var vault
    @Environment(\.dismiss) private var dismiss
    @State private var selected: Set<String> = []
    @State private var isAdding = false

    private var items: [VaultItem] { vault.items.filter { !$0.folderIDs.contains(folder.id) } }

    var body: some View {
        NavigationStack {
            List {
                ForEach(items) { item in row(item) }
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .background(Color.canvas.ignoresSafeArea())
            .navigationTitle(VaultMessages.existingEvidence)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(VaultMessages.cancel) { dismiss() }.disabled(isAdding)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(selected.isEmpty ? "Voeg toe" : "Voeg toe (\(selected.count))") {
                        Task { await add() }
                    }
                    .disabled(selected.isEmpty || isAdding)
                }
            }
        }
        .presentationDetents([.medium, .large])
        .presentationBackground(Color.canvas)
    }

    private func row(_ item: VaultItem) -> some View {
        let isSelected = selected.contains(item.id)
        return Button {
            PaveHaptics.selection()
            if isSelected { selected.remove(item.id) } else { selected.insert(item.id) }
        } label: {
            HStack(spacing: 12) {
                Image(item.category.icon)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 18, height: 18)
                    .foregroundStyle(Color.ink)
                    .frame(width: 36, height: 36)
                    .background(item.category.tint, in: .rect(cornerRadius: 10))
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.title).textStyle(.bodyMedium).foregroundStyle(Color.ink).lineLimit(1)
                    Text(item.category.title).textStyle(.caption).foregroundStyle(Color.inkMuted)
                }
                Spacer(minLength: 8)
                Image(isSelected ? .iconCheckCircleSolid : .iconCheckCircleOutline)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 22, height: 22)
                    .foregroundStyle(isSelected ? Color.paveAccent : Color.inkMuted)
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .listRowBackground(Color.panel)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    private func add() async {
        isAdding = true
        let chosen = items.filter { selected.contains($0.id) }
        for item in chosen {
            await vault.move(item, to: folder, from: nil)
        }
        let announcement = chosen.count == 1
            ? VaultMessages.movedInto(chosen[0].title, folder: folder.name)
            : VaultMessages.itemsMovedInto(chosen.count, folder: folder.name)
        AccessibilityNotification.Announcement(announcement.translated).post()
        PaveHaptics.success()
        isAdding = false
        dismiss()
    }
}
