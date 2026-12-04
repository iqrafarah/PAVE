import PAVECore
import SwiftUI

/// Vacancies from the menu: what Ayla found last, what you kept, and your applications, each a tab. A vacancy and an
/// application open here, and closing them comes back here; asking Ayla or practising goes on in the chat.
struct VacanciesScreen: View {
    let model: AylaChatModel
    let onShowMenu: (() -> Void)?
    let onRequest: (AylaChatModel.VacancyRequest) -> Void

    @State private var tab = VacancyList.Tab.found
    @State private var opened: Vacancy?
    @State private var application: ApplicationStudioModel?
    @State private var reload = 0
    @State private var isOpening = false
    @State private var openFailed = false
    @Environment(VaultModel.self) private var vault: VaultModel?
    @Environment(ProfileModel.self) private var profile: ProfileModel?

    private var latest: (vacancies: [Vacancy], search: VacancySearch?, usedData: [AylaVaultCategory]) { model.latestVacancySearch }

    /// What the compass looks at: what Ayla found last, what you kept and what you apply for.
    private var compassVacancies: [Vacancy] {
        model.savedVacancies.map(\.vacancy) + ApplicationStore().all().map(\.vacancy) + latest.vacancies
    }

    private var compass: SkillCompass.Result { SkillCompass.build(vacancies: compassVacancies, items: vault?.items ?? []) }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text(AylaMessages.vacanciesPageHint)
                        .textStyle(.bodyMedium)
                        .foregroundStyle(Color.inkMuted)
                    if compass.vacancyCount > 0 {
                        NavigationLink {
                            SkillCompassView(
                                compass: compass,
                                vacancyAsking: { skill in compassVacancies.first { $0.skillGap.contains { $0.skill.caseInsensitiveCompare(skill) == .orderedSame } } },
                                onAskAyla: model.isAvailable ? { skill, vacancy in onRequest(.askGap(skill, vacancy)) } : nil
                            )
                        } label: {
                            SkillCompassCard(compass: compass)
                        }
                        .buttonStyle(.pave)
                    }
                    VacancyList(
                        vacancies: latest.vacancies, model: model, tab: $tab, search: latest.search, usedData: latest.usedData,
                        foundEmptyMessage: AylaMessages.vacancyFoundEmptyOnPage,
                        onOpenApplication: openApplication,
                        reload: reload,
                        onOpen: { opened = $0 },
                        onAsk: { onRequest(.ask($0)) }
                    )
                    .onboardingElement("vacancies-results")
                    if tab == .found, latest.vacancies.isEmpty, model.isAvailable {
                        PavePrimaryButton(title: AylaMessages.vacancySearchWithAyla) { onRequest(.search) }
                            .onboardingElement("vacancies-search")
                            .frame(maxWidth: 420)
                            .frame(maxWidth: .infinity)
                    }
                }
                .padding(.horizontal, 24)
                .padding(.top, 12)
                .padding(.bottom, 24)
                .frame(maxWidth: 1080, alignment: .leading)
                .frame(maxWidth: .infinity)
            }
            .scrollIndicators(.hidden)
            .background(Color.canvas.ignoresSafeArea())
            .mainScreenToolbar(MainDestination.vacancies.title, onShowMenu: onShowMenu)
            .pageOnboardingReady(.vacancies, available: tab == .found && latest.vacancies.isEmpty && model.isAvailable ? ["vacancies-search"] : [])
            // Knopmodus: the tab changes as you swipe; swipe through its vacancies and press to open one; a press
            // without a choice lets Ayla search.
            .cameraControlMenus("vacancies", menus: cameraMenus, press: model.isAvailable ? { onRequest(.search) } : nil, pressTitle: "zoeken met Ayla")
            // An application opens as a page here, next to the menu on a wide screen, with back instead of a cross.
            .navigationDestination(isPresented: Binding(get: { application != nil }, set: { if !$0 { application = nil } })) {
                if let studio = application {
                    ApplicationStudioView(
                        model: studio, photo: profile?.avatar, isPushed: true,
                        onClose: { application = nil },
                        onTask: { task in
                            let vacancy = studio.draft.vacancy
                            application = nil
                            onRequest(.applicationTask(task, vacancy))
                        }
                    )
                    .toolbar(.hidden, for: .navigationBar)
                    .navigationBarBackButtonHidden()
                }
            }
            .navigationDestination(item: $opened) { vacancy in
                VacancyDetail(
                    vacancy: vacancy,
                    isSaved: model.isSaved(vacancy),
                    onToggleSave: model.canSaveVacancies ? { model.toggleSaved(vacancy) } : nil,
                    onAsk: model.isAvailable ? { onRequest(.ask(vacancy)) } : nil,
                    onAskGap: model.isAvailable ? { onRequest(.askGap($0, vacancy)) } : nil,
                    actions: VacancyActions(
                        isChosen: false, showsCompare: false, usesAyla: model.isAvailable,
                        // Applying stays on this page, so closing the studio comes back to the vacancy.
                        onTask: { $0 == .prepare ? openApplication(vacancy) : onRequest(.task($0, vacancy)) },
                        onToggleCompare: {}
                    )
                )
            }
        }
        .overlay {
            if isOpening {
                ProgressView()
                    .controlSize(.large)
                    .padding(24)
                    .background(.regularMaterial, in: .rect(cornerRadius: 16))
                    .transition(.opacity)
            }
        }
        .animation(.easeOut(duration: 0.2), value: isOpening)
        .alert(ApplyMessages.openFailed, isPresented: $openFailed) {
            Button("OK", role: .cancel) {}
        }
        .onChange(of: model.opensApplications, initial: true) { _, opens in
            guard opens else { return }
            model.opensApplications = false
            tab = .applications
        }
        .onChange(of: application == nil) { _, isClosed in
            if isClosed { reload += 1 }
        }
    }

    /// The studio opens over this page, so closing it comes back here and not to the chat.
    private var cameraMenus: [CameraMenu] {
        let tabs: [(VacancyList.Tab, String)] = [(.found, AylaMessages.vacancyFound), (.saved, AylaMessages.vacancySavedLabel), (.applications, AylaMessages.vacancyApplicationsTab)]
        var menus = [CameraMenu(
            id: "vacancies-tab", title: "Tabblad", symbol: "square.stack", items: tabs.map(\.1),
            selected: tabs.firstIndex { $0.0 == tab } ?? 0,
            onSwipe: { index in if tabs.indices.contains(index) { withAnimation(.snappy(duration: 0.2)) { tab = tabs[index].0 } } }
        )]
        let shown: [Vacancy] = switch tab {
        case .found: latest.vacancies
        case .saved: model.savedVacancies.map(\.vacancy)
        case .applications: ApplicationStore().all().map(\.vacancy)
        }
        if !shown.isEmpty {
            let isApplications = tab == .applications
            menus.append(CameraMenu(
                id: "vacancies-list", title: MainDestination.vacancies.title, symbol: "briefcase",
                items: shown.prefix(25).map { "\($0.title) · \($0.company)" }, keys: shown.prefix(25).map(\.id),
                onPress: { index in
                    guard shown.indices.contains(index) else { return }
                    if isApplications { openApplication(shown[index]) } else { opened = shown[index] }
                },
                pressTitle: "openen"
            ))
        }
        return menus
    }

    private func openApplication(_ vacancy: Vacancy) {
        guard let vault else { return onRequest(.application(vacancy)) }
        guard !isOpening else { return }
        isOpening = true
        PaveHaptics.tap(.medium)
        Task {
            defer { isOpening = false }
            let studio = await ApplicationStudioModel.open(for: vacancy, vault: vault, profile: profile, firstName: model.firstName, service: model.service)
            // Without the vault the CV would be empty; better to say so than to open it.
            if case .failed = vault.state { openFailed = true } else { application = studio }
        }
    }
}
