import PAVECore

/// The words for what Ayla does in the app: the line you follow while she does it, and what she says once you said
/// Ja to something that asks first.
enum AylaActionWords {
    /// "Donker aanzetten", "Map Stages openen": one action as a step.
    static func doing(_ action: AylaAppAction) -> String {
        let target = action.target ?? ""
        let value = action.value ?? ""
        let onOff = action.isOn == false ? "uitzetten" : "aanzetten"
        switch action.kind {
        case "openSettingsPage": return "Instellingen openen"
        case "openMemory": return "Openen wat Ayla onthoudt"
        case "openSavedVacancies": return "Bewaarde vacatures openen"
        case "openFolder": return "Map \(target) openen"
        case "openEvidence": return "\(target) openen"
        case "back": return "Een stap terug"
        case "close": return "Sluiten"
        case "newChat": return "Nieuwe chat starten"
        case "openChat": return "Chat over \(target) openen"
        case "renameChat": return "Chat \(value) noemen"
        case "pinChat": return action.isOn == false ? "Chat losmaken" : "Chat vastzetten"
        case "archiveChat": return "Chat archiveren"
        case "setChatExpiry": return "Verval van deze chat instellen"
        case "setTheme": return "Thema veranderen"
        case "setTextSize": return "Tekstgrootte aanpassen"
        case "setDisplayMode":
            switch value.lowercased() {
            case "dark": return "Donker aanzetten"
            case "light": return "Licht aanzetten"
            default: return "Licht of donker laten volgen"
            }
        case "setVaultLayout": return value.lowercased() == "list" ? "Kluis als lijst tonen" : "Kluis als raster tonen"
        case "setVoiceText": return "Tekst bij praten \(onOff)"
        case "setChatsInSearch": return "Chats in iPhone-zoeken \(onOff)"
        case "setAnimations": return "Animaties \(onOff)"
        case "setMemory": return "Onthouden \(onOff)"
        case "createFolder": return "Map \(value) maken"
        case "moveToFolder": return "\(target) in de map \(value) zetten"
        case "archiveEvidence": return "\(target) archiveren"
        case "allowAyla": return action.isOn == false ? "Toegang tot \(target) uitzetten" : "Toegang tot \(target) aanzetten"
        case "requestVerification": return "Formulier openen om \(target) te laten verifiëren"
        case "openVacancy": return "Vacature openen"
        case "saveVacancy": return "Vacature bewaren"
        case "deleteChat": return "Chat verwijderen"
        case "deleteEvidence": return "\(target) verwijderen"
        case "deletePlan": return "Plan \(target) verwijderen"
        case "readEvidence": return "In de bestanden van \(target) kijken"
        case "signOut": return "Uitloggen"
        case "forgetAll": return "Alles vergeten"
        case "openNotifications": return "Meldingen openen"
        case "openApplications": return "Sollicitaties openen"
        case "openApplication": return "Sollicitatie \(target) openen"
        case "showShares": return "Laten zien wat je deelt"
        case "openProject": return "Project \(target) openen"
        case "setFontStyle": return "Lettertype veranderen"
        case "setLanguage": return "Taal veranderen"
        case "restoreEvidence": return "\(target) terugzetten"
        case "addSkill": return "\(value) bij \(target) zetten"
        case "openPlan": return "Plan \(target) openen"
        case "workOnPlan": return "Verder met plan \(target)"
        case "addPlanStep": return "Stap \(value) toevoegen"
        case "markPlanStep": return value == "done" ? "Stap \(target) afronden" : "Stap \(target) bijwerken"
        case "renamePlanStep": return "Stap \(target) hernoemen"
        case "describePlanStep": return "Omschrijving van stap \(target) aanpassen"
        case "linkPlanToProject": return value.lowercased() == "none" ? "Plan \(target) losmaken van het project" : "Plan \(target) aan project \(value) koppelen"
        case "addToCalendar": return "\(target) in je agenda zetten"
        case "makeVacancyPlan": return "Plan voor de vacature maken"
        case "startPractice": return target.isEmpty ? "Oefengesprek starten" : "Oefengesprek voor \(target) starten"
        case "setApplicationStatus": return "Status van \(target) bijwerken"
        case "shareWith": return "Delen met \(value) klaarzetten"
        case "stopSharing": return "Delen met \(value) openen"
        case "makeSelection": return "Selectie \(value) klaarzetten"
        case "answerInvitation": return action.isOn == false || value.lowercased() == "no" ? "\(target) laten weten dat je niet kunt" : "\(target) laten weten dat je komt"
        case "addTalkToCalendar": return "Gesprek bij \(target) in je agenda zetten"
        case "editEvidence": return "Formulier openen om \(target) aan te passen"
        case "attachToEvidence": return "Bestand bij \(target) zetten"
        case "addProjectSource": return "\(target) als bron van het project toevoegen"
        case "linkEvidenceToStep": return "\(value) aan stap \(target) koppelen"
        case "setStepDue": return ["none", "geen"].contains(value.lowercased()) ? "Deadline van stap \(target) weghalen" : "Deadline voor stap \(target) zetten"
        case "moveStep": return "Stap \(target) verplaatsen"
        case "openMail": return target.isEmpty ? "Mail openen" : "Mail van \(target) openen"
        case "writeMail": return "Nieuwe mail klaarzetten"
        case "replyMail": return "Antwoord aan \(target) klaarzetten"
        case "summarizeMail": return "Mail samenvatten"
        case "removePlanStep": return "Stap \(target) weghalen"
        default: return "Iets in de app doen"
        }
    }

    static func done(_ actions: [AylaAppAction]) -> String {
        let words = actions.filter(\.needsConfirmation).map { action in
            switch action.kind {
            case "deleteChat": AylaMessages.actionDeletedChat
            case "deleteEvidence": AylaMessages.actionDeletedEvidence(action.target ?? "het")
            case "deletePlan": AylaMessages.actionDeletedPlan(action.target ?? "")
            case "readEvidence": AylaMessages.actionReadsFiles(action.target ?? "")
            case "forgetAll": AylaMessages.actionForgotAll
            case "signOut": AylaMessages.actionSignsOut
            case "allowAyla": AylaMessages.actionAllowed(action.target ?? "het")
            default: AylaMessages.actionDone
            }
        }
        return words.isEmpty ? AylaMessages.actionDone : words.joined(separator: " ")
    }
}
