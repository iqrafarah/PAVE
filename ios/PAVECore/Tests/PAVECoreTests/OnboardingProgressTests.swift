import Foundation
import Testing
@testable import PAVECore

struct OnboardingProgressTests {
    @Test func eightStepsFinishAndCannotAdvanceAgain() {
        var progress = OnboardingProgress()
        for step in 0..<OnboardingProgress.stepCount {
            #expect(progress.step == step)
            #expect(progress.isActive)
            progress.advance()
        }
        #expect(progress.status == .completed)
        progress.advance()
        #expect(progress.step == 7)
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
        let json = Data(#"{"version":2,"status":"inProgress","step":3}"#.utf8)
        let progress = try JSONDecoder().decode(OnboardingProgress.self, from: json)
        #expect(progress.step == 3)
        #expect(progress.isActive)
        for invalid in [#"{"version":3,"status":"completed","step":5}"#, #"{"version":2,"status":"inProgress","step":8}"#, #"{"version":1,"status":"inProgress","step":7}"#] {
            #expect(throws: (any Error).self) { try JSONDecoder().decode(OnboardingProgress.self, from: Data(invalid.utf8)) }
        }
    }

    @Test func insertingVacanciesPreservesEarlierProgress() throws {
        let earlier = Data(#"{"version":1,"status":"completed","step":5}"#.utf8)
        let completed = try JSONDecoder().decode(OnboardingProgress.self, from: earlier)
        #expect(!completed.isActive)
        for step in 0..<7 {
            let json = Data("{\"version\":1,\"status\":\"inProgress\",\"step\":\(step)}".utf8)
            let migrated = try JSONDecoder().decode(OnboardingProgress.self, from: json)
            #expect(migrated.version == 2)
            #expect(migrated.step == (step >= 3 ? step + 1 : step))
            #expect(migrated.isActive)
            let saved = try JSONEncoder().encode(migrated)
            #expect(try JSONDecoder().decode(OnboardingProgress.self, from: saved) == migrated)
        }
    }
}
