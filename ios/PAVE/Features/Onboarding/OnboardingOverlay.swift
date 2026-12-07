import PAVECore
import SwiftUI

struct OnboardingOverlay: View {
    @Bindable var model: OnboardingModel
    let targets: [String: CGRect]
    var safeInsets = EdgeInsets()
    /// Room kept free on the right for the bar along the side of the closed iPhone Duo (clock, menu and chat buttons).
    var trailingReserve: CGFloat = 0
    /// After the last step: the example question the person chose, or nil for an empty chat.
    var onFinish: (String?) -> Void = { _ in }
    @State private var cardHeight: CGFloat = 280
    @State private var contentHeight: CGFloat = 280

    private var isShowing: Bool { model.isShowing }

    var body: some View {
        GeometryReader { proxy in
            if isShowing {
                let target = visibleTarget(in: proxy.size)
                let bounds = CGRect(
                    x: safeInsets.leading + 16, y: safeInsets.top + 16,
                    width: max(0, proxy.size.width - safeInsets.leading - max(safeInsets.trailing, trailingReserve) - 32),
                    height: max(0, proxy.size.height - safeInsets.top - safeInsets.bottom - 32)
                )
                let cardWidth = width(in: bounds, target: target)
                ZStack(alignment: .topLeading) {
                    spotlight(target)
                        .fill(Color.backdrop, style: FillStyle(eoFill: true))
                        .accessibilityHidden(true)
                    if let target {
                        // A light ring, so the place in the menu stands out on every background.
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(Color.panel, lineWidth: 3)
                            .frame(width: target.width + 12, height: target.height + 12)
                            .position(x: target.midX, y: target.midY)
                            .accessibilityHidden(true)
                    }
                    ScrollView {
                        VStack(spacing: 12) {
                            if let progress = model.progress {
                                OnboardingCard(
                                    step: progress.step,
                                    onPrevious: { Task { await model.previous() } },
                                    onNext: { Task { await model.next() } },
                                    onSkip: { Task { await model.skip() } },
                                    onFinish: { question in
                                        Task {
                                            await model.next()
                                            if model.progress?.status == .completed { onFinish(question) }
                                        }
                                    }
                                )
                            }
                            if model.problem != nil { problemNotice }
                        }
                        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { contentHeight = $0 }
                    }
                    .scrollBounceBehavior(.basedOnSize)
                    .frame(width: cardWidth, height: min(contentHeight, max(0, bounds.height)))
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { cardHeight = $0 }
                    .position(position(in: bounds, target: target, width: cardWidth))
                    // The soft shadow of the web card (shadow-modal).
                    .shadow(color: Color(white: 0.45).opacity(0.25), radius: 2)
                    if let target, side(in: bounds, target: target) == .trailing {
                        // A small arrow from the card to the place in the menu, as on the web.
                        let card = position(in: bounds, target: target, width: cardWidth)
                        let top = card.y - cardHeight / 2
                        OnboardingArrow()
                            .fill(Color.panel)
                            .frame(width: 8, height: 16)
                            .position(x: card.x - cardWidth / 2 - 4, y: min(max(target.midY, top + 24), top + cardHeight - 24))
                            .accessibilityHidden(true)
                    }
                }
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) { Task { await model.skip() } }
            } else if model.problem != nil {
                problemNotice
                    .padding(16)
                    .frame(maxWidth: 440)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            }
        }
        .allowsHitTesting(isShowing || model.problem != nil)
    }

    /// The place in the menu for this step, when it is on screen.
    private func visibleTarget(in size: CGSize) -> CGRect? {
        guard let key = model.target, let frame = targets[key] else { return nil }
        let visible = frame.intersection(CGRect(origin: .zero, size: size))
        return visible.isNull || visible.isEmpty ? nil : visible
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

    private func spotlight(_ target: CGRect?) -> Path {
        Path { path in
            path.addRect(CGRect(x: -10_000, y: -10_000, width: 20_000, height: 20_000))
            if let target {
                path.addRoundedRect(in: target.insetBy(dx: -6, dy: -6), cornerSize: CGSize(width: 14, height: 14))
            }
        }
    }

    private func width(in bounds: CGRect, target: CGRect?) -> CGFloat {
        guard let target else { return min(440, bounds.width) }
        switch side(in: bounds, target: target) {
        case .trailing: return min(440, bounds.maxX - target.maxX - 24)
        case .leading: return min(440, target.minX - bounds.minX - 24)
        case .overOrUnder: return min(440, bounds.width)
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
}

/// Points left, from the card to the place in the menu.
private nonisolated struct OnboardingArrow: Shape {
    func path(in rect: CGRect) -> Path {
        Path { path in
            path.move(to: CGPoint(x: rect.minX, y: rect.midY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
            path.closeSubpath()
        }
    }
}

#Preview {
    OnboardingOverlay(model: OnboardingModel(), targets: [:])
}
