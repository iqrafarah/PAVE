import SwiftUI

/// The four ways to use the Camera Control button.
enum CameraGesture: Int, CaseIterable, Identifiable {
    case light, double, swipe, full

    var id: Self { self }

    var title: String {
        switch self {
        case .light: "Licht drukken"
        case .double: "Twee keer licht drukken"
        case .swipe: "Vegen over de knop"
        case .full: "Helemaal indrukken"
        }
    }
}

extension MainDestination {
    /// The filled icon of a page, for the drawing and the choices of the Camera Control button.
    var cameraIcon: ImageResource {
        switch self {
        case .ayla: .iconAyla
        case .vault: .iconFolderSolid
        case .vacancies: .iconBriefcaseSolid
        case .plan: .iconMapSolid
        case .profile: .iconUserSolid
        case .messages: .iconEnvelopeSolid
        case .notifications: .iconBellSolid
        case .settings: .iconSettings
        }
    }
}

/// An iPhone with its Camera Control button, acting out one gesture in a loop. A finger comes to the button and:
/// - light press: the menu iOS shows beside the button grows out of it, with its dial;
/// - double press: the list of menus opens and moves on to the next one;
/// - swipe: the dial turns from page to page, with a tick at each one;
/// - full press: the button goes in, the phone buzzes and the chosen page slides in.
/// With Reduce Motion it stands still on the moment that tells most.
struct CameraControlIllustration: View {
    let shown: CameraGesture
    /// The pages "Ga naar" turns through.
    var pages: [MainDestination] = [.vault, .plan, .profile]
    /// Whether the line at the top says what a full press does.
    var showsHint = true
    /// Whether "Ga naar" opens a page while swiping, so there is nothing to press for.
    var opensWhileSwiping = false
    @Environment(\.paveReduceMotion) private var reduceMotion

    static let size = CGSize(width: 290, height: 284)
    private static let loop = 2.8

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: reduceMotion)) { context in
            let phase = reduceMotion ? stillPhase : context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: Self.loop) / Self.loop
            Canvas { canvas, _ in
                CameraControlDrawing(shown: shown, pages: pages.isEmpty ? [.ayla, .vault] : pages, showsHint: showsHint && !opensWhileSwiping, t: phase).draw(in: &canvas)
            }
        }
        .frame(width: Self.size.width, height: Self.size.height)
        .accessibilityHidden(true)
    }

    private var stillPhase: Double {
        switch shown {
        case .light: 0.6
        case .double: 0.66
        case .swipe: 0.5
        case .full: 0.6
        }
    }
}

/// One frame of the drawing, at `t` (0 to 1) of the loop.
private struct CameraControlDrawing {
    let shown: CameraGesture
    let pages: [MainDestination]
    let showsHint: Bool
    let t: Double

    private let phone = CGRect(x: 64, y: 9, width: 136, height: 266)
    private var button: CGRect {
        let depth = CGFloat(press) * 1.6
        return CGRect(x: phone.maxX - 1.5 - depth, y: phone.minY + phone.height * 0.58, width: 5, height: 40)
    }

    // MARK: Timeline

    private var press: Double {
        switch shown {
        case .light: bump(0.27, 0.35)
        case .double: max(bump(0.27, 0.33), bump(0.39, 0.45))
        case .full: ease(0.3, 0.38) - ease(0.56, 0.66)
        case .swipe: 0
        }
    }

    /// How much the phone buzzes: a firm click on a full press, a light tick at each page while swiping.
    private var haptic: Double {
        switch shown {
        case .full: bump(0.36, 0.5)
        case .light: bump(0.28, 0.36) * 0.45
        case .double: max(bump(0.28, 0.34), bump(0.4, 0.46)) * 0.45
        case .swipe: swipeTick * 0.5
        }
    }

    /// Where the dial rests: 0 is the first page. Swiping lingers on each page and moves quickly between them.
    private var dialIndex: Double {
        switch shown {
        case .swipe:
            let steps = Double(pages.count - 1)
            let p = min(max((t - 0.22) / 0.56, 0), 1) * steps
            let whole = floor(p), part = p - whole
            return min(steps, whole + smooth((part - 0.2) / 0.55))
        case .full: return min(1, Double(pages.count - 1))
        default: return 0
        }
    }

    /// 1 just as the dial lands on a page.
    private var swipeTick: Double {
        guard shown == .swipe else { return 0 }
        let steps = Double(pages.count - 1)
        let p = min(max((t - 0.22) / 0.56, 0), 1) * steps
        guard p > 0, p < steps else { return 0 }
        let part = p - floor(p)
        return part > 0.72 && part < 0.95 ? sin((part - 0.72) / 0.23 * .pi) : 0
    }

    /// How far the menu beside the button is out: 0 hidden, 1 out (with a small overshoot on the way).
    private var overlay: Double {
        switch shown {
        case .light: spring(0.31, 0.47) - ease(0.86, 0.96)
        case .double: spring(0.04, 0.18) - ease(0.88, 0.97)
        case .swipe: spring(0.04, 0.18) - ease(0.88, 0.97)
        case .full: spring(0.04, 0.18) - ease(0.38, 0.46)
        }
    }

    /// The list of menus a double press opens: 0 closed, 1 open.
    private var menuList: Double {
        shown == .double ? ease(0.46, 0.52) - ease(0.7, 0.75) : 0
    }

    /// The item the menu rests on, which gives way to the list while it is open.
    private var menuValue: Double {
        shown == .double ? 1 - ease(0.42, 0.46) + ease(0.74, 0.79) : 1
    }

    private var showsAylaMenu: Bool { shown == .double && t > 0.62 }

    /// How far the next page has slid in after a full press.
    private var slide: Double { shown == .full ? ease(0.42, 0.68) : 0 }

    // MARK: Drawing

