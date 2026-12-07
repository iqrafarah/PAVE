import PAVECore
import SwiftUI
import UIKit

/// The chosen theme colour. Views that use `Color.paveAccent` read it while they draw, so Observation redraws exactly
/// those views when it changes: the whole app takes the new colour at once and you stay where you are.
@Observable
final class PaveThemeStore {
    static let shared = PaveThemeStore()
    var theme = PaveAppearance.theme
    var customColor = PaveAppearance.customColor
    /// While signing in or making an account: the controls take eduID's blue, as on the web (AuthEduidCard). The
    /// logo and the background around them stay PAVE.
    var usesEduID = false
    static let eduIDBlue: UInt32 = 0x0077C8

    /// The accent as a colour value, or nil for PAVE green, which uses its own colour tokens.
    var accent: UInt32? {
        usesEduID ? Self.eduIDBlue : themeAccent
    }

    /// The theme colour itself, also while eduID's blue is in use.
    var themeAccent: UInt32? {
        switch theme {
        case .green: nil
        case .custom: customColor.map(PaveThemeColor.readableAccent(for:))
        default: theme.accent
        }
    }
}

extension Color {
    /// The accent of the app: PAVE green, or the theme colour chosen in Instellingen. Ayla's orb, the Watch and the
    /// widgets keep PAVE green. In dark mode a livelier shade that still carries white text (web darkThemeColours).
    /// In dark mode this is a light shade, for text, icons, lines and the focus ring (web --dark-accent-text); a filled
    /// control with white text on it uses `paveAccentFill`.
    static var paveAccent: Color { accentText(PaveThemeStore.shared.accent) }

    /// The accent as text, icons and lines. With Hoger contrast it reaches 7:1 on white, or on a dark panel.
    private static func accentText(_ accent: UInt32?) -> Color {
        let light = accent.map { UIColor(hex: $0) } ?? UIColor(resource: .brandGreen)
        let darkHex = PaveDarkColors.textHex(for: accent ?? PaveDarkColors.green)
        return Color(uiColor: .dynamic(
            light: light,
            dark: UIColor(hex: darkHex),
            highLight: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: accent ?? PaveDarkColors.green, on: 0xFFFFFF)),
            highDark: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: darkHex, on: PaveContrast.darkPanel))
        ))
    }

    /// The accent behind white text. With Hoger contrast white text on it reaches 7:1.
    private static func accentFill(_ accent: UInt32?) -> Color {
        let light = accent.map { UIColor(hex: $0) } ?? UIColor(resource: .brandGreen)
        let darkHex = PaveDarkColors.fillHex(for: accent ?? PaveDarkColors.green)
        return Color(uiColor: .dynamic(
            light: light,
            dark: UIColor(hex: darkHex),
            highLight: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: accent ?? PaveDarkColors.green, on: 0xFFFFFF)),
            highDark: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: darkHex, on: 0xFFFFFF))
        ))
    }

    /// The accent behind white text and icons: buttons, badges, selected chips. In dark mode the liveliest shade that
    /// still carries white text (web --dark-brand).
    static var paveAccentFill: Color { accentFill(PaveThemeStore.shared.accent) }

    /// The theme colour of PAVE, also on the eduID screens: for the logo and the background around the card.
    static var paveThemeAccent: Color { accentText(PaveThemeStore.shared.themeAccent) }

    /// The theme colour behind content, for glows and gradients around the sign-in and loading screens.
    static var paveThemeAccentFill: Color {
        let accent = PaveThemeStore.shared.themeAccent
        let light = accent.map { UIColor(hex: $0) } ?? UIColor(resource: .brandGreen)
        let dark = PaveDarkColors.fill(for: accent ?? PaveDarkColors.green)
        return Color(uiColor: .dynamic(light: light, dark: dark))
    }

    /// The band of light that moves over a skeleton: bright on light grey, faint on dark grey.
    static let shimmerLight = Color(uiColor: .dynamic(light: UIColor.white.withAlphaComponent(0.7), dark: UIColor.white.withAlphaComponent(0.1)))

    /// The dimming behind a drawer or a sheet; stronger in dark mode, where a light veil does not show (web --color-backdrop).
    static let backdrop = Color(uiColor: .dynamic(light: UIColor.black.withAlphaComponent(0.18), dark: UIColor.black.withAlphaComponent(0.6)))

    /// Cards, fields, sheets and other raised surfaces: white, and an almost black grey in dark mode (web --color-panel).
    static let panel = Color(uiColor: .dynamic(light: .white, dark: UIColor(hex: 0x161616)))
}

