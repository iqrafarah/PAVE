import SwiftUI

struct OnboardingTargetKey: PreferenceKey {
    static let defaultValue: [String: Anchor<CGRect>] = [:]

    static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, latest in latest }
    }
}

extension View {
    func onboardingTarget(_ destination: MainDestination) -> some View {
        onboardingElement(destination.rawValue)
    }

    func onboardingElement(_ id: String, when visible: Bool = true) -> some View {
        anchorPreference(key: OnboardingTargetKey.self, value: .bounds) { visible ? [id: $0] : [:] }
    }

    func pageOnboardingReady(_ destination: MainDestination, when ready: Bool = true, available: [String] = []) -> some View {
        transformAnchorPreference(key: OnboardingTargetKey.self, value: .bounds) { value, anchor in
            if ready {
                value["page-ready-" + destination.rawValue] = anchor
                // Toolbar anchors can arrive later than page content; keep every available topic in the tour.
                for id in available { value["available-" + id] = anchor }
            }
        }
    }
}
