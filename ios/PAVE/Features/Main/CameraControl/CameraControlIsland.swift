import SwiftUI
import UIKit

/// A window of its own above PAVE, for the hint of the Camera Control button: it shows over sheets too, and never takes a
/// touch, so everything under it works as before.
@MainActor
enum CameraControlIslandWindow {
    private static var window: UIWindow?

    static func show(_ control: PaveCameraControl) {
        guard window == nil else { return }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        guard let scene = scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first else { return }
        let window = UIWindow(windowScene: scene)
        window.windowLevel = .statusBar
        window.isUserInteractionEnabled = false
        window.overrideUserInterfaceStyle = scene.keyWindow?.overrideUserInterfaceStyle ?? .unspecified
        let host = CameraControlIslandHost(rootView: CameraControlIslandLayer(control: control))
        host.view.backgroundColor = .clear
        window.rootViewController = host
        window.isHidden = false
        self.window = window
    }

    static func hide() {
        window?.isHidden = true
        window = nil
    }
}

/// Leaves the status bar as PAVE has it.
private final class CameraControlIslandHost: UIHostingController<CameraControlIslandLayer> {
    override var prefersStatusBarHidden: Bool { false }
    override var preferredStatusBarStyle: UIStatusBarStyle { .default }
}

/// Where the hint grows from: out of the Dynamic Island on an iPhone that has one, out of the camera column on the closed
/// iPhone Duo, and on the iPad, the open Duo or sideways a small island that drops in at the top.
struct CameraControlIslandLayer: View {
    let control: PaveCameraControl
    @State private var width: CGFloat = 0
    @State private var topInset: CGFloat = 0
    @State private var trailingInset: CGFloat = 0

    private var isWide: Bool { width >= 700 }

    var body: some View {
        Color.clear
            .onGeometryChange(for: [CGFloat].self) { [$0.size.width, $0.safeAreaInsets.top, $0.safeAreaInsets.trailing] } action: { values in
                width = values[0]
                topInset = values[1]
                trailingInset = values[2]
            }
            .overlay(alignment: .top) {
                Group {
                    if let hint = control.hint {
                        if !isWide, let island = DynamicIslandFrame.frame(topInset: topInset, width: width) {
                            CameraControlIslandHint(hint: hint, shape: .island(island), screenWidth: width)
                        } else if !isWide, let island = DynamicIslandFrame.sideFrame(topInset: topInset, trailingInset: trailingInset, width: width) {
                            CameraControlIslandHint(hint: hint, shape: .side(island), screenWidth: width + trailingInset)
                        } else {
                            CameraControlIslandHint(hint: hint, shape: .floating(top: max(topInset, 10) + 6), screenWidth: width)
                        }
                    }
                }
                .ignoresSafeArea()
                .animation(.spring(duration: 0.45, bounce: 0.25), value: control.hint == nil)
            }
            .environment(\.locale, PaveLanguageStore.shared.language.locale)
            .environment(\.colorScheme, .dark)
            .accessibilityHidden(true)
    }
}

/// The hint, black as the camera: the menu and the item the swipe rests on, and what a full press does.
struct CameraControlIslandHint: View {
    enum Shape {
        /// Grows down out of the Dynamic Island; the text sits under the camera.
        case island(CGRect)
        /// Grows left out of the camera in the column on the right of the closed iPhone Duo.
        case side(CGRect)
        /// Drops in at the top, where there is no island.
        case floating(top: CGFloat)
    }

    let hint: PaveCameraControl.Hint
    let shape: Shape
    let screenWidth: CGFloat
    @Environment(\.paveReduceMotion) private var reduceMotion

    var body: some View {
        content
            .transition(reduceMotion ? .opacity : .scale(scale: scaleFrom, anchor: anchor).combined(with: .opacity))
            .animation(reduceMotion ? .easeInOut(duration: 0.15) : .spring(duration: 0.35, bounce: 0.2), value: hint)
    }

