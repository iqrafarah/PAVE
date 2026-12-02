import XCTest

/// Route 3: managing the vault. Adding evidence without a file, seeing its status, making a folder, deleting evidence.
final class VaultTests: E2ETestCase {
    func testAddEvidenceMakeFolderAndDelete() throws {
        let account = try E2EAccount.make("vault")
        signIn(account)

        step("De kluis is nog leeg") {
            tap("Kluis")
            waitFor(button("Toevoegen"), timeout: 20)
        }
        step("Bewijs toevoegen, zonder bestand") {
            tap("Toevoegen")
            tap("Bewijs toevoegen")
            tap("Voeg een ervaring toe zonder bestand", timeout: 20)
            waitFor(input("Titel"), timeout: 15)
        }
        step("Basis ingevuld") {
            fill("Titel", with: "Bijbaan Albert Heijn")
            fill("Organisatie / school", with: "Albert Heijn")
            fill("Beschrijving", with: "Ik help klanten in de winkel en vul de schappen.")
            tap("Periode")
            let current = app.switches["Ik doe dit nog"]
            if current.waitForExistence(timeout: 5) { current.tap() }
            tap("Klaar")
        }
        step("Documenten, vaardigheden en toestemming") {
            for _ in 0..<3 where button("Volgende").waitForExistence(timeout: 5) {
                button("Volgende").tap()
            }
            waitFor(button("Toevoegen"), timeout: 15)
        }
        step("Toegevoegd en meteen geopend, nog niet geverifieerd") {
            button("Toevoegen").tap()
            tap("Afronden", timeout: 20)
            waitFor(text("Bijbaan Albert Heijn"), timeout: 20)
            waitFor(anyContaining("Niet geverifieerd"), timeout: 15)
        }
        step("Terug in de kluis") {
            waitFor(app.buttons["BackButton"]).tap()
            waitFor(button("Toevoegen"), timeout: 15)
            waitFor(anyContaining("Bijbaan Albert Heijn"), timeout: 15)
        }
        step("Map Werk aangemaakt") {
            tap("Toevoegen")
            tap("Map aanmaken")
            fill("Naam van de map", with: "Werk")
            let create = app.buttons.matching(NSPredicate(format: "label == %@", "Map aanmaken"))
            waitFor(create.element(boundBy: create.count - 1)).tap()
            waitFor(text("Map aangemaakt"), timeout: 15)
        }
        step("In de nieuwe map, nog leeg") {
            tap("Naar de map")
            waitFor(anyContaining("Werk is nog leeg"), timeout: 15)
        }
        step("Bewijsstuk opnieuw geopend") {
            waitFor(app.buttons["BackButton"]).tap()
            waitFor(anyContaining("Bijbaan Albert Heijn"), timeout: 15).tap()
            waitFor(button("Meer"), timeout: 15)
        }
        step("Bewijsstuk verwijderd") {
            tap("Meer")
            tap("Verwijderen")
            let confirm = app.sheets.buttons["Verwijderen"].exists ? app.sheets.buttons["Verwijderen"] : app.buttons.matching(identifier: "Verwijderen").element(boundBy: 0)
            waitFor(confirm).tap()
            XCTAssertTrue(text("Bijbaan Albert Heijn").waitForNonExistence(timeout: 15), "Het bewijsstuk staat er nog")
        }
    }
}
