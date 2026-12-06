import SwiftUI

struct OnboardingTargetKey: PreferenceKey {
    static let defaultValue: [String: Anchor<CGRect>] = [:]

    static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, latest in latest }
    }
}

extension View {
    /// Marks the place in the menu a step of the introduction points at.
    func onboardingElement(_ id: String) -> some View {
        anchorPreference(key: OnboardingTargetKey.self, value: .bounds) { [id: $0] }
    }
}
