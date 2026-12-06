import PAVECore
import SwiftUI

/// Profiel › Meer › Delen vanaf je Watch: chosen once, what your Watch shares when you ask for your QR code there. On
/// the wrist Ja is then enough; the link stops by itself.
struct WatchQuickShareSheet: View {
    let model: SharingModel

    @Environment(\.dismiss) private var dismiss
    @State private var setting = WatchQuickShare.load() ?? WatchQuickShare()
    private let isSet = WatchQuickShare.load() != nil
    private static let durations: [ShareDuration] = [.day, .week]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    Text(SharingMessages.watchShareIntro)
                        .textStyle(.bodyMedium)
                        .foregroundStyle(Color.inkMuted)
                        .fixedSize(horizontal: false, vertical: true)

                    VStack(alignment: .leading, spacing: 8) {
                        Text(SharingMessages.quickShareWhat).textStyle(.caption).foregroundStyle(Color.inkMuted)
                        option(SharingMessages.quickShareWhole, id: "")
                        ForEach(model.profiles ?? []) { profile in
                            option(profile.name, id: "sel:\(profile.id)")
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text(SharingMessages.quickShareHowLong).textStyle(.caption).foregroundStyle(Color.inkMuted)
                        HStack(spacing: 8) {
                            ForEach(Self.durations, id: \.self) { duration in
                                let isOn = setting.days == duration.days
                                Button(SharingMessages.duration(duration)) {
                                    PaveHaptics.selection()
                                    setting.days = duration.days
                                }
                                .textStyle(.chip)
                                .foregroundStyle(isOn ? Color.white : Color.ink)
                                .padding(.horizontal, 16)
                                .frame(minHeight: 44)
                                .background(isOn ? Color.paveAccentFill : Color.panel, in: .capsule)
                                .overlay { Capsule().strokeBorder(isOn ? Color.clear : Color.cardBorder) }
                                .buttonStyle(.pave)
                                .accessibilityAddTraits(isOn ? .isSelected : [])
                            }
                        }
                    }

                    Toggle(SharingMessages.photo, isOn: $setting.includesPhoto)
                        .tint(.paveAccentFill)
                        .textStyle(.bodyMedium)
                        .padding(14)
                        .background(Color.panel, in: .rect(cornerRadius: 14))

                    if isSet {
                        Button(SharingMessages.watchShareOff, role: .destructive) {
                            WatchQuickShare.save(nil)
                            PaveHaptics.success()
                            dismiss()
                        }
                        .textStyle(.link)
                        .frame(minHeight: 44)
                    }
                }
                .padding(20)
                .frame(maxWidth: 560)
                .frame(maxWidth: .infinity)
            }
            .background(Color.canvas)
            .safeAreaInset(edge: .bottom) {
                PavePrimaryButton(title: SharingMessages.watchShareSave) {
                    WatchQuickShare.save(setting)
                    PaveHaptics.success()
                    dismiss()
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 12)
                .frame(maxWidth: 560)
                .frame(maxWidth: .infinity)
                .background(Color.canvas)
            }
            .navigationTitle(SharingMessages.watchShare)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(SharingMessages.cancel) { dismiss() }
                }
            }
            .task { if model.profiles == nil { await model.load() } }
        }
    }

    private func option(_ title: String, id: String) -> some View {
        let isOn = setting.choice == id
        return Button {
            PaveHaptics.selection()
            setting.choice = id
        } label: {
            HStack {
                Text(title).textStyle(.bodyMedium).foregroundStyle(Color.ink)
                Spacer(minLength: 8)
                Image(isOn ? .iconCheckBadgeSolid : .iconPlus)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .paveIconFrame(16)
                    .foregroundStyle(isOn ? Color.paveAccent : Color.inkMuted)
                    .opacity(isOn ? 1 : 0)
                    .accessibilityHidden(true)
            }
            .padding(14)
            .frame(minHeight: 44)
            .background(Color.panel, in: .rect(cornerRadius: 14))
            .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(isOn ? Color.paveAccent : Color.cardBorder, lineWidth: isOn ? 2 : 1) }
            .contentShape(.rect)
        }
        .buttonStyle(.pave)
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}
