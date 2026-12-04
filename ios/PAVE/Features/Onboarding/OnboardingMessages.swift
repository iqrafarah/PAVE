import Foundation

enum OnboardingMessages {
    static let invitation = "Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden."
    static let yes = "Ja, graag"
    static let no = "Nee, bedankt"
    static let restart = "Uitleg opnieuw bekijken"
    static let restartQuestion = "Wil je de uitleg opnieuw bekijken?"
    static let restartExplanation = "Ayla laat je in veertien korte stappen zien waar je alles vindt in PAVE."
    static let restartConfirm = "Start uitleg"
    static let previous = "Vorige"
    static let next = "Volgende"
    static let skip = "Overslaan"
    static let finish = "Naar Ayla"
    static let retry = "Opnieuw proberen"
    static let loadFailed = "Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw."
    static let saveFailed = "Je keuze kon niet worden bewaard. Probeer het opnieuw."

    static let titles = [
        "Welkom bij PAVE",
        "Dit is Ayla",
        "Je gesprek met Ayla",
        "Stel je vraag",
        "De snelkoppelingen",
        "Menu en gesprekken",
        "Dit is je Kluis",
        "Dit zijn je vacatures",
        "Dit is je Plan",
        "Dit zijn je berichten",
        "Dit is je Profiel",
        "Dit zijn je instellingen",
        "Dit zijn je meldingen",
        "Beginnen met Ayla"
    ]
    static let descriptions = [
        "Hier bewaar je wat je hebt geleerd, maak je plannen en vind je werk. We laten je kort zien waar alles staat.",
        "Ayla is je assistent in PAVE. Ze denkt met je mee over vragen, werk en plannen.",
        "Vertel waar je hulp bij wilt, bijvoorbeeld werk zoeken of een plan maken. Je hoeft het niet perfect te zeggen.",
        "Typ hier je vraag. Met de paperclip voeg je een bestand toe.",
        "Hiermee open je snel je Kluis, Plan of Profiel.",
        "Hier open je het menu en je eerdere gesprekken.",
        "In je Kluis bewaar je je bewijs, zoals diploma’s en certificaten.",
        "Hier vind je vacatures die bij je passen en volg je je sollicitaties.",
        "Hier maak je een plan voor je volgende stap en vink je af wat klaar is.",
        "Hier lees en stuur je e-mails over je sollicitaties.",
        "Hier kies je wat je met wie deelt.",
        "Hier pas je je gegevens, kleur en meldingen aan.",
        "Hier zie je wat er nieuw is. Het cijfer bij de bel laat zien hoeveel je nog niet hebt gelezen.",
        "Kies een voorbeeldvraag om te beginnen, of stel zelf een vraag."
    ]
    static let starterQuestions = [
        "Help me ontdekken welke opleiding of welk werk bij me past.",
        "Hoe maak ik een plan voor mijn volgende stap?",
        "Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?"
    ]
    static let extraTargets: [Int: [String]] = [5: ["ayla-menu"]]
    static let targets: [String?] = [nil, "ayla", nil, "ayla-composer", "ayla-shortcuts", "ayla-history", "vault", "vacancies", "plan", "messages", "profile", "settings", "notifications", nil]
}
