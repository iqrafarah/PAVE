import Foundation

public struct OnboardingProgress: Codable, Equatable, Sendable {
    public enum Status: String, Codable, Sendable {
        case inProgress, completed, declined, skipped
    }

    public static let stepCount = 9
    public let version: Int
    public var status: Status
    public private(set) var step: Int

    public init(status: Status = .inProgress, step: Int = 0) {
        version = 3
        self.status = status
        self.step = min(max(step, 0), Self.stepCount - 1)
    }

    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let storedVersion = try container.decode(Int.self, forKey: .version)
        status = try container.decode(Status.self, forKey: .status)
        let storedStep = try container.decode(Int.self, forKey: .step)
        let stepCounts = [1: 7, 2: 8, 3: Self.stepCount]
        guard let storedStepCount = stepCounts[storedVersion], (0..<storedStepCount).contains(storedStep) else {
            throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "Invalid onboarding progress"))
        }
        version = 3
        // Keep the saved destination when inserting Vacancies (v2) and Messages (v3).
        var currentStep = storedStep
        if storedVersion == 1 && currentStep >= 3 { currentStep += 1 }
        if storedVersion < 3 && currentStep >= 5 { currentStep += 1 }
        step = currentStep
    }

    public var isActive: Bool { status == .inProgress }

    public mutating func advance() {
        guard isActive else { return }
        if step == Self.stepCount - 1 { status = .completed } else { step += 1 }
    }

    public mutating func goBack() {
        guard isActive else { return }
        step = max(0, step - 1)
    }
}
