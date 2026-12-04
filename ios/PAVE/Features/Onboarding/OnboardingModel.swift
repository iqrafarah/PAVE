import Foundation
import Observation
import PAVECore

@MainActor @Observable
final class OnboardingModel {
    private struct LegacyProgress: Decodable { let progress: OnboardingProgress }
    private static let invitationSeenKey = "onboarding.invitationSeen"

    private(set) var progress: OnboardingProgress?
    private(set) var isReady = false
    private(set) var isInvited = false
    private var hasSeenInvitation = false
    var problem: String?
    private let defaults: UserDefaults
    private var accountID: String?

    var canInvite: Bool { isReady && isCurrent && !hasSeenInvitation && progress == nil }
    var isActive: Bool { isReady && isCurrent && progress?.isActive == true }
    var isShowing: Bool { isActive }
    var target: String? { isActive ? OnboardingMessages.targets[progress!.step] : nil }
    var extraTargets: [String] { isActive ? OnboardingMessages.extraTargets[progress!.step] ?? [] : [] }
    var menuTarget: MainDestination? { target.flatMap(MainDestination.init(rawValue:)) }
    var showsAylaPage: Bool { isActive && (2...5).contains(progress!.step) }
    var allowsPageOnboarding: Bool { isReady && isCurrent && !isShowing && progress?.status != .declined }

    init(defaults: UserDefaults = .standard) { self.defaults = defaults }

    func load() {
        accountID = PaveAccount.current(in: defaults)
        isReady = false
        isInvited = false
        progress = nil
        problem = nil
        guard isCurrent else { return }
        hasSeenInvitation = defaults.bool(forKey: Self.invitationSeenKey)
        if let data = defaults.data(forKey: localKey) {
            let decoder = JSONDecoder()
            progress = (try? decoder.decode(OnboardingProgress.self, from: data))
                ?? (try? decoder.decode(LegacyProgress.self, from: data))?.progress
            guard progress != nil else { problem = OnboardingMessages.loadFailed; return }
            defaults.set(true, forKey: Self.invitationSeenKey)
            hasSeenInvitation = true
        }
        isReady = true
    }

    @discardableResult
    func showInvitation() -> Bool {
        guard canInvite else { return false }
        guard !defaults.bool(forKey: Self.invitationSeenKey) else { hasSeenInvitation = true; return false }
        defaults.set(true, forKey: Self.invitationSeenKey)
        hasSeenInvitation = true
        isInvited = true
        return true
    }

    func dismissInvitation() { isInvited = false }

    func restart() {
        guard isReady, isCurrent else { return }
        defaults.removeObject(forKey: PageOnboardingModel.seenKey)
        defaults.set(true, forKey: Self.invitationSeenKey)
        hasSeenInvitation = true
        save(OnboardingProgress())
    }

    func accept() async {
        guard isInvited else { return }
        save(OnboardingProgress())
    }

    func decline() async {
        guard isInvited else { return }
        save(OnboardingProgress(status: .declined))
    }

    func skip() async {
        guard isActive else { return }
        save(OnboardingProgress(status: .skipped, step: progress!.step))
    }

    func next() async {
        guard isActive, var next = progress else { return }
        next.advance()
        save(next)
    }

    func previous() async {
        guard isActive, var previous = progress else { return }
        previous.goBack()
        save(previous)
    }

    private func save(_ value: OnboardingProgress) {
        guard isReady, isCurrent else { return }
        do {
            defaults.set(try JSONEncoder().encode(value), forKey: localKey)
            progress = value
            isInvited = false
            problem = nil
        } catch { problem = OnboardingMessages.saveFailed }
    }

    private var localKey: String { PaveAccount.key("onboarding.progress", in: defaults) }
    private var isCurrent: Bool { accountID != nil && accountID == PaveAccount.current(in: defaults) }
}
