import Foundation
import Testing
@testable import PAVECore

struct HomeShortcutTests {
    private static let webFile = URL(filePath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().appending(path: "web/app/utils/ayla/homeShortcuts.ts")

    private static var webIsAvailable: Bool {
        FileManager.default.fileExists(atPath: webFile.path(percentEncoded: false))
    }

    @Test func nothingChosenYetIsKluisPlanAndProfiel() {
        #expect(PaveHomeShortcut.normalised(nil) == [.vault, .plan, .profile])
    }

    @Test func aChoiceKeepsTheOrderOfTheMenuAndLeavesOutWhatIsUnknown() {
        #expect(PaveHomeShortcut.normalised(["profile", "messages", "vault", "vault", "calendar"]) == [.vault, .messages, .profile])
        #expect(PaveHomeShortcut.normalised([]) == [])
    }

    @Test(.enabled(if: HomeShortcutTests.webIsAvailable))
    func theNamesAndTheDefaultAreTheSameAsOnTheWeb() throws {
        let source = try String(contentsOf: Self.webFile, encoding: .utf8)
        let names = PaveHomeShortcut.allCases.map { "'\($0.rawValue)'" }.joined(separator: " | ")
        #expect(source.contains("export type HomeShortcutId = \(names);"))
        let defaults = PaveHomeShortcut.defaults.map { "'\($0.rawValue)'" }.joined(separator: ", ")
        #expect(source.contains("DEFAULT_HOME_SHORTCUTS: HomeShortcutId[] = [\(defaults)];"))
    }
}