/// Hoger contrast: the ratios of WCAG 2.2 level AAA for text (1.4.6) and AA for lines and controls (1.4.11).
enum PaveContrast {
    static let text = 7.0
    static let lines = 3.0
    /// The darkest surface text sits on in dark mode (Color.panel).
    static let darkPanel: UInt32 = 0x161616

    static func reaching(_ ratio: Double, from hex: UInt32, on background: UInt32) -> UInt32 {
        PaveDarkColors.reaching(ratio, from: hex, on: background)
    }
}

/// The dark versions of the theme colour, worked out as the web does (themeColours.ts, darkThemeColours): filled
/// controls get the liveliest shade that still carries white text, tinted surfaces deep clean shades of the hue.
enum PaveDarkColors {
    static let green: UInt32 = 0x355D4C
    private static let raised: UInt32 = 0x1F1F1F

    static func fill(for hex: UInt32) -> UIColor { UIColor(hex: fillHex(for: hex)) }

    static func fillHex(for hex: UInt32) -> UInt32 {
        let (hue, saturation, _) = hsl(hex)
        guard saturation > 0.12 else { return hex }
        let vivid = min(0.85, max(0.5, saturation * 1.25))
        var readable: UInt32?
        var lightness = 0.7
        while lightness > 0.05 {
            let candidate = fromHsl(hue, vivid, lightness)
            if contrast(candidate, 0xFFFFFF) >= 4.6 {
                readable = readable ?? candidate
                if contrast(candidate, raised) >= 3 { return candidate }
            }
            lightness -= 0.01
        }
        return readable ?? hex
    }

    /// The accent as text and lines on dark surfaces, such as the focus ring.
    static func text(for hex: UInt32) -> UIColor { UIColor(hex: textHex(for: hex)) }

    static func textHex(for hex: UInt32) -> UInt32 {
        let (hue, saturation, _) = hsl(hex)
        guard saturation > 0.12 else { return hex }
        return fromHsl(hue, min(0.85, max(0.5, saturation * 1.25)), 0.7)
    }

    /// The same hue, made darker or lighter until it has `ratio` against `background`.
    static func reaching(_ ratio: Double, from hex: UInt32, on background: UInt32) -> UInt32 {
        guard contrast(hex, background) < ratio else { return hex }
        let (hue, saturation, lightness) = hsl(hex)
        let darker = luminance(background) > 0.18
        var step = lightness
        while darker ? step > 0 : step < 1 {
            step += darker ? -0.01 : 0.01
            let candidate = fromHsl(hue, saturation, min(max(step, 0), 1))
            if contrast(candidate, background) >= ratio { return candidate }
        }
        return darker ? 0x000000 : 0xFFFFFF
    }

    /// A deep shade of the hue for tinted surfaces; `lightness` 0.1 to 0.2.
    static func surface(for hex: UInt32, lightness: Double) -> UIColor {
        let (hue, saturation, _) = hsl(hex)
        return UIColor(hex: fromHsl(hue, min(0.24, saturation), lightness))
    }

    private static func channels(_ hex: UInt32) -> (Double, Double, Double) {
        (Double(hex >> 16 & 0xFF) / 255, Double(hex >> 8 & 0xFF) / 255, Double(hex & 0xFF) / 255)
    }

    private static func luminance(_ hex: UInt32) -> Double {
        let (r, g, b) = channels(hex)
        func linear(_ value: Double) -> Double { value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4) }
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
    }

    static func contrast(_ first: UInt32, _ second: UInt32) -> Double {
        let (a, b) = (luminance(first), luminance(second))
        return (max(a, b) + 0.05) / (min(a, b) + 0.05)
    }

    private static func hsl(_ hex: UInt32) -> (Double, Double, Double) {
        let (r, g, b) = channels(hex)
        let high = max(r, g, b), low = min(r, g, b)
        let lightness = (high + low) / 2
        let delta = high - low
        guard delta > 0 else { return (0, 0, lightness) }
        let saturation = delta / (1 - abs(2 * lightness - 1))
        let hue: Double = if high == r { ((g - b) / delta + 6).truncatingRemainder(dividingBy: 6) } else if high == g { (b - r) / delta + 2 } else { (r - g) / delta + 4 }
        return (hue * 60, saturation, lightness)
    }

    private static func fromHsl(_ hue: Double, _ saturation: Double, _ lightness: Double) -> UInt32 {
        let chroma = (1 - abs(2 * lightness - 1)) * saturation
        func channel(_ n: Double) -> UInt32 {
            let k = (n + hue / 30).truncatingRemainder(dividingBy: 12)
            let value = lightness - chroma / 2 * max(-1, min(k - 3, 9 - k, 1))
            return UInt32(max(0, min(255, (value * 255).rounded())))
        }
        return channel(0) << 16 | channel(8) << 8 | channel(4)
    }
}

