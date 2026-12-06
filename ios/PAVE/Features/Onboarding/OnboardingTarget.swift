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
            .modifier(OnboardingScrollID(id: visible ? id : nil))
    }

    /// Scrolls the page so the part the tour explains is on screen, with room under it for the card.
    func scrollsToOnboardingTarget() -> some View {
        modifier(OnboardingScroll())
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

extension EnvironmentValues {
    /// The part of the screen the tour explains right now, if any.
    @Entry var onboardingFocus: String?
}

private struct OnboardingScroll: ViewModifier {
    @Environment(\.onboardingFocus) private var focus

    func body(content: Content) -> some View {
        ScrollViewReader { proxy in
            content.onChange(of: focus, initial: true) { _, focus in
                guard let focus else { return }
                withAnimation(.snappy) { proxy.scrollTo(focus, anchor: UnitPoint(x: 0.5, y: 0.2)) }
            }
        }
    }
}

/// Gives the part the tour explains an id to scroll to. Without an id the view is left alone: many views, such as the
/// cards of a list, must never share one, or the list shows only some of them.
private struct OnboardingScrollID: ViewModifier {
    let id: String?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let id { content.id(id) } else { content }
    }
}
