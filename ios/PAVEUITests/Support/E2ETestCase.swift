import XCTest

/// The base of every end-to-end test: a clean app pointed at the local Supabase, and a screenshot after every step,
/// named "01 Inloggen" and so on, kept in the test result (ios/scripts/e2e-tests.sh copies them to docs/e2e/).
@MainActor
class E2ETestCase: XCTestCase {
    let app = XCUIApplication()
    private var stepNumber = 0

    override func setUp() async throws {
        continueAfterFailure = false
        stepNumber = 0
    }

    /// Starts PAVE as if just installed, talking to the local Supabase, in Dutch.
    func launchClean() {
        app.launchEnvironment["PAVE_E2E_RESET"] = "1"
        launch()
    }

    /// Starts PAVE again as it was left, such as after closing it.
    func relaunch() {
        app.terminate()
        app.launchEnvironment["PAVE_E2E_RESET"] = "0"
        launch()
    }

    private func launch() {
        app.launchEnvironment["PAVE_E2E_SUPABASE_URL"] = E2EServer.url.absoluteString
        app.launchEnvironment["PAVE_E2E_SUPABASE_KEY"] = E2EServer.publishableKey
        app.launchArguments = ["-AppleLanguages", "(nl)", "-AppleLocale", "nl_NL", "-pave.language", "nl", "-paveDisplayMode", "light"]
        app.launch()
    }

    /// One step of the route, as the user would describe it: what happens inside, then a screenshot of the result.
    func step(_ title: String, _ body: () throws -> Void) rethrows {
        stepNumber += 1
        let name = String(format: "%02d %@", stepNumber, title)
        try XCTContext.runActivity(named: name) { activity in
            try body()
            let shot = XCTAttachment(screenshot: app.screenshot())
            shot.name = name
            shot.lifetime = .keepAlways
            activity.add(shot)
        }
    }

    // MARK: Finding things

    @discardableResult
    func waitFor(_ element: XCUIElement, timeout: TimeInterval = 15, _ message: String? = nil) -> XCUIElement {
        XCTAssertTrue(element.waitForExistence(timeout: timeout), message ?? "Niet gevonden: \(element)")
        return element
    }

    /// A button by its label; a card that VoiceOver reads as "title, explanation" or "title. more" counts by its title.
    func button(_ label: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@", label, label + ", ", label + ". ")).firstMatch
    }
    func text(_ label: String) -> XCUIElement { app.staticTexts[label].firstMatch }
    func textContaining(_ part: String) -> XCUIElement {
        app.staticTexts.containing(NSPredicate(format: "label CONTAINS[c] %@", part)).firstMatch
    }
    func anyContaining(_ part: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", part)).firstMatch
    }

    /// A field by the grey text inside it, such as "Vraag het aan Ayla".
    func field(placeholder: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "placeholderValue == %@", placeholder)).firstMatch
    }

    /// A text field or text area by its label or the grey text inside it.
    func input(_ name: String) -> XCUIElement {
        let predicate = NSPredicate(format: "label == %@ OR label BEGINSWITH %@ OR placeholderValue == %@ OR identifier == %@", name, name + ", ", name, name)
        let fields = app.textFields.matching(predicate)
        if fields.firstMatch.exists { return fields.firstMatch }
        let areas = app.textViews.matching(predicate)
        if areas.firstMatch.exists { return areas.firstMatch }
        return app.secureTextFields.matching(predicate).firstMatch
    }

    /// Types into a field found by its label or placeholder, as a person taps it first.
    func fill(_ name: String, with text: String) {
        var field = input(name)
        if !field.waitForExistence(timeout: 10) { field = input(name) }
        waitFor(field, timeout: 5, "Geen veld \"\(name)\"").tap()
        field.typeText(text)
    }

    /// The chat with Ayla, on screen and ready for a question: found by its name, as VoiceOver reads it.
    var chatField: XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND placeholderValue == %@", "Bericht aan Ayla", "Vraag het aan Ayla")).firstMatch
    }

    func tap(_ label: String, timeout: TimeInterval = 15) {
        waitFor(button(label), timeout: timeout, "Geen knop \"\(label)\"").tap()
    }

    func type(_ text: String, into label: String) {
        let field = app.textFields[label].exists ? app.textFields[label] : app.secureTextFields[label]
        waitFor(field, "Geen veld \"\(label)\"").tap()
        field.typeText(text)
    }

    /// iOS asks to save the password in the Keychain after signing in ("Save Password?"), at a moment of its own choosing:
    /// a person taps "Not now", and so does the test, wherever the sheet shows (in the app or over it).
    func dismissSavePassword(waiting: TimeInterval = 4) {
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let end = Date.now.addingTimeInterval(waiting)
        repeat {
            for place in [app, springboard] {
                for label in ["Not Now", "Niet nu"] {
                    let button = place.sheets.buttons[label].exists ? place.sheets.buttons[label] : place.buttons[label]
                    if button.exists, button.isHittable, place == springboard || app.sheets.count > 0 {
                        button.tap()
                        Thread.sleep(forTimeInterval: 0.8)
                        return
                    }
                }
            }
            Thread.sleep(forTimeInterval: 0.3)
        } while Date.now < end
    }

    /// Types digits on PAVE's own keypad (pincode), checking after each tap that the dot filled in, as a person watches
    /// the dots: a tap while the screen still moves is tried again.
    func typeOnKeypad(_ digits: String) {
        let first = button(String(digits.first ?? "1"))
        waitFor(first)
        first.waitForHittable()
        Thread.sleep(forTimeInterval: 0.5)
        let dots = app.otherElements["Pincode"]
        for (index, digit) in digits.enumerated() {
            let isLast = index == digits.count - 1
            for _ in 0..<3 {
                button(String(digit)).tap()
                if isLast { break }
                if waitUntil(timeout: 1.5, { (dots.value as? String)?.hasPrefix("\(index + 1) van") == true }) { break }
            }
            Thread.sleep(forTimeInterval: 0.15)
        }
    }

    /// Checks a condition until it holds or the time is up.
    func waitUntil(timeout: TimeInterval, _ condition: () -> Bool) -> Bool {
        let end = Date.now.addingTimeInterval(timeout)
        while Date.now < end {
            if condition() { return true }
            Thread.sleep(forTimeInterval: 0.1)
        }
        return condition()
    }
}

extension XCUIElement {
    /// Waits until a person could tap it: on screen and not covered, not only present in the tree.
    @discardableResult
    func waitForHittable(timeout: TimeInterval = 10) -> Bool {
        let end = Date.now.addingTimeInterval(timeout)
        while Date.now < end {
            if exists && isHittable { return true }
            Thread.sleep(forTimeInterval: 0.2)
        }
        return false
    }
}
