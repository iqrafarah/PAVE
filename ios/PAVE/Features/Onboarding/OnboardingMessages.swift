import Foundation

enum OnboardingMessages {
    static let invitation = "Wil je een korte uitleg over PAVE? Ik laat je zien waar je alles kunt vinden."
    static let yes = "Ja, graag"
    static let no = "Nee, bedankt"
    static let restart = "Uitleg opnieuw bekijken"
    static let restartQuestion = "Wil je de uitleg opnieuw bekijken?"
    static let restartExplanation = "AYLA laat je in veertien stappen zien waar je alles kunt vinden in PAVE, hoe de chat werkt en hoe je je eerste vraag stelt."
    static let restartConfirm = "Start uitleg"
    static let previous = "Vorige"
    static let next = "Volgende"
    static let skip = "Overslaan"
    static let finish = "Naar AYLA"
    static let retry = "Opnieuw proberen"
    static let loadFailed = "Je keuze voor de uitleg kon niet worden opgehaald. Probeer het opnieuw."
    static let saveFailed = "Je keuze kon niet worden bewaard. Probeer het opnieuw."

    static let titles = [
        "Welkom bij PAVE",
        "Dit is AYLA",
        "Je gesprek met AYLA",
        "Stel je vraag",
        "De snelkoppelingen",
        "Je eerdere gesprekken",
        "Dit is je Kluis",
        "Dit zijn je vacatures",
        "Dit is je Plan",
        "Dit zijn je berichten",
        "Dit is je Profiel",
        "Dit zijn je instellingen",
        "Dit zijn je meldingen",
        "Beginnen met AYLA"
    ]
    static let descriptions = [
        "In PAVE verzamel je jouw ontwikkelgegevens, maak je plannen en ontdek je kansen voor studie en werk. We laten je kort zien waar je alles kunt vinden.",
        "AYLA is je AI-assistent binnen PAVE. Ze helpt je met vragen, inspiratie en persoonlijke suggesties op basis van jouw doelen en gegevens.",
        "Vertel waar je hulp bij wilt, bijvoorbeeld een opleiding kiezen, werk zoeken of een plan maken. Je hoeft je vraag niet perfect te formuleren.",
        "Typ hier je vraag en verstuur hem met de verzendknop. Je kunt doorvragen op het antwoord van AYLA. Met de paperclip voeg je een bestand toe. Via de knoppen bij de chat kun je ook bewijs uit je Kluis of een plan toevoegen.",
        "Met deze snelkoppelingen open je direct je Kluis, Plan of Profiel. In je Kluis bewaar je bewijs, in Plan werk je aan je doelen en via Profiel kies je wat je deelt.",
        "Via de knoppen bovenaan open je het menu of de chatgeschiedenis. Zo vind je eerdere gesprekken terug en kun je een nieuw gesprek beginnen.",
        "Hier bewaar je certificaten, bewijsstukken en andere ontwikkelgegevens. Zo heb je alles op één plek en kun je snel terugvinden wat je nodig hebt.",
        "Hier vind je vacatures die bij je passen. Bewaar interessante vacatures en houd je sollicitaties bij. Zo zie je welke kansen je wilt volgen en hoe je sollicitaties ervoor staan.",
        "In Plan werk je gericht toe naar een doel, zoals een opleiding of sollicitatie. Je kunt hier stappen aanmaken en je voortgang bijhouden.",
        "Hier kun je e-mails sturen naar en ontvangen van werkgevers en sollicitanten. Zo houd je contact en vind je gesprekken over sollicitaties op één plek terug.",
        "In je profiel beheer je welke informatie je over jezelf laat zien. Zo bepaal je zelf wat je deelt en hoe je jezelf presenteert.",
        "Via de instellingen kun je jouw PAVE-omgeving personaliseren. Denk aan voorkeuren, meldingen en hoe jouw dashboard eruitziet.",
        "Hier vind je updates over je gesprekken, werk en bewijs. Open een melding om te lezen wat er is gebeurd of welke actie je kunt uitvoeren. Het cijfer bij de bel laat zien hoeveel meldingen je nog niet hebt gelezen.",
        "AYLA helpt je op weg met je volgende stap. Kies een voorbeeldvraag om klaar te zetten in de chat. Je kunt de vraag daar aanpassen en versturen, of zelf iets vragen."
    ]
    static let starterQuestions = [
        "Help me ontdekken welke opleiding of welk werk bij me past.",
        "Hoe maak ik een plan voor mijn volgende stap?",
        "Wat kan ik in mijn kluis bewaren om te laten zien wat ik kan?"
    ]
    static let targets: [String?] = [nil, "ayla", nil, "ayla-composer", "ayla-shortcuts", "ayla-history", "vault", "vacancies", "plan", "messages", "profile", "settings", "notifications", nil]
}
