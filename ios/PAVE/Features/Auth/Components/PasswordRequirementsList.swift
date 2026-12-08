import PAVECore
import SwiftUI

/// Every requirement is shown, calmly, before you type. Once you type (or try to save), a missing requirement stands out
/// in red and bold, and one you already meet steps back in grey with a check. The same as `AuthPasswordRules` on the web.
struct PasswordRequirementsList: View {
    let password: String
    var showsErrors = false

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(PasswordRequirement.allCases, id: \.self) { requirement in
                let isMet = requirement.isMet(by: password)
                HStack(spacing: 8) {
                    icon(isMet: isMet)
                        .frame(width: 16)
                        .accessibilityHidden(true)
                    Text(requirement.title)
                        .textStyle(.footnote)
                        .fontWeight(isMarkingMissing && !isMet ? .semibold : nil)
                        .foregroundStyle(textColor(isMet: isMet))
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .accessibilityElement(children: .combine)
                .accessibilityValue(isMarkingMissing ? (isMet ? AuthMessages.requirementMet : AuthMessages.requirementMissing) : "")
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.paveSurfaceTint, in: .rect(cornerRadius: 12))
        .animation(.easeOut(duration: 0.15), value: password)
        .animation(.easeOut(duration: 0.15), value: isMarkingMissing)
        // A light tap the moment the last requirement is met.
        .sensoryFeedback(.impact(weight: .light), trigger: remainingCount == 0) { _, isNow in isNow }
    }

    @ViewBuilder
    private func icon(isMet: Bool) -> some View {
        if isMet {
            Image(.iconCheck)
                .resizable()
                .frame(width: 16, height: 16)
        } else if isMarkingMissing {
            Image(.iconXMark)
                .renderingMode(.template)
                .resizable()
                .foregroundStyle(Color.critical)
                .frame(width: 16, height: 16)
        } else {
            Image(.iconRequirementBullet)
                .renderingMode(.template)
                .resizable()
                .foregroundStyle(Color.paveAccent)
                .frame(width: 4, height: 4)
        }
    }

    private var isMarkingMissing: Bool { !password.isEmpty || showsErrors }

    private func textColor(isMet: Bool) -> Color {
        guard isMarkingMissing else { return .ink }
        return isMet ? .inkMuted : .critical
    }

    private var remainingCount: Int {
        PasswordRequirement.allCases.filter { !$0.isMet(by: password) }.count
    }
}

#Preview {
    ScrollView {
        VStack(spacing: 16) {
            PasswordRequirementsList(password: "")
            PasswordRequirementsList(password: "Bright")
            PasswordRequirementsList(password: "Bright", showsErrors: true)
            PasswordRequirementsList(password: "BrightFuture!2026")
        }
        .padding(32)
    }
}
