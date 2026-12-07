import XCTest

/// Route 2: signing in with two-step verification, choosing a pincode, and unlocking PAVE with it later.
final class SignInTests: E2ETestCase {
    static let pin = "482913"

    func testSignInChoosePinAndUnlock() throws {
        let account = try E2EAccount.make("signin")
        launchClean()

        step("Inlogscherm") {
            waitFor(button("Inloggen"), timeout: 30)
        }
        step("E-mailadres en wachtwoord ingevuld") {
            type(account.email, into: "E-mailadres")
            type(account.password, into: "Wachtwoord")
        }
        step("Code uit de authenticator-app gevraagd") {
            tap("Inloggen")
            waitFor(text("Open je authenticator-app"), timeout: 30)
        }
        step("Code ingevuld") {
            enterAuthenticatorCode(account)
        }
        step("Pincode kiezen") {
            dismissSavePassword(waiting: 2)
            typeOnKeypad(Self.pin)
        }
        step("Pincode herhalen") {
            waitFor(text("Herhaal je pincode"))
            typeOnKeypad(Self.pin)
            if button("Niet nu").waitForExistence(timeout: 3) { button("Niet nu").tap() }
        }
        step("Ingelogd, Ayla staat klaar") {
            // A new account is invited to the introduction first.
            if button("Nee, bedankt").waitForExistence(timeout: 8) { button("Nee, bedankt").tap() }
            waitFor(chatField, timeout: 30)
        }
        step("PAVE opnieuw geopend en vergrendeld") {
            relaunch()
            waitFor(text("Vul je pincode in"), timeout: 30)
        }
        step("Foute pincode") {
            typeOnKeypad("111111")
            waitFor(anyContaining("Onjuiste pincode"), timeout: 10, "Geen melding bij een foute pincode")
        }
        step("Goede pincode, weer in PAVE") {
            typeOnKeypad(Self.pin)
            waitFor(chatField, timeout: 30)
        }
    }
}

extension E2ETestCase {
    /// Types the current code of the authenticator app and waits for the next screen. iOS may lay "Save Password?" over
    /// the screen at any moment, which swallows typing: the test taps it away and types the code again, as a person would.
    func enterAuthenticatorCode(_ account: E2EAccount, until next: String = "Kies een pincode") {
        let field = app.textFields["Code uit je authenticator-app"]
        let end = Date.now.addingTimeInterval(60)
        var typedAt = Date.distantPast
        while Date.now < end {
            if text(next).exists { return }
            dismissSavePassword(waiting: 0)
            let isEmpty = ((field.value as? String) ?? "").filter(\.isNumber).isEmpty
            if field.exists, field.isHittable, isEmpty, Date.now.timeIntervalSince(typedAt) > 4, app.sheets.count == 0 {
                if TOTP.secondsLeft < 5 { Thread.sleep(forTimeInterval: Double(TOTP.secondsLeft) + 1) }
                field.tap()
                field.typeText(account.code)
                typedAt = .now
            }
            Thread.sleep(forTimeInterval: 0.5)
        }
        waitFor(text(next), timeout: 1, "Na de code kwam \"\(next)\" niet")
    }

    /// Signs in a fresh account and chooses a pincode: the start of every other route.
    func signIn(_ account: E2EAccount) {
        launchClean()
        step("Inloggen met tweestapsverificatie") {
            waitFor(button("Inloggen"), timeout: 30)
            type(account.email, into: "E-mailadres")
            type(account.password, into: "Wachtwoord")
            tap("Inloggen")
            waitFor(text("Open je authenticator-app"), timeout: 30)
            enterAuthenticatorCode(account)
            dismissSavePassword(waiting: 2)
            typeOnKeypad(SignInTests.pin)
            waitFor(text("Herhaal je pincode"))
            typeOnKeypad(SignInTests.pin)
            if button("Niet nu").waitForExistence(timeout: 3) { button("Niet nu").tap() }
            // A new account is invited to the introduction first; the routes after this one are not about that.
            if button("Nee, bedankt").waitForExistence(timeout: 8) { button("Nee, bedankt").tap() }
            waitFor(chatField, timeout: 30)
        }
    }
}
