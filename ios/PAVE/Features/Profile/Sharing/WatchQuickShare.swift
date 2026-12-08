import Foundation
import PAVECore

/// What the Apple Watch shares when you ask for your QR code on the wrist, chosen once on the iPhone for this account.
/// With it, Ja on the Watch is enough to make the link; without it the Watch asks you to set it up here first.
struct WatchQuickShare: Codable, Equatable {
    /// "" is your whole profile, "sel:<id>" a selection you kept.
    var choice = ""
    var days = 1
    var includesPhoto = true

    var duration: ShareDuration {
        ShareDuration.allCases.min { abs($0.days - days) < abs($1.days - days) } ?? .day
    }

    private static var key: String { PaveAccount.key("watchQuickShare") }

    static func load() -> WatchQuickShare? {
        UserDefaults.standard.data(forKey: key).flatMap { try? JSONDecoder().decode(WatchQuickShare.self, from: $0) }
    }

    static func save(_ value: WatchQuickShare?) {
        if let value, let data = try? JSONEncoder().encode(value) {
            UserDefaults.standard.set(data, forKey: key)
        } else {
            UserDefaults.standard.removeObject(forKey: key)
        }
    }

    /// The share it makes, as Snel delen makes it for your profile or a selection: the evidence briefly, its files, no
    /// e-mail address and no recipient.
    func draft(profiles: [SavedProfile], items: [VaultItem], name: String, hasPhoto: Bool) -> ShareDraft {
        let chosen = choice.hasPrefix("sel:") ? profiles.first { "sel:\($0.id)" == choice } : nil
        let shareable = items.filter { $0.status != .rejected && $0.archivedAt == nil }
        let ids = chosen.map { profile in items.map(\.id).filter(profile.itemIDs.contains) } ?? shareable.map(\.id)
        let brief = chosen?.brief ?? ids
        let fileIDs = chosen.map { ShareFiles.of($0, items: items) } ?? ShareFiles.byDefault(items)
        let files = items.filter { ids.contains($0.id) && fileIDs.contains($0.id) && ShareFiles.hasDocument($0) }.map(\.id)
        let hidden = ShareFiles.hidden(chosen?.hiddenFileIDs ?? [], in: items, withFiles: Set(files))
        let headline = chosen?.headline.nilIfEmpty
            ?? items.filter { $0.category == .diplomas }.max { ($0.period ?? "") < ($1.period ?? "") }.map { "Student \($0.title)" }
        let content = ShareContent(
            profile: ShareProfile(
                name: name, headline: headline, email: nil, summary: chosen?.summary.nilIfEmpty,
                showsPhoto: includesPhoto && hasPhoto ? true : nil
            ),
            cv: nil, letter: nil, vacancyID: nil,
            brief: brief.isEmpty ? nil : brief,
            files: files.isEmpty ? nil : files,
            hiddenFiles: hidden.isEmpty ? nil : hidden
        )
        return ShareDraft(
            title: SharingMessages.quickShareTitle(chosen?.name ?? SharingMessages.quickShareWhole),
            recipientName: SharingMessages.watchShareRecipient,
            recipientOrganisation: "",
            template: chosen?.template ?? .employer,
            itemIDs: ids, content: content, duration: duration
        )
    }
}
