import Foundation
import Testing
@testable import PAVECore

struct OnboardingProgressTests {
    @Test func nineStepsFinishAndCannotAdvanceAgain() {
        var progress = OnboardingProgress()
        for step in 0..<OnboardingProgress.stepCount {
            #expect(progress.step == step)
            #expect(progress.isActive)
            progress.advance()
        }
        #expect(progress.status == .completed)
        progress.advance()
        #expect(progress.step == 8)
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
        let json = Data(#"{"version":3,"status":"inProgress","step":5}"#.utf8)
        let progress = try JSONDecoder().decode(OnboardingProgress.self, from: json)
        #expect(progress.step == 5)
        #expect(progress.isActive)
        for invalid in [#"{"version":4,"status":"completed","step":5}"#, #"{"version":3,"status":"inProgress","step":9}"#, #"{"version":2,"status":"inProgress","step":8}"#, #"{"version":1,"status":"inProgress","step":7}"#] {
            #expect(throws: (any Error).self) { try JSONDecoder().decode(OnboardingProgress.self, from: Data(invalid.utf8)) }
        }
    }

    @Test func insertingVacanciesAndMessagesPreservesEarlierProgress() throws {
        let earlier = Data(#"{"version":1,"status":"completed","step":5}"#.utf8)
        let completed = try JSONDecoder().decode(OnboardingProgress.self, from: earlier)
        #expect(!completed.isActive)
        for (version, expectedSteps) in [(1, [0, 1, 2, 4, 6, 7, 8]), (2, [0, 1, 2, 3, 4, 6, 7, 8])] {
            for (step, expectedStep) in expectedSteps.enumerated() {
                let json = Data("{\"version\":\(version),\"status\":\"inProgress\",\"step\":\(step)}".utf8)
                let migrated = try JSONDecoder().decode(OnboardingProgress.self, from: json)
                #expect(migrated.version == 3)
                #expect(migrated.step == expectedStep)
                #expect(migrated.isActive)
                let saved = try JSONEncoder().encode(migrated)
                #expect(try JSONDecoder().decode(OnboardingProgress.self, from: saved) == migrated)
            }
        }
    }
}
