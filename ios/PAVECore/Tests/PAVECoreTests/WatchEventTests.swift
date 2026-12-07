import Foundation
import Testing
@testable import PAVECore

struct WatchEventTests {
    @Test func eventsGoOverAndComeBackTheSame() throws {
        let events: [WatchEvent] = [
            .look(who: "Sanne de Vries", what: "Sollicitatie Kade"),
            .invitation(id: "a", employer: "Jumbo", vacancy: "Planning", at: Date(timeIntervalSince1970: 1_800_000_000)),
            .standTip(employer: "OGD", line: "Zoekt: Traineeship IT"),
            .handoff(title: "Je cv voor Kade", detail: "Staat klaar op je iPhone"),
            .plan(name: "Scrum halen", done: 1, total: 4, current: "Cursus kiezen"),
        ]
        for event in events {
            let data = try #require(event.data)
            #expect(WatchEvent.from([WatchEvent.key: data]) == event)
        }
        #expect(WatchEvent.plan(name: "x", done: 0, total: 1, current: nil).taps == false)
        #expect(WatchEvent.look(who: "x", what: "y").taps)
    }

    @Test func requestsFromTheWatchReadBack() {
        let request = WatchRequest.actions([AylaAppAction("markPlanStep", value: "done", target: "Cursus kiezen")])
        #expect(WatchRequest.from(request.message) == request)
        #expect(WatchRequest.from(["other": 1]) == nil)
    }

    @Test func whatAylaKnowsGoesToTheWristQuietlyAndBackAsTheAppState() throws {
        let event = WatchEvent.aylaContext(plans: ["Security engineer (1 van 5 stappen, nu: Zoek een cursus)"], invitations: [], applications: ["iOS developer bij Appwerk, concept"])
        #expect(!event.taps)
        let data = try #require(event.data)
        let back = try #require(WatchEvent.from([WatchEvent.key: data]))
        #expect(back == event)
        let app = try #require(back.aylaApp)
        #expect(app.plans == ["Security engineer (1 van 5 stappen, nu: Zoek een cursus)"])
        #expect(app.invitations == nil)
        #expect(app.applications == ["iOS developer bij Appwerk, concept"])
        #expect(WatchEvent.plan(name: "Plan", done: 1, total: 3, current: nil).aylaApp == nil)
    }

    @Test func readingEvidenceForTheWristGoesAndComesBack() throws {
        let request = WatchRequest.readEvidence(title: "Propedeuse HBO-ICT")
        #expect(WatchRequest.from(request.message) == request)
        let answer = WatchReadEvidence(files: [try #require(AylaAttachment(name: "cijferlijst.pdf", text: "Programmeren 1: 8,0"))])
        let data = try JSONEncoder().encode(answer)
        #expect(try JSONDecoder().decode(WatchReadEvidence.self, from: data) == answer)
        #expect(WatchReadEvidence(problem: "Niet gevonden").files.isEmpty)
    }
}

