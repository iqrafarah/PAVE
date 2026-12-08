import Foundation
import Testing
@testable import PAVECore

struct OnboardingProgressTests {
    @Test func thirteenStepsFinishAndCannotAdvanceAgain() {
        var progress = OnboardingProgress()
        for step in 0..<13 {
            #expect(progress.step == step)
            #expect(progress.isActive)
            progress.advance()
        }
        #expect(progress.status == .completed)
        progress.advance()
        #expect(progress.step == 12)
    }

    @Test func noAndSkipNeverStartOrAdvance() {
        for status in [OnboardingProgress.Status.declined, .skipped] {
            var progress = OnboardingProgress(status: status)
            progress.advance()
            #expect(!progress.isActive)
            #expect(progress.step == 0)
        }
    }

    @Test func readsTheWebContractAndRejectsUnknownVersions() throws {
        let json = Data(#"{"version":11,"status":"inProgress","step":2}"#.utf8)
        let progress = try JSONDecoder().decode(OnboardingProgress.self, from: json)
        #expect(progress.step == 2)
        #expect(progress.isActive)
        for invalid in [#"{"version":12,"status":"completed","step":0}"#, #"{"version":11,"status":"inProgress","step":13}"#, #"{"version":11,"status":"inProgress","step":-1}"#, #"{"version":0,"status":"inProgress","step":0}"#] {
            #expect(throws: (any Error).self) { try JSONDecoder().decode(OnboardingProgress.self, from: Data(invalid.utf8)) }
        }
    }

    @Test func anEarlierTourStartsAgainAtWelcomeAndKeepsFinishedChoices() throws {
        for version in 1...10 {
            for status in ["inProgress", "completed", "declined", "skipped"] {
                let json = Data("{\"version\":\(version),\"status\":\"\(status)\",\"step\":11}".utf8)
                let migrated = try JSONDecoder().decode(OnboardingProgress.self, from: json)
                #expect(migrated.version == 11)
                #expect(migrated.step == 0)
                #expect(migrated.status.rawValue == status)
                let saved = try JSONEncoder().encode(migrated)
                #expect(try JSONDecoder().decode(OnboardingProgress.self, from: saved) == migrated)
            }
        }
    }
}
