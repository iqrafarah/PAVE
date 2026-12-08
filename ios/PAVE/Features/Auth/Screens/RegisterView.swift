import PAVECore
import SwiftUI

/// "Maak je eduID aan" (web register): e-mail, first and last name and a password chosen twice. A code is mailed next;
/// after it, two-step verification is set up as after a first sign-in.
struct RegisterView: View {
    private enum Field: Hashable {
        case email, firstName, lastName, password, confirmation
    }

    @Environment(AuthFlow.self) private var flow
    @State private var email = ""
    @State private var firstName = ""
    @State private var lastName = ""
    @State private var password = ""
    @State private var confirmation = ""
    @State private var hasLeftConfirmation = false
    @State private var hasTriedSubmit = false
    @State private var emailError: String?
    @State private var firstNameError: String?
    @State private var lastNameError: String?
    @State private var passwordError: String?
    @State private var confirmationError: String?
    @State private var isSubmitting = false
    @State private var error: AuthError?
    @FocusState private var focus: Field?

    private static let errors = [AuthMessages.signupDisabled, AuthMessages.emailAlreadyRegistered, AuthMessages.invalidEmail] + AuthError.allMessages

    var body: some View {
        AuthScreen {
            AuthIntro(title: "Maak je eduID aan", message: "Vul je gegevens in om een account aan te maken.")
        } content: {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 20) {
                PaveTextField(
                    label: "E-mailadres",
                    placeholder: "E-mailadres",
                    text: $email,
                    kind: .email,
                    focus: $focus,
                    field: .email,
                    errorMessage: emailError,
                    reservedErrors: [AuthMessages.emailMissing]
                )
                .submitLabel(.next)
                .onSubmit { focus = .firstName }
                .onChange(of: email) { emailError = nil }

                // Under each other, as on the web.
                nameFields

                PaveTextField(
                    label: "Wachtwoord",
                    placeholder: "Kies een wachtwoord",
                    text: $password,
                    kind: .newPassword,
                    focus: $focus,
                    field: .password,
                    errorMessage: passwordError,
                    reservedErrors: [AuthMessages.passwordRulesMissing],
                    progress: isPasswordStrong ? .valid : .incomplete
                )
                .submitLabel(.next)
                .onSubmit { focus = .confirmation }
                .onChange(of: password) { passwordError = nil }

                PasswordRequirementsList(password: password, showsErrors: hasTriedSubmit)

                PaveTextField(
                    label: "Herhaal je wachtwoord",
                    placeholder: "Vul je wachtwoord nog een keer in",
                    text: $confirmation,
                    kind: .newPassword,
                    focus: $focus,
                    field: .confirmation,
                    errorMessage: confirmationError,
                    reservedErrors: [AuthMessages.passwordsDiffer],
                    progress: doPasswordsMatch ? .valid : .incomplete,
                    status: confirmationStatus,
                    reservedStatuses: [AuthMessages.passwordsMatch, AuthMessages.passwordsNotEqual],
                    hint: AuthMessages.repeatPasswordHint
                )
                .submitLabel(.done)
                .onSubmit(submit)
                .onChange(of: confirmation) { confirmationError = nil }
                }

                MessageSlot(message: error?.message, reserving: Self.errors) { PaveNotice(message: $0, tone: .critical) }

                PavePrimaryButton(title: "Account aanmaken", loadingTitle: "Bezig met aanmaken...", isLoading: isSubmitting, action: submit)

                HStack(spacing: 4) {
                    Text("Heb je al een eduID?")
                        .textStyle(.footnote)
                        .foregroundStyle(Color.inkMuted)
                    Button(action: flow.returnToLogin) {
                        Text("Inloggen")
                            .textStyle(.link)
                            .underline()
                            .foregroundStyle(Color.paveAccent)
                            .frame(minHeight: 44)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.pave)
                }
            }
            .disabled(isSubmitting)
            .onChange(of: [email, firstName, lastName, password, confirmation]) { error = nil }
        }
        .sensoryFeedback(.impact(weight: .light), trigger: doPasswordsMatch && !confirmation.isEmpty) { _, isNow in isNow }
        .onChange(of: focus) { previous, _ in
            if previous == .confirmation { hasLeftConfirmation = true }
        }
        .onAppear { focus = .email }
    }

    @ViewBuilder
    private var nameFields: some View {
        PaveTextField(
            label: "Voornaam",
            placeholder: "Voornaam",
            text: $firstName,
            kind: .name(.givenName),
            focus: $focus,
            field: .firstName,
            errorMessage: firstNameError,
            reservedErrors: [AuthMessages.firstNameMissing]
        )
        .submitLabel(.next)
        .onSubmit { focus = .lastName }
        .onChange(of: firstName) { firstNameError = nil }
        PaveTextField(
            label: "Achternaam",
            placeholder: "Achternaam",
            text: $lastName,
            kind: .name(.familyName),
            focus: $focus,
            field: .lastName,
            errorMessage: lastNameError,
            reservedErrors: [AuthMessages.lastNameMissing]
        )
        .submitLabel(.next)
        .onSubmit { focus = .password }
        .onChange(of: lastName) { lastNameError = nil }
    }

    private var isPasswordStrong: Bool { PasswordRequirement.allMet(by: password) }
    private var doPasswordsMatch: Bool { password == confirmation }

    private var confirmationStatus: String? {
        if doPasswordsMatch, !confirmation.isEmpty { return AuthMessages.passwordsMatch }
        guard !password.isEmpty, !confirmation.isEmpty else { return nil }
        if hasLeftConfirmation || confirmation.count >= password.count { return AuthMessages.passwordsNotEqual }
        return nil
    }

    /// Every field gets its own message, and the first one that is not right yet gets the focus, as on the web.
    private func validate() -> Bool {
        hasTriedSubmit = true
        emailError = email.trimmingCharacters(in: .whitespaces).isEmpty ? AuthMessages.emailMissing : nil
        firstNameError = firstName.trimmingCharacters(in: .whitespaces).isEmpty ? AuthMessages.firstNameMissing : nil
        lastNameError = lastName.trimmingCharacters(in: .whitespaces).isEmpty ? AuthMessages.lastNameMissing : nil
        passwordError = isPasswordStrong ? nil : AuthMessages.passwordRulesMissing
        confirmationError = doPasswordsMatch ? nil : AuthMessages.passwordsDiffer

        let fields: [(Field, String?)] = [
            (.email, emailError), (.firstName, firstNameError), (.lastName, lastNameError),
            (.password, passwordError), (.confirmation, confirmationError),
        ]
        guard let firstInvalid = fields.first(where: { $0.1 != nil }) else { return true }
        focus = firstInvalid.0
        PaveHaptics.error()
        return false
    }

    private func submit() {
        guard !isSubmitting, validate() else { return }
        focus = nil
        Task {
            isSubmitting = true
            defer { isSubmitting = false }
            do {
                try await flow.signUp(email: email, password: password, firstName: firstName, lastName: lastName)
                PaveHaptics.success()
            } catch {
                self.error = AuthError(error)
                PaveHaptics.error()
            }
        }
    }
}