    func draw(in canvas: inout GraphicsContext) {
        glow(&canvas)
        body(&canvas)
        buzz(&canvas)
        finger(&canvas)
    }

    /// A soft light behind the button that brightens while it is used.
    private func glow(_ canvas: inout GraphicsContext) {
        let center = CGPoint(x: button.maxX, y: button.midY)
        let strength = 0.1 + 0.16 * max(press, overlay * 0.5)
        canvas.fill(Path(ellipseIn: CGRect(x: center.x - 130, y: center.y - 130, width: 260, height: 260)), with: .radialGradient(
            Gradient(colors: [Color.paveAccent.opacity(strength), Color.paveAccent.opacity(0)]),
            center: center, startRadius: 0, endRadius: 130
        ))
    }

    private func body(_ canvas: inout GraphicsContext) {
        var phoneLayer = canvas
        // A buzz shakes the phone a hair.
        phoneLayer.translateBy(x: CGFloat(sin(t * 900) * 0.9 * haptic), y: 0)
        let outer = Path(roundedRect: phone, cornerRadius: 33, style: .continuous)

        var shadow = phoneLayer
        shadow.addFilter(.shadow(color: .black.opacity(0.28), radius: 18, x: 0, y: 10))
        shadow.fill(outer, with: .color(Color(white: 0.2)))

        // Titanium frame, light catching its edge.
        phoneLayer.fill(outer, with: .linearGradient(
            Gradient(colors: [Color(white: 0.78), Color(white: 0.42), Color(white: 0.66), Color(white: 0.36)]),
            startPoint: CGPoint(x: phone.minX, y: phone.minY), endPoint: CGPoint(x: phone.maxX, y: phone.maxY)
        ))
        phoneLayer.stroke(Path(roundedRect: phone.insetBy(dx: 0.6, dy: 0.6), cornerRadius: 32.4, style: .continuous), with: .color(.white.opacity(0.4)), lineWidth: 0.8)

        sideButtons(&phoneLayer)

        let bezel = phone.insetBy(dx: 3, dy: 3)
        phoneLayer.fill(Path(roundedRect: bezel, cornerRadius: 30, style: .continuous), with: .color(Color(white: 0.04)))
        let screen = bezel.insetBy(dx: 3.5, dy: 3.5)

        phoneLayer.drawLayer { layer in
            layer.clip(to: Path(roundedRect: screen, cornerRadius: 26.5, style: .continuous))
            layer.fill(Path(screen), with: .color(.canvas))

            // The page you are on, and on a full press the next one sliding over it.
            var current = layer
            current.translateBy(x: -screen.width * 0.28 * slide, y: 0)
            page(&current, pages[0], in: screen)
            if slide > 0 {
                layer.fill(Path(screen), with: .color(.black.opacity(0.12 * slide)))
                var next = layer
                next.translateBy(x: screen.width * (1 - slide), y: 0)
                var shade = next
                shade.addFilter(.shadow(color: .black.opacity(0.18), radius: 8, x: -2, y: 0))
                shade.fill(Path(screen), with: .color(.canvas))
                page(&next, pages[min(1, pages.count - 1)], in: screen)
            }
            statusBar(&layer, screen: screen)
            hint(&layer, screen: screen)
            menu(&layer, screen: screen)

            // Glass: a faint sheen across the top of the screen.
            layer.fill(Path(screen), with: .linearGradient(
                Gradient(colors: [.white.opacity(0.1), .white.opacity(0)]),
                startPoint: CGPoint(x: screen.minX, y: screen.minY), endPoint: CGPoint(x: screen.midX, y: screen.midY)
            ))
        }
        // Dynamic Island.
        phoneLayer.fill(Path(roundedRect: CGRect(x: screen.midX - 19, y: screen.minY + 8, width: 38, height: 11), cornerRadius: 5.5), with: .color(.black))

        cameraButton(&phoneLayer)
    }

    private func sideButtons(_ canvas: inout GraphicsContext) {
        let metal = GraphicsContext.Shading.linearGradient(
            Gradient(colors: [Color(white: 0.7), Color(white: 0.4)]),
            startPoint: CGPoint(x: 0, y: phone.minY), endPoint: CGPoint(x: 0, y: phone.maxY)
        )
        for (y, height) in [(0.17, 14.0), (0.26, 26.0), (0.37, 26.0)] {
            canvas.fill(Path(roundedRect: CGRect(x: phone.minX - 2.5, y: phone.minY + phone.height * y, width: 3.5, height: height), cornerRadius: 1.5), with: metal)
        }
        canvas.fill(Path(roundedRect: CGRect(x: phone.maxX - 1, y: phone.minY + phone.height * 0.27, width: 3.5, height: 40), cornerRadius: 1.5), with: metal)
    }

    /// The Camera Control button: sapphire, lit from inside while it is pressed.
    private func cameraButton(_ canvas: inout GraphicsContext) {
        let rect = button
        var lit = canvas
        if press > 0.01 { lit.addFilter(.shadow(color: Color.paveAccent.opacity(0.9 * press), radius: 7 * press)) }
        lit.fill(Path(roundedRect: rect, cornerRadius: 2.5), with: .linearGradient(
            Gradient(colors: [Color.paveAccent, Color.paveAccent.opacity(0.55), Color.paveAccent.opacity(0.9)]),
            startPoint: CGPoint(x: rect.midX, y: rect.minY), endPoint: CGPoint(x: rect.midX, y: rect.maxY)
        ))
        canvas.fill(Path(roundedRect: CGRect(x: rect.maxX - 1.6, y: rect.minY + 3, width: 1, height: rect.height - 6), cornerRadius: 0.5), with: .color(.white.opacity(0.55)))

        // Rings where the finger presses.
        let center = CGPoint(x: rect.maxX + 2, y: rect.midY)
        switch shown {
        case .light: ring(&canvas, center, ease(0.29, 0.62))
        case .double:
            ring(&canvas, center, ease(0.28, 0.52))
            ring(&canvas, center, ease(0.4, 0.64))
        case .full:
            ring(&canvas, center, ease(0.34, 0.62), width: 3.5)
            ring(&canvas, center, ease(0.42, 0.74), width: 2)
        case .swipe: break
        }
    }

