import SwiftUI

struct OnboardingPrompt: View {
    @Bindable var model: OnboardingModel
    @State private var ownsInvitation = false

    var body: some View {
        VStack(spacing: 10) {
            if ownsInvitation, model.isInvited {
                ChatBubble(text: OnboardingMessages.invitation, speaker: .ayla(showsMark: true))
                    .padding(.horizontal, 32)
                AylaChoiceBar(choices: [.init(id: "yes", label: OnboardingMessages.yes), .init(id: "no", label: OnboardingMessages.no)]) { choice in
                    Task {
                        if choice.id == "yes" { await model.accept() } else { await model.decline() }
                    }
                }
                .padding(.leading, 21)
                .padding(.trailing, 22)
            }
        }
        .onChange(of: model.canInvite, initial: true) {
            if model.canInvite, !ownsInvitation { ownsInvitation = model.showInvitation() }
        }
        .onDisappear { if ownsInvitation { model.dismissInvitation() } }
    }
}

#Preview {
    let defaults = UserDefaults(suiteName: "onboarding.prompt.preview")!
    let _ = defaults.removeObject(forKey: "onboarding.invitationSeen")
    let _ = PaveAccount.set("preview", in: defaults)
    let model = OnboardingModel(defaults: defaults)
    OnboardingPrompt(model: model)
        .onAppear { model.load() }
        .background(Color.canvas)
}
