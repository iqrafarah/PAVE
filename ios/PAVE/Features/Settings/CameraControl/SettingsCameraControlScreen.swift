import SwiftUI

/// Instellingen › Cameraknop: what the Camera Control button does in PAVE, shown on a drawing of the button, and what you
/// choose for it. Try it right here: the line under the drawing shows what the button just did.
struct SettingsCameraControlScreen: View {
    @Environment(PaveCameraControl.self) private var cameraControl
    @State private var settings = CameraControlSettings.shared
    @State private var shown = CameraGesture.light
    @State private var shownSince = Date.now
    @Namespace private var choice
    @Environment(\.paveReduceMotion) private var reduceMotion

    private static let gestureTime = 4.8

    var body: some View {
        SettingsPage(title: "Cameraknop") {
            hero
            switchRow
            if isOn {
                SettingsSectionTitle(title: "Gebaren")
                gestures
                SettingsSectionTitle(title: "Ga naar")
                goToSection
                SettingsSectionTitle(title: "Indrukken zonder keuze")
                pressSection
                SettingsSectionTitle(title: "Extra")
                extrasSection
                resetButton
            }
        }
        .animation(reduceMotion ? .easeInOut(duration: 0.2) : .spring(duration: 0.4, bounce: 0.15), value: isOn)
        // The drawing plays the gestures one after the other; tapping one starts its turn again.
        .task(id: shown) {
            shownSince = .now
            guard !reduceMotion else { return }
            try? await Task.sleep(for: .seconds(Self.gestureTime))
            guard !Task.isCancelled else { return }
            show(CameraGesture(rawValue: (shown.rawValue + 1) % CameraGesture.allCases.count) ?? .light)
        }
    }

    private func show(_ gesture: CameraGesture) {
        withAnimation(reduceMotion ? .easeInOut(duration: 0.2) : .snappy(duration: 0.3)) { shown = gesture }
    }

    /// The first pages of "Ga naar", as you set them.
    private var illustrationPages: [MainDestination] {
        let pages = Array((settings.goToPages.isEmpty ? CameraControlSettings.allPages : settings.goToPages).prefix(3))
        return pages.count >= 2 ? pages : pages + [pages.first == .plan ? .vault : .plan]
    }

    private var isOn: Bool {
        _ = cameraControl.enabledChanged
        return cameraControl.isEnabled
    }

    // MARK: The drawing

    private var hero: some View {
        VStack(spacing: 12) {
            CameraControlIllustration(shown: shown, pages: illustrationPages, showsHint: settings.showsHints, opensWhileSwiping: settings.swipeOpensAtOnce)
            progress
            VStack(spacing: 4) {
                Text(shown.title)
                    .textStyle(.listTitle)
                    .foregroundStyle(Color.ink)
                Text(effect(of: shown))
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .id(shown)
            .transition(reduceMotion ? AnyTransition.opacity : .opacity.combined(with: .scale(scale: 0.96)).combined(with: .offset(y: 6)))
            .frame(maxWidth: 300)
            if isOn, cameraControl.isOn {
                CameraControlEventPill(event: cameraControl.lastEvent)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 10)
        .padding(.bottom, 18)
        .padding(.horizontal, 12)
        .background {
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .fill(Color.panel)
                .overlay(alignment: .top) {
                    LinearGradient(colors: [Color.paveAccent.opacity(0.1), .clear], startPoint: .top, endPoint: .center)
                        .clipShape(.rect(cornerRadius: 22, style: .continuous))
                }
        }
    }

    /// Four short bars, one per gesture, as in a story: the one shown fills until the next one starts. Tap one to see it.
    private var progress: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion)) { context in
            let filled = reduceMotion ? 1 : min(1, context.date.timeIntervalSince(shownSince) / Self.gestureTime)
            HStack(spacing: 5) {
                ForEach(CameraGesture.allCases) { gesture in
                    Button {
                        PaveHaptics.selection()
                        show(gesture)
                    } label: {
                        Capsule()
                            .fill(Color.inkMuted.opacity(0.18))
                            .overlay(alignment: .leading) {
                                GeometryReader { proxy in
                                    let amount = gesture.rawValue < shown.rawValue ? 1 : gesture == shown ? filled : 0
                                    Capsule()
                                        .fill(Color.paveAccent)
                                        .frame(width: proxy.size.width * amount)
                                }
                            }
                            .frame(height: 4)
                            .padding(.vertical, 10)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(gesture.title)
                    .accessibilityAddTraits(gesture == shown ? .isSelected : [])
                }
            }
            .frame(maxWidth: 180)
        }
    }

