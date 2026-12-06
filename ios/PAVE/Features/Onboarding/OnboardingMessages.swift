import Foundation

/// The texts of the introduction. The web has the same ones in `aylaOnboarding.ts`; a test checks they match.
enum OnboardingMessages {
    static let invitation = "Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden."
    static let yes = "Ja, graag"
    static let no = "Nee, bedankt"
    static let restart = "Uitleg opnieuw bekijken"
    static let restartQuestion = "Wil je de uitleg opnieuw bekijken?"
    static let restartExplanation = "Ayla laat je in een paar korte stappen zien waar je alles vindt in PAVE."
    static let restartConfirm = "Start uitleg"
    static let previous = "Vorige"
    static let next = "Volgende"
    static let skip = "Overslaan"
    static let finish = "Naar Ayla"
    static let retry = "Opnieuw proberen"
    static let loadFailed = "Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw."
    static let saveFailed = "Je keuze kon niet worden bewaard. Probeer het opnieuw."

    /// First the button that opens and closes the menu, then the menu from top to bottom: search and the bell at the
    /// top, then the places, then your profile with Instellingen. Each step opens its page.
    /// It ends with example questions. The web has the same steps.
    static let titles = [
        "Welkom bij PAVE",
        "Het menu",
        "Zoeken",
        "Meldingen",
        "Ayla",
        "Gesprekken",
        "Kluis",
        "Vacatures",
        "Plan",
        "Berichten",
        "Profiel",
        "Instellingen",
        "Beginnen met Ayla"
    ]
    static let descriptions = [
        "Je eigen plek voor wat je kunt, voor werk en voor je volgende stap. Jij bepaalt wie wat ziet.",
        "Met deze knop open en sluit je het menu. Daarin vind je alle onderdelen van PAVE, die we nu langslopen.",
        "Vind je gesprekken, bewijs, documenten en afbeeldingen snel terug, allemaal op één plek.",
        "Bij de bel zie je nieuws over je bewijs, sollicitaties en berichten. Het cijfer toont wat je nog niet las.",
        "Ayla is je assistent. Stel je vraag in je eigen woorden; met de paperclip voeg je een bestand toe.",
        "Open je eerdere gesprekken met Ayla, of begin met het potlood een nieuw gesprek.",
        "Bewaar diploma’s, certificaten en werkervaring. Met de plus voeg je iets toe; Ayla vult het in, jij controleert het.",
        "Ayla zoekt vacatures die bij je passen. Bewaar wat je aanspreekt en volg je sollicitaties op één plek.",
        "Maak van een doel kleine, haalbare stappen en vink af wat klaar is. Ayla kan stappen voorstellen.",
        "Koppel je iCloud-mail en mail met werkgevers vanuit PAVE. Antwoorden komen hier binnen.",
        "Jij bepaalt wat je deelt en met wie. Je ziet wie je gegevens bekeek en stopt met delen wanneer je wilt.",
        "Je vindt ze via je profiel onderin het menu. Pas er je kleur, taal en meldingen aan, of start deze uitleg opnieuw.",
        "Kies een voorbeeldvraag om te beginnen, of stel zelf een vraag."
    ]
    /// The place that lights up; nil puts the card in the middle.
    static let targets: [String?] = [
        nil,
        "menu-button",
        "search",
        "notifications",
        "ayla",
        "chats",
        "vault",
        "vacancies",
        "plan",
        "messages",
        "profile",
        "settings",
        nil
    ]
    /// The example questions on the last step; choosing one starts a new chat with it ready to send.
    static let starterQuestions = [
        "Help me ontdekken welke opleiding of welk werk bij me past.",
        "Hoe maak ik een plan voor mijn volgende stap?",
        "Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?"
    ]

    static func stepLabel(_ step: Int) -> String { "Stap \(step + 1) van \(titles.count)" }
}