    /// Buzz marks on the far side of the phone.
    private func buzz(_ canvas: inout GraphicsContext) {
        guard haptic > 0.02 else { return }
        let y = button.midY
        for index in 0..<3 {
            let offset = CGFloat(index) * 5 + 6
            let height = CGFloat(18 - index * 4)
            var path = Path()
            path.move(to: CGPoint(x: phone.minX - offset, y: y - height / 2))
            path.addQuadCurve(to: CGPoint(x: phone.minX - offset, y: y + height / 2), control: CGPoint(x: phone.minX - offset - 3, y: y))
            canvas.stroke(path, with: .color(Color.paveAccent.opacity(haptic * (1 - Double(index) * 0.25))), style: StrokeStyle(lineWidth: 1.8, lineCap: .round))
        }
    }

    private func statusBar(_ canvas: inout GraphicsContext, screen: CGRect) {
        canvas.draw(Text(verbatim: "9:41").font(.system(size: 7.5, weight: .semibold)).foregroundStyle(Color.ink), at: CGPoint(x: screen.minX + 21, y: screen.minY + 13.5))
        let battery = CGRect(x: screen.maxX - 26, y: screen.minY + 10.5, width: 13, height: 6)
        canvas.stroke(Path(roundedRect: battery, cornerRadius: 1.8), with: .color(.ink.opacity(0.45)), lineWidth: 0.7)
        canvas.fill(Path(roundedRect: battery.insetBy(dx: 1.2, dy: 1.2), cornerRadius: 1), with: .color(.ink))
        for bar in 0..<3 {
            let height = 2.5 + CGFloat(bar) * 1.3
            canvas.fill(Path(roundedRect: CGRect(x: screen.maxX - 41 + CGFloat(bar) * 3, y: screen.minY + 16.5 - height, width: 2, height: height), cornerRadius: 0.6), with: .color(.ink))
        }
    }

    /// The hint at the top, grown out of the Dynamic Island while the dial rests on a page: what it rests on and what a
    /// full press does. Without hints the island stays as it is.
    private func hint(_ canvas: inout GraphicsContext, screen: CGRect) {
        guard showsHint, shown == .swipe || shown == .full else { return }
        let open = shown == .swipe ? spring(0.18, 0.34) - ease(0.86, 0.94) : spring(0.02, 0.14) - ease(0.38, 0.46)
        guard open > 0.01 else { return }
        let destination = pages[Int(dialIndex.rounded())]
        let name = canvas.resolve(Text(verbatim: PaveTranslator.translate(destination.title)).font(.system(size: 6, weight: .bold)).foregroundStyle(.white))
        let press = canvas.resolve(Text(verbatim: PaveTranslator.format("Druk in: %@", PaveTranslator.translate("openen")))
            .font(.system(size: 5.5, weight: .semibold)).foregroundStyle(Color.paveAccent.mix(with: .white, by: 0.55)))
        let full = CGSize(width: min(screen.width - 8, name.measure(in: screen.size).width + press.measure(in: screen.size).width + 34), height: 25)
        let closed = CGSize(width: 38, height: 11)
        let size = CGSize(width: closed.width + (full.width - closed.width) * open, height: closed.height + (full.height - closed.height) * open)
        let shape = CGRect(x: screen.midX - size.width / 2, y: screen.minY + 8, width: size.width, height: size.height)
        canvas.fill(Path(roundedRect: shape, cornerRadius: min(size.height / 2, 9), style: .continuous), with: .color(.black))
        var layer = canvas
        layer.opacity = max(0, (open - 0.6) / 0.4)
        let y = shape.maxY - 7
        let left = shape.minX + 8
        for index in 0..<3 {
            let tickY = y + CGFloat(index - 1) * 2.2
            var tick = Path()
            tick.move(to: CGPoint(x: left + (index == 1 ? 0 : 1.5), y: tickY))
            tick.addLine(to: CGPoint(x: left + 4, y: tickY))
            layer.stroke(tick, with: .color(index == 1 ? Color.paveAccent.mix(with: .white, by: 0.3) : .white.opacity(0.45)), lineWidth: index == 1 ? 1.1 : 0.7)
        }
        layer.draw(name, at: CGPoint(x: left + 8, y: y), anchor: .leading)
        layer.draw(press, at: CGPoint(x: shape.maxX - 8, y: y), anchor: .trailing)
    }

    // MARK: The menu beside the button