extension ShapeStyle where Self == Color {
    static var paveAccent: Color { Color.paveAccent }
    static var paveAccentFill: Color { Color.paveAccentFill }
    static var paveSurfaceTint: Color { Color.paveSurfaceTint }
    static var paveDropZone: Color { Color.paveDropZone }
    static var paveFocusRing: Color { Color.paveFocusRing }
    static var paveVerifiedSurface: Color { Color.paveVerifiedSurface }
    static var paveThinkingGlow: Color { Color.paveThinkingGlow }
}

extension Color {
    /// A light or dark shade of the theme colour, as light as the PAVE green token it replaces (0 is the colour
    /// itself, 1 is white). With the green theme it is exactly that token.
    /// `dark` is what the tint is on a dark screen: a deep surface of that lightness, or the accent as text (nil).
    private static func paveTint(_ whiteness: Double, dark: Double?, green: Color) -> Color {
        guard let accent = PaveThemeStore.shared.accent else { return green }
        let light = UIColor(Color(uiColor: UIColor(hex: accent)).mix(with: .white, by: whiteness))
        let night = dark.map { PaveDarkColors.surface(for: accent, lightness: $0) } ?? PaveDarkColors.text(for: accent)
        return Color(uiColor: .dynamic(light: light, dark: night))
    }

    /// The focus ring: a light tint, and with Hoger contrast the accent itself, so it stands out at 3:1 or more.
    private static var focusRingTint: Color {
        guard let accent = PaveThemeStore.shared.accent else { return .focusRing }
        let light = UIColor(Color(uiColor: UIColor(hex: accent)).mix(with: .white, by: 0.67))
        let night = PaveDarkColors.textHex(for: accent)
        return Color(uiColor: .dynamic(
            light: light,
            dark: UIColor(hex: night),
            highLight: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: accent, on: 0xFFFFFF)),
            highDark: UIColor(hex: PaveContrast.reaching(PaveContrast.text, from: night, on: PaveContrast.darkPanel))
        ))
    }

    static var paveSurfaceTint: Color { paveTint(0.89, dark: 0.135, green: .surfaceTint) }
    static var paveDropZone: Color { paveTint(0.955, dark: 0.1, green: .dropZone) }
    static var paveFocusRing: Color { focusRingTint }
    static var paveVerifiedSurface: Color { paveTint(0.93, dark: 0.115, green: .statusVerifiedSurface) }
    static var paveThinkingGlow: Color { paveTint(0.1, dark: nil, green: .thinkingGlow) }

    /// The seven shades of Ayla's orb, light to dark.
    static func paveOrbShade(_ index: Int) -> Color {
        let greens: [Color] = [.orbShade0, .orbShade1, .orbShade2, .orbShade3, .orbShade4, .orbShade5, .orbShade6]
        let whiteness = [0.93, 0.83, 0.67, 0.42, 0.2, 0.05, 0]
        // The orb keeps its own light shades in dark mode too: it is a light, not a surface.
        guard let accent = PaveThemeStore.shared.accent else { return greens[index] }
        return Color(uiColor: UIColor(hex: accent)).mix(with: .white, by: whiteness[index])
    }
}

extension UIColor {
    /// A colour for light and one for dark mode. Nonisolated: UIKit and SwiftUI resolve it on any thread while drawing.
    /// With Hoger contrast (or Verhoog contrast in iOS) `highLight` and `highDark` are used, when given.
    nonisolated static func dynamic(light: UIColor, dark: UIColor, highLight: UIColor? = nil, highDark: UIColor? = nil) -> UIColor {
        UIColor { traits in
            let high = traits.accessibilityContrast == .high
            return traits.userInterfaceStyle == .dark ? (high ? highDark ?? dark : dark) : (high ? highLight ?? light : light)
        }
    }

