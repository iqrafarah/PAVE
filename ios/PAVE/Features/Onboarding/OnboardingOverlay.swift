import PAVECore
import SwiftUI

struct OnboardingOverlay: View {
    @Bindable var model: OnboardingModel
    @Bindable var pageModel: PageOnboardingModel
    let targets: [String: CGRect]
    var safeInsets = EdgeInsets()
    /// Room kept free on the right for the bar along the side of the closed iPhone Duo (clock, menu and chat buttons).
    var trailingReserve: CGFloat = 0
    let onFinished: (String?) -> Void
    @State private var cardHeight: CGFloat = 340
    @State private var contentHeight: CGFloat = 340

    private var isShowing: Bool { model.isShowing || pageModel.isShowing }

    var body: some View {
        GeometryReader { proxy in
            if isShowing {
                let found = visibleTarget(in: proxy.size)
                // A target that fills most of the screen (a whole list) is left in plain sight, with the card at the bottom.
                let coversPage = found.map { $0.width * $0.height > proxy.size.width * proxy.size.height * 0.5 } ?? false
                let target = coversPage ? nil : found
                let bounds = CGRect(
                    x: safeInsets.leading + 16, y: safeInsets.top + 16,
                    width: max(0, proxy.size.width - safeInsets.leading - max(safeInsets.trailing, trailingReserve) - 32),
                    height: max(0, proxy.size.height - safeInsets.top - safeInsets.bottom - 32)
                )
                let cardWidth = width(in: bounds, target: target)
                ZStack(alignment: .topLeading) {
                    let highlights = visibleHighlights(in: proxy.size, primary: target)
                    spotlight(highlights)
                        .fill(coversPage ? Color.clear : Color.backdrop, style: FillStyle(eoFill: true))
                        .accessibilityHidden(true)
                    ForEach(Array(highlights.enumerated()), id: \.offset) { _, frame in
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.panel, lineWidth: 3)
                            .frame(width: frame.width + 12, height: frame.height + 12)
                            .position(x: frame.midX, y: frame.midY)
                            .shadow(color: .panel.opacity(0.8), radius: 12)
                            .accessibilityHidden(true)
                    }
                    ScrollView {
                        VStack(spacing: 12) {
                            if pageModel.isShowing {
                                OnboardingCard(
                                    step: pageModel.step, titles: pageModel.steps.map(\.title), descriptions: pageModel.steps.map(\.text),
                                    finishLabel: PageOnboarding.finish,
                                    onPrevious: { pageModel.previous() }, onNext: { pageModel.next() },
                                    onSkip: { pageModel.cancel() }, onChoose: { _ in }
                                )
                            } else if let progress = model.progress {
                                OnboardingCard(
                                    step: progress.step, titles: OnboardingMessages.titles, descriptions: OnboardingMessages.descriptions,
                                    questions: OnboardingMessages.starterQuestions,
                                    onPrevious: { Task { await model.previous() } },
                                    onNext: { next() },
                                    onSkip: { Task { await model.skip() } },
                                    onChoose: { next(question: $0) }
                                )
                            }
                            if model.problem != nil { problemNotice }
                        }
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { contentHeight = $0 }
                    }
                    .scrollBounceBehavior(.basedOnSize)
                    .frame(width: cardWidth, height: min(contentHeight, max(0, bounds.height)))
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { cardHeight = $0 }
                    .position(coversPage ? CGPoint(x: bounds.midX, y: bounds.maxY - cardHeight / 2) : position(in: bounds, target: target, width: cardWidth))
                    .shadow(color: .panel.opacity(0.5), radius: 32)
                }
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) {
                    if pageModel.isShowing { pageModel.cancel() } else { Task { await model.skip() } }
                }
            } else if model.problem != nil {
                problemNotice
                    .padding(16)
                    .frame(maxWidth: 616)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            }
        }
        .allowsHitTesting(isShowing || model.problem != nil)
    }

    private func visibleTarget(in size: CGSize) -> CGRect? {
        let key = model.isShowing ? model.target : pageModel.target
        return key.flatMap { visibleFrame(of: $0, in: size) }
    }

    private func visibleFrame(of key: String, in size: CGSize) -> CGRect? {
        guard let frame = targets[key] else { return nil }
        let visible = frame.intersection(CGRect(origin: .zero, size: size))
        return visible.isNull || visible.isEmpty ? nil : visible
    }

    /// The target the card sits next to, and the buttons that belong with it on this device, such as the menu button next to the chat button.
    private func visibleHighlights(in size: CGSize, primary: CGRect?) -> [CGRect] {
        let extra = model.isShowing ? model.extraTargets.compactMap { visibleFrame(of: $0, in: size) } : []
        return (primary.map { [$0] } ?? []) + extra
    }

    private var problemNotice: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(model.problem ?? "")
                .textStyle(.footnote)
                .foregroundStyle(Color.ink)
            HStack {
                Button(OnboardingMessages.retry) { model.load() }
                Spacer()
                Button("Sluiten") { model.problem = nil }
            }
            .textStyle(.link)
            .foregroundStyle(Color.paveAccent)
            .frame(minHeight: 44)
        }
        .padding(16)
        .background(Color.panel, in: .rect(cornerRadius: 12))
    }

    private func spotlight(_ frames: [CGRect]) -> Path {
        Path { path in
            path.addRect(CGRect(x: -10_000, y: -10_000, width: 20_000, height: 20_000))
            for frame in frames {
                path.addRoundedRect(in: frame.insetBy(dx: -6, dy: -6), cornerSize: CGSize(width: 12, height: 12))
            }
        }
    }

    private func width(in bounds: CGRect, target: CGRect?) -> CGFloat {
        guard let target else { return min(616, bounds.width) }
        switch side(in: bounds, target: target) {
        case .trailing: return min(616, bounds.maxX - target.maxX - 24)
        case .leading: return min(616, target.minX - bounds.minX - 24)
        case .overOrUnder: return min(616, bounds.width)
        }
    }

    private enum Side { case trailing, leading, overOrUnder }

    /// Beside the target when there is room for the card there (right first, then left), otherwise above or below it.
    private func side(in bounds: CGRect, target: CGRect) -> Side {
        if bounds.maxX - target.maxX - 24 >= 320 { return .trailing }
        if target.minX - bounds.minX - 24 >= 320 { return .leading }
        return .overOrUnder
    }

    private func position(in bounds: CGRect, target: CGRect?, width: CGFloat) -> CGPoint {
        guard let target else { return CGPoint(x: bounds.midX, y: bounds.midY) }
        let left: CGFloat
        let top: CGFloat
        switch side(in: bounds, target: target) {
        case .trailing:
            left = target.maxX + 24
            top = target.minY - 24
        case .leading:
            left = target.minX - 24 - width
            top = target.minY - 24
        case .overOrUnder:
            left = max(bounds.minX, min(target.midX - width / 2, bounds.maxX - width))
            if bounds.maxY - target.maxY - 24 >= cardHeight {
                top = target.maxY + 24
            } else if target.minY - bounds.minY - 24 >= cardHeight {
                top = target.minY - 24 - cardHeight
            } else {
                // No room around it: the edge of the screen where the card hides the least of it, the bottom when equal.
                let atTop = CGRect(x: left, y: bounds.minY, width: width, height: cardHeight)
                let atBottom = CGRect(x: left, y: bounds.maxY - cardHeight, width: width, height: cardHeight)
                func hidden(_ card: CGRect) -> CGFloat {
                    let overlap = card.intersection(target)
                    return overlap.isNull ? 0 : overlap.width * overlap.height
                }
                top = hidden(atTop) < hidden(atBottom) ? atTop.minY : atBottom.minY
            }
        }
        let clampedTop = max(bounds.minY, min(top, bounds.maxY - cardHeight))
        return CGPoint(x: left + width / 2, y: clampedTop + cardHeight / 2)
    }

    private func next(question: String? = nil) {
        Task {
            await model.next()
            if model.progress?.status == .completed { onFinished(question) }
        }
    }
}

#Preview {
    OnboardingOverlay(model: OnboardingModel(), pageModel: PageOnboardingModel(), targets: [:], onFinished: { _ in })
}