    /// The menu iOS shows beside the button: dark glass that grows out of the button, with the menu's name, the item
    /// it rests on, its neighbours along the curve, and a dial of ticks that turns while you swipe.
    private func menu(_ canvas: inout GraphicsContext, screen: CGRect) {
        let out = overlay
        guard out > 0.01 else { return }
        let box = CGRect(x: screen.maxX - 122, y: button.midY - 40, width: 118, height: 80)
        let anchor = CGPoint(x: box.maxX, y: box.midY)
        let scale = 0.55 + 0.45 * out
        var glass = canvas
        glass.opacity = min(1, out)
        glass.translateBy(x: anchor.x, y: anchor.y)
        glass.scaleBy(x: scale, y: scale)
        glass.translateBy(x: -anchor.x, y: -anchor.y)

        let shape = Path(roundedRect: box, cornerRadius: 20, style: .continuous)
        var shadow = glass
        shadow.addFilter(.shadow(color: .black.opacity(0.25), radius: 10, x: -2, y: 4))
        shadow.fill(shape, with: .color(Color(white: 0.1).opacity(0.95)))
        glass.fill(shape, with: .linearGradient(
            Gradient(colors: [.white.opacity(0.14), .white.opacity(0.02)]),
            startPoint: CGPoint(x: box.minX, y: box.minY), endPoint: CGPoint(x: box.minX, y: box.maxY)
        ))
        glass.stroke(Path(roundedRect: box.insetBy(dx: 0.4, dy: 0.4), cornerRadius: 19.6, style: .continuous), with: .color(.white.opacity(0.16)), lineWidth: 0.8)

        if menuList > 0.01 {
            var list = glass
            list.opacity = min(1, out) * menuList
            menuRows(&list, box: box)
        }
        glass.opacity = min(1, out) * menuValue
        guard glass.opacity > 0.01 else { return }

        let title = showsAylaMenu ? "Ayla" : "Ga naar"
        glass.draw(Text(verbatim: PaveTranslator.translate(title).uppercased()).font(.system(size: 6.5, weight: .bold)).tracking(0.6).foregroundStyle(.white.opacity(0.55)), at: CGPoint(x: box.minX + 11, y: box.minY + 13), anchor: .leading)

        dial(&glass, box: box)

        let items: [(String, ImageResource)] = showsAylaMenu
            ? [("Praat met Ayla", .iconAyla), ("Nieuw gesprek", .iconPencilSquareSolid), ("Chats", .iconChatBubbleLeftEllipsisSolid)]
            : pages.map { ($0.title, $0.cameraIcon) }
        let center = box.midY + 5
        let base = glass.opacity
        for (offset, item) in items.enumerated() {
            let dy = (Double(offset) - (showsAylaMenu ? 0 : dialIndex)) * 19
            guard abs(dy) < 34 else { continue }
            let nearness = max(0, 1 - abs(dy) / 34)
            let curve = 70 - sqrt(max(0, 70 * 70 - dy * dy))
            let x = box.minX + 11 + curve
            let isCentre = abs(dy) < 9.5
            var row = glass
            row.opacity = base * (isCentre ? 1 : nearness * 0.75)
            let size: CGFloat = isCentre ? 10.5 : 8.5
            row.draw(icon(&row, item.1, color: .white), in: CGRect(x: x, y: center + dy - size / 2 + 0.5, width: size, height: size))
            row.draw(Text(verbatim: PaveTranslator.translate(item.0)).font(.system(size: isCentre ? 10.5 : 8.5, weight: isCentre ? .bold : .semibold)).foregroundStyle(.white),
                     at: CGPoint(x: x + size + 5, y: center + dy), anchor: .leading)
        }
    }

    /// The curved scale of ticks along the edge of the menu, with a longer tick for each page.
    private func dial(_ canvas: inout GraphicsContext, box: CGRect) {
        let radius: CGFloat = 64
        let centre = CGPoint(x: box.maxX - 9 - radius, y: box.midY + 5)
        let ticksPerItem = 4.0
        let scroll = (showsAylaMenu ? 0 : dialIndex) * ticksPerItem
        let spacing: CGFloat = 4.6
        let items = showsAylaMenu ? 3 : pages.count
        for tick in Int(scroll) - 9...Int(scroll) + 9 {
            let dy = (Double(tick) - scroll) * spacing
            guard abs(dy) < 34, tick >= 0, tick <= (items - 1) * Int(ticksPerItem) else { continue }
            let angle = asin(dy / radius)
            let isMajor = tick % Int(ticksPerItem) == 0
            let length: CGFloat = isMajor ? 6.5 : 3.5
            let outerPoint = CGPoint(x: centre.x + radius * cos(angle), y: centre.y + radius * sin(angle))
            let innerPoint = CGPoint(x: centre.x + (radius - length) * cos(angle), y: centre.y + (radius - length) * sin(angle))
            var path = Path()
            path.move(to: innerPoint)
            path.addLine(to: outerPoint)
            canvas.stroke(path, with: .color(.white.opacity((isMajor ? 0.85 : 0.4) * max(0, 1 - abs(dy) / 36))), style: StrokeStyle(lineWidth: isMajor ? 1.3 : 0.9, lineCap: .round))
        }
        // The fixed mark the dial turns past.
        var mark = Path()
        mark.move(to: CGPoint(x: centre.x + radius - 10, y: centre.y))
        mark.addLine(to: CGPoint(x: centre.x + radius + 1.5, y: centre.y))
        canvas.stroke(mark, with: .color(Color.paveAccent), style: StrokeStyle(lineWidth: 2, lineCap: .round))
    }

    /// The list of menus a double press opens, moving from Ga naar to Ayla.
    private func menuRows(_ canvas: inout GraphicsContext, box: CGRect) {
        let rows: [(String, ImageResource)] = [("Filter", .iconFunnelSolid), ("Ga naar", .iconSquares2X2Solid), ("Ayla", .iconAyla)]
        let move = ease(0.5, 0.6)
        let selected = 1 + move
        let rowHeight: CGFloat = 20
        let top = box.minY + 10
        let highlight = CGRect(x: box.minX + 6, y: top + CGFloat(selected) * rowHeight, width: box.width - 12, height: rowHeight)
        canvas.fill(Path(roundedRect: highlight, cornerRadius: 10), with: .color(Color.paveAccent.opacity(0.9)))
        for (index, row) in rows.enumerated() {
            let y = top + CGFloat(index) * rowHeight + rowHeight / 2
            canvas.draw(icon(&canvas, row.1, color: .white), in: CGRect(x: box.minX + 14, y: y - 4.5, width: 9, height: 9))
            canvas.draw(Text(verbatim: PaveTranslator.translate(row.0)).font(.system(size: 9, weight: .semibold)).foregroundStyle(.white), at: CGPoint(x: box.minX + 29, y: y), anchor: .leading)
        }
    }

    // MARK: Pages