    /// What a gesture does with the choices made here.
    private func effect(of gesture: CameraGesture) -> String {
        switch gesture {
        case .light:
            switch (settings.showsGoTo, settings.showsAyla) {
            case (true, true): "Opent de menu's naast de knop: eerst die van het scherm waar je bent, dan Ga naar en Ayla."
            case (true, false): "Opent de menu's naast de knop: eerst die van het scherm waar je bent, dan Ga naar."
            case (false, true): "Opent de menu's naast de knop: eerst die van het scherm waar je bent, dan Ayla."
            case (false, false): "Opent de menu's naast de knop van het scherm waar je bent."
            }
        case .double:
            "Wisselt naar het volgende menu."
        case .swipe:
            settings.swipeOpensAtOnce ? "Kiest in het menu. In Ga naar opent de pagina meteen." : "Kiest in het menu. Bovenin zie je waar je staat en wat indrukken doet."
        case .full:
            PaveTranslator.format("Doet wat je koos. Koos je niets, dan doet het scherm zijn eigen ding, of: %@.", PaveTranslator.translate(settings.fullPress.title))
        }
    }

    // MARK: Choices

    private var switchRow: some View {
        card {
            Toggle(isOn: Binding(get: { isOn }, set: { cameraControl.isEnabled = $0 })) {
                HStack(spacing: 12) {
                    CameraControlIconTile(icon: .iconDevicePhoneSolid, isOn: isOn)
                    Text("Knopmodus")
                        .textStyle(.listTitle)
                        .foregroundStyle(Color.ink)
                }
            }
            .tint(.paveAccent)
            Text("Bedien PAVE met de cameraknop. De camera staat daarvoor aan zolang PAVE open is (het groene bolletje van iOS), maar neemt niets op en bewaart niets.")
                .textStyle(.caption)
                .foregroundStyle(Color.inkMuted)
                .fixedSize(horizontal: false, vertical: true)
            if let problem = cameraControl.problem {
                Text(SettingsAylaScreen.message(for: problem))
                    .textStyle(.caption)
                    .foregroundStyle(Color.criticalInk)
            }
        }
    }

