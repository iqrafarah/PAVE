import XCTest

/// Route 4: a plan with Ayla. Ayla makes a plan, the student opens it, finishes a step and deletes the plan.
final class PlanTests: E2ETestCase {
    func testAylaMakesPlanStepDoneAndDelete() throws {
        let account = try E2EAccount.make("plan")
        signIn(account)

        step("Ayla gevraagd om een plan") {
            ask("Maak een plan om mijn Scrum-certificaat te halen")
        }
        step("Ayla zet het plan klaar") {
            waitFor(textContaining("Je plan staat klaar"), timeout: 45)
        }
        step("Het plan staat bovenin het gesprek") {
            waitFor(button("Plan Scrum-certificaat halen"), timeout: 20)
        }
        step("Plan uitgeklapt, met de stappen") {
            if !button("Open plan").exists { button("Plan Scrum-certificaat halen").tap() }
            waitFor(button("Open plan"), timeout: 10)
            waitFor(anyContaining("Het certificaat in je kluis zetten"))
        }
        step("Plan geopend") {
            tap("Open plan")
            waitFor(button("Meer"), timeout: 20)
            waitFor(anyContaining("Een cursus kiezen"))
        }
        step("Eerste stap afgerond") {
            anyContaining("Een cursus kiezen").tap()
            tap("Afronden")
            waitFor(anyContaining("1 van 4"), timeout: 15)
        }
        step("Plan verwijderd") {
            tap("Meer")
            tap("Plan verwijderen")
            let delete = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Verwijderen")).firstMatch
            waitFor(delete).tap()
            XCTAssertTrue(anyContaining("Scrum-certificaat halen").waitForNonExistence(timeout: 15), "Het plan staat er nog")
        }
    }
}

extension E2ETestCase {
    /// Types a question to Ayla and sends it.
    func ask(_ question: String) {
        waitFor(chatField, timeout: 20).tap()
        chatField.typeText(question)
        tap("Versturen")
    }
}