    /// A page of PAVE as it looks at a glance: its name, and what it holds.
    private func page(_ canvas: inout GraphicsContext, _ destination: MainDestination, in screen: CGRect) {
        let left = screen.minX + 11
        let width = screen.width - 22
        canvas.draw(Text(verbatim: PaveTranslator.translate(destination.title)).font(.system(size: 13, weight: .bold)).foregroundStyle(Color.ink), at: CGPoint(x: left, y: screen.minY + 50), anchor: .leading)
        let top = screen.minY + 64
        switch destination {
        case .vault: vault(&canvas, left: left, top: top, width: width)
        case .plan: plan(&canvas, left: left, top: top, width: width)
        case .profile: profile(&canvas, left: left, top: top, width: width)
        case .ayla: ayla(&canvas, left: left, top: top, width: width)
        case .vacancies: vacancies(&canvas, left: left, top: top, width: width)
        case .messages: messages(&canvas, left: left, top: top, width: width)
        case .notifications: notifications(&canvas, left: left, top: top, width: width)
        case .settings: settings(&canvas, left: left, top: top, width: width)
        }
    }

    private func vault(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let colors: [Color] = [.paveAccent, .orange, .blue, .pink]
        let tileWidth = (width - 7) / 2
        for index in 0..<4 {
            let tile = CGRect(x: left + CGFloat(index % 2) * (tileWidth + 7), y: top + CGFloat(index / 2) * 52, width: tileWidth, height: 46)
            card(&canvas, tile, radius: 10)
            let color = colors[index]
            canvas.fill(Path(roundedRect: CGRect(x: tile.minX + 7, y: tile.minY + 7, width: 11, height: 5), cornerRadius: 2), with: .color(color.opacity(0.75)))
            canvas.fill(Path(roundedRect: CGRect(x: tile.minX + 7, y: tile.minY + 10, width: 24, height: 16), cornerRadius: 3.5), with: .color(color))
            bar(&canvas, x: tile.minX + 7, y: tile.minY + 32, width: tileWidth - 18, strong: true)
            bar(&canvas, x: tile.minX + 7, y: tile.minY + 39, width: tileWidth - 26)
        }
        for row in 0..<2 {
            let y = top + 110 + CGFloat(row) * 26
            let rect = CGRect(x: left, y: y, width: width, height: 21)
            card(&canvas, rect, radius: 7)
            canvas.fill(Path(roundedRect: CGRect(x: rect.minX + 6, y: rect.minY + 5, width: 11, height: 11), cornerRadius: 3), with: .color(Color.paveAccent.opacity(0.25)))
            bar(&canvas, x: rect.minX + 22, y: rect.minY + 8, width: row == 0 ? 56 : 44, strong: true)
        }
    }

    private func plan(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let header = CGRect(x: left, y: top, width: width, height: 48)
        card(&canvas, header, radius: 10)
        let ringCentre = CGPoint(x: header.minX + 22, y: header.midY)
        canvas.stroke(Path(ellipseIn: CGRect(x: ringCentre.x - 12, y: ringCentre.y - 12, width: 24, height: 24)), with: .color(.inkMuted.opacity(0.18)), lineWidth: 3.5)
        var arc = Path()
        arc.addArc(center: ringCentre, radius: 12, startAngle: .degrees(-90), endAngle: .degrees(-90 + 360 * 0.6), clockwise: false)
        canvas.stroke(arc, with: .color(.paveAccent), style: StrokeStyle(lineWidth: 3.5, lineCap: .round))
        bar(&canvas, x: header.minX + 42, y: header.minY + 16, width: 50, strong: true)
        bar(&canvas, x: header.minX + 42, y: header.minY + 27, width: 36)

        let states = [2, 2, 1, 0, 0]
        let stepTop = top + 62
        var line = Path()
        line.move(to: CGPoint(x: left + 7, y: stepTop + 6))
        line.addLine(to: CGPoint(x: left + 7, y: stepTop + 4 * 24))
        canvas.stroke(line, with: .color(.inkMuted.opacity(0.2)), lineWidth: 1.2)
        for (index, state) in states.enumerated() {
            let y = stepTop + CGFloat(index) * 24
            let dot = CGRect(x: left + 1.5, y: y, width: 11, height: 11)
            switch state {
            case 2:
                canvas.fill(Path(ellipseIn: dot), with: .color(.paveAccent))
                var check = Path()
                check.move(to: CGPoint(x: dot.minX + 3, y: dot.midY))
                check.addLine(to: CGPoint(x: dot.minX + 4.8, y: dot.midY + 1.9))
                check.addLine(to: CGPoint(x: dot.maxX - 2.8, y: dot.midY - 2))
                canvas.stroke(check, with: .color(.white), style: StrokeStyle(lineWidth: 1.4, lineCap: .round, lineJoin: .round))
            case 1:
                canvas.fill(Path(ellipseIn: dot), with: .color(.canvas))
                canvas.stroke(Path(ellipseIn: dot.insetBy(dx: 0.8, dy: 0.8)), with: .color(.paveAccent), lineWidth: 1.6)
                canvas.fill(Path(ellipseIn: dot.insetBy(dx: 3.5, dy: 3.5)), with: .color(.paveAccent))
            default:
                canvas.fill(Path(ellipseIn: dot), with: .color(.canvas))
                canvas.stroke(Path(ellipseIn: dot.insetBy(dx: 0.8, dy: 0.8)), with: .color(.inkMuted.opacity(0.4)), lineWidth: 1.2)
            }
            bar(&canvas, x: left + 20, y: y + 1.5, width: [62, 48, 70, 54, 40][index], strong: state == 1)
            bar(&canvas, x: left + 20, y: y + 8.5, width: [36, 30, 44, 34, 26][index])
        }
    }

