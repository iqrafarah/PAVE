import PAVECore
import SwiftUI

/// A vacancy in Ayla's results (Figma frame "Vacatures"): who, where and what it pays, how many of the skills she
/// found fit you, and the bookmark in the corner. Tapping the card opens the vacancy in the same panel.
struct VacancyCard: View {
    let vacancy: Vacancy
    var tint = Color.cardTintRose
    var isSaved = false
    var onOpen: (() -> Void)?
    /// Nil when vacancies cannot be kept (yet).
    var onToggleSave: (() -> Void)?
    var onAsk: (() -> Void)?
    /// While vacancies are picked to compare: whether this one is picked. Nil when nothing is being compared.
    var compareChoice: Bool?

    /// The tints in the order Figma uses them for a list of cards.
    static let tints: [Color] = [.cardTintRose, .cardTintGreen, .cardTintLavender, .cardTintApricot, .cardTintLime]

    private var hasFit: Bool { !vacancy.matches.isEmpty || !vacancy.skillGap.isEmpty }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button { onOpen?() } label: {
                VStack(alignment: .leading, spacing: 14) {
                    VacancyHeader(vacancy: vacancy)
                        // Room for the bookmark in the corner.
                        .padding(.trailing, onToggleSave == nil ? 18 : 40)
                    if hasFit {
                        VStack(alignment: .leading, spacing: 8) {
                            HStack(spacing: 8) {
                                Text(AylaMessages.vacancyFitCount(vacancy.matches.count, of: vacancy.matches.count + vacancy.skillGap.count))
                                    .textStyle(.caption)
                                    .foregroundStyle(Color.ink)
                                Spacer(minLength: 0)
                                if let percent = vacancy.matchPercent {
                                    VacancyMatchBadge(percent: percent)
                                }
                            }
                            VacancySkillChips(matches: vacancy.matches, gaps: vacancy.skillGap)
                        }
                        .padding(.trailing, 18)
                    }
                }
                .contentShape(.rect)
            }
            .buttonStyle(.pave)
            .disabled(onOpen == nil)
            .accessibilityHint("Opent de vacature")

            // Opening the vacancy is the first thing to do with it; asking Ayla comes next to it.
            HStack(spacing: 8) {
                if let onOpen {
                    Button(action: onOpen) {
                        HStack(spacing: 6) {
                            Text(AylaMessages.vacancyView)
                                .textStyle(.chip)
                            Image(.iconChevronRightSolid)
                                .renderingMode(.template)
                                .resizable()
                                .scaledToFit()
                                .paveIconFrame(11)
                                .accessibilityHidden(true)
                        }
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 38)
                        .background(Color.paveAccentFill, in: .capsule)
                        .frame(minHeight: 44)
                        .contentShape(.rect)
                    }
                    .buttonStyle(.pave)
                    .accessibilityHint("Opent de vacature")
                }
                if let onAsk {
                    VacancyAskButton(action: onAsk)
                }
            }
        }
        .padding(.leading, 13)
        .padding(.bottom, 11)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background { FigmaCardGradient(tint: tint, start: UnitPoint(x: 0.97, y: 1.08), end: UnitPoint(x: 0.03, y: -0.08)) }
        .clipShape(.rect(cornerRadius: 17))
        .overlay { RoundedRectangle(cornerRadius: 17).strokeBorder(compareChoice == true ? Color.paveAccent : Color.cardBorder, lineWidth: compareChoice == true ? 2.5 : 1) }
        .overlay(alignment: .topLeading) {
            if let compareChoice {
                CompareMark(isChosen: compareChoice)
                    .offset(x: -6, y: -6)
            }
        }
        .accessibilityAddTraits(compareChoice == true ? .isSelected : [])
        .overlay(alignment: .topTrailing) {
            if let onToggleSave {
                VacancySaveButton(isSaved: isSaved, action: onToggleSave)
                    .padding(.top, 6)
                    .padding(.trailing, 6)
            }
        }
    }
}

/// The circle on a card while comparing: empty when it can be picked, a check when it is picked.
private struct CompareMark: View {
    let isChosen: Bool

    var body: some View {
        Circle()
            .fill(isChosen ? Color.paveAccentFill : Color.panel)
            .frame(width: 26, height: 26)
            .overlay {
                if isChosen {
                    Image(.iconCheckBadgeSolid)
                        .renderingMode(.template)
                        .resizable()
                        .scaledToFit()
                        .paveIconFrame(14)
                        .foregroundStyle(Color.white)
                } else {
                    Circle().strokeBorder(Color.inkMuted.opacity(0.6), lineWidth: 1.5)
                }
            }
            .shadow(color: .black.opacity(0.1), radius: 3, y: 1)
            .accessibilityHidden(true)
    }
}

#Preview {
    VacancyCard(
        vacancy: Vacancy(
            id: "1", title: "IT-coördinator", company: "Voorbeeld BV", city: "Eindhoven", employment: .fullTime,
            salary: .init(min: 33600, max: 40800, period: .year, isEstimate: false), url: URL(string: "https://www.adzuna.nl"), source: .adzuna,
            matches: [.init(skill: "React", requirement: "Ervaring met React is een pre")],
            skillGap: [.init(skill: "Scrum-certificaat", requirement: "Je hebt een Scrum-certificaat (PSM I)")]
        ),
        onOpen: {}, onToggleSave: {}, onAsk: {}
    )
    .padding(.horizontal, 25)
}