    @ViewBuilder
    private var content: some View {
        switch shape {
        case .island(let island):
            VStack(spacing: 0) {
                Color.clear.frame(height: island.height)
                line
                    .frame(height: 30)
                    .padding(.bottom, 4)
            }
            .padding(.horizontal, 18)
            .frame(minWidth: island.width + 48)
            .frame(maxWidth: screenWidth - 24)
            .fixedSize(horizontal: true, vertical: false)
            .background(Color.black, in: .rect(cornerRadius: 26, style: .continuous))
            .padding(.top, island.minY)
            .frame(maxWidth: .infinity, alignment: .top)
        case .side(let island):
            line
                .padding(.leading, 16)
                .padding(.trailing, island.width / 2 + 12)
                .frame(height: island.width)
                .frame(maxWidth: min(island.midX - 12, 380), alignment: .leading)
                .fixedSize(horizontal: true, vertical: false)
                .background(Color.black, in: .capsule)
                .padding(.top, island.midY - island.width / 2)
                .padding(.trailing, screenWidth - island.midX)
                .frame(maxWidth: .infinity, alignment: .topTrailing)
        case .floating(let top):
            line
                .padding(.horizontal, 16)
                .frame(height: 36)
                .frame(maxWidth: min(screenWidth - 32, 460))
                .fixedSize(horizontal: true, vertical: false)
                .background(Color.black, in: .capsule)
                .shadow(color: .black.opacity(0.2), radius: 12, y: 4)
                .padding(.top, top)
                .frame(maxWidth: .infinity, alignment: .top)
        }
    }

    /// A small dial, the item the swipe rests on, and what a full press does.
    private var line: some View {
        HStack(spacing: 8) {
            CameraControlDialMark(turn: hint.item ?? "")
            if let item = hint.item {
                HStack(spacing: 4) {
                    if let menu = hint.menu {
                        Text(menu)
                            .foregroundStyle(.white.opacity(0.55))
                        Text(verbatim: "›")
                            .foregroundStyle(.white.opacity(0.35))
                    }
                    Text(item)
                        .fontWeight(.semibold)
                        .foregroundStyle(.white)
                        .contentTransition(.opacity)
                }
                .layoutPriority(1)
            }
            if let press = hint.press {
                Spacer(minLength: hint.item == nil ? 0 : 10)
                Text(press)
                    .foregroundStyle(Color.paveAccent.mix(with: .white, by: 0.55))
                    .contentTransition(.opacity)
            }
        }
        .textStyle(.meta)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }

    private var anchor: UnitPoint {
        switch shape {
        case .island, .floating: .top
        case .side: .trailing
        }
    }

    private var scaleFrom: CGFloat {
        switch shape {
        case .island: 0.4
        case .side: 0.3
        case .floating: 0.6
        }
    }
}

/// Three ticks of the dial beside the button, turning a step each time the swipe moves on.
private struct CameraControlDialMark: View {
    let turn: String
    @Environment(\.paveReduceMotion) private var reduceMotion

    var body: some View {
        Canvas { canvas, size in
            for index in 0..<3 {
                let y = size.height / 2 + CGFloat(index - 1) * 4.5
                var path = Path()
                let length: CGFloat = index == 1 ? 8 : 5
                path.move(to: CGPoint(x: size.width - length, y: y))
                path.addLine(to: CGPoint(x: size.width, y: y))
                canvas.stroke(path, with: .color(index == 1 ? Color.paveAccent.mix(with: .white, by: 0.3) : .white.opacity(0.45)), style: StrokeStyle(lineWidth: index == 1 ? 2 : 1.3, lineCap: .round))
            }
        }
        .frame(width: 9, height: 14)
        .keyframeAnimator(initialValue: 0.0, trigger: turn) { mark, offset in
            mark.offset(y: offset)
        } keyframes: { _ in
            SpringKeyframe(reduceMotion ? 0 : -3, duration: 0.08)
            SpringKeyframe(0, duration: 0.3, spring: .bouncy)
        }
    }
}