/// The code from the e-mail after "Account aanmaken": it confirms the address and signs you in.
struct RegisterCodeView: View {
    let email: String

    @Environment(AuthFlow.self) private var flow
    @State private var code = ""
    @State private var isChecking = false
    @State private var isResending = false
    @State private var codeError: AuthError?
    @State private var resendMessage: String?
    @FocusState private var isCodeFocused: Bool

    var body: some View {
        AuthScreen {
            AuthIntro(title: "Maak je eduID aan", message: "Vul je gegevens in om een account aan te maken.")
        } content: {
            VStack(alignment: .leading, spacing: 24) {
                Text(AuthMessages.resetCodeSent(to: EmailMask.masked(email)))
                    .textStyle(.footnote)
                    .foregroundStyle(Color.inkMuted)
                    .fixedSize(horizontal: false, vertical: true)

                VerificationCodeField(
                    code: $code,
                    title: AuthMessages.emailCodeLabel,
                    hint: nil,
                    errorMessage: codeError?.message,
                    isFocused: $isCodeFocused,
                    onComplete: check
                )
                // Emptying the field after a wrong code keeps the error; typing again clears it.
                .onChange(of: code) { if !code.isEmpty { codeError = nil } }

                PavePrimaryButton(title: "Code bevestigen", loadingTitle: "Bezig met controleren...", isLoading: isChecking, action: check)

                PaveNotice(
                    title: "Geen e-mail gekregen?",
                    message: "Kijk ook in je map met spam of ongewenste e-mail. Nog steeds niets? Vraag een nieuwe code aan."
                )

                VStack(alignment: .leading, spacing: 4) {
                    Button(action: resend) {
                        Text(isResending ? "Bezig met versturen..." : AuthMessages.resendEmailCodeLabel)
                            .textStyle(.link)
                            .underline()
                            .foregroundStyle(Color.paveAccent)
                            .frame(minHeight: 44, alignment: .leading)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.pave)
                    .disabled(isResending || isChecking)
                    MessageSlot(message: resendMessage, reserving: [AuthMessages.emailCodeResent] + AuthError.allMessages) { text in
                        if text == AuthMessages.emailCodeResent {
                            Text(text)
                                .textStyle(.footnote)
                                .foregroundStyle(Color.paveAccent)
                        } else {
                            PaveInlineError(message: text)
                        }
                    }
                }

                HStack(spacing: 4) {
                    Text("Heb je al een eduID?")
                        .textStyle(.footnote)
                        .foregroundStyle(Color.inkMuted)
                    Button(action: flow.returnToLogin) {
                        Text("Inloggen")
                            .textStyle(.link)
                            .underline()
                            .foregroundStyle(Color.paveAccent)
                            .frame(minHeight: 44)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.pave)
                }
            }
        }
        .onAppear { isCodeFocused = true }
    }

    private func check() {
        guard !isChecking, code.count == VerificationCodeField.length else {
            isCodeFocused = true
            return
        }
        isCodeFocused = false
        Task {
            isChecking = true
            defer { isChecking = false }
            do {
                try await flow.verifySignUpCode(email: email, code: code)
                PaveHaptics.success()
            } catch {
                codeError = AuthError(error)
                code = ""
                isCodeFocused = true
                PaveHaptics.error()
            }
        }
    }

    private func resend() {
        resendMessage = nil
        Task {
            isResending = true
            defer { isResending = false }
            do {
                try await flow.resendSignUpCode(email: email)
                resendMessage = AuthMessages.emailCodeResent
                AccessibilityNotification.Announcement(AuthMessages.emailCodeResent).post()
            } catch {
                resendMessage = AuthError(error).message
                PaveHaptics.error()
            }
        }
    }
}

#Preview {
    NavigationStack { RegisterView() }
        .environment(AuthFlow(service: MockAuthService()) { _ in })
}
