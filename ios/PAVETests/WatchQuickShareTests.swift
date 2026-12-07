import Foundation
import PAVECore
import Testing
@testable import PAVE

@MainActor
struct WatchQuickShareTests {
    private let items: [VaultItem] = {
        let diploma = VaultItem(id: "d", category: .diplomas, title: "Propedeuse HBO-ICT", organisationName: "Fontys")
        var rejected = VaultItem(id: "r", category: .certificates, title: "Afgewezen", organisationName: "X")
        rejected.status = .rejected
        return [diploma, rejected]
    }()

    @Test func theWholeProfileGoesWithoutEmailOrRecipientAndForTheChosenTime() {
        let setting = WatchQuickShare(choice: "", days: 7, includesPhoto: false)
        let draft = setting.draft(profiles: [], items: items, name: "Ravi Santoso", hasPhoto: true)
        #expect(draft.itemIDs == ["d"])
        #expect(draft.duration == .week)
        #expect(draft.recipientName == SharingMessages.watchShareRecipient)
        #expect(draft.content.profile.email == nil)
        #expect(draft.content.profile.showsPhoto == nil)
        #expect(draft.content.profile.headline == "Student Propedeuse HBO-ICT")
    }

    @Test func aDurationSnapsToOneThePickerKnows() {
        #expect(WatchQuickShare(days: 1).duration == .day)
        #expect(WatchQuickShare(days: 5).duration == .week)
    }
}
