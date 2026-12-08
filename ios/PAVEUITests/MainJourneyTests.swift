import XCTest

/// Route 1, the main journey of Ravi (docs/test.md): signing in, filling the vault, finding a vacancy with Ayla, looking
/// at it, and opening the CV maker for it from the chat.
final class MainJourneyTests: E2ETestCase {
    func testFromVaultToVacancyToCV() throws {
        let account = try E2EAccount.make("journey")
        signIn(account)

        step("Werkervaring in de kluis gezet") {
            tap("Kluis")
            addEvidence(title: "Teamleider avondploeg", organisation: "PLUS Retail", description: "Ik plan de avonddiensten en werk nieuwe collega's in.")
        }
        step("Terug in het gesprek met Ayla") {
            closeSheet()
            waitFor(chatField, timeout: 15)
        }
        step("Ayla gevraagd om vacatures") {
            ask("Zoek een vacature als planner in Breda")
        }
        step("Ayla vond vacatures; de kaart blijft in de chat") {
            waitFor(button("3 vacatures gevonden"), timeout: 60)
            XCTAssertFalse(button("Bekijken").exists, "Het vacaturescherm hoort pas te openen na een tik op de kaart")
        }
        step("Vacatures geopend") {
            // Ayla's steps tick off and go 4 seconds after the search (finishSearchSteps), so whether they are still
            // there depends on how fast the simulator is. What matters: the conversation keeps room for them, so the
            // card never sits under them and can be tapped.
            let card = waitFor(button("3 vacatures gevonden"))
            XCTAssertTrue(card.isHittable, "De kaart hoort tikbaar te zijn, niet onder Ayla's stappen")
            card.tap()
            waitFor(anyContaining("Planner logistiek"), timeout: 15)
            waitFor(button("Bekijken"))
        }
        step("Vacature bekeken") {
            button("Bekijken").tap()
            waitFor(anyContaining("Kade Logistiek"), timeout: 15)
        }
        step("Terug in het gesprek, Ayla vraagt nog om de kluis") {
            closeSheet()
            waitFor(button("Nee"), timeout: 15)
        }
        step("Nee op de kluis, dan kan Ravi verder typen") {
            tap("Nee")
            waitFor(textContaining("dan kijk ik niet in je kluis"), timeout: 45)
            waitFor(chatField, timeout: 15)
        }
        step("Ayla gevraagd om een cv voor die vacature") {
            ask("Maak een cv voor de vacature bij Kade Logistiek")
        }
        step("Ayla opent de cv-maker") {
            waitFor(textContaining("Ik open de cv-maker voor Planner logistiek bij Kade Logistiek"), timeout: 45)
            waitFor(anyContaining("Solliciteren bij Kade Logistiek"), timeout: 30)
        }
        step("Een ontwerp kiezen") {
            waitFor(anyContaining("Kies een ontwerp"), timeout: 15)
        }
    }
}

extension E2ETestCase {
    /// Adds evidence without a file in the vault that is open: the four steps of "Bewijs toevoegen", up to Afronden.
    func addEvidence(title: String, organisation: String, description: String) {
        tap("Toevoegen", timeout: 20)
        tap("Bewijs toevoegen")
        tap("Voeg een ervaring toe zonder bestand", timeout: 20)
        waitFor(input("Titel"), timeout: 15)
        fill("Titel", with: title)
        fill("Organisatie / school", with: organisation)
        fill("Beschrijving", with: description)
        tap("Periode")
        let current = app.switches["Ik doe dit nog"]
        if current.waitForExistence(timeout: 5) { current.tap() }
        tap("Klaar")
        for _ in 0..<3 where button("Volgende").waitForExistence(timeout: 5) {
            button("Volgende").tap()
        }
        waitFor(button("Toevoegen"), timeout: 15).tap()
        tap("Afronden", timeout: 20)
        waitFor(text(title), timeout: 20)
    }

    /// Closes the page that lies over the chat, as a person swipes it down by its handle.
    func closeSheet() {
        let handle = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Handgreep")).firstMatch
        if handle.waitForExistence(timeout: 5) {
            let start = handle.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            start.press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.98)))
        } else {
            app.swipeDown(velocity: .fast)
        }
        Thread.sleep(forTimeInterval: 1)
    }
}
