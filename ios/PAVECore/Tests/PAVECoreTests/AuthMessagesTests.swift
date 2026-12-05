import Foundation
import Testing
@testable import PAVECore

/// The web is the source of truth for every Dutch text of the login flow.
/// These tests read the web files and compare them with the texts used on iOS.
struct AuthMessagesTests {
    private static let webRoot = URL(filePath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().appending(path: "web/app/utils")

    private static var webIsAvailable: Bool {
        FileManager.default.fileExists(atPath: webRoot.appending(path: "shared/messages.ts").path(percentEncoded: false))
    }

    private func webConstants() throws -> [String: String] {
        let source = try String(contentsOf: Self.webRoot.appending(path: "shared/messages.ts"), encoding: .utf8)
        let pattern = #"export const (\w+) =\s*(['"`])(.*?)\2;"#
        let regex = try NSRegularExpression(pattern: pattern, options: [.dotMatchesLineSeparators])
        var result: [String: String] = [:]
        for match in regex.matches(in: source, range: NSRange(source.startIndex..., in: source)) {
            guard let name = Range(match.range(at: 1), in: source), let value = Range(match.range(at: 3), in: source) else { continue }
            result[String(source[name])] = String(source[value]).replacingOccurrences(of: "\\'", with: "'")
                .replacingOccurrences(of: "${SUPPORT_EMAIL}", with: PaveSupport.email)
        }
        return result
    }

    @Test(.enabled(if: AuthMessagesTests.webIsAvailable))
    func messagesAreIdenticalToTheWeb() throws {
        let web = try webConstants()
        let ios: [String: String] = [
            "LOGIN_FAILED_MESSAGE": AuthMessages.loginFailed,
            "INVALID_EMAIL_CODE_MESSAGE": AuthMessages.invalidEmailCode,
            "REQUESTED_TOO_SOON_MESSAGE": AuthMessages.requestedTooSoon,
            "PASSWORDS_DIFFER_MESSAGE": AuthMessages.passwordsDiffer,
            "PASSWORD_RULES_NOT_MET_MESSAGE": AuthMessages.passwordRulesNotMet,
            "UNKNOWN_ERROR_MESSAGE": AuthMessages.unknownError,
            "WRONG_AUTHENTICATOR_CODE_MESSAGE": AuthMessages.wrongAuthenticatorCode,
            "TOO_MANY_ATTEMPTS_MESSAGE": AuthMessages.tooManyAttempts,
            "NO_CONNECTION_MESSAGE": AuthMessages.noConnection,
            "INSUFFICIENT_AAL_MESSAGE": AuthMessages.insufficientAssurance,
            "SAME_PASSWORD_MESSAGE": AuthMessages.samePassword,
            "AUTHENTICATOR_HEADING": AuthMessages.authenticatorHeading,
            "AUTHENTICATOR_INSTRUCTION": AuthMessages.authenticatorInstruction,
            "AUTHENTICATOR_CODE_HINT": AuthMessages.authenticatorCodeHint,
            "AUTHENTICATOR_CODE_LABEL": AuthMessages.authenticatorCodeLabel,
            "EMAIL_CODE_LABEL": AuthMessages.emailCodeLabel,
            "LOGIN_INSTRUCTION": AuthMessages.loginInstruction,
            "RESET_EMAIL_INSTRUCTION": AuthMessages.resetEmailInstruction,
            "RESET_CODE_INSTRUCTION": AuthMessages.resetCodeInstruction,
            "NEW_PASSWORD_INSTRUCTION": AuthMessages.newPasswordInstruction,
            "WRONG_EMAIL_PROMPT": AuthMessages.wrongEmailPrompt,
            "WRONG_EMAIL_LINK": AuthMessages.wrongEmailLink,
            "RESEND_EMAIL_CODE_LABEL": AuthMessages.resendEmailCodeLabel,
            "EMAIL_CODE_RESENT_MESSAGE": AuthMessages.emailCodeResent,
            "PASSWORDS_MATCH_MESSAGE": AuthMessages.passwordsMatch,
            "PASSWORDS_NOT_EQUAL_MESSAGE": AuthMessages.passwordsNotEqual,
            "INVALID_EMAIL_MESSAGE": AuthMessages.invalidEmail,
            "SIGNUP_DISABLED_MESSAGE": AuthMessages.signupDisabled,
            "EMAIL_ALREADY_REGISTERED_MESSAGE": AuthMessages.emailAlreadyRegistered,
            "PASSWORD_RULES_MISSING_MESSAGE": AuthMessages.passwordRulesMissing,
            "EMAIL_MISSING_MESSAGE": AuthMessages.emailMissing,
            "FIRST_NAME_MISSING_MESSAGE": AuthMessages.firstNameMissing,
            "LAST_NAME_MISSING_MESSAGE": AuthMessages.lastNameMissing,
            "REQUIREMENT_MET_LABEL": AuthMessages.requirementMet,
            "REQUIREMENT_MISSING_LABEL": AuthMessages.requirementMissing,
        ]
        for (name, text) in ios {
            #expect(web[name] == text, "\(name) differs from the web")
        }
    }

    @Test(.enabled(if: AuthMessagesTests.webIsAvailable))
    func textsWithAValueAreIdenticalToTheWeb() throws {
        let source = try String(contentsOf: Self.webRoot.appending(path: "shared/messages.ts"), encoding: .utf8)
        let expected = [
            AuthMessages.resetCodeSent(to: "${maskedEmail}"),
            AuthMessages.resendCountdown(secondsLeft: 0).replacingOccurrences(of: "0", with: "${secondsLeft}"),
            "['" + AuthMessages.resetSteps.joined(separator: "', '") + "']",
            "['" + AuthMessages.resetStepsWithoutAuthenticator.joined(separator: "', '") + "']",
        ]
        for text in expected {
            #expect(source.contains(text), "\(text) differs from the web")
        }
    }

    @Test(.enabled(if: AuthMessagesTests.webIsAvailable))
    func supportAddressIsTheSameAsOnTheWeb() throws {
        let source = try String(contentsOf: Self.webRoot.appending(path: "shared/constants.ts"), encoding: .utf8)
        #expect(source.contains("'\(PaveSupport.email)'"))
    }

    @Test(.enabled(if: AuthMessagesTests.webIsAvailable))
    func passwordRulesAreIdenticalToTheWeb() throws {
        let source = try String(contentsOf: Self.webRoot.appending(path: "auth/passwordRules.ts"), encoding: .utf8)
        #expect(try webPasswordSymbols(in: source) == PasswordRequirement.symbols)
        for requirement in PasswordRequirement.allCases {
            let expected = requirement.title.replacingOccurrences(of: "\(PasswordRequirement.minimumCharacterCount)", with: "${MIN_PASSWORD_LENGTH}")
            #expect(source.contains(expected), "\(requirement.title) differs from the web")
        }
    }

    /// `PASSWORD_SYMBOLS` from the web file, with its escapes (`\'` and `\\`) undone.
    private func webPasswordSymbols(in source: String) throws -> String {
        let prefix = "export const PASSWORD_SYMBOLS = '"
        let line = try #require(source.split(separator: "\n").first { $0.hasPrefix(prefix) })
        let literal = line.dropFirst(prefix.count).dropLast(line.hasSuffix("\r") ? 3 : 2)
        var result = ""
        var isEscaped = false
        for character in literal {
            if !isEscaped && character == "\\" {
                isEscaped = true
                continue
            }
            result.append(character)
            isEscaped = false
        }
        return result
    }

    @Test func everyErrorHasAMessage() {
        for error in AuthError.allCases {
            #expect(!error.message.isEmpty)
        }
    }
}
