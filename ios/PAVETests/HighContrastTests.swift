import PAVECore
import SwiftUI
import Testing
import UIKit
@testable import PAVE

/// Hoger contrast (Instellingen › Weergave): text reaches WCAG AAA, 7:1 (1.4.6), lines and controls at least 3:1 (1.4.11).
struct HighContrastTests {
    nonisolated private static let accents: [UInt32] = PaveThemeColor.presets.map(\.accent) + [0xFFEB3B, 0x00FFFF, 0x808080, 0xFF00FF]

    @Test(arguments: accents)
    func everyThemeColourReachesAAA(_ accent: UInt32) {
        let light = PaveContrast.reaching(PaveContrast.text, from: accent, on: 0xFFFFFF)
        let darkText = PaveContrast.reaching(PaveContrast.text, from: PaveDarkColors.textHex(for: accent), on: PaveContrast.darkPanel)
        let darkFill = PaveContrast.reaching(PaveContrast.text, from: PaveDarkColors.fillHex(for: accent), on: 0xFFFFFF)
        #expect(PaveDarkColors.contrast(light, 0xFFFFFF) >= 7)
        #expect(PaveDarkColors.contrast(darkText, PaveContrast.darkPanel) >= 7)
        #expect(PaveDarkColors.contrast(darkFill, 0xFFFFFF) >= 7)
    }

    @Test func aReadableColourStaysAsItIs() {
        #expect(PaveContrast.reaching(PaveContrast.text, from: 0x000000, on: 0xFFFFFF) == 0x000000)
    }

    /// The colours of the asset catalog, as iOS gives them with Verhoog contrast, on white and on the dark panel.
    @Test(arguments: [("Ink", 7.0), ("InkMuted", 7.0), ("InkSoft", 7.0), ("Critical", 7.0), ("Warning", 7.0), ("Hairline", 3.0), ("CardBorder", 3.0), ("CheckboxBorder", 3.0)])
    func theColoursOfTheCatalogReachTheirRatio(_ name: String, _ ratio: Double) throws {
        let color = try #require(UIColor(named: name, in: .main, compatibleWith: nil))
        for (style, background) in [(UIUserInterfaceStyle.light, UInt32(0xFFFFFF)), (.dark, PaveContrast.darkPanel)] {
            let traits = UITraitCollection { $0.userInterfaceStyle = style; $0.accessibilityContrast = .high }
            #expect(PaveDarkColors.contrast(Self.hex(color.resolvedColor(with: traits)), background) >= ratio, "\(name) \(style == .dark ? "donker" : "licht")")
        }
    }

    private static func hex(_ color: UIColor) -> UInt32 {
        var (r, g, b, a): (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        color.getRed(&r, green: &g, blue: &b, alpha: &a)
        return UInt32((r * 255).rounded()) << 16 | UInt32((g * 255).rounded()) << 8 | UInt32((b * 255).rounded())
    }
}