    private func profile(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let centreX = left + width / 2
        let avatar = CGRect(x: centreX - 20, y: top + 2, width: 40, height: 40)
        canvas.fill(Path(ellipseIn: avatar), with: .linearGradient(
            Gradient(colors: [Color.paveAccent, Color.paveAccent.opacity(0.55)]),
            startPoint: CGPoint(x: avatar.minX, y: avatar.minY), endPoint: CGPoint(x: avatar.maxX, y: avatar.maxY)
        ))
        canvas.draw(icon(&canvas, .iconUserSolid, color: .white), in: avatar.insetBy(dx: 11, dy: 11))
        bar(&canvas, x: centreX - 30, y: top + 50, width: 60, strong: true)
        bar(&canvas, x: centreX - 21, y: top + 59, width: 42)
        let chipWidth = (width - 10) / 3
        for index in 0..<3 {
            let chip = CGRect(x: left + CGFloat(index) * (chipWidth + 5), y: top + 72, width: chipWidth, height: 12)
            canvas.fill(Path(roundedRect: chip, cornerRadius: 6), with: .color(index == 0 ? Color.paveAccent.opacity(0.22) : .inkMuted.opacity(0.12)))
        }
        let share = CGRect(x: left, y: top + 94, width: width, height: 52)
        card(&canvas, share, radius: 10)
        let code = CGRect(x: share.minX + 8, y: share.minY + 8, width: 36, height: 36)
        for row in 0..<5 {
            for column in 0..<5 where (row * 3 + column * 7 + row * column) % 3 != 0 || (row < 2 && column < 2) {
                canvas.fill(Path(roundedRect: CGRect(x: code.minX + CGFloat(column) * 7.2, y: code.minY + CGFloat(row) * 7.2, width: 6, height: 6), cornerRadius: 1.6), with: .color(.ink.opacity(0.75)))
            }
        }
        bar(&canvas, x: share.minX + 52, y: share.minY + 16, width: 44, strong: true)
        bar(&canvas, x: share.minX + 52, y: share.minY + 27, width: 30)
        let button = CGRect(x: left, y: top + 154, width: width, height: 18)
        canvas.fill(Path(roundedRect: button, cornerRadius: 9), with: .color(.paveAccent))
    }

    private func ayla(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let orbCentre = CGPoint(x: left + width / 2, y: top + 34)
        let pulse = 1 + 0.04 * sin(t * .pi * 4)
        let radius = 24 * pulse
        canvas.fill(Path(ellipseIn: CGRect(x: orbCentre.x - radius, y: orbCentre.y - radius, width: radius * 2, height: radius * 2)), with: .radialGradient(
            Gradient(colors: [Color.paveAccent.opacity(0.9), Color.paveAccent.opacity(0.35), Color.paveAccent.opacity(0)]),
            center: CGPoint(x: orbCentre.x - 5, y: orbCentre.y - 6), startRadius: 1, endRadius: radius * 1.1
        ))
        canvas.draw(icon(&canvas, .iconAyla, color: .white), in: CGRect(x: orbCentre.x - 8, y: orbCentre.y - 8, width: 16, height: 16))
        let mine = CGRect(x: left + width - 72, y: top + 76, width: 72, height: 24)
        canvas.fill(Path(roundedRect: mine, cornerRadius: 12), with: .color(Color.paveAccent.opacity(0.2)))
        bar(&canvas, x: mine.minX + 9, y: mine.minY + 9.5, width: 50, strong: true)
        let hers = CGRect(x: left, y: top + 108, width: 90, height: 38)
        card(&canvas, hers, radius: 12)
        bar(&canvas, x: hers.minX + 9, y: hers.minY + 10, width: 68, strong: true)
        bar(&canvas, x: hers.minX + 9, y: hers.minY + 20, width: 56)
        let composer = CGRect(x: left, y: top + 160, width: width, height: 18)
        card(&canvas, composer, radius: 9)
    }

    private func vacancies(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let colors: [Color] = [.blue, .orange, .purple]
        for index in 0..<3 {
            let rect = CGRect(x: left, y: top + CGFloat(index) * 46, width: width, height: 40)
            card(&canvas, rect, radius: 10)
            canvas.fill(Path(roundedRect: CGRect(x: rect.minX + 7, y: rect.minY + 8, width: 16, height: 16), cornerRadius: 4.5), with: .color(colors[index]))
            bar(&canvas, x: rect.minX + 29, y: rect.minY + 10, width: 48, strong: true)
            bar(&canvas, x: rect.minX + 29, y: rect.minY + 19, width: 34)
            canvas.fill(Path(roundedRect: CGRect(x: rect.minX + 29, y: rect.minY + 27, width: 26, height: 7), cornerRadius: 3.5), with: .color(Color.paveAccent.opacity(0.25)))
        }
    }

    /// The inbox: mails in cards, the unread ones with a sender in the accent colour.
    private func messages(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        for index in 0..<4 {
            let rect = CGRect(x: left, y: top + CGFloat(index) * 36, width: width, height: 31)
            card(&canvas, rect, radius: 8)
            let unread = index < 2
            canvas.fill(Path(ellipseIn: CGRect(x: rect.minX + 6, y: rect.minY + 7, width: 17, height: 17)), with: .color(unread ? Color.paveAccent.opacity(0.25) : .inkMuted.opacity(0.14)))
            bar(&canvas, x: rect.minX + 29, y: rect.minY + 10, width: [50, 58, 44, 52][index], strong: unread)
            bar(&canvas, x: rect.minX + 29, y: rect.minY + 19, width: [64, 48, 56, 40][index])
            if unread { canvas.fill(Path(ellipseIn: CGRect(x: rect.maxX - 11, y: rect.minY + 13, width: 5, height: 5)), with: .color(.paveAccent)) }
        }
    }

