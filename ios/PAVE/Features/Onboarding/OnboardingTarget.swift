import SwiftUI

struct OnboardingTargetKey: PreferenceKey {
    static let defaultValue: [MainDestination: Anchor<CGRect>] = [:]

    static func reduce(value: inout [MainDestination: Anchor<CGRect>], nextValue: () -> [MainDestination: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, latest in latest }
    }
}

extension View {
    func onboardingTarget(_ destination: MainDestination) -> some View {
        anchorPreference(key: OnboardingTargetKey.self, value: .bounds) { [destination: $0] }
    }
}
