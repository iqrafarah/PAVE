import PAVECore
import SwiftUI
import UIKit

/// Instellingen › Weergave (Figma FEDDIES 1393:5359): theme colour, how the vault opens, the shortcuts on the home
/// screen, text size and turning the animations off. Every choice shows at once; Werkwijze from the design is left out.
struct SettingsAppearanceScreen: View {
    @Environment(ProfileModel.self) private var profile
    @AppStorage(PaveAppearance.animationsOffKey) private var animationsOff = false
    @State private var highContrast = PaveAppearance.isHighContrast

    var body: some View {
        SettingsPage(title: SettingsMessages.appearance, cameraMenus: cameraMenus) {
            card(SettingsMessages.themeColor) {
                ThemeColorPicker(selection: profile.theme, customColor: profile.customColor) { theme in
                    Task { await profile.setTheme(theme) }
                } onCustomColor: { color in
                    profile.previewCustomColor(color)
                } onCustomColorDone: {
                    Task { await profile.saveCustomColor() }
                }
            }
            card(SettingsMessages.displayMode) {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 10) { displayModeOptions }
                    VStack(spacing: 10) { displayModeOptions }
                }
            }
            card(SettingsMessages.vaultLayout) {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 10) { vaultLayoutOptions }
                    VStack(spacing: 10) { vaultLayoutOptions }
                }
            }
            card(SettingsMessages.homeShortcuts) {
                ForEach(PaveHomeShortcut.allCases, id: \.self) { shortcut in
                    Toggle(isOn: homeShortcutBinding(shortcut)) {
                        Text(SettingsMessages.title(shortcut))
                            .textStyle(.listTitle)
                            .foregroundStyle(Color.ink)
                    }
                    .tint(.paveAccent)
                }
                Text(profile.savesHomeShortcuts || profile.state != .ready
                    ? SettingsMessages.homeShortcutsHint
                    : "\(SettingsMessages.homeShortcutsHint) \(SettingsMessages.homeShortcutsLocal)")
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            card(SettingsMessages.fontStyle) {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 132), spacing: 10)], spacing: 10) {
                    ForEach(PaveFontStyle.allCases) { style in
                        SettingsOptionCard(title: SettingsMessages.title(style), isSelected: PaveFontStore.shared.style == style) {
                            FontStyleGlyph(style: style, isSelected: PaveFontStore.shared.style == style)
                        } action: {
                            PaveFontStore.shared.style = style
                        }
                    }
                }
                Text(SettingsMessages.fontStyleHint)
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
                    .fixedSize(horizontal: false, vertical: true)
            }
            card(SettingsMessages.textSize) {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 10) { textSizeOptions }
                    VStack(spacing: 10) { textSizeOptions }
                }
            }
            VStack(alignment: .leading, spacing: 8) {
                Toggle(isOn: $highContrast) {
                    Text(SettingsMessages.highContrast)
                        .textStyle(.listTitle)
                        .foregroundStyle(Color.ink)
                }
                .tint(.paveAccent)
                .onChange(of: highContrast) { _, isOn in
                    if isOn != PaveAppearance.isHighContrast { PaveAppearance.setHighContrast(isOn) }
                }
                .onReceive(NotificationCenter.default.publisher(for: UIAccessibility.darkerSystemColorsStatusDidChangeNotification)) { _ in
                    highContrast = PaveAppearance.isHighContrast
                }
            }
            .padding(12)
            .background(Color.panel, in: .rect(cornerRadius: 14))
            VStack(alignment: .leading, spacing: 8) {
                Toggle(isOn: $animationsOff) {
                    Text(SettingsMessages.animationsOff)
                        .textStyle(.listTitle)
                        .foregroundStyle(Color.ink)
                }
                .tint(.paveAccent)
            }
            .padding(12)
            .background(Color.panel, in: .rect(cornerRadius: 14))
            if profile.state == .ready, !profile.savesInAccount {
                Text(SettingsMessages.onThisDeviceOnly)
                    .textStyle(.caption)
                    .foregroundStyle(Color.inkMuted)
                    .padding(.horizontal, 8)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private var displayModeOptions: some View {
        ForEach(PaveDisplayMode.allCases) { mode in
            SettingsOptionCard(title: SettingsMessages.title(mode), isSelected: profile.displayMode == mode) {
                Image(Self.icon(mode))
                .renderingMode(.template)
                .paveIconScale()
                .accessibilityHidden(true)
            } action: {
                Task { await profile.setDisplayMode(mode) }
            }
        }
    }

    /// Filled, like the vault layout cards on the same page. Automatisch follows the device.
    private static func icon(_ mode: PaveDisplayMode) -> ImageResource {
        switch mode {
        case .auto: .iconDevicePhoneSolid
        case .light: .iconSunSolid
        case .dark: .iconMoonSolid
        }
    }

    private var vaultLayoutOptions: some View {
        ForEach(PaveVaultLayout.allCases) { layout in
            vaultLayoutOption(layout)
        }
    }

    /// Knopmodus here: swipe through the colours, text sizes and vault layouts and see PAVE change at once.
    private var cameraMenus: [CameraMenu] {
        let themes = PaveThemeColor.presets
        let sizes = PaveTextSize.allCases
        let layouts = PaveVaultLayout.allCases
        let modes = PaveDisplayMode.allCases
        return [
            CameraMenu(
                id: "display-mode", title: "Licht of donker", symbol: "circle.lefthalf.filled", items: modes.map(SettingsMessages.title),
                selected: modes.firstIndex(of: profile.displayMode) ?? 0,
                onSwipe: { index in Task { await profile.setDisplayMode(modes[index]) } }
            ),
            CameraMenu(
                id: "theme", title: "Thema", symbol: "paintpalette", items: themes.map(SettingsMessages.title),
                selected: themes.firstIndex(of: profile.theme) ?? 0,
                onSwipe: { index in Task { await profile.setTheme(themes[index]) } }
            ),
            CameraMenu(
                id: "text-size", title: "Tekstgrootte", symbol: "textformat.size", items: sizes.map(SettingsMessages.title),
                selected: sizes.firstIndex(of: profile.textSize) ?? 0,
                onSwipe: { index in Task { await profile.setTextSize(sizes[index]) } }
            ),
            CameraMenu(
                id: "vault-layout", title: "Kluisweergave", symbol: "square.grid.2x2", items: layouts.map(SettingsMessages.title),
                selected: layouts.firstIndex(of: profile.vaultLayout) ?? 0,
                onSwipe: { index in Task { await profile.setVaultLayout(layouts[index]) } }
            ),
        ]
    }

    private func vaultLayoutOption(_ layout: PaveVaultLayout) -> some View {
        let icon: ImageResource = layout == .list ? .iconListBulletSolid : .iconSquares2X2Solid
        return SettingsOptionCard(title: SettingsMessages.title(layout), isSelected: profile.vaultLayout == layout) {
            Image(icon).renderingMode(.template).paveIconScale()
        } action: {
            Task { await profile.setVaultLayout(layout) }
        }
    }

    private var textSizeOptions: some View {
        ForEach(PaveTextSize.allCases) { size in
            textSizeOption(size)
        }
    }

    private func textSizeOption(_ size: PaveTextSize) -> some View {
        SettingsOptionCard(title: SettingsMessages.title(size), isSelected: profile.textSize == size) {
            TextSizeGlyph(size: size, isSelected: profile.textSize == size)
        } action: {
            Task { await profile.setTextSize(size) }
        }
    }

    /// On or off for one shortcut; the same list shows on the web, as the account keeps it.
    private func homeShortcutBinding(_ shortcut: PaveHomeShortcut) -> Binding<Bool> {
        Binding {
            profile.homeShortcuts.contains(shortcut)
        } set: { isOn in
            Task { await profile.setHomeShortcut(shortcut, isOn: isOn) }
        }
    }

    private func card(_ title: String, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .textStyle(.label)
                .foregroundStyle(Color.ink)
            content()
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.panel, in: .rect(cornerRadius: 14))
    }
}