    private func notifications(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        for index in 0..<5 {
            let y = top + CGFloat(index) * 30
            canvas.fill(Path(ellipseIn: CGRect(x: left, y: y + 4, width: 18, height: 18)), with: .color(index < 2 ? Color.paveAccent.opacity(0.25) : .inkMuted.opacity(0.14)))
            bar(&canvas, x: left + 25, y: y + 6, width: [60, 52, 66, 44, 56][index], strong: index < 2)
            bar(&canvas, x: left + 25, y: y + 14, width: [40, 46, 34, 38, 30][index])
            if index < 2 { canvas.fill(Path(ellipseIn: CGRect(x: left + width - 5, y: y + 9, width: 5, height: 5)), with: .color(.paveAccent)) }
        }
    }

    private func settings(_ canvas: inout GraphicsContext, left: CGFloat, top: CGFloat, width: CGFloat) {
        let group = CGRect(x: left, y: top, width: width, height: 4 * 24 + 4)
        card(&canvas, group, radius: 10)
        for index in 0..<4 {
            let y = top + 4 + CGFloat(index) * 24
            canvas.fill(Path(roundedRect: CGRect(x: left + 6, y: y + 5, width: 13, height: 13), cornerRadius: 3.5), with: .color(.paveAccent))
            bar(&canvas, x: left + 25, y: y + 9, width: [40, 52, 34, 46][index], strong: true)
            let toggle = CGRect(x: left + width - 24, y: y + 6, width: 18, height: 11)
            let isOn = index != 2
            canvas.fill(Path(roundedRect: toggle, cornerRadius: 5.5), with: .color(isOn ? Color.paveAccent : .inkMuted.opacity(0.25)))
            canvas.fill(Path(ellipseIn: CGRect(x: isOn ? toggle.maxX - 10 : toggle.minX + 1, y: toggle.minY + 1, width: 9, height: 9)), with: .color(.white))
        }
    }

    // MARK: Parts

    /// A finger tip that comes to the button, presses it or glides along it, and goes again.
    private func finger(_ canvas: inout GraphicsContext) {
        let arrive = ease(0, 0.22), leave = ease(0.88, 1)
        let away = (1 - arrive) + leave
        guard away < 0.99 else { return }
        var y = button.midY
        if shown == .swipe {
            let steps = Double(max(pages.count - 1, 1))
            y += CGFloat((dialIndex / steps - 0.5) * 24)
        }
        let tip = CGPoint(x: button.maxX + 1.5 - CGFloat(press) * 2.5 + CGFloat(away) * 64, y: y)
        let finger = CGRect(x: tip.x, y: tip.y - 14, width: 120, height: 28)
        var hand = canvas
        hand.opacity = 1 - min(1, away)
        hand.translateBy(x: tip.x, y: tip.y)
        hand.rotate(by: .degrees(-9))
        hand.translateBy(x: -tip.x, y: -tip.y)
        var shadow = hand
        shadow.addFilter(.shadow(color: .black.opacity(0.22), radius: 5, x: 0, y: 3))
        let shape = Path(roundedRect: finger, cornerRadius: 14)
        shadow.fill(shape, with: .color(Color(red: 0.86, green: 0.69, blue: 0.58)))
        hand.fill(shape, with: .linearGradient(
            Gradient(colors: [Color(red: 0.96, green: 0.81, blue: 0.71), Color(red: 0.84, green: 0.65, blue: 0.54)]),
            startPoint: CGPoint(x: finger.minX, y: finger.minY), endPoint: CGPoint(x: finger.minX, y: finger.maxY)
        ))
        // The nail, and a crease at the joint.
        let nail = CGRect(x: finger.minX + 4, y: finger.minY + 5, width: 17, height: 13)
        hand.fill(Path(roundedRect: nail, cornerRadius: 6), with: .color(Color(red: 1, green: 0.9, blue: 0.86).opacity(0.85)))
        hand.stroke(Path(roundedRect: nail, cornerRadius: 6), with: .color(Color(red: 0.78, green: 0.58, blue: 0.5).opacity(0.5)), lineWidth: 0.7)
        var crease = Path()
        crease.move(to: CGPoint(x: finger.minX + 34, y: finger.minY + 8))
        crease.addQuadCurve(to: CGPoint(x: finger.minX + 34, y: finger.maxY - 8), control: CGPoint(x: finger.minX + 31, y: finger.midY))
        hand.stroke(crease, with: .color(Color(red: 0.7, green: 0.5, blue: 0.42).opacity(0.35)), style: StrokeStyle(lineWidth: 0.8, lineCap: .round))
    }

    private func ring(_ canvas: inout GraphicsContext, _ centre: CGPoint, _ progress: Double, width: CGFloat = 2.2) {
        guard progress > 0, progress < 1 else { return }
        let radius = 6 + 30 * progress
        canvas.stroke(Path(ellipseIn: CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2)), with: .color(.paveAccent.opacity((1 - progress) * 0.85)), lineWidth: width)
    }

    private func card(_ canvas: inout GraphicsContext, _ rect: CGRect, radius: CGFloat) {
        canvas.fill(Path(roundedRect: rect, cornerRadius: radius, style: .continuous), with: .color(.panel))
        canvas.stroke(Path(roundedRect: rect.insetBy(dx: 0.25, dy: 0.25), cornerRadius: radius, style: .continuous), with: .color(.cardBorder), lineWidth: 0.5)
    }

    private func bar(_ canvas: inout GraphicsContext, x: CGFloat, y: CGFloat, width: CGFloat, strong: Bool = false) {
        canvas.fill(Path(roundedRect: CGRect(x: x, y: y, width: width, height: strong ? 4.5 : 3.5), cornerRadius: 2), with: .color(.inkMuted.opacity(strong ? 0.45 : 0.22)))
    }

    private func icon(_ canvas: inout GraphicsContext, _ resource: ImageResource, color: Color) -> GraphicsContext.ResolvedImage {
        var image = canvas.resolve(Image(resource).renderingMode(.template))
        image.shading = .color(color)
        return image
    }

    // MARK: Curves

    private func bump(_ from: Double, _ to: Double) -> Double {
        guard t > from, t < to else { return 0 }
        return sin((t - from) / (to - from) * .pi)
    }

    /// 0 before `from`, 1 after `to`, smooth in between.
    private func ease(_ from: Double, _ to: Double) -> Double {
        smooth((t - from) / (to - from))
    }

    private func smooth(_ value: Double) -> Double {
        let x = min(max(value, 0), 1)
        return x * x * (3 - 2 * x)
    }

    /// Like `ease`, with a small overshoot before it settles, as a spring does.
    private func spring(_ from: Double, _ to: Double) -> Double {
        let x = min(max((t - from) / (to - from), 0), 1)
        guard x > 0 else { return 0 }
        guard x < 1 else { return 1 }
        return 1 - exp(-5.5 * x) * cos(7.5 * x)
    }
}