    private var gestures: some View {
        card(spacing: 4) {
            ForEach(CameraGesture.allCases) { gesture in
                Button {
                    PaveHaptics.selection()
                    show(gesture)
                } label: {
                    HStack(alignment: .center, spacing: 12) {
                        CameraGestureMark(gesture: gesture, isPlaying: shown == gesture)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(gesture.title)
                                .textStyle(.listTitle)
                                .foregroundStyle(shown == gesture ? Color.paveAccent : .ink)
                            Text(effect(of: gesture))
                                .textStyle(.caption)
                                .foregroundStyle(Color.inkMuted)
                                .multilineTextAlignment(.leading)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(8)
                    .background {
                        if shown == gesture {
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .fill(Color.paveSurfaceTint)
                                .matchedGeometryEffect(id: "gesture", in: choice)
                        }
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.pave)
                .accessibilityAddTraits(shown == gesture ? .isSelected : [])
            }
        }
    }

    private var goToSection: some View {
        card {
            Toggle(isOn: setting(\.showsGoTo)) {
                HStack(spacing: 12) {
                    CameraControlIconTile(icon: .iconSquares2X2Solid, isOn: settings.showsGoTo)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Ga naar")
                            .textStyle(.listTitle)
                            .foregroundStyle(Color.ink)
                        Text("De pagina's die je met de knop opent.")
                            .textStyle(.caption)
                            .foregroundStyle(Color.inkMuted)
                    }
                }
            }
            .tint(.paveAccent)
            if settings.showsGoTo {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 92), spacing: 8)], spacing: 8) {
                    ForEach(CameraControlSettings.allPages) { page in
                        CameraControlPageTile(page: page, isOn: settings.goToPages.contains(page)) {
                            togglePage(page)
                        }
                    }
                }
                .transition(.opacity.combined(with: .scale(scale: 0.97, anchor: .top)))
                Divider().overlay(Color.cardBorder)
                toggle("Openen tijdens het vegen", detail: "Uit: je veegt naar een pagina en drukt in om te openen. Aan: elke pagina opent al terwijl je veegt.", icon: .iconArrowRightSolid, \.swipeOpensAtOnce)
            }
        }
    }

    private func togglePage(_ page: MainDestination) {
        PaveHaptics.selection()
        var pages = settings.goToPages
        if pages.contains(page) { pages.removeAll { $0 == page } } else { pages = CameraControlSettings.allPages.filter { pages.contains($0) || $0 == page } }
        withAnimation(reduceMotion ? .easeInOut(duration: 0.15) : .spring(duration: 0.35, bounce: 0.3)) { settings.goToPages = pages }
        cameraControl.settingsChanged()
    }

    private var pressSection: some View {
        card {
            Text("Op een scherm zonder eigen actie, als je niets koos in een menu.")
                .textStyle(.caption)
                .foregroundStyle(Color.inkMuted)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 8) {
                ForEach(PaveCameraControl.AylaAction.allCases, id: \.self) { action in
                    let isChosen = settings.fullPress == action
                    Button {
                        PaveHaptics.selection()
                        withAnimation(reduceMotion ? .easeInOut(duration: 0.15) : .spring(duration: 0.35, bounce: 0.2)) { settings.fullPress = action }
                        cameraControl.settingsChanged()
                    } label: {
                        VStack(spacing: 8) {
                            CameraControlIconTile(icon: action.icon, isOn: isChosen)
                            Text(action.title)
                                .textStyle(.caption)
                                .foregroundStyle(isChosen ? Color.ink : .inkMuted)
                                .multilineTextAlignment(.center)
                                .lineLimit(2)
                                .minimumScaleFactor(0.85)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .frame(maxWidth: .infinity, minHeight: 84)
                        .padding(.horizontal, 4)
                        .background {
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .strokeBorder(Color.cardBorder, lineWidth: 1)
                            if isChosen {
                                RoundedRectangle(cornerRadius: 14, style: .continuous)
                                    .fill(Color.paveSurfaceTint)
                                    .overlay {
                                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                                            .strokeBorder(Color.paveAccent, lineWidth: 1.5)
                                    }
                                    .matchedGeometryEffect(id: "fullPress", in: choice)
                            }
                        }
                        .contentShape(.rect)
                    }
                    .buttonStyle(.pave)
                    .accessibilityAddTraits(isChosen ? .isSelected : [])
                }
            }
        }
    }

    private var extrasSection: some View {
        card(spacing: 14) {
            toggle("Ayla-menu", detail: "Praten, een nieuw gesprek of je chats, vanaf elk scherm.", icon: .iconAyla, \.showsAyla)
            toggle("Hint bovenin", detail: "Waar je staat en wat indrukken nu doet.", icon: .iconLightBulbSolid, \.showsHints)
            toggle("Schuifregelaars", detail: "Schuif met de knop, zoals door je gesprek met Ayla.", icon: .iconArrowsRightLeftSolid, \.usesSliders)
        }
    }

    private var resetButton: some View {
        Button {
            PaveHaptics.selection()
            withAnimation(reduceMotion ? .easeInOut(duration: 0.2) : .spring(duration: 0.4, bounce: 0.2)) { settings.resetToDefaults() }
            cameraControl.settingsChanged()
        } label: {
            HStack(spacing: 6) {
                Image(.iconArrowPathSolid)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .paveIconFrame(15)
                    .accessibilityHidden(true)
                Text("Standaard herstellen")
                    .textStyle(.link)
            }
            .foregroundStyle(Color.paveAccent)
            .frame(maxWidth: .infinity, minHeight: 44)
            .contentShape(.rect)
        }
        .buttonStyle(.pave)
        .padding(.top, 4)
    }

    // MARK: Parts

    private func toggle(_ title: String, detail: String, icon: ImageResource, _ keyPath: ReferenceWritableKeyPath<CameraControlSettings, Bool>) -> some View {
        Toggle(isOn: setting(keyPath)) {
            HStack(spacing: 12) {
                CameraControlIconTile(icon: icon, isOn: settings[keyPath: keyPath])
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .textStyle(.bodyMedium)
                        .foregroundStyle(Color.ink)
                    Text(detail)
                        .textStyle(.caption)
                        .foregroundStyle(Color.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .tint(.paveAccent)
    }

    /// A choice that the menus next to the button follow at once.
    private func setting<Value>(_ keyPath: ReferenceWritableKeyPath<CameraControlSettings, Value>) -> Binding<Value> {
        Binding(get: { settings[keyPath: keyPath] }, set: { value in
            withAnimation(reduceMotion ? .easeInOut(duration: 0.2) : .spring(duration: 0.35, bounce: 0.15)) { settings[keyPath: keyPath] = value }
            cameraControl.settingsChanged()
        })
    }

    private func card<Content: View>(spacing: CGFloat = 12, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: spacing) {
            content()
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.panel, in: .rect(cornerRadius: 18, style: .continuous))
    }
}

private extension PaveCameraControl.AylaAction {
    var icon: ImageResource {
        switch self {
        case .talk: .iconAyla
        case .newConversation: .iconPencilSquareSolid
        case .chats: .iconChatBubbleLeftEllipsisSolid
        }
    }
}

/// The square with a white icon that settings rows carry; grey while the choice is off.
struct CameraControlIconTile: View {
    let icon: ImageResource
    var isOn = true

    var body: some View {
        Image(icon)
            .renderingMode(.template)
            .resizable()
            .scaledToFit()
            .paveIconFrame(17)
            .foregroundStyle(Color.white)
            .paveIconFrame(32)
            .background(isOn ? Color.paveAccentFill : Color.inkMuted.opacity(0.45), in: .rect(cornerRadius: 8, style: .continuous))
            .animation(.easeInOut(duration: 0.2), value: isOn)
            .accessibilityHidden(true)
    }
}

/// A page you can put in "Ga naar": its icon and name, lit and ticked when it is in.
struct CameraControlPageTile: View {
    let page: MainDestination
    let isOn: Bool
    let action: () -> Void
    @Environment(\.paveReduceMotion) private var reduceMotion

    var body: some View {
        Button(action: action) {
            VStack(spacing: 7) {
                Image(page.cameraIcon)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .paveIconFrame(17)
                    .foregroundStyle(isOn ? Color.white : .inkMuted)
                    .paveIconFrame(36)
                    .background(isOn ? Color.paveAccentFill : Color.inkMuted.opacity(0.12), in: .circle)
                    .scaleEffect(isOn || reduceMotion ? 1 : 0.88)
                Text(page.title)
                    .textStyle(.caption)
                    .foregroundStyle(isOn ? Color.ink : .inkMuted)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
            }
            .padding(.horizontal, 6)
            .frame(maxWidth: .infinity, minHeight: 82)
            .background {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(isOn ? Color.paveSurfaceTint : Color.canvas)
                    .overlay {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .strokeBorder(isOn ? Color.paveAccent.opacity(0.6) : Color.cardBorder, lineWidth: 1)
                    }
            }
            .overlay(alignment: .topTrailing) {
                Image(.iconCheckCircleSolid)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .paveIconFrame(16)
                    .foregroundStyle(Color.paveAccent)
                    .scaleEffect(isOn ? 1 : 0.3)
                    .opacity(isOn ? 1 : 0)
                    .padding(6)
            }
            .contentShape(.rect)
        }
        .buttonStyle(.pave)
        .accessibilityLabel(page.title)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

/// What the button just did, with a pulse each time something new happens.
struct CameraControlEventPill: View {
    let event: String?
    @Environment(\.paveReduceMotion) private var reduceMotion

    var body: some View {
        HStack(spacing: 8) {
            ZStack {
                Circle()
                    .fill(Color.paveAccent.opacity(0.3))
                    .frame(width: 8, height: 8)
                    .keyframeAnimator(initialValue: 0.0, trigger: event) { ring, value in
                        ring.scaleEffect(1 + value * 1.8).opacity(1 - value)
                    } keyframes: { _ in
                        LinearKeyframe(0, duration: 0)
                        LinearKeyframe(reduceMotion ? 0 : 1, duration: 0.6)
                    }
                Circle()
                    .fill(Color.paveAccent)
                    .frame(width: 8, height: 8)
            }
            Text(event ?? "Probeer het nu: druk licht op de knop.")
                .textStyle(.caption)
                .foregroundStyle(Color.ink)
                .contentTransition(.opacity)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(Color.paveSurfaceTint, in: .capsule)
        .keyframeAnimator(initialValue: 1.0, trigger: event) { pill, scale in
            pill.scaleEffect(scale)
        } keyframes: { _ in
            SpringKeyframe(reduceMotion ? 1 : 1.06, duration: 0.12)
            SpringKeyframe(1, duration: 0.35, spring: .bouncy)
        }
        .animation(.snappy(duration: 0.2), value: event)
        .accessibilityElement(children: .combine)
    }
}