    convenience init(hex: UInt32) {
        self.init(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }
}

/// The look the account chose: theme colour, text size and how the vault opens. Kept on this device too, so the app
/// starts in the right colour before the account is loaded.
enum PaveAppearance {
    static let themeKey = "paveThemeColor"
    static let customColorKey = "paveCustomColor"
    static let textSizeKey = "paveTextSize"
    static let vaultLayoutKey = "paveVaultLayout"
    static let displayModeKey = "paveDisplayMode"
    /// "Animaties uitzetten": on this device only, not in the account, as on the web.
    static let animationsOffKey = "paveAnimationsOff"
    /// "Hoger contrast": on this device only, as Animaties uitzetten. Not set: PAVE follows Verhoog contrast in iOS.
    static let highContrastKey = "paveHighContrast"

    /// Hoger contrast as chosen in PAVE, or nil when PAVE follows iOS.
    static var highContrast: Bool? {
        UserDefaults.standard.object(forKey: highContrastKey) as? Bool
    }

    /// Hoger contrast for every window of PAVE, sheets included: the colours that have a high contrast version use it.
    @MainActor
    static func applyContrast() {
        for case let scene as UIWindowScene in UIApplication.shared.connectedScenes {
            for window in scene.windows {
                if let highContrast {
                    window.traitOverrides.accessibilityContrast = highContrast ? .high : .normal
                } else if window.traitOverrides.contains(UITraitAccessibilityContrast.self) {
                    window.traitOverrides.remove(UITraitAccessibilityContrast.self)
                }
            }
        }
    }

    @MainActor
    static func setHighContrast(_ isOn: Bool) {
        // The same as iOS: back to following iOS, so a later change there still counts.
        if isOn == UIAccessibility.isDarkerSystemColorsEnabled {
            UserDefaults.standard.removeObject(forKey: highContrastKey)
        } else {
            UserDefaults.standard.set(isOn, forKey: highContrastKey)
        }
        applyContrast()
    }

    @MainActor
    static var isHighContrast: Bool { highContrast ?? UIAccessibility.isDarkerSystemColorsEnabled }

    /// Licht, Donker or Automatisch (the setting of the device). Kept here so PAVE starts in it before the account loads.
    static var displayMode: PaveDisplayMode {
        UserDefaults.standard.string(forKey: displayModeKey).flatMap(PaveDisplayMode.init(rawValue:)) ?? .auto
    }

    static var theme: PaveThemeColor {
        UserDefaults.standard.string(forKey: themeKey).flatMap(PaveThemeColor.init(rawValue:)) ?? .green
    }

    static var customColor: UInt32? {
        UserDefaults.standard.string(forKey: customColorKey).flatMap(PaveThemeColor.color(hex:))
    }

    static var vaultLayout: PaveVaultLayout {
        UserDefaults.standard.string(forKey: vaultLayoutKey).flatMap(PaveVaultLayout.init(rawValue:)) ?? .grid
    }

    static func apply(_ theme: PaveThemeColor, customColor: UInt32?) {
        UserDefaults.standard.set(theme.rawValue, forKey: themeKey)
        UserDefaults.standard.set(customColor.map(PaveThemeColor.hex), forKey: customColorKey)
        PaveThemeStore.shared.customColor = customColor
        PaveThemeStore.shared.theme = theme
        // The Watch takes the same colour.
        WatchBridge.shared.update()
    }

    /// Ayla's orb in the theme colour.
    static var orbPalette: [Color] { (0..<7).map(Color.paveOrbShade) }

    /// Licht or Donker for every window of PAVE, sheets included; Automatisch follows the device.
    @MainActor
    static func apply(_ mode: PaveDisplayMode) {
        UserDefaults.standard.set(mode.rawValue, forKey: displayModeKey)
        let style: UIUserInterfaceStyle = switch mode {
        case .auto: .unspecified
        case .light: .light
        case .dark: .dark
        }
        for case let scene as UIWindowScene in UIApplication.shared.connectedScenes {
            for window in scene.windows { window.overrideUserInterfaceStyle = style }
        }
    }

    /// At launch: the stored look, also for widgets placed before the app shared its colour with them.
    static func applyStored() {
        apply(theme, customColor: customColor)
        PaveHomeScreen.updateWidgets(theme: theme, customColor: customColor)
    }
}

extension DynamicTypeSize {
    /// One step smaller for Klein and two steps larger for Groot than what the device is set to; Standaard follows it.
    func shifted(by textSize: PaveTextSize) -> DynamicTypeSize {
        let all = DynamicTypeSize.allCases
        guard let index = all.firstIndex(of: self) else { return self }
        let offset = switch textSize {
        case .small: -1
        case .standard: 0
        case .large: 2
        }
        return all[min(max(index + offset, 0), all.count - 1)]
    }
}