/// A small drawing per gesture for the list: the edge of the phone with the button and a finger tip doing the gesture,
/// moving while it is the one shown.
struct CameraGestureMark: View {
    let gesture: CameraGesture
    var isPlaying = false
    @Environment(\.paveReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: !isPlaying || reduceMotion)) { context in
            let t = isPlaying && !reduceMotion ? context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.4) / 1.4 : 0.2
            Canvas { canvas, size in
                draw(&canvas, size: size, t: t)
            }
        }
        .frame(width: 44, height: 44)
        .background(isPlaying ? Color.paveAccent.opacity(0.14) : Color.paveSurfaceTint, in: .rect(cornerRadius: 12, style: .continuous))
        .accessibilityHidden(true)
    }

    private func draw(_ canvas: inout GraphicsContext, size: CGSize, t: Double) {
        let tap = { (from: Double, to: Double) -> Double in t > from && t < to ? sin((t - from) / (to - from) * .pi) : 0 }
        var press = 0.0, slide = 0.0, buzz = 0.0
        switch gesture {
        case .light: press = tap(0.15, 0.32)
        case .double: press = max(tap(0.12, 0.26), tap(0.34, 0.48))
        case .swipe: slide = isPlaying ? sin(t * 2 * .pi) : 0
        case .full:
            press = isPlaying ? (t < 0.2 ? t / 0.2 : t < 0.6 ? 1 : max(0, 1 - (t - 0.6) / 0.2)) : 1
            buzz = isPlaying ? tap(0.18, 0.42) : 0.6
        }

        let edge = CGRect(x: 7, y: 4, width: 12, height: size.height - 8)
        canvas.fill(Path(roundedRect: edge, cornerRadius: 4), with: .linearGradient(
            Gradient(colors: [Color(white: 0.72), Color(white: 0.45)]),
            startPoint: CGPoint(x: edge.minX, y: edge.minY), endPoint: CGPoint(x: edge.maxX, y: edge.maxY)
        ))
        let button = CGRect(x: edge.maxX - 0.5 - press * 1.5, y: size.height / 2 - 8, width: 3.5, height: 16)
        var lit = canvas
        if press > 0.05 { lit.addFilter(.shadow(color: Color.paveAccent.opacity(press), radius: 3 * press)) }
        lit.fill(Path(roundedRect: button, cornerRadius: 1.75), with: .color(.paveAccent))

        for index in 0..<2 where buzz > 0.05 {
            let x = edge.minX - 3 - CGFloat(index) * 3
            var path = Path()
            path.move(to: CGPoint(x: x, y: size.height / 2 - 6 + CGFloat(index) * 2))
            path.addQuadCurve(to: CGPoint(x: x, y: size.height / 2 + 6 - CGFloat(index) * 2), control: CGPoint(x: x - 2, y: size.height / 2))
            canvas.stroke(path, with: .color(Color.paveAccent.opacity(buzz)), style: StrokeStyle(lineWidth: 1.2, lineCap: .round))
        }

        let y = size.height / 2 + CGFloat(slide) * 7
        if gesture == .swipe, isPlaying {
            for trail in 1...2 {
                let ghostY = size.height / 2 + CGFloat(sin((t - Double(trail) * 0.05) * 2 * .pi)) * 7
                canvas.fill(Path(roundedRect: CGRect(x: button.maxX + 2, y: ghostY - 5.5, width: 30, height: 11), cornerRadius: 5.5), with: .color(Color(red: 0.9, green: 0.72, blue: 0.62).opacity(0.18 / Double(trail))))
            }
        }
        let tip = CGRect(x: button.maxX + 1.5 + (1 - press) * 2.5, y: y - 6, width: 30, height: 12)
        canvas.fill(Path(roundedRect: tip, cornerRadius: 6), with: .linearGradient(
            Gradient(colors: [Color(red: 0.96, green: 0.81, blue: 0.71), Color(red: 0.84, green: 0.65, blue: 0.54)]),
            startPoint: CGPoint(x: tip.minX, y: tip.minY), endPoint: CGPoint(x: tip.minX, y: tip.maxY)
        ))
        canvas.fill(Path(roundedRect: CGRect(x: tip.minX + 2, y: tip.minY + 2.5, width: 8, height: 7), cornerRadius: 3), with: .color(Color(red: 1, green: 0.9, blue: 0.86).opacity(0.85)))

        if gesture == .light || gesture == .double {
            let rings = gesture == .double ? [(0.12, 0.62), (0.34, 0.84)] : [(0.15, 0.7)]
            for (from, to) in rings where isPlaying && t > from && t < to {
                let progress = (t - from) / (to - from)
                let radius = 3 + 9 * progress
                let centre = CGPoint(x: button.maxX + 1, y: button.midY)
                canvas.stroke(Path(ellipseIn: CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2)), with: .color(Color.paveAccent.opacity(1 - progress)), lineWidth: 1.4)
            }
        }
    }
}
