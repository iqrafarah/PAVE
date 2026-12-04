import Foundation

enum OnboardingMessages {
    static let invitation = "Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden."
    static let yes = "Ja, graag"
    static let no = "Nee, bedankt"
    static let restart = "Uitleg opnieuw bekijken"
    static let restartQuestion = "Wil je de uitleg opnieuw bekijken?"
    static let restartExplanation = "AYLA laat je in negen stappen zien waar je alles kunt vinden in PAVE en helpt je met je eerste vraag."
    static let restartConfirm = "Start uitleg"
    static let previous = "Vorige"
    static let next = "Volgende"
    static let skip = "Overslaan"
    static let finish = "Naar AYLA"
    static let retry = "Opnieuw proberen"
    static let loadFailed = "Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw."
    static let saveFailed = "Je keuze kon niet worden bewaard. Probeer het opnieuw."

    static let titles = ["Welkom bij PAVE", "Dit is AYLA", "Dit is je Kluis", "Dit zijn je vacatures", "Dit is je Plan", "Dit zijn je berichten", "Dit is je Profiel", "Dit zijn je instellingen", "Beginnen met AYLA"]
    static let descriptions = [
        "In PAVE verzamel je jouw ontwikkelgegevens, maak je plannen en ontdek je kansen voor studie en werk. We laten je kort zien waar je alles kunt vinden.",
        "AYLA is je AI-assistent binnen PAVE. Ze helpt je met vragen, inspiratie en persoonlijke suggesties op basis van jouw doelen en gegevens.",
        "Hier bewaar je certificaten, bewijsstukken en andere ontwikkelgegevens. Zo heb je alles op één plek en kun je snel terugvinden wat je nodig hebt.",
        "Hier vind je vacatures die bij je passen. Bewaar interessante vacatures en houd je sollicitaties bij. Zo zie je welke kansen je wilt volgen en hoe je sollicitaties ervoor staan.",
        "In Plan werk je gericht toe naar een doel, zoals een opleiding of sollicitatie. Je kunt hier stappen aanmaken en je voortgang bijhouden.",
        "Hier kun je e-mails sturen naar en ontvangen van werkgevers en sollicitanten. Zo houd je contact en vind je gesprekken over sollicitaties op één plek terug.",
        "In je profiel beheer je welke informatie je over jezelf laat zien. Zo bepaal je zelf wat je deelt en hoe je jezelf presenteert.",
        "Via de instellingen kun je jouw PAVE-omgeving personaliseren. Denk aan voorkeuren, meldingen en hoe jouw dashboard eruitziet.",
        "AYLA helpt je op weg met je volgende stap. Kies een voorbeeldvraag om klaar te zetten in de chat. Je kunt de vraag daar aanpassen en versturen, of zelf iets vragen."
    ]

    static let starterQuestions = [
        "Help me ontdekken welke opleiding of welk werk bij me past.",
        "Hoe maak ik een plan voor mijn volgende stap?",
        "Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?"
    ]

    static let targets: [MainDestination?] = [nil, .ayla, .vault, .vacancies, .plan, .messages, .profile, .settings, nil]
}
