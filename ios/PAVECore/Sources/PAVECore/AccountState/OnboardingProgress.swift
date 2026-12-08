import Foundation

public struct OnboardingProgress: Codable, Equatable, Sendable {
    public enum Status: String, Codable, Sendable {
        case inProgress, completed, declined, skipped
    }

    /// The tour of PAVE in thirteen steps; the web leaves out search and the chats.
    public static let stepCount = 13
    public let version: Int
    public var status: Status
    public private(set) var step: Int

    public init(status: Status = .inProgress, step: Int = 0) {
        version = 11
        self.status = status
        self.step = min(max(step, 0), Self.stepCount - 1)
    }

    public init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let storedVersion = try container.decode(Int.self, forKey: .version)
        status = try container.decode(Status.self, forKey: .status)
        let storedStep = try container.decode(Int.self, forKey: .step)
        guard (1...11).contains(storedVersion), storedStep >= 0, storedVersion < 11 || storedStep < Self.stepCount else {
            throw DecodingError.dataCorrupted(.init(codingPath: decoder.codingPath, debugDescription: "Invalid onboarding progress"))
        }
        version = 11
        // Versions 1–10 were earlier tours with other steps, so an unfinished one starts again at Welcome.
        step = storedVersion < 11 ? 0 : storedStep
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
