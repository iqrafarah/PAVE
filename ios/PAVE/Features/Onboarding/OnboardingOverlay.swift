import PAVECore
import SwiftUI

struct OnboardingOverlay: View {
    @Bindable var model: OnboardingModel
    let targets: [MainDestination: CGRect]
    let onFinished: (String?) -> Void
    @State private var cardHeight: CGFloat = 340
    @State private var contentHeight: CGFloat = 340

    var body: some View {
        GeometryReader { proxy in
            if model.isShowing {
                let target = model.target.flatMap { targets[$0] }
                let bounds = CGRect(origin: .zero, size: proxy.size).insetBy(dx: 16, dy: 16)
                let cardWidth = width(in: bounds, target: target)
                ZStack(alignment: .topLeading) {
                    spotlight(target)
                        .fill(Color.backdrop, style: FillStyle(eoFill: true))
                        .accessibilityHidden(true)
                    if let target {
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.panel, lineWidth: 3)
                            .frame(width: target.width + 12, height: target.height + 12)
                            .position(x: target.midX, y: target.midY)
                            .shadow(color: .panel.opacity(0.8), radius: 12)
                            .accessibilityHidden(true)
                    }
                    ScrollView {
                        VStack(spacing: 12) {
                            if let progress = model.progress {
                                OnboardingCard(
                                    progress: progress,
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
                    .frame(width: cardWidth, height: min(contentHeight, availableHeight(in: bounds, target: target)))
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { cardHeight = $0 }
                    .position(position(in: bounds, target: target, width: cardWidth))
                    .shadow(color: .panel.opacity(0.5), radius: 32)
                }
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) {
                    Task { await model.skip() }
                }
            } else if model.problem != nil {
                problemNotice
                    .padding(16)
                    .frame(maxWidth: 616)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            }
        }
        .allowsHitTesting(model.isShowing || model.problem != nil)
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
                path.addRoundedRect(in: target.insetBy(dx: -6, dy: -6), cornerSize: CGSize(width: 12, height: 12))
            }
        }
    }

    private func width(in bounds: CGRect, target: CGRect?) -> CGFloat {
        if let target, bounds.maxX - target.maxX - 24 >= 320 {
            return min(616, bounds.maxX - target.maxX - 24)
        }
        return min(616, bounds.width)
    }

    private func position(in bounds: CGRect, target: CGRect?, width: CGFloat) -> CGPoint {
        let isBeside = target.map { bounds.maxX - $0.maxX - 24 >= 320 } ?? false
        let left = isBeside ? target!.maxX + 24 : bounds.midX - width / 2
        let desiredTop = target.map { anchor in
            if isBeside { return anchor.minY - 24 }
            let below = max(0, bounds.maxY - anchor.maxY - 24)
            let above = max(0, anchor.minY - bounds.minY - 24)
            let goesBelow = below >= cardHeight || (above < cardHeight && below >= above)
            return goesBelow ? anchor.maxY + 24 : anchor.minY - 24 - cardHeight
        } ?? (bounds.midY - cardHeight / 2)
        let top = max(bounds.minY, min(desiredTop, bounds.maxY - cardHeight))
        return CGPoint(x: left + width / 2, y: top + cardHeight / 2)
    }

    private func availableHeight(in bounds: CGRect, target: CGRect?) -> CGFloat {
        guard let target, bounds.maxX - target.maxX - 24 < 320 else { return max(0, bounds.height) }
        let below = max(0, bounds.maxY - target.maxY - 24)
        let above = max(0, target.minY - bounds.minY - 24)
        return max(above, below)
    }

    private func next(question: String? = nil) {
        Task {
            await model.next()
            if model.progress?.status == .completed { onFinished(question) }
        }
    }
}

#Preview {
    OnboardingOverlay(model: OnboardingModel(), targets: [:], onFinished: { _ in })
}
