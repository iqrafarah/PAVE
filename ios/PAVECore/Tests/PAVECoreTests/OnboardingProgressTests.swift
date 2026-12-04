import Foundation
import Testing
@testable import PAVECore

struct OnboardingProgressTests {
    @Test func fourteenStepsFinishAndCannotAdvanceAgain() {
        var progress = OnboardingProgress()
        for step in 0..<OnboardingProgress.stepCount {
            #expect(progress.step == step)
            #expect(progress.isActive)
            progress.advance()
        }
        #expect(progress.status == .completed)
        progress.advance()
        #expect(progress.step == 13)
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
        let json = Data(#"{"version":6,"status":"inProgress","step":5}"#.utf8)
        let progress = try JSONDecoder().decode(OnboardingProgress.self, from: json)
        #expect(progress.step == 5)
        #expect(progress.isActive)
        for invalid in [#"{"version":7,"status":"completed","step":5}"#, #"{"version":6,"status":"inProgress","step":14}"#, #"{"version":5,"status":"inProgress","step":13}"#, #"{"version":4,"status":"inProgress","step":12}"#, #"{"version":3,"status":"inProgress","step":9}"#, #"{"version":2,"status":"inProgress","step":8}"#, #"{"version":1,"status":"inProgress","step":7}"#] {
            #expect(throws: (any Error).self) { try JSONDecoder().decode(OnboardingProgress.self, from: Data(invalid.utf8)) }
        }
    }

    @Test func insertingTheWebStepsPreservesEveryEarlierDestination() throws {
        let earlier = Data(#"{"version":1,"status":"completed","step":5}"#.utf8)
        let completed = try JSONDecoder().decode(OnboardingProgress.self, from: earlier)
        #expect(!completed.isActive)
        let migrations = [
            (1, [0, 1, 6, 8, 10, 11, 13]),
            (2, [0, 1, 6, 7, 8, 10, 11, 13]),
            (3, [0, 1, 6, 7, 8, 9, 10, 11, 13]),
            (4, [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 13]),
            (5, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13])
        ]
        for (version, expectedSteps) in migrations {
            for (step, expectedStep) in expectedSteps.enumerated() {
                let json = Data("{\"version\":\(version),\"status\":\"inProgress\",\"step\":\(step)}".utf8)
                let migrated = try JSONDecoder().decode(OnboardingProgress.self, from: json)
                #expect(migrated.version == 6)
                #expect(migrated.step == expectedStep)
                #expect(migrated.isActive)
                let saved = try JSONEncoder().encode(migrated)
                #expect(try JSONDecoder().decode(OnboardingProgress.self, from: saved) == migrated)
            }
        }
    }
}
