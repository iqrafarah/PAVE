import PAVECore
import SwiftUI

struct OnboardingOverlay: View {
    @Bindable var model: OnboardingModel
    @Bindable var pageModel: PageOnboardingModel
    let targets: [String: CGRect]
    let onFinished: (String?) -> Void
    @State private var cardHeight: CGFloat = 340
    @State private var contentHeight: CGFloat = 340

    private var isShowing: Bool { model.isShowing || pageModel.isShowing }

    var body: some View {
        GeometryReader { proxy in
            if isShowing {
                let target = visibleTarget(in: proxy.size)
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
                    .position(position(in: bounds, target: target, width: cardWidth))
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
        guard let frame = key.flatMap({ targets[$0] }) else { return nil }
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
            if below >= cardHeight { return anchor.maxY + 24 }
            if above >= cardHeight { return anchor.minY - 24 - cardHeight }
            return bounds.midY - cardHeight / 2
        } ?? (bounds.midY - cardHeight / 2)
        let top = max(bounds.minY, min(desiredTop, bounds.maxY - cardHeight))
        return CGPoint(x: left + width / 2, y: top + cardHeight / 2)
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
