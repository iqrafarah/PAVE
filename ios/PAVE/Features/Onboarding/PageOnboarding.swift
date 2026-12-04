import Foundation

struct PageOnboardingStep: Equatable {
    let title: String
    let text: String
    let target: String?
    var optional = false
}

struct PageOnboarding {
    let destination: MainDestination
    let steps: [PageOnboardingStep]

    static let finish = "Klaar"
    static let restartNote = "Ook de uitleg bij elke pagina wordt opnieuw beschikbaar."
    static let pages: [PageOnboarding] = [
        PageOnboarding(destination: .vault, steps: [
            .init(title: "Je Kluis", text: "De Kluis is je eigen plek voor bewijs: diploma’s, certificaten, projecten en werkervaring. Open een bewijsstuk om het te bekijken.", target: nil),
            .init(title: "Mappen", text: "Met mappen houd je overzicht. Open een map om alleen dat bewijs te zien. Een bewijsstuk verplaats je naar een andere map.", target: "vault-folders"),
            .init(title: "Bewijs toevoegen", text: "Tik op Toevoegen voor een nieuw bewijsstuk. Ayla kan de gegevens voor je invullen. Kies Map aanmaken voor een nieuwe map.", target: "vault-add"),
            .init(title: "Terugvinden", text: "Filter op Status en Bron, kies de volgorde, zoek met het vergrootglas of wissel tussen tegels en lijst.", target: "vault-filters")
        ]),
        PageOnboarding(destination: .vacancies, steps: [
            .init(title: "Vacatures", text: "Hier staan gevonden vacatures, je bewaarde vacatures en je sollicitaties. Ayla helpt je zoeken.", target: nil),
            .init(title: "Drie lijsten", text: "Wissel tussen Gevonden, Bewaard en Sollicitaties.", target: "vacancies-tabs"),
            .init(title: "Zoeken met Ayla", text: "Vertel Ayla welk werk je zoekt. De resultaten komen bij Gevonden.", target: "vacancies-search", optional: true),
            .init(title: "Open een vacature", text: "Bekijk de functie, bewaar hem of begin met solliciteren.", target: "vacancies-results", optional: true)
        ]),
        PageOnboarding(destination: .plan, steps: [
            .init(title: "Je Plan", text: "Een plan is een doel met stappen, zoals solliciteren of een opleiding starten.", target: nil),
            .init(title: "Nieuw plan", text: "Geef je doel een naam. Voeg zelf stappen toe of vraag Ayla om voorstellen.", target: "plan-new", optional: true),
            .init(title: "Je plannen", text: "Open een plan en vink stappen af. Afgeronde plannen staan onder Voltooid.", target: "plan-list"),
            .init(title: "Hulp van Ayla", text: "Loop je vast? Vraag Ayla om je doel kleiner te maken of een stap voor te stellen.", target: "ayla-composer")
        ]),
        PageOnboarding(destination: .messages, steps: [
            .init(title: "Je berichten", text: "Hier staan je e-mailgesprekken met werkgevers bij elkaar.", target: nil),
            .init(title: "E-mail koppelen", text: "Koppel eerst je e-mailaccount om te kunnen lezen en sturen.", target: "messages-connect", optional: true),
            .init(title: "Nieuw bericht", text: "Tik op de plus om een e-mail te schrijven.", target: "messages-compose", optional: true),
            .init(title: "Zoeken", text: "Zoek in je gesprekken. Zet belangrijke gesprekken vast.", target: "messages-search", optional: true),
            .init(title: "Meer", text: "Hier markeer je alles als gelezen, vind je verwijderde berichten en beheer je je account.", target: "messages-more", optional: true)
        ]),
        PageOnboarding(destination: .profile, steps: [
            .init(title: "Je Profiel", text: "Jij kiest wat je met wie deelt, bijvoorbeeld met een werkgever.", target: nil),
            .init(title: "Delen", text: "Tik op delen om te kiezen wat je meestuurt en met wie.", target: "profile-card"),
            .init(title: "Selectie bewaren", text: "Bewaar een selectie voor een ontvanger, zodat je niet steeds opnieuw kiest.", target: "profile-selections", optional: true),
            .init(title: "Wat je deelt", text: "Zie wat nog toegankelijk is en wie je gegevens heeft bekeken.", target: "profile-sharing")
        ]),
        PageOnboarding(destination: .settings, steps: [
            .init(title: "Instellingen", text: "Hier maak je PAVE passend voor jou.", target: nil),
            .init(title: "Je account", text: "Pas je naam of foto aan, of log uit.", target: "settings-account"),
            .init(title: "Voorkeuren", text: "Kies kleur, weergave, taal en meldingen. Hier start je de uitleg opnieuw.", target: "settings-general"),
            .init(title: "Ayla en privacy", text: "Bekijk wat Ayla onthoudt en hoe lang je chats bewaard blijven.", target: "settings-privacy")
        ]),
        PageOnboarding(destination: .notifications, steps: [
            .init(title: "Je meldingen", text: "Hier zie je wat er nieuw is over gesprekken, werk en bewijs.", target: nil),
            .init(title: "Filteren", text: "Zoek, of kies Alles, Werk of Bewijs.", target: "notifications-filters"),
            .init(title: "Open een melding", text: "Tik op een melding om te lezen wat er is gebeurd of om te reageren.", target: "notifications-list"),
            .init(title: "Meer", text: "Markeer alles als gelezen of vind verwijderde meldingen terug.", target: "notifications-more")
        ])
    ]
}
