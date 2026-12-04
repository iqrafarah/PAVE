import Foundation
import Observation

struct PageOnboardingReadiness: Equatable {
    let destination: MainDestination
    let targets: Set<String>
    let pending: MainDestination?
    let allowed: Bool
}

@MainActor @Observable
final class PageOnboardingModel {
    static let seenKey = "onboarding.seenPages"
    private let defaults: UserDefaults
    private(set) var pending: MainDestination?
    private(set) var destination: MainDestination?
    private(set) var steps: [PageOnboardingStep] = []
    private(set) var step = 0

    var isShowing: Bool { destination != nil }
    var target: String? { isShowing ? steps[step].target : nil }

    init(defaults: UserDefaults = .standard) { self.defaults = defaults }

    func request(_ destination: MainDestination, allowed: Bool) {
        cancel()
        guard allowed, PageOnboarding.pages.contains(where: { $0.destination == destination }),
              !seen.contains(destination.rawValue) else { return }
        pending = destination
    }

    func startIfReady(on destination: MainDestination, targets: Set<String>, allowed: Bool) {
        guard !seen.contains(destination.rawValue) else {
            if pending == destination { cancel() }
            return
        }
        guard allowed, pending == destination, targets.contains("page-ready-" + destination.rawValue),
              let page = PageOnboarding.pages.first(where: { $0.destination == destination }) else { return }
        steps = page.steps.filter { step in
            !step.optional || step.target.map { targets.contains($0) || targets.contains("available-" + $0) } == true
        }
        guard !steps.isEmpty else { return }
        self.destination = destination
        pending = nil
        step = 0
        defaults.set(Array(Set(seen + [destination.rawValue])).sorted(), forKey: Self.seenKey)
    }

    func next() {
        guard isShowing else { return }
        if step == steps.count - 1 { cancel() } else { step += 1 }
    }

    func previous() { step = max(0, step - 1) }

    func cancel() {
        pending = nil
        destination = nil
        steps = []
        step = 0
    }

    func navigated(to destination: MainDestination) {
        if self.destination != destination && pending != destination { cancel() }
    }

    private var seen: [String] { defaults.stringArray(forKey: Self.seenKey) ?? [] }
}
