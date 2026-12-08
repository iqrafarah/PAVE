import PAVECore
import PhotosUI
import SwiftUI

/// The conversation with Ayla (Figma frames "Ayla"). Vacancies slide up in a panel on every screen size.
struct AylaChatScreen: View {
    @Bindable var model: AylaChatModel
    /// Nil when the menu is already on screen, on the inner display of iPhone Duo and on iPad.
    let onShowMenu: (() -> Void)?
    let onShowChats: () -> Void

    /// The navigation bar sits 4 pt higher than the header in Figma.
    private static let toolbarOffset: CGFloat = 4

    @Environment(\.paveReduceMotion) private var reduceMotion
    @Environment(\.shareFromAyla) private var shareFromAyla
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.hidesScreenButtons) private var hidesScreenButtons
    @Environment(VaultModel.self) private var vault: VaultModel?
    @Environment(AppState.self) private var appState
    @Environment(NotificationsModel.self) private var notifications: NotificationsModel?
    @Environment(ProfileModel.self) private var profile: ProfileModel?
    @Environment(PlanModel.self) private var plans: PlanModel?
    @Environment(OnboardingModel.self) private var onboarding: OnboardingModel?
    @Environment(\.openURL) private var openURL
    @Environment(SharingModel.self) private var sharing: SharingModel?
    @Environment(EmailModel.self) private var email: EmailModel?
    @Environment(\.openPlan) private var openPlan
    @Environment(\.openDestination) private var openDestination
    @State private var picksPlan = false
    /// Adding evidence after Ja to Ayla's "Wil je iets toevoegen?", filled with what she proposed.
    @State private var addEvidence: VaultAddEvidenceModel?
    @State private var dictation = SpeechDictation()
    @State private var voice: AylaVoiceSession?
    @State private var voiceProblem: SpeechDictation.Problem?
    @State private var draftBeforeDictation = ""
    @Namespace private var barSpace
    // The spoken conversation's pixel intro and outro, and the field around the orb (all positions are on screen).
    @State private var introPhase: AylaVoiceIntro.Phase?
    /// The orb's two places on screen: large in the middle, and small above the voice bar.
    @State private var stageSlot = CGRect.zero
    @State private var barSlot = CGRect.zero
    @State private var outroOrbFrame = CGRect.zero
    @State private var voiceButtonFrame = CGRect.zero
    /// Where the layer with the orb and the intro is on screen.
    @State private var layerOrigin = CGPoint.zero
    @State private var fieldRevealedAt: Date?
    @State private var isOrbHidden = false
    /// Where the orb sits while talking, once the user dragged it: large in the middle (true) or small above the
    /// voice bar with the conversation in view (false). Nil follows the screen: full screen on iPhone, in the chat on
    /// iPad and the open Duo.
    @State private var prefersVoiceStage: Bool?
    /// Whether the screen shows the spoken conversation. It changes at the tap, inside an animation, so the text
    /// field melts into the voice bar; the session itself takes a moment to start.
    @State private var isTalking = false
    /// Where the orb is between its places: 0 large in the middle, 1 small above the voice bar with the conversation
    /// in view.
    @State private var orbMotion = AylaOrbMotion()
    /// Haptics for dragging the orb: a tap once letting go would switch, a click when it switches, a landing when
    /// it arrives.
    @State private var isOrbReadyToSwitch = false
    /// Also false when iOS cancels the drag without ending it, so the orb is never left stretched.
    @GestureState private var isHoldingOrb = false
    @State private var orbSnaps = 0
    @State private var orbLandings = 0
    @State private var orbSpringBacks = 0
    @State private var voiceBarHeight: CGFloat = 0
    /// The buttons that take the bar's place for a question while talking; with long answers they stand above each other.
    @State private var voiceChoicesHeight: CGFloat = 0
    /// Where the line under the large orb is, so the field leaves it clear.
    @State private var captionFrame = CGRect.null
    @State private var openVacanciesID: String?
    @State private var vacancyTab = VacancyList.Tab.found
    @State private var bottomBarHeight: CGFloat = 0
    @State private var scrollPosition = ScrollPosition(edge: .bottom)
    /// How far the conversation can scroll, for the Camera Control slider.
    @State private var scrollRoom: CGFloat = 0
    @State private var isAttachMenuOpen = false
    @State private var isChoosingFile = false
    @State private var isChoosingPhotos = false
    @State private var vaultDetent = PresentationDetent.large
    /// Files the user took out of a card, by the reply's id and the file's checksum.
    @State private var excludedFiles: [String: Set<String>] = [:]
    /// The reply whose item is being added, so the card can say it went into the vault.
    @State private var addingFromReplyID: String?
    @State private var photoItems: [PhotosPickerItem] = []
    @State private var picksVaultItem = false
    /// What is said once items are picked ("Kies zelf", or other data for the vacancies); nil from the plus button,
    /// where picking only sets what the conversation is about.
    @State private var afterPick: ((Int) -> String)?
    /// What Ayla is doing in the app right now, step by step; empty when she is doing nothing.
    @State private var actionSteps: [AylaActionStep] = []
    @State private var actionRun = UUID()
    /// The steps on show are those of a vacancy search, which the server's status moves along.
    @State private var showsSearchSteps = false
    @State private var fileProblem: String?
    @FocusState private var isComposerFocused: Bool
    @State private var readAloud = AylaReadAloud()
    @Environment(AylaMemoryModel.self) private var memory
    @State private var showsMemory = false
    @State private var isScanning = false
    @State private var isDropTargeted = false
    @State private var selectingText: SelectableText?
    /// Scrolled up far enough that the newest message is out of view.
    @State private var isAwayFromBottom = false
    /// The offline line above the text field; the conversation makes room for it, so it never covers a message.
    @State private var offlineNoticeHeight: CGFloat = 0
    /// Ayla's steps above the text field; the conversation makes room for them too, so they never cover a card. The
    /// room stays when they go, until you send again: the card you are about to tap does not move under your finger.
    @State private var activityPillHeight: CGFloat = 0
    @AppStorage(AylaVoiceTextSetting.key) private var showsVoiceText = true
    private let connection = PaveConnection.shared

    private struct SelectableText: Identifiable {
        let id: String
        let text: String
    }

    /// Kluis, Plan or Profiel from the start chips, open over the chat.
    @State private var shelf: AylaShelf?
    /// What a button of the chat does once that sheet has slid away: the menu and the chats open over the chat,
    /// never under a sheet.
    @State private var afterShelf: (() -> Void)?
    /// Ayla's answer shows on top of the page that is open, until it is tapped or dragged away.
    @State private var showsShelfReply = false
    /// What Ayla says after doing something in the app herself; it is not part of the conversation.
    @State private var localReply: String?
    @State private var pageDriver = AylaPageDriver()
    /// The wave of blocks after something went into the vault, and the save that is busy after a yes in words.
    @State private var waveStartedAt: Date?
    @State private var isSavingForUser = false
    @State private var confirmationItem: VaultItem?
    /// The talk Ayla puts in your calendar; you save it yourself in the sheet.
    @State private var calendarTalk: FairApplication?
    @State private var calendarMoment: AylaCalendarMoment?
    @State private var mailDraft: EmailDraft?
    @State private var evidenceEdit: EvidenceEdit?
    @State private var practiceReport: PracticeReportRequest?
    @State private var reportVacancy: Vacancy?
    /// Making a CV and a letter for a vacancy ("Solliciteren").
    @State private var application: ApplicationStudioModel?
    /// A new application for a company PAVE did not know, asked by Ayla or the Watch: the form, then the studio.
    @State private var newApplication: NewApplicationRequest?
    @State private var newApplicationVacancy: Vacancy?
    /// The application a task came from, offered at the top until the user goes back or moves on.
    @State private var backToApplication: Vacancy?
    /// An application that is still a concept with its deadline within three days.
    @State private var nearDeadline: ApplicationDraft?
    /// Ja and Nee by nodding or shaking the head with AirPods on, and what the last nod or shake answered.
    @State private var headGestures = AylaHeadGestures()
    @State private var headAnswer: Bool?
    /// Whether that answer came from the head or from a tap on Ja or Nee.
    @State private var answeredByHead = true
    @State private var waveFromOrb = false
    /// The vacancy shown under the orb while talking, gone through by turning the head.
    @State private var vacancyIndex = 0
    /// Vacancies picked to compare, in the order they were picked.
    @State private var compareIDs: [String] = []
    /// The answer whose choices are shown: they come a moment after it, once it can be read, instead of the text field
    /// turning into buttons in the same instant.
    @State private var shownChoicesID: String?
    /// Photos for an item that just went into the vault, after a Ja to Ayla's question for them.
    @State private var photosForItemID: String?
    /// Evidence that went in from the chat without a logo or cover: choosing them comes first, as on the web, and Ayla
    /// hears it is in the vault once that is done.
    @State private var lookStep: LookStep?
    @State private var logoSource: VaultFileSource?
    @State private var coverSource: VaultFileSource?
    @State private var photoTargetID: String?
    @State private var itemPhotoItems: [PhotosPickerItem] = []
    @State private var mutedForPhotos = false
    /// Ayla holds while you pick from the vault by hand: she does not listen until the picker is gone.
    @State private var heldForPicking = false
    /// Instellingen came up only to show a change Ayla makes: it goes down again when you have seen it.
    @State private var settingsOpenedForChange = false
    @State private var settingsClose: Task<Void, Never>?
    @State private var isAddingItemPhotos = false
    @Environment(PaveCameraControl.self) private var cameraControl: PaveCameraControl?
    @Environment(\.toolbarIsBeside) private var toolbarIsBeside

    private var openVacancies: [Vacancy]? {
        guard let openVacanciesID else { return nil }
        // Only the kept ones ("open mijn bewaarde vacatures"), without a search in this chat.
        if openVacanciesID == Self.savedVacanciesID { return [] }
        guard let entry = model.entries.first(where: { $0.id == openVacanciesID }) else { return nil }
        return Self.vacancies(in: entry)
    }

    private static let savedVacanciesID = "saved-vacancies"

    /// The concept whose deadline comes first, when that is today or within three days.
    static func nearDeadline(in applications: [ApplicationDraft], now: Date = .now) -> ApplicationDraft? {
        applications
            .filter { draft in
                guard draft.progress.status == .concept, let deadline = draft.progress.deadline else { return false }
                return switch ApplicationDeadline.of(deadline, now: now) {
                case .today: true
                case .upcoming(let days): days <= 3
                case .overdue: false
                }
            }
            .min { ($0.progress.deadline ?? .distantFuture) < ($1.progress.deadline ?? .distantFuture) }
    }

    /// The vacancies over the chat; kept out of `body`, which is as large as the compiler will take.
    private var vacancyShelf: some View {
        let shown = model.entries.first { $0.id == openVacanciesID }
        return AylaVacancyShelf(
            vacancies: openVacancies ?? [], model: model, tab: $vacancyTab,
            search: shown.flatMap(Self.search(in:)),
            usedData: shown?.reply?.usedData ?? [],
            onChooseData: vault == nil || !model.isAvailable ? nil : { pickVaultItems(then: AylaMessages.useChosen) },
            compareIDs: compareIDs,
            onTask: { task, vacancy in
                closeShelf()
                run(task, on: [vacancy])
            },
            onToggleCompare: toggleCompare,
            onCompare: {
                closeShelf()
                compareChosen()
            },
            onClearCompare: { compareIDs = [] },
            onOpenApplication: { vacancy in
                closeShelf()
                openApplication(for: vacancy)
            },
            onAsk: { vacancy in
                closeShelf()
                askAyla(AylaMessages.vacancyAsk(vacancy))
            },
            onAskGap: { skill, vacancy in
                closeShelf()
                askAyla(AylaMessages.vacancyGapAsk(skill, for: vacancy))
            }
        )
    }

    var body: some View {
        GeometryReader { proxy in
            let fullHeight = proxy.size.height + proxy.safeAreaInsets.top + proxy.safeAreaInsets.bottom
            // The vacancies sit low over the chat, so Ayla's answer stays readable above them.
            let sheetHeight = (fullHeight * 0.62).rounded()
            let isOverVacancies = shelf == .vacancies && vaultDetent != .large

            ZStack(alignment: .bottom) {
                if let voice, isTalking {
                    AylaOrbTrack(motion: orbMotion, stage: stageSlot, bar: barSlot) { frame, _ in
                        AylaAmbientField(
                            mode: orbMode(voice.state),
                            meter: voice.meter,
                            orbFrame: frame,
                            quietFrame: orbMotion.isLow || !showsVoiceText ? .null : captionFrame,
                            revealedAt: fieldRevealedAt
                        )
                    }
                    .ignoresSafeArea()
                    // A page over the chat: Ayla steps back, and only the glow along the page's edge shows her.
                    .opacity(shelf == nil ? 1 : 0)
                }

                content(
                    height: proxy.size.height,
                    bottomMargin: isOverVacancies ? sheetHeight - proxy.safeAreaInsets.bottom : bottomBarHeight + bottomGap + offlineNoticeHeight + activityPillHeight
                )
                // The plan of this chat, just under the header; it stays while talking, so you go through the steps
                // hands-free with Ayla and still see where you are.
                .planBar(chat: model, isHidden: application != nil)

                // Her answer while a page sits low over the chat: at the very top of the screen, over her name where
                // the bar holds nothing else (the outer display of iPhone Duo keeps its buttons along the side), and
                // right under the bar where the menu and chats buttons are in it.
                if shelf != nil, replyFloatsOverChat {
                    shelfReplyBubble(
                        topPadding: toolbarIsBeside ? Self.windowTopInset + 16 : 6,
                        lineLimit: fullHeight - sheetHeight - (toolbarIsBeside ? Self.windowTopInset : proxy.safeAreaInsets.top) < 250 ? 4 : 6
                    )
                    .frame(maxHeight: .infinity, alignment: .top)
                    .ignoresSafeArea(.container, edges: toolbarIsBeside ? .top : [])
                    .zIndex(2)
                }

                if isAttachMenuOpen {
                    Color.clear
                        .contentShape(.rect)
                        .ignoresSafeArea()
                        .onTapGesture { isAttachMenuOpen = false }
                        .accessibilityHidden(true)
                }

                if let waveStartedAt {
                    let place = proxy.frame(in: .global).origin
                    let origin = waveFromOrb && !orbFrame.isEmpty
                        ? CGPoint(x: orbFrame.midX - place.x, y: orbFrame.midY - place.y)
                        : CGPoint(x: proxy.size.width / 2, y: proxy.size.height - bottomBarHeight / 2)
                    AylaSuccessWave(startedAt: waveStartedAt, origin: origin)
                        .transition(.opacity)
                }

                bottomBar(placeholder: placeholderColor)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { bottomBarHeight = $0 }
                    // Above the bar, so the bar itself never changes height and nothing jumps.
                    .overlay(alignment: .top) { aboveBottomBar }
            }
            .overlay { orbLayer }
        }
        .background { background.ignoresSafeArea() }
        .animation(.easeInOut(duration: 0.35), value: model.phase)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.45, bounce: 0.15), value: isVoiceActive)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.5, bounce: 0.12), value: model.entries.isEmpty)
        .animation(.easeOut(duration: 0.2), value: dictation.isListening)
        .animation(.easeOut(duration: 0.4), value: isOutroRunning)
        .sensoryFeedback(trigger: dictation.isListening) { _, isListening in isListening ? .start : .stop }
        .animation(.spring(duration: 0.4), value: openVacanciesID)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.4, bounce: 0.15), value: showsShelfReply)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.4), value: shelf)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.35, bounce: 0.18), value: isAttachMenuOpen)
        .toolbar { toolbar }
        .cameraControlMenus("chat", menus: cameraMenus, press: isTalking ? { stopVoice() } : nil, pressTitle: isTalking ? "stoppen met praten" : nil)
        .photosPicker(isPresented: $isChoosingPhotos, selection: $photoItems, maxSelectionCount: max(1, AylaAttachment.maxCount - model.attachments.count), matching: .images, preferredItemEncoding: .compatible)
        .onChange(of: photoItems) { _, items in
            guard !items.isEmpty else { return }
            photoItems = []
            Task { await addPhotos(items) }
        }
        // Asked to open a page: at once when you asked for it, a moment after her answer when she points to it.
        .task(id: model.screenRequest?.id) {
            guard let request = model.screenRequest else { return }
            if model.isAnswering == false { try? await Task.sleep(for: .milliseconds(600)) }
            guard !Task.isCancelled else { return }
            openPage(request.navigation)
            showsShelfReply = true
        }
        // The places from the start chips, as they are in the app: up from the bottom, pulled up to the full screen,
        // swiped away, with the chat still there behind them. The vault is the vault itself.
        .sheet(item: Binding(get: { shelf }, set: { if $0 == nil { closeShelf() } }), onDismiss: {
            afterShelf?()
            afterShelf = nil
        }) { shelf in
            Group {
                if shelf == .settings {
                    SettingsScreen(name: model.firstName, onShowMenu: nil, onSignOut: appState.signOut)
                        .environment(model)
                        .environment(\.openAylaChat) { chat in
                            closeShelf()
                            Task { await model.open(chat) }
                        }
                        .environment(vault)
                } else if shelf == .notifications, let notifications {
                    // The notifications themselves, as in the menu: "open meldingen" shows what is really there.
                    NotificationsScreen(
                        onShowMenu: nil,
                        audience: notifications.audience,
                        notifications: notifications.notifications,
                        loadError: notifications.problem,
                        onRefresh: { await notifications.refresh() },
                        onMarkRead: { await notifications.markRead($0) },
                        onOpenConversation: openChatFromNotification,
                        onOpenVerifiedEvidence: { id in
                            vault?.statusNews = id
                            vault?.itemToOpen = id
                            openShelf(.vault)
                        },
                        onLoadReview: { await notifications.review($0) },
                        onResolveRequest: { await notifications.resolve($0, action: $1, response: $2) },
                        onDelete: { await notifications.delete($0) },
                        onRestore: { await notifications.restore($0) }
                    )
                } else if shelf == .vacancies {
                    vacancyShelf
                } else if shelf == .plan, let plans {
                    AylaPlanShelf(chat: model, onLeave: { closingShelf(then: $0) }, onOpen: openShelf)
                        .environment(plans)
                } else if shelf == .profile, let sharing {
                    // Profiel itself, as in the menu: your card, sharing, selections and applications.
                    ProfileScreen(model: sharing, onShowMenu: nil)
                        .environment(vault)
                        .environment(profile)
                        .environment(model)
                        .environment(\.vaultButtonsInPage, toolbarIsBeside)
                } else if shelf == .vault {
                    if let vault {
                        VaultScreen(onShowMenu: nil)
                            .environment(vault)
                            .environment(\.vaultButtonsInPage, toolbarIsBeside)
                            .environment(\.askAylaAbout) { item in
                                closeShelf()
                                model.ask(about: item)
                            }
                    }
                } else {
                    ScrollView {
                        AylaShelfContent(shelf: shelf) { _ in }
                            .padding(.horizontal, 24)
                            .padding(.top, 28)
                            .padding(.bottom, 24)
                    }
                    .background(Color.panel.ignoresSafeArea(edges: .bottom))
                }
            }
            .environment(pageDriver)
            // Keep talking with Ayla while the page is open: her answer shows on top of the page.
            .safeAreaInset(edge: .bottom, spacing: 0) {
                // While you talk she stays with you on the page, as the small orb; typing is the text field.
                if let voice, isTalking {
                    AylaShelfVoiceBar(
                        mode: orbMode(voice.state), meter: voice.meter, status: shelfVoiceStatus(voice), isMuted: voice.isMuted,
                        onTapOrb: voice.tapOrb, onMute: voice.toggleMute, onStop: { stopVoice() }
                    )
                } else {
                    AylaShelfComposer(text: $model.draft, place: shelf.title, isAnswering: model.isAnswering) {
                        showsShelfReply = true
                        send()
                    }
                }
            }
            // Over the top of a page that fills the screen, not in it: nothing on the page moves when she speaks. A
            // page that sits low shows her answer above it instead, at the top of the chat.
            .overlay(alignment: .top) {
                // What she is doing (searching, opening) at the very top of the page, clear of the search and the
                // field below; her answer comes under it.
                VStack(spacing: 8) {
                    if !actionSteps.isEmpty {
                        AylaActivityPill(steps: actionSteps)
                            .padding(.horizontal, 16)
                            .padding(.top, 10)
                            .transition(.move(edge: .top).combined(with: .opacity))
                    }
                    if !replyFloatsOverChat { shelfReplyBubble(topPadding: actionSteps.isEmpty ? 26 : 0, lineLimit: 6) }
                }
            }
            .overlay {
                if let voice, isTalking {
                    AylaVoiceEdgeGlow(mode: orbMode(voice.state), meter: voice.meter)
                }
            }
            .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.35, bounce: 0.1), value: actionSteps.isEmpty)
            .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.4, bounce: 0.15), value: showsShelfReply)
            .animation(.easeOut(duration: 0.2), value: model.phase)
            .presentationDetents([.fraction(0.62), .large], selection: $vaultDetent)
            .presentationDragIndicator(.visible)
            .presentationBackgroundInteraction(.enabled)
            .paveSheet(background: shelf.isFullPage ? .canvas : .panel, clipsToColumn: !shelf.isFullPage)
        }
        .photosPicker(
            isPresented: Binding(get: { photosForItemID != nil }, set: { if !$0 { itemPhotosClosed() } }),
            selection: $itemPhotoItems,
            maxSelectionCount: itemPhotosRoom,
            matching: .images,
            preferredItemEncoding: .compatible
        )
        .onChange(of: itemPhotoItems) { _, items in
            guard !items.isEmpty, let itemID = photoTargetID else { return }
            itemPhotoItems = []
            Task { await addItemPhotos(items, to: itemID) }
        }
        .sheet(isPresented: Binding(get: { practiceReport != nil }, set: { if !$0 { practiceReport = nil } })) {
            if let request = practiceReport, let vacancy = reportVacancy {
                PracticeReportSheet(vacancy: vacancy, request: request, service: model.service, name: model.firstName, items: vault?.items ?? []) {
                    practiceReport = nil
                    model.forgetFinishedPractice()
                }
            }
        }
        // The studio opens once this sheet is gone, so the two are never on screen together.
        .sheet(item: $newApplication, onDismiss: {
            guard let vacancy = newApplicationVacancy else { return }
            newApplicationVacancy = nil
            openApplication(for: vacancy)
        }) { request in
            ApplicationNewSheet(company: request.company) { newApplicationVacancy = $0 }
        }
        .sheet(item: $calendarMoment) { moment in
            AylaCalendarEditor(moment: moment) { calendarMoment = nil }
                .ignoresSafeArea()
        }
        .sheet(item: $evidenceEdit) { edit in
            if let vault {
                VaultEvidenceEditor(vault: vault, item: edit.item, changes: edit.changes)
                    .paveSheet()
            }
        }
        .sheet(item: $mailDraft) { draft in
            if let email {
                EmailComposeSheet(draft: draft)
                    .environment(email)
            }
        }
        .sheet(item: $calendarTalk) { application in
            if let moment = application.invitedFor {
                ApplicationCalendarEditor(vacancy: FairApplicationDetail.vacancy(of: application), deadline: moment, isTalk: true) { calendarTalk = nil }
                    .ignoresSafeArea()
            }
        }
        .sheet(item: $confirmationItem) { item in
            VaultRequestConfirmationSheet(item: item, documentCount: vault?.documents(of: item).count ?? 0)
                .paveSheet()
        }
        // Picking by hand takes a moment and may come with talk around you: she waits, and goes on when you are done.
        .onChange(of: picksVaultItem) { _, isPicking in
            guard let voice, isTalking else { return }
            if isPicking, !voice.isMuted {
                voice.toggleMute()
                heldForPicking = true
            } else if !isPicking, heldForPicking {
                if voice.isMuted { voice.toggleMute() }
                heldForPicking = false
            }
        }
        .sheet(isPresented: $picksPlan) {
            if let plans {
                PlanPickerSheet(currentPlanID: chatPlan?.id, onPick: putChat(in:), onLeavePlan: takeChatOutOfPlan)
                    .environment(plans)
                    .paveSheet()
            }
        }
        .sheet(isPresented: $picksVaultItem, onDismiss: { afterPick = nil }) {
            if let vault {
                AylaVaultSelectionSheet { items in
                    model.attach(items)
                    guard let afterPick, !items.isEmpty else { return }
                    askAyla(afterPick(items.count))
                }
                    .environment(vault)
                    .paveSheet(background: .panel)
            }
        }
        .onAppear {
            model.appCommand = { runAppCommand($0) }
            model.appState = { appStateNow }
        }
        .task {
            guard let vault else { return }
            model.analyzeEvidence = { uploads in
                let reading = await VaultEvidenceReader.read(uploads)
                return (try await vault.proposeEvidence(from: reading.documents), reading.pictures)
            }
        }
        .sheet(isPresented: Binding(get: { addEvidence != nil }, set: { if !$0 { addEvidenceClosed() } })) {
            if let addEvidence {
                VaultAddEvidenceSheet(flow: addEvidence)
                    .paveSheet()
            }
        }
        .toolbarBackgroundVisibility(.hidden, for: .navigationBar)
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(true)
        // A new answer from Ayla replaces what she said about something she did in the app. Vacancies she found stay
        // on their card in the chat until you tap it: the panel coming up by itself was too much.
        .onChange(of: model.entries.last?.id) { localReply = nil }
        .onChange(of: model.conversationID) { old, _ in
            // A new conversation getting its id while Ayla answers is still the same chat: the page stays open.
            if !model.isAnswering { shelf = nil }
            dictation.stop()
            readAloud.stop()
            isAttachMenuOpen = false
            // The first spoken question gives the conversation its id; only another conversation ends the voice.
            if old != nil { voice?.stop() }
        }
        // Only when the app really leaves: the permission prompts at the first start make it briefly inactive.
        .onChange(of: headMode, initial: true) { _, mode in
            if mode.yesNo || mode.browse {
                headGestures.start(followsTurns: mode.browse, onGesture: answerByHead)
            } else {
                headGestures.stop()
            }
        }
        .onDisappear { headGestures.stop() }
        .task(id: model.pendingQuestion == nil ? nil : model.entries.last?.id) {
            guard let id = model.entries.last?.id, model.pendingQuestion != nil else { return }
            try? await Task.sleep(for: .milliseconds(reduceMotion ? 0 : 450))
            guard !Task.isCancelled else { return }
            withAnimation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.4, bounce: 0.12)) { shownChoicesID = id }
        }
        // A new search starts at its first vacancy, with nothing picked to compare.
        .onChange(of: voiceSearchID) {
            vacancyIndex = 0
            compareIDs = []
        }
        // The card under the orb is what you look at: Ayla gets that vacancy, and loses it when the card goes.
        .onChange(of: cardVacancy?.id) { _, id in
            guard shelf == nil else { return }
            model.showVacancy(cardVacancy)
            if id == nil { model.hideScreen(.vacancies) }
        }
        // What Ayla chose to do in the app with her answer: carried out here, one thing at a time.
        .task(id: model.actionRequest?.id) {
            guard model.actionRequest != nil else { return }
            try? await Task.sleep(for: .milliseconds(400))
            guard !Task.isCancelled, let request = model.takeActionRequest() else { return }
            await run(request.actions, continues: request.continues)
        }
        .onChange(of: model.activity) { _, activity in
            if let activity { AccessibilityNotification.Announcement(AylaMessages.activity(activity)).post() }
            if actionSteps.isEmpty || showsSearchSteps { voice?.doingNote = activity.map(AylaMessages.voiceNote) }
            followSearch(activity)
        }
        .transform(announcements)
        .onChange(of: model.phase) { _, phase in
            // The search is over: the steps that are left are ticked off, or go when nothing came of it.
            guard showsSearchSteps, phase == .idle || phase != .thinking && phase != .writing else { return }
            finishSearchSteps()
        }
        // A spoken conversation goes on in the background, with the Lock Screen and the Dynamic Island showing it,
        // so you can keep talking with the phone in your pocket.
        .transform(voiceReactions)
        .transform(prompts)
        .onDisappear {
            voice?.stop()
            readAloud.stop()
        }
        .sheet(item: $selectingText) { ChatTextSelection(text: $0.text) }
        // After a task from an application (practising, what is missing): one tap back to it.
        .overlay(alignment: .top) {
            if let vacancy = backToApplication, application == nil, !PaveTopSlot.shared.messageShows {
                AylaBackToApplication(company: vacancy.company) {
                    backToApplication = nil
                    openApplication(for: vacancy)
                } onDismiss: {
                    backToApplication = nil
                }
                .padding(.top, 8)
                .transition(.move(edge: .top).combined(with: .opacity))
            }
        }
        .animation(reduceMotion ? nil : .snappy(duration: 0.25), value: backToApplication)
        // Her answer floating at the top, or a page over the chat: meldingen wait until it is gone.
        .reportsTop(holding: holdsTop)
        .onChange(of: model.conversationID) { old, new in
            if old != nil, old != new { backToApplication = nil }
        }
        // An application opens as a page (back button), as from Vacatures: not a cover over everything.
        .navigationDestination(isPresented: applicationIsOpen) { applicationPage }
        // Handoff to your other devices, with only a general title: the chat's own title stays private.
        .userActivity(AylaHandoff.activityType, isActive: model.conversationID != nil && !isVoiceActive) { activity in
            guard let id = model.conversationID else { return }
            activity.title = "Gesprek met Ayla"
            activity.isEligibleForHandoff = true
            activity.isEligibleForSearch = false
            activity.isEligibleForPrediction = false
            activity.addUserInfoEntries(from: [AylaHandoff.idKey: id])
            // On a Mac it opens in Safari, where you are signed in to the same PAVE.
            activity.webpageURL = AylaHandoff.webURL(conversation: id)
        }
        .fullScreenCover(isPresented: $isScanning) {
            DocumentScanner { pages in
                isScanning = false
                addScan(pages)
            } onCancel: {
                isScanning = false
            }
            .ignoresSafeArea()
        }
        // Drag a pdf, photo or text file in from Files, Photos or Safari (iPad, the open iPhone Duo).
        .onDrop(of: AttachmentReader.contentTypes, isTargeted: $isDropTargeted) { providers in
            guard model.isAvailable, !isTalking else { return false }
            addProviders(providers)
            return true
        }
        .overlay {
            if isDropTargeted {
                AylaDropTarget()
                    .transition(.opacity)
            }
        }
        .animation(.easeOut(duration: 0.15), value: isDropTargeted)
        .sheet(isPresented: $showsMemory) {
            NavigationStack {
                AylaMemoryScreen { showsMemory = false }
            }
        }
        .onChange(of: model.wantsToTalk, initial: true) { _, wants in
            guard wants else { return }
            model.wantsToTalk = false
            guard voiceAction != nil, !isTalking, connection.isOnline else { return }
            // A moment after the chat appears, so you see the orb come out of the button.
            Task {
                try? await Task.sleep(for: .milliseconds(400))
                if !isTalking { startVoice() }
            }
        }
    }

    /// The button back to the newest message, and the line that says you are offline.
    private var aboveBottomBar: some View {
        VStack(spacing: 10) {
            // What she is doing in the app, when no page is open over the chat (there it shows on the page). With the
            // large orb in view it sits under her caption instead, where the orb does not cover it.
            if !actionSteps.isEmpty, shelf == nil, !isVoiceStageUp {
                AylaActivityPill(steps: actionSteps)
                    .padding(.horizontal, 21)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height + 10 } action: { activityPillHeight = $0 }
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
            if !isTalking, headAnswer != nil || (asksYesNoByHead && headGestures.isReceiving) {
                AylaHeadHint(text: headAnswer.map { AylaMessages.yesNoAnswer($0, byHead: answeredByHead) } ?? AylaMessages.headHint, isAnswer: headAnswer != nil)
                    .transition(.scale(scale: 0.8).combined(with: .opacity))
            }
            if isAwayFromBottom, !isTalking, !model.entries.isEmpty {
                ChatScrollDownButton { scrollToBottom() }
                    .transition(.scale(scale: 0.6).combined(with: .opacity))
            }
            if !connection.isOnline, !isTalking, model.phase == .idle {
                PaveOfflineNotice(message: AylaMessages.offline)
                    .padding(.horizontal, 24)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height + 10 } action: { offlineNoticeHeight = $0 }
                    .onDisappear { offlineNoticeHeight = 0 }
                    .transition(.opacity)
            }
        }
        .alignmentGuide(.top) { $0[.bottom] + 10 }
        .animation(.easeOut(duration: 0.2), value: isAwayFromBottom)
        .animation(.spring(duration: 0.3, bounce: 0.2), value: headAnswer)
        .animation(.easeOut(duration: 0.2), value: headGestures.isReceiving)
        .animation(.easeOut(duration: 0.25), value: connection.isOnline)
    }

    /// The alerts and the file picker. Apart from `body`, so the compiler can keep up.
    private func prompts(_ content: some View) -> some View {
        content
            .alert("Praten met Ayla", isPresented: voiceProblemBinding) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(voiceProblem == .notAllowed ? AylaMessages.voiceNotAllowed : AylaMessages.speechUnavailable)
            }
            .fileImporter(isPresented: $isChoosingFile, allowedContentTypes: AttachmentReader.contentTypes, allowsMultipleSelection: true) { result in
                addFiles(result)
            }
            .alert("Inspreken", isPresented: dictationProblemBinding) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(dictation.problem == .notAllowed ? AylaMessages.speechNotAllowed : AylaMessages.speechUnavailable)
            }
            .alert("Bestand toevoegen", isPresented: fileProblemBinding) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(fileProblem ?? "")
            }
    }

    // MARK: Header

    /// Standard toolbar buttons with the Figma icons. iOS draws them as glass circles, and on iPhone Duo
    /// it moves them into the bar along the side, under the status bar.
    @ToolbarContentBuilder
    private var toolbar: some ToolbarContent {
        if let onShowMenu {
            ToolbarItem(placement: .topBarLeading) {
                MainMenuToolbarButton { closingShelf(then: onShowMenu) }
            }
        }
        ToolbarItem(placement: .principal) {
            PaveTitle("Ayla")
                .offset(y: Self.toolbarOffset)
                .opacity(replyCoversTitle ? 0 : 1)
                .animation(.easeOut(duration: 0.2), value: replyCoversTitle)
        }
        // With the menu on screen (iPad, open iPhone Duo) the chat button sits at the top left, next to the menu,
        // instead of on the right where the open iPhone Duo puts it right against the status bar.
        if !hidesScreenButtons {
            ToolbarItem(placement: onShowMenu == nil ? .topBarLeading : .topBarTrailing) {
                Button {
                    PaveHaptics.tap(.light)
                    closingShelf(then: onShowChats)
                } label: {
                    Image(.iconChat)
                        .paveToolbarHitArea()
                }
                .accessibilityLabel("Chats")
            }
        }
    }

    // MARK: Content

    /// While talking, the conversation stays where it is and shows once the orb has come down (`orbMotion`), with the
    /// full-screen caption on top of it, which fades as the orb leaves the middle.
    private func content(height: CGFloat, bottomMargin: CGFloat) -> some View {
        ZStack {
            conversation(height: height, bottomMargin: bottomMargin)
                // Tapping next to the text field closes the keyboard, as in Messages and ChatGPT. Alongside the
                // buttons in the conversation, so a starter or a card still works with the same tap.
                .contentShape(.rect)
                .simultaneousGesture(TapGesture().onEnded { isComposerFocused = false }, isEnabled: isComposerFocused)
                // Mostly in the second half, so it does not crowd the orb on its way down.
                // As in ChatGPT: gone at once when the orb jumps up, and only back once it has landed below.
                .opacity(showsConversation ? 1 : 0)
                .animation(showsConversation ? .easeOut(duration: 0.3) : .easeOut(duration: 0.08), value: showsConversation)
                .opacity(replyIsOverChat ? 0 : 1)
                .animation(.easeOut(duration: 0.2), value: replyIsOverChat)
                .allowsHitTesting(!isTalking || orbMotion.isLow)

            if let voice, isTalking {
                // The line follows Ayla sentence by sentence.
                TimelineView(.periodic(from: .now, by: showsVoiceText ? 0.25 : 3600)) { context in
                    AylaVoiceStage(
                        caption: stageCaption(voice, at: context.date),
                        motion: orbMotion,
                        showsText: showsVoiceText,
                        onOrbFrame: { place(.center, at: $0) },
                        onCaptionFrame: { captionFrame = $0 },
                        deck: vacancyDeck,
                        practice: practiceBar,
                        activity: isVoiceStageUp && shelf == nil && !actionSteps.isEmpty ? AylaActivityPill(steps: actionSteps) : nil
                    )
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                // The whole middle can be dragged, not only the orb itself.
                .contentShape(.rect)
                .gesture(orbDragGesture, isEnabled: canDragOrb)
                .allowsHitTesting(!orbMotion.isLow)
                .opacity(shelf == nil ? 1 : 0)
                // Down to the voice bar: the room for the small orb is only for when it is small.
                .padding(.bottom, voiceBarHeight + bottomGap)
                .transition(.opacity)
                .accessibilityHidden(orbMotion.isLow)
            }
        }
        // Asked from the vacancies page: done here, once the chat is on screen.
        .task(id: model.vacancyRequest?.id) {
            guard let pending = model.vacancyRequest else { return }
            model.vacancyRequest = nil
            try? await Task.sleep(for: .milliseconds(250))
            switch pending.request {
            case .task(let task, let vacancy): run(task, on: [vacancy])
            case .applicationTask(let task, let vacancy):
                run(task, on: [vacancy])
                backToApplication = vacancy
            case .ask(let vacancy): askAyla(AylaMessages.vacancyAsk(vacancy))
            case .askGap(let skill, let vacancy): askAyla(AylaMessages.vacancyGapAsk(skill, for: vacancy))
            case .application(let vacancy): openApplication(for: vacancy)
            case .newApplication(let company):
                if isTalking { stopVoice() }
                newApplication = NewApplicationRequest(company: company)
            case .search: askAyla(AylaMessages.vacancySearchAsk)
            }
        }
        // A deadline that is close shows on the empty chat; looked at again when an application closes.
        .task(id: application == nil) {
            guard application == nil else { return }
            nearDeadline = Self.nearDeadline(in: ApplicationStore().all())
        }
    }

    @ViewBuilder
    private func conversation(height: CGFloat, bottomMargin: CGFloat) -> some View {
        if model.entries.isEmpty, !model.isLoadingConversation, let project = model.openProject {
            // The start page of a project: its chats and sources, and the text field below starts a chat in it.
            ScrollView {
                AylaProjectStart(project: project, model: model, onOpenChat: { chat in
                    Task { await model.open(chat) }
                }, onBack: {
                    model.openProject = nil
                    closingShelf(then: onShowChats)
                })
                .opacity(isTalking ? 0 : 1)
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollDismissesKeyboard(.interactively)
            .safeAreaInset(edge: .bottom, spacing: 0) { Color.clear.frame(height: bottomMargin) }
            .transition(.opacity)
        } else if model.entries.isEmpty, !model.isLoadingConversation {
            ScrollView {
                AylaWelcome(
                    firstName: model.firstName, isAvailable: model.isAvailable, isTyping: model.isGreetingReady,
                    shortcuts: profile?.homeShortcuts ?? PaveHomeShortcut.defaults, onShortcut: openShortcut,
                    deadline: nearDeadline, onOpenDeadline: { if let nearDeadline { openApplication(for: nearDeadline.vacancy) } }
                )
                    .padding(.top, (height * 0.174).rounded())
                    .frame(maxWidth: .infinity)
                    // The orb falls apart right here during the outro; the welcome returns once its blocks are back in the button.
                    // It also waits for the name, so the title does not jump when the name comes in, and it stays out of
                    // the way while you talk: a spoken conversation starts clean.
                    .opacity(isOutroRunning || !model.isGreetingReady || isTalking ? 0 : 1)
                    .animation(.easeOut(duration: 0.3), value: model.isGreetingReady)
                    .animation(.easeOut(duration: 0.25), value: isTalking)
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollDismissesKeyboard(.interactively)
            .safeAreaInset(edge: .bottom, spacing: 0) { Color.clear.frame(height: bottomMargin) }
        } else {
            transcript(bottomMargin: bottomMargin)
        }
    }

    /// Where the conversation shows: it fades out just under the header, and while talking above the room of the orb.
    private func transcriptMask(bottomMargin: CGFloat) -> some View {
        VStack(spacing: 0) {
            LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom)
                .frame(height: 24)
            Color.black
            if isTalking {
                LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom)
                    .frame(height: 36)
                Color.clear
                    .frame(height: max(0, bottomMargin - 36))
            }
        }
    }

    private func transcript(bottomMargin: CGFloat) -> some View {
        ScrollView {
            VStack(spacing: 0) {
                // Each row gets its spacing up front: a row that is on its way out (a new conversation) must not look
                // up its neighbour in the list, which may already be empty.
                ForEach(Self.rows(model.entries), id: \.entry.id) { row in
                    VStack(spacing: 0) {
                        if let time = row.time {
                            Text(time)
                                .textStyle(.caption)
                                .foregroundStyle(Color.inkMuted)
                                .frame(maxWidth: .infinity)
                                .padding(.bottom, 12)
                        }
                        entryView(row.entry)
                    }
                    .padding(.top, row.spacing)
                }
            }
            .padding(.leading, 32)
            .padding(.trailing, 33)
            .padding(.top, 32)
            .padding(.bottom, bottomGap)
            .frame(maxWidth: 640)
            .frame(maxWidth: .infinity)
        }
        // The top margin is part of the content: iOS 26.0 counts scroll content margins twice
        // when it aligns a short conversation to the bottom.
        // The text field is a bar, so iOS fades the conversation softly under it and under the header.
        .safeAreaBar(edge: .bottom, spacing: 0) {
            Color.clear
                .frame(height: max(0, bottomMargin - bottomGap))
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
        .scrollEdgeEffectStyle(.soft, for: .vertical)
        // Nothing reads through her name at the top, and while talking nothing shows behind the orb and the bar.
        .mask { transcriptMask(bottomMargin: bottomMargin) }
        .scrollPosition($scrollPosition)
        .defaultScrollAnchor(.bottom)
        .defaultScrollAnchor(.bottom, for: .alignment)
        .defaultScrollAnchor(.bottom, for: .sizeChanges)
        .scrollDismissesKeyboard(.interactively)
        .onScrollGeometryChange(for: Bool.self) { geometry in
            geometry.contentSize.height - geometry.visibleRect.maxY > 160
        } action: { _, isAway in
            isAwayFromBottom = isAway
        }
        .onScrollGeometryChange(for: CGFloat.self) { max(0, $0.contentSize.height - $0.containerSize.height) } action: { _, room in
            // In steps of a screen, so the slider is not rebuilt while the conversation grows a line at a time.
            if abs(room - scrollRoom) > 200 || (room == 0) != (scrollRoom == 0) { scrollRoom = room }
        }
        .onChange(of: model.entries.count) { scrollToBottom() }
        .onChange(of: openVacanciesID) { scrollToBottom() }
        .onChange(of: bottomBarHeight) { scrollToBottom() }
        .onChange(of: plans?.editDecisions.count) { scrollToBottom() }
        // The keyboard is still on its way down when the question is sent, so the first scroll can land too high and
        // leave the last message under the "Ayla denkt na" blocks: once more when that has settled.
        .onChange(of: model.phase) { _, phase in
            guard phase == .thinking else { return }
            if actionSteps.isEmpty { activityPillHeight = 0 }
            scrollToBottom()
            Task {
                try? await Task.sleep(for: .milliseconds(500))
                if model.phase == .thinking { scrollToBottom() }
            }
        }
        .onChange(of: offlineNoticeHeight) { if !isAwayFromBottom { scrollToBottom() } }
        .onChange(of: activityPillHeight) { if !isAwayFromBottom { scrollToBottom() } }
    }

    @ViewBuilder
    private func entryView(_ entry: AylaChatModel.Entry) -> some View {
        switch entry.role {
        case .user:
            VStack(alignment: .trailing, spacing: 6) {
                if !entry.attachments.isEmpty {
                    FlowLayout(spacing: 5, alignment: .trailing) {
                        ForEach(entry.attachments, id: \.self) { name in
                            AylaAttachmentChip(name: name, isCompact: true)
                        }
                    }
                }
                ChatBubble(text: entry.text, speaker: .user, actions: actions(for: entry))
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
        case .ayla:
            VStack(alignment: .leading, spacing: 12) {
                ChatBubble(
                    text: entry.text,
                    speaker: .ayla(showsMark: entry.id == model.lastAylaEntryID && !isFailed),
                    actions: actions(for: entry)
                )
                if let question = model.question(for: entry), !question.text.isEmpty, !AylaVaultOffer.isAlreadyAsked(question.text, in: entry.text), !model.questionIsOnCard(for: entry) {
                    ChatBubble(text: question.text, speaker: .ayla(showsMark: false))
                }
                // Evidence built up together in the chat: what Ayla has so far, and the way into the vault with it.
                if let reply = entry.reply, let item = reply.proposedAction?.vaultItem, reply.accessRequest == nil {
                    AylaEvidenceConceptCard(
                        item: item,
                        analysis: model.analysis(for: reply),
                        files: model.analysis(for: reply)?.uploads ?? model.uploads(for: item),
                        excluded: excludedFiles[reply.id] ?? [],
                        isLast: entry.id == model.lastAylaEntryID,
                        isAdded: model.addedReplies.contains(reply.id),
                        onToggleFile: { file in
                            PaveHaptics.selection()
                            if excludedFiles[reply.id, default: []].remove(file.checksum) == nil { excludedFiles[reply.id, default: []].insert(file.checksum) }
                        },
                        onRequestConfirmation: model.addedItemIDs[reply.id].flatMap { id in vault?.items.first { $0.id == id } }.map { saved in { confirmationItem = saved } },
                        onFillMyself: { fillMyself(from: reply) }
                    ) {
                        // As "Ayla vult het in" on the web: it goes in at once; with something missing the form opens.
                        addEvidenceForUser(from: reply, saying: nil)
                    }
                    .padding(.top, 3)
                }
                // Adding evidence opens from Ja under the question; the vault, an item in it and the settings open from a
                // button, like on the web; other parts of PAVE are not in the app yet.
                if let navigation = entry.reply?.navigation, navigation.screen != .chat, navigation.screen != .addEvidence {
                    if AylaNavigationButton.canOpen(navigation.screen) {
                        AylaNavigationButton(navigation: navigation, itemTitle: itemTitle(navigation.itemId)) {
                            openPage(navigation)
                        }
                    } else {
                        Text("Dit onderdeel komt later in de app.")
                            .textStyle(.caption)
                            .foregroundStyle(Color.inkMuted)
                            .padding(.leading, 4)
                    }
                }
                if let reply = entry.reply, !reply.usedData.isEmpty {
                    AylaUsedVault(categories: reply.usedData)
                        .padding(.top, -4)
                }
                if let used = entry.reply?.usedMemories, !used.isEmpty {
                    AylaUsedMemories(notes: used) { showsMemory = true }
                        .padding(.top, -4)
                }
                if let reply = entry.reply, !reply.suggestedMemories.isEmpty {
                    memoryCard(for: reply, isLast: entry.id == model.lastAylaEntryID)
                }
                let vacancies = Self.vacancies(in: entry)
                if !vacancies.isEmpty {
                    ChatAttachmentCard(
                        icon: .iconBriefcase,
                        title: vacancies.count == 1 ? "1 vacature gevonden" : "\(vacancies.count) vacatures gevonden"
                    ) {
                        openVacancies(from: entry.id)
                    }
                    .padding(.top, 3)
                }
                if let sources = Self.sources(in: entry), !sources.isEmpty {
                    AylaSources(sources: sources) { openURL($0) }
                        .padding(.top, 3)
                }
                let educations = Self.educations(in: entry)
                if !educations.isEmpty {
                    EducationResults(
                        educations: educations,
                        hasPlan: chatPlan != nil,
                        isInPlan: { education in chatPlan?.steps.contains { $0.metadata[AylaEducation.idKey] == education.id } ?? false },
                        onOpenSite: { openURL($0.url) },
                        onPlan: { putInPlan($0) }
                    )
                    .padding(.top, 3)
                }
                if let edit = entry.reply?.planEdit {
                    planEditCard(edit, isLast: entry.id == model.lastAylaEntryID)
                }
            }
        }
    }

    /// Ayla proposes changes to the plan: you decide on the newest answer; on older ones only a change made shows.
    @ViewBuilder
    private func planEditCard(_ edit: AylaReply.PlanEdit, isLast: Bool) -> some View {
        if let plans, let plan = plans.plan(id: edit.planId) {
            let decision = plans.editDecisions[edit.id]
            if decision == .applied || (decision == nil && isLast) {
                AylaPlanEditCard(
                    edit: edit,
                    plan: plan,
                    decision: decision,
                    onApply: { plans.apply(edit, keeping: $0) },
                    onDecline: { plans.decline(edit) },
                    onOpenPlan: { openPlan?(plan.id) }
                )
                .padding(.top, 3)
            }
        }
    }

    /// Ayla suggests remembering something: you decide, on the newest answer. On older answers only a kept note
    /// shows, so a question you passed by does not keep coming back.
    @ViewBuilder
    private func memoryCard(for reply: AylaReply, isLast: Bool) -> some View {
        let decision = memory.decision(for: reply)
        if decision == .saved || isLast {
            AylaMemoryCard(
                changes: memory.changes(in: reply),
                didUpdate: reply.suggestedMemories.contains { $0.replaces != nil },
                decision: decision,
                onConfirm: { memory.accept($0, replyID: reply.id, conversationID: model.conversationID) },
                onDecline: { memory.decline(replyID: reply.id) },
                onShowMemory: { showsMemory = true }
            )
            .padding(.top, 3)
            .transition(.opacity)
        }
    }

    /// What you can do with a message when you press and hold it, as in ChatGPT and Messages.
    private func actions(for entry: AylaChatModel.Entry) -> [ChatBubble.Action] {
        var actions: [ChatBubble.Action] = [
            .init(title: "Kopiëren", icon: .iconDocumentDuplicate) { UIPasteboard.general.string = entry.text },
            .init(title: "Tekst selecteren", icon: .iconDocumentText) {
                selectingText = SelectableText(id: entry.id, text: entry.text)
            },
        ]
        switch entry.role {
        case .ayla:
            let isReading = readAloud.playingID == entry.id
            actions.append(.init(title: isReading ? "Stop met voorlezen" : "Voorlezen", icon: isReading ? .iconStop : .iconSpeakerWave) {
                readAloud.toggle(id: entry.id, text: entry.text, service: model.service)
            })
            if entry.id == model.entries.last?.id, model.canRedoLastTurn, connection.isOnline, !isVoiceActive {
                actions.append(.init(title: "Nieuw antwoord", icon: .iconArrowPath) {
                    readAloud.stop()
                    model.askAgain()
                })
            }
        case .user:
            if entry.id == model.lastQuestionID, connection.isOnline, !isVoiceActive {
                actions.append(.init(title: "Aanpassen", icon: .iconPencil) {
                    readAloud.stop()
                    model.editLastQuestion()
                    isComposerFocused = true
                })
            }
        }
        return actions
    }

    /// What the spoken conversation reacts to: the orb's haptics, the orb changing place, and the conversation
    /// ending by itself. Apart from `body`, so the compiler can keep up.
    /// VoiceOver hears that Ayla thinks, what she answered and when it failed, without looking for it; spoken, she
    /// says it herself.
    private func announcements(_ content: some View) -> some View {
        content.onChange(of: model.phase) { old, phase in
            guard !isTalking else { return }
            switch phase {
            case .thinking:
                AccessibilityNotification.Announcement(AylaMessages.thinking).post()
            case .idle where old == .writing || old == .thinking:
                if let last = model.entries.last, last.role == .ayla, !last.text.isEmpty {
                    AccessibilityNotification.Announcement(AylaMessages.answered(last.text)).post()
                }
            case .failed(let message):
                AccessibilityNotification.Announcement(message).post()
            default:
                break
            }
        }
    }

    private func voiceReactions(_ content: some View) -> some View {
        content
            // Your message is sent: a firm tap. Ayla's answer comes in: a soft one. Opening an old chat is neither.
            .onChange(of: model.entries.count) { old, new in
                guard new == old + 1, let last = model.entries.last, !isVoiceActive else { return }
                PaveHaptics.tap(last.role == .user ? .medium : .soft)
            }
            // While talking every turn is felt, so you know without looking: your question goes (firm), Ayla starts
            // talking (soft), and it is your turn again (light).
            .onChange(of: voice?.state) { old, new in
                switch (old, new) {
                case (.listening, .thinking): PaveHaptics.tap(.medium)
                case (.thinking, .speaking): PaveHaptics.tap(.soft)
                case (.speaking, .listening): PaveHaptics.tap(.light)
                default: break
                }
            }
            .onChange(of: model.phase) { _, phase in
                if case .failed = phase { PaveHaptics.error() }
            }
            .sensoryFeedback(.impact(weight: .medium), trigger: isOrbReadyToSwitch) { _, isPast in isPast }
            .sensoryFeedback(.impact(flexibility: .rigid, intensity: 0.9), trigger: orbSnaps)
            .sensoryFeedback(.impact(flexibility: .soft, intensity: 0.7), trigger: orbLandings)
            .sensoryFeedback(.impact(flexibility: .soft, intensity: 0.4), trigger: orbSpringBacks)
            // Large to small with the first message on iPad, or the accessibility action: the orb glides there.
            .onChange(of: wantsVoiceStage) { _, wantsStage in
                guard !orbMotion.isDragging else { return }
                let target: CGFloat = wantsStage ? 0 : 1
                guard isTalking else {
                    orbMotion.jump(to: target)
                    return
                }
                // Already on its way there after a drag.
                guard orbMotion.place != target else { return }
                orbMotion.glide(to: target, reduceMotion: reduceMotion) { orbLandings += 1 }
            }
            .onChange(of: isHoldingOrb) { _, isHolding in
                guard !isHolding, orbMotion.isDragging else { return }
                isOrbReadyToSwitch = false
                orbMotion.letGo(velocity: 0, reduceMotion: reduceMotion)
            }
            .onChange(of: isVoiceActive) { _, isActive in
                guard !isActive else { return }
                // Stopped by itself (another conversation, the app went away, Ayla could not answer).
                if isTalking { withAnimation(voiceAnimation) { isTalking = false } }
                prefersVoiceStage = nil
                fieldRevealedAt = nil
                isOrbHidden = false
                if case .intro = introPhase { introPhase = nil }
            }
    }

    // MARK: Bottom

    /// Starting or stopping a spoken conversation does not swap the bars: the text field shrinks into the voice
    /// bar's field (and grows back), and the round buttons slide out of it.
    private func bottomBar(placeholder: Color) -> some View {
        VStack(spacing: 0) {
            if let voice, isTalking {
                voiceControls(voice)
            } else {
                textControls(placeholder: placeholder)
                    // Gone quickly, so it does not linger as a ghost over the field that takes its place.
                    .transition(.opacity.animation(.easeOut(duration: 0.12)))
            }
        }
        .frame(maxWidth: 560)
        .frame(maxWidth: .infinity)
    }

    /// The layer above everything with Ayla's orb, which moves freely between its places, and the intro and outro.
    private var orbLayer: some View {
        ZStack {
            Color.clear
            if let voice, isTalking {
                AylaOrbTrack(motion: orbMotion, stage: stageSlot, bar: barSlot) { frame, scale in
                    if !frame.isEmpty {
                        let center = CGPoint(x: frame.midX - layerOrigin.x, y: frame.midY - layerOrigin.y)
                        orb(voice, at: CGPoint(x: frame.midX, y: frame.midY))
                            .frame(width: frame.width, height: frame.height)
                            .scaleEffect(scale)
                            .position(center)
                    }
                }
                .transition(.opacity)
            }
            if let introPhase {
                AylaVoiceIntro(
                    phase: introPhase,
                    buttonCenter: CGPoint(x: voiceButtonFrame.midX - layerOrigin.x, y: voiceButtonFrame.midY - layerOrigin.y),
                    orbFrame: introOrbFrame(for: introPhase).offsetBy(dx: -layerOrigin.x, dy: -layerOrigin.y)
                )
            }
        }
        .onGeometryChange(for: CGPoint.self) { $0.frame(in: .global).origin } action: { layerOrigin = $0 }
    }

    /// Ayla's orb: tap it to send now or to interrupt her, drag it between full screen and the conversation.
    private func orb(_ voice: AylaVoiceSession, at position: CGPoint) -> some View {
        AylaPixelOrb(
            mode: orbMode(voice.state),
            meter: voice.meter,
            icon: { voice.icon(at: $0) },
            position: position
        )
            .opacity(isOrbHidden || shelf != nil ? 0 : 1)
            // Fades in while the intro's blocks fade out.
            .animation(isOrbHidden ? nil : .easeOut(duration: 0.3), value: isOrbHidden)
            .contentShape(.circle)
            .onTapGesture { voice.tapOrb() }
            .simultaneousGesture(orbDragGesture, isEnabled: canDragOrb)
            .accessibilityElement()
            .accessibilityLabel("Ayla")
            .accessibilityHint(voice.state == .speaking ? "Tik om Ayla te onderbreken" : "Tik om je vraag nu te versturen")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { voice.tapOrb() }
            .accessibilityActions {
                if canDragOrb {
                    let isLarge = !orbMotion.isLow
                    Button(isLarge ? "Gesprek tonen" : "Volledig scherm") { prefersVoiceStage = !isLarge }
                }
            }
    }

    /// The place of the small orb, and the voice bar in the place of the text field. The place is always there, also
    /// while the orb is large, so nothing moves when the orb comes down.
    private func voiceControls(_ voice: AylaVoiceSession) -> some View {
        VStack(spacing: 12) {
            // Room above it so the conversation does not crowd it, as in ChatGPT.
            Color.clear
                .frame(width: 116, height: 116)
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { place(.bar, at: $0) }
                // A wider strip than the orb, so it is easy to take hold of.
                .frame(maxWidth: .infinity)
                .contentShape(.rect)
                .gesture(orbDragGesture, isEnabled: canDragOrb)
                // Only while the orb is down here: with the orb in the middle this strip lies over what is under it
                // (the vacancy cards and their buttons), and would take every tap meant for that.
                .allowsHitTesting(orbMotion.isLow)
                .padding(.top, 36)
                // Choices higher than the bar push the orb up, so it never lies over them.
                .padding(.bottom, 8 + (voiceChoices.isEmpty ? 0 : max(0, voiceChoicesHeight - voiceBarHeight)))
                .accessibilityHidden(true)

            AylaVoiceBar(
                text: $model.draft,
                isMuted: voice.isMuted,
                isFocused: $isComposerFocused,
                onAdd: toggleAttachMenu,
                onSend: {
                    isComposerFocused = false
                    voice.send(typed: model.draft)
                },
                onMute: voice.toggleMute,
                onStop: stopVoice,
                morph: barSpace
            )
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { voiceBarHeight = $0 }
            // A question for Ja or Nee: the buttons take the place of the bar, for when you cannot talk right now. The
            // bar stays underneath and keeps its height, so nothing moves.
            .opacity(voiceChoices.isEmpty ? 1 : 0)
            .allowsHitTesting(voiceChoices.isEmpty)
            .accessibilityHidden(!voiceChoices.isEmpty)
            .overlay(alignment: .bottom) {
                if !voiceChoices.isEmpty {
                    AylaChoiceBar(
                        choices: voiceChoices,
                        isAboutVault: model.pendingOffersEvidence,
                        picked: headAnswer.flatMap { isYes in
                            voiceChoices.first { isYes ? AylaVaultOffer.isYes($0.label) : AylaVaultOffer.isNo($0.label) }?.id
                        } ?? buttonAnswerID
                    ) { choice in
                        chooseWhileTalking(choice)
                    }
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { voiceChoicesHeight = $0 }
                    .transition(.opacity.combined(with: .scale(scale: 0.96, anchor: .bottom)))
                }
            }
            .animation(.spring(duration: 0.35, bounce: 0.15), value: voiceChoices.isEmpty)
            .overlay(alignment: .bottomLeading) {
                if isAttachMenuOpen {
                    attachMenu
                            .accessibilityAction(.escape) { isAttachMenuOpen = false }
                        .transition(reduceMotion ? .opacity : .scale(scale: 0.3, anchor: .bottomLeading).combined(with: .opacity))
                }
            }
            .padding(.leading, 24)
            .padding(.trailing, 24)
        }
        // Only the field and the round buttons move in; the rest fades out when the conversation stops.
        .transition(.asymmetric(insertion: .identity, removal: .opacity))
    }

    private var applicationIsOpen: Binding<Bool> {
        Binding(get: { application != nil }, set: { if !$0 { application = nil } })
    }

    @ViewBuilder
    private var applicationPage: some View {
        if let studio = application {
            ApplicationStudioView(
                model: studio, photo: profile?.avatar, isPushed: true,
                onClose: { application = nil },
                onTask: { task in
                    let vacancy = studio.draft.vacancy
                    application = nil
                    run(task, on: [vacancy])
                    backToApplication = vacancy
                }
            )
            .toolbar(.hidden, for: .navigationBar)
            .navigationBarBackButtonHidden()
        }
    }

    /// The one line under the full-screen orb: what you say, Ayla's answer, or a hint while nothing is happening.
    private func stageCaption(_ voice: AylaVoiceSession, at date: Date) -> AylaVoiceCaption {
        if let headAnswer { return .init(text: AylaMessages.yesNoAnswer(headAnswer, byHead: answeredByHead), kind: .heard) }
        if !voice.heard.isEmpty { return .init(text: voice.heard, kind: .heard) }
        if let sentence = voice.spokenSentence(at: date) {
            return .init(text: sentence, kind: .answer)
        }
        if voice.state == .speaking, let answer = model.entries.last(where: { $0.role == .ayla })?.text, !answer.isEmpty {
            return .init(text: answer, kind: .answer)
        }
        if voice.state == .listening, asksYesNoByHead, headGestures.isReceiving {
            return .init(text: AylaMessages.headHintVoice, kind: .status)
        }
        if voice.state == .listening, !model.entries.isEmpty, !voice.isMuted {
            return .init(text: "Ayla luistert…", kind: .status)
        }
        return .init(text: voice.state == .thinking ? AylaMessages.thinking : voiceHint(voice), kind: .status)
    }

    private func voiceHint(_ voice: AylaVoiceSession) -> String {
        if heldForPicking { return AylaMessages.voiceHolds }
        if voice.isMuted { return "Je microfoon staat uit. Tik op de microfoon om verder te praten." }
        if voice.state == .starting { return "Microfoon aanzetten…" }
        return "Ik luister. Vraag me bijvoorbeeld welke banen bij je passen of hoe je je cv sterker maakt."
    }

    /// The orb the intro flows into, or (for the outro) where it was when the conversation stopped.
    private func introOrbFrame(for phase: AylaVoiceIntro.Phase) -> CGRect {
        if case .outro = phase { return outroOrbFrame }
        return orbFrame
    }

    private func orbMode(_ state: AylaVoiceSession.State) -> AylaPixelOrb.Mode {
        switch state {
        case .off, .starting: .idle
        case .listening: .listening
        case .thinking: .thinking
        case .speaking: .speaking
        }
    }

    @ViewBuilder
    private func textControls(placeholder: Color) -> some View {
        VStack(spacing: 0) {
            switch model.phase {
            case .thinking:
                AylaStatusIndicator(state: .thinking, message: model.activity.map(AylaMessages.activity) ?? AylaMessages.thinking)
                    .padding(.horizontal, 32)
                    .padding(.bottom, 41)
                    .transition(.opacity)
            case .failed(let message):
                AylaStatusIndicator(state: .failed, message: message)
                    .padding(.horizontal, 32)
                    .padding(.bottom, model.pendingQuestion == nil ? 41 : 35.7)
                    .transition(.opacity)
            case .idle, .writing:
                EmptyView()
            }

            if dictation.isListening, let startedAt = dictation.startedAt {
                AylaDictationBar(text: model.draft, meter: dictation.meter, startedAt: startedAt, onCancel: cancelDictation, onDone: finishDictation)
                    .padding(.leading, 33)
                    .padding(.trailing, 31)
                    .transition(.opacity)
            } else if let lookStep {
                VStack(spacing: 8) {
                    Text(lookStep.problem ?? AylaMessages.lookMissing(logo: lookStep.needsLogo, cover: lookStep.needsCover))
                        .textStyle(.caption)
                        .foregroundStyle(lookStep.problem == nil ? Color.inkMuted : Color.statusRejected)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 33)
                    AylaChoiceBar(choices: lookChoices, onChoose: chooseLook)
                        .padding(.leading, 21)
                        .padding(.trailing, 22)
                }
                .padding(.bottom, -11)
                .vaultFilePicker(source: $logoSource, role: .logo) { lookPicked($0, role: .logo) }
                .vaultFilePicker(source: $coverSource, role: .cover) { lookPicked($0, role: .cover) }
                .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
            } else if let question = model.pendingQuestion, question.choices.count >= 2, !model.pendingQuestionIsOnCard, shownChoicesID == model.entries.last?.id {
                AylaChoiceBar(
                    choices: question.choices.map { AylaChoice(id: $0.id, label: $0.label) },
                    isAboutVault: model.pendingOffersEvidence,
                    picked: headAnswer.flatMap { isYes in
                        question.choices.first { isYes ? AylaVaultOffer.isYes($0.label) : AylaVaultOffer.isNo($0.label) }?.id
                    } ?? buttonAnswerID
                ) { choice in
                    choose(choice.label)
                }
                .padding(.leading, 21)
                .padding(.trailing, 22)
                .padding(.bottom, -11)
                .transition(reduceMotion ? .opacity : .asymmetric(
                    insertion: .move(edge: .bottom).combined(with: .opacity),
                    removal: .opacity
                ))
            } else if let onboarding, model.entries.isEmpty, model.phase == .idle,
                      onboarding.canInvite || onboarding.isInvited {
                OnboardingPrompt(model: onboarding)
                    .padding(.bottom, -11)
            } else {
                if let title = model.contextTitle, !isVoiceActive {
                    AylaContextChip(title: title) { model.clearContext() }
                        .padding(.leading, 33)
                        .padding(.bottom, 8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .transition(.opacity)
                }
                if let project = model.newChatProject, !isVoiceActive {
                    AylaProjectChip(name: project.name) { model.newConversation() }
                        .padding(.leading, 33)
                        .padding(.bottom, 8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .transition(.opacity)
                }
                AylaComposer(
                    text: $model.draft,
                    attachments: model.attachments,
                    isEnabled: model.isAvailable,
                    isOnline: connection.isOnline,
                    isAnswering: model.isAnswering,
                    onStop: {
                        PaveHaptics.tap(.medium)
                        model.stopAnswer()
                    },
                    isListening: dictation.isListening,
                    placeholderColor: placeholder,
                    isFocused: $isComposerFocused,
                    onAdd: toggleAttachMenu,
                    onRemoveAttachment: model.removeAttachment,
                    onMicrophone: toggleDictation,
                    onSend: { send() },
                    onVoice: voiceAction,
                    onVoiceButtonFrame: { voiceButtonFrame = $0 },
                    morph: barSpace
                )
                .overlay(alignment: .bottomLeading) {
                    if isAttachMenuOpen {
                        attachMenu
                            .accessibilityAction(.escape) { isAttachMenuOpen = false }
                            .transition(reduceMotion ? .opacity : .scale(scale: 0.3, anchor: .bottomLeading).combined(with: .opacity))
                    }
                }
                .padding(.leading, 33)
                .padding(.trailing, 31)
                if !isVoiceActive {
                    Text(AylaMessages.disclaimer)
                        .textStyle(.caption)
                        .foregroundStyle(model.phase == .thinking ? Self.onThinkingGlow : Color.inkMuted)
                        .frame(maxWidth: .infinity)
                        .padding(.top, 6)
                }
            }
        }
    }

    /// Space between the last message and what is below it, as in Figma.
    /// Room under the conversation; while typing it grows for the "Ayla denkt na" line under the last message.
    /// While talking there is no such line and the orb shows it, so the room stays the same and nothing moves.
    private var bottomGap: CGFloat {
        if isVoiceActive { return 12 }
        return switch model.phase {
        case .idle, .writing: 12
        case .thinking: 47
        case .failed: 41
        }
    }

    /// Text right on the glow while Ayla thinks: the glow is deep green in light mode and light mint in dark mode.
    private static let onThinkingGlow = Color(uiColor: UIColor { traits in
        traits.userInterfaceStyle == .dark ? UIColor.black.withAlphaComponent(0.7) : UIColor.white.withAlphaComponent(0.85)
    })

    private var placeholderColor: Color {
        model.phase == .idle || model.phase == .writing ? Color.inkMuted : Color.white.opacity(0.85)
    }

    @ViewBuilder
    /// While talking, the orb and its field already show that Ayla is thinking, so the glow at the bottom stays away.
    private var background: some View {
        // The glow rises from the bottom as high as on an iPhone (a third of its screen), on every screen: on the open
        // Duo or an iPad a share of the height turned half the screen dark.
        Color.canvas
            .overlay(alignment: .bottom) {
                switch isVoiceActive ? .idle : model.phase {
                case .idle, .writing:
                    EmptyView()
                case .thinking:
                    glow(.paveThinkingGlow)
                case .failed:
                    glow(.errorGlow)
                }
            }
    }

    private static let glowHeight: CGFloat = 300

    private func glow(_ color: Color) -> some View {
        LinearGradient(colors: [.canvas, color], startPoint: .top, endPoint: .bottom)
            .frame(height: Self.glowHeight)
            .transition(.opacity)
    }

    // MARK: Actions

    private var isFailed: Bool {
        if case .failed = model.phase { true } else { false }
    }

    private var dictationProblemBinding: Binding<Bool> {
        Binding(get: { dictation.problem != nil }, set: { if !$0 { dictation.problem = nil } })
    }

    /// Sending closes the keyboard, so Ayla's answer has the room, as in Messages.
    private func itemTitle(_ id: String?) -> String? {
        guard let id else { return nil }
        return vault?.items.first { $0.id == id }?.title
    }

    /// Ja to "Wil je iets toevoegen?" opens adding evidence, filled with Ayla's proposal and skills; the answer still goes
    /// to Ayla, as on the web.
    private func choose(_ label: String) {
        if choosesVaultItems(label) { return }
        if AylaVaultOffer.isYes(label), handleYes(saying: label) { return }
        if model.pendingOffersEvidence, AylaVaultOffer.isYes(label) {
            openProposedEvidence(from: model.lastReply)
        }
        send(label)
    }

    /// A question the app asks for you after a tap (Vraag Ayla on a vacancy, a skill you miss, what you picked from
    /// the vault). While you talk with her it goes through the spoken conversation, so she answers out loud;
    /// otherwise it is sent as if you typed it.
    private func askAyla(_ text: String) {
        if let voice, isTalking {
            voice.send(typed: text, checksYes: false)
        } else {
            send(text)
        }
    }

    /// "Kies zelf" on Ayla's question about the vault, tapped, typed or said: the picker opens, and what you choose is
    /// all she uses in this conversation.
    private func choosesVaultItems(_ label: String) -> Bool {
        // In your own words too ("laat mezelf kiezen"), not only the label of the button.
        guard vault != nil, let question = model.pendingQuestion, model.lastReply?.accessRequest != nil,
              question.choices.contains(where: { $0.id == AylaVaultOffer.chooseChoiceID }), AylaVaultOffer.wantsToChoose(label)
        else { return false }
        pickVaultItems(then: AylaMessages.useChosen)
        return true
    }

    /// The vault picker over the chat; once you chose, Ayla hears it and goes on with those items only.
    private func pickVaultItems(then message: @escaping (Int) -> String) {
        PaveHaptics.selection()
        isComposerFocused = false
        closingShelf {
            afterPick = message
            picksVaultItem = true
        }
    }

    /// Adding evidence as Ayla proposed it, with the files she said belong to it. A spoken conversation stops: the form
    /// is something to look at.
    private func openProposedEvidence(from reply: AylaReply?) {
        guard let vault else { return }
        let analysis = model.analysis(for: reply)
        let excluded = reply.flatMap { excludedFiles[$0.id] } ?? []
        let documents = (analysis?.uploads ?? model.uploads(for: reply?.proposedAction?.vaultItem)).filter { !excluded.contains($0.checksum) }
        if isTalking { stopVoice() }
        addingFromReplyID = reply?.id
        Task {
            if vault.state != .ready { await vault.load() }
            addEvidence = .proposed(by: reply, vault: vault, documents: documents, analysis: excluded.isEmpty ? analysis : nil)
        }
    }

    /// The form closed: an item that was saved is marked on its card, and Ayla hears it.
    private func addEvidenceClosed() {
        defer { addEvidence = nil; addingFromReplyID = nil }
        guard let flow = addEvidence, flow.savedItemID != nil, let replyID = addingFromReplyID else { return }
        model.markAdded(replyID: replyID, itemID: flow.savedItemID, title: flow.draft.title, uploads: flow.documents)
        startWave()
    }

    private func startWave(fromOrb: Bool = false) {
        // A ring across the whole screen is the kind of motion Reduce Motion asks to leave out; the haptic and the
        // tick that come with it still say it worked.
        guard !reduceMotion else { return }
        let started = Date()
        waveFromOrb = fromOrb
        waveStartedAt = started
        Task {
            try? await Task.sleep(for: .seconds(1.8))
            if waveStartedAt == started { waveStartedAt = nil }
        }
    }

    /// A question for Ja or Nee is open, so a nod or a head shake answers it: in the chat, or while talking once Ayla
    /// has asked it and you have not started to answer in words.
    private var asksYesNoByHead: Bool {
        guard model.pendingYesNo, addEvidence == nil, shelf == nil, !isSavingForUser else { return false }
        // As soon as Ja and Nee show, also while Ayla is still saying the question.
        if let voice, isTalking { return (voice.state == .listening || voice.state == .speaking) && voice.heard.isEmpty }
        return !dictation.isListening
    }

    /// A nod is Ja, a head shake Nee: you feel it, the answer lights up and the line above says what was understood,
    /// a moment before it is sent, as if it was tapped or said.
    private func answerByHead(_ gesture: AylaHeadGesture) {
        if browsesByHead, !asksYesNoByHead {
            switch gesture {
            case .turnRight: moveVacancy(by: 1)
            case .turnLeft: moveVacancy(by: -1)
            case .nod: chooseVacancy()
            case .shake: break
            }
            return
        }
        guard gesture == .nod || gesture == .shake, asksYesNoByHead else { return }
        answerYesNo(gesture == .nod, byHead: true)
    }

    /// Ja or Nee, by a nod or a head shake, or by a tap on the buttons that take the place of the voice bar: you feel
    /// it, the answer lights up and the line says what was understood, then it is sent as if it was said.
    private func answerYesNo(_ isYes: Bool, byHead: Bool) {
        guard headAnswer == nil else { return }
        if isYes { PaveHaptics.success() } else { PaveHaptics.tap(.rigid) }
        answeredByHead = byHead
        headAnswer = isYes
        AccessibilityNotification.Announcement(AylaMessages.yesNoAnswer(isYes, byHead: byHead)).post()
        if let voice, isTalking {
            voice.play(isYes ? .tick : .no)
            voice.send(typed: isYes ? "Ja" : "Nee")
            Task {
                try? await Task.sleep(for: .seconds(1.2))
                headAnswer = nil
            }
            return
        }
        Task {
            try? await Task.sleep(for: .milliseconds(450))
            answer(isYes)
            try? await Task.sleep(for: .milliseconds(900))
            headAnswer = nil
        }
    }

    private func answer(_ isYes: Bool) {
        if let question = model.pendingQuestion, question.choices.count >= 2, !model.pendingQuestionIsOnCard,
           let choice = question.choices.first(where: { isYes ? AylaVaultOffer.isYes($0.label) : AylaVaultOffer.isNo($0.label) }) {
            choose(choice.label)
            return
        }
        let word = isYes ? "Ja" : "Nee"
        if isYes, handleYes(saying: word) { return }
        guard connection.isOnline else { return }
        model.send(word)
    }

    /// A Ja that PAVE carries out itself: putting Ayla's evidence in the vault, adding photos to what just went in,
    /// or asking someone to confirm it. True when it did; Ayla then hears what happened instead of the Ja.
    private func handleYes(saying words: String) -> Bool {
        if let reply = model.lastReply, model.pendingQuestionIsOnCard, !model.addedReplies.contains(reply.id), AylaVaultOffer.asksToPutInVault(reply) {
            addEvidenceForUser(from: reply, saying: words)
            return true
        }
        switch model.followUp {
        case .photos(let itemID):
            choosePhotos(for: itemID)
            return true
        case .confirmation(let itemID):
            guard let item = vault?.items.first(where: { $0.id == itemID }) else { return false }
            if isTalking { stopVoice() }
            confirmationItem = item
            return true
        case nil:
            break
        }
        // While talking, a Ja to adding evidence that is not complete yet opens the form; Ayla still hears the Ja.
        if isTalking, model.pendingOffersEvidence, let reply = model.lastReply, !model.addedReplies.contains(reply.id) {
            openProposedEvidence(from: reply)
        }
        return false
    }

    // MARK: Photos for an item that just went in

    private var itemPhotosRoom: Int {
        guard let photoTargetID, let item = vault?.items.first(where: { $0.id == photoTargetID }) else { return VaultAddEvidenceModel.maximumDocuments }
        return max(1, VaultAddEvidenceModel.maximumDocuments - (vault?.documents(of: item).count ?? 0))
    }

    /// While choosing, a spoken conversation stops listening, so the room around you is not sent as a question.
    private func choosePhotos(for itemID: String) {
        if let voice, isTalking, !voice.isMuted {
            voice.toggleMute()
            mutedForPhotos = true
        }
        photoTargetID = itemID
        photosForItemID = itemID
    }

    private func itemPhotosClosed() {
        photosForItemID = nil
        Task {
            // The chosen photos arrive just after the picker closes; without any, listening goes on.
            try? await Task.sleep(for: .milliseconds(300))
            if itemPhotoItems.isEmpty, photoTargetID != nil, !isAddingItemPhotos { listenAgainAfterPhotos() }
        }
    }

    private func listenAgainAfterPhotos() {
        photoTargetID = nil
        if mutedForPhotos, let voice, voice.isMuted { voice.toggleMute() }
        mutedForPhotos = false
    }

    /// A photo as JPEG at its full size, as before, but off the main thread: decoding a 48 MP photo there froze the chat.
    @concurrent
    nonisolated private static func jpeg(from data: Data) async -> Data? {
        UIImage(data: data)?.jpegData(compressionQuality: 0.85)
    }

    private func addItemPhotos(_ items: [PhotosPickerItem], to itemID: String) async {
        guard let vault else { return }
        isAddingItemPhotos = true
        defer { isAddingItemPhotos = false }
        let day = Date.now.formatted(.iso8601.year().month().day())
        var added = 0
        for item in items {
            guard let data = try? await item.loadTransferable(type: Data.self), let jpeg = await Self.jpeg(from: data) else { continue }
            let upload = VaultUpload(data: jpeg, fileName: "Foto \(day) \(added + 1).jpeg", mimeType: "image/jpeg")
            do {
                try await vault.attach(upload, to: itemID)
                added += 1
            } catch {
                break
            }
        }
        listenAgainAfterPhotos()
        guard added > 0 else {
            fileProblem = AylaMessages.fileUnreadable
            return
        }
        await vault.load()
        PaveHaptics.success()
        let title = vault.items.first { $0.id == itemID }?.title ?? "je bewijs"
        let notice = AylaMessages.photosAdded(added, to: title)
        if let voice, isTalking {
            voice.play(.saved)
            voice.send(typed: notice, checksYes: false)
        } else {
            model.send(notice)
        }
        startWave(fromOrb: isTalking)
    }

    // MARK: Vacancies while talking

    /// How many messages the cards stay under the orb after a search, so you can ask about them, compare them or
    /// practise for one; after that the conversation has moved on.
    private static let voiceVacancyReach = 6

    /// The newest search while talking, as long as the conversation is still about it; not during a practice
    /// interview, which is about one vacancy only.
    private var voiceSearch: AylaChatModel.Entry? {
        guard isTalking, model.practice == nil,
              let index = model.entries.lastIndex(where: { !Self.vacancies(in: $0).isEmpty }),
              model.entries.count - index <= Self.voiceVacancyReach
        else { return nil }
        return model.entries[index]
    }

    private var voiceSearchID: String? { voiceSearch?.id }

    /// The vacancies under the orb while talking, gone through one by one.
    private var voiceVacancies: [Vacancy] {
        voiceSearch.map(Self.vacancies(in:)) ?? []
    }

    /// Names the speech model may hear: what Ayla found and showed. Nothing from the vault, which only goes to the AI
    /// when you allow it.
    private var voiceHints: [String] {
        var names = ["Ayla", "PAVE"]
        if let first = model.firstName { names.append(first) }
        for vacancy in latestVacancies {
            names += [vacancy.company, vacancy.title] + (vacancy.city.map { [$0] } ?? [])
            names += (vacancy.matches + vacancy.skillGap).map(\.skill)
        }
        if let practice = model.practice { names += [practice.company, practice.title] }
        return names
    }

    /// Knopmodus in the chat: Ayla's answer choices, the vacancies under the orb, and your recent chats. A full press
    /// answers, asks about the vacancy or opens the chat; without a choice it ends a spoken conversation.
    private var cameraMenus: [CameraMenu] {
        var menus: [CameraMenu] = []
        let choices: [AylaChoice] = isTalking ? voiceChoices : (model.pendingQuestion?.choices.map { AylaChoice(id: $0.id, label: $0.label) } ?? [])
        if choices.count >= 2 {
            menus.append(CameraMenu(id: "answer", title: "Antwoord", symbol: "checkmark.bubble", items: choices.map(\.label), keys: choices.map(\.id), onPress: { index in
                guard choices.indices.contains(index) else { return }
                answerByButton(choices[index])
            }))
        }
        let vacancies = voiceVacancies
        if browsesByHead, !vacancies.isEmpty {
            menus.append(CameraMenu(
                id: "vacancies", title: "Vacature", symbol: "briefcase", items: vacancies.map(\.title), selected: vacancyIndex,
                onSwipe: { index in withAnimation(.snappy(duration: 0.25)) { vacancyIndex = index } },
                onPress: { index in
                    vacancyIndex = index
                    chooseVacancy()
                }
            ))
        }
        if let reply = model.lastReply, reply.proposedAction?.vaultItem != nil, reply.accessRequest == nil, !model.addedReplies.contains(reply.id) {
            menus.append(CameraMenu(id: "concept", title: "Bewijs", symbol: "doc.badge.plus", items: [AylaMessages.conceptAdd], onPress: { _ in
                openProposedEvidence(from: reply)
            }))
        }
        // Sliding through the conversation: at the right the newest, at the left the start.
        if !isTalking, scrollRoom > 0, !model.entries.isEmpty {
            menus.append(.slider(id: "chat-scroll", title: "Scrollen", symbol: "arrow.up.and.down", value: 1) { value in
                withAnimation(.easeOut(duration: 0.15)) { scrollPosition.scrollTo(y: CGFloat(value) * scrollRoom) }
            })
        }
        let chats = Array(model.conversationList.visible.sorted { $0.updatedAt > $1.updatedAt }.prefix(8))
        if !chats.isEmpty, !isTalking {
            menus.append(CameraMenu(id: "chats", title: "Chats", symbol: "bubble.left.and.bubble.right", items: chats.map { $0.title.isEmpty ? "Gesprek" : $0.title }, keys: chats.map(\.id), onPress: { index in
                guard chats.indices.contains(index) else { return }
                Task { await model.open(chats[index]) }
            }))
        }
        return menus
    }

    /// The answer the Camera Control button rests on, lit up in the choices until a full press sends it.
    private var buttonAnswerID: String? {
        cameraControl?.highlight.flatMap { $0.menu == "answer" ? $0.key : nil }
    }

    /// An answer chosen with the Camera Control button: the same as tapping it.
    private func answerByButton(_ choice: AylaChoice) {
        if isTalking {
            chooseWhileTalking(choice)
        } else if AylaVaultOffer.isYes(choice.label) || AylaVaultOffer.isNo(choice.label) {
            answerYesNo(AylaVaultOffer.isYes(choice.label), byHead: false)
        } else {
            choose(choice.label)
        }
    }

    /// Ayla's choices in place of the voice bar while she asks for one, even while she is still saying it: the same
    /// as under the chat (also when the chat shows the question on the evidence card, which the orb covers), or Ja and
    /// Nee for a question in her words that asks for one of them.
    private var voiceChoices: [AylaChoice] {
        guard let voice, isTalking, voice.isActive, voice.state != .thinking else { return [] }
        if let choices = model.pendingQuestion?.choices, choices.count >= 2 {
            return choices.map { AylaChoice(id: $0.id, label: $0.label) }
        }
        guard model.pendingYesNo else { return [] }
        return [AylaChoice(id: "yes", label: "Ja"), AylaChoice(id: "no", label: "Nee")]
    }

    /// A tap on one of those choices while talking: Ja and Nee get the same feedback as a nod; another choice is sent
    /// as if it was said.
    private func chooseWhileTalking(_ choice: AylaChoice) {
        if choosesVaultItems(choice.label) { return }
        if AylaVaultOffer.isYes(choice.label) || AylaVaultOffer.isNo(choice.label) {
            answerYesNo(AylaVaultOffer.isYes(choice.label), byHead: false)
            return
        }
        PaveHaptics.selection()
        voice?.play(.tick)
        voice?.send(typed: choice.label)
    }

    private var browsesByHead: Bool {
        isTalking && !orbMotion.isLow && !voiceVacancies.isEmpty && voice?.isActive == true
    }

    private struct HeadMode: Equatable {
        let yesNo: Bool
        let browse: Bool
    }

    private var headMode: HeadMode {
        HeadMode(yesNo: asksYesNoByHead, browse: browsesByHead)
    }

    private var vacancyDeck: AylaVoiceVacancyDeck? {
        let vacancies = voiceVacancies
        guard browsesByHead, !vacancies.isEmpty else { return nil }
        return AylaVoiceVacancyDeck(
            vacancies: vacancies,
            index: $vacancyIndex,
            followsHead: headGestures.isReceiving,
            chosenIDs: compareIDs,
            isSaved: { model.isSaved($0) },
            onToggleSave: model.canSaveVacancies ? { vacancy in
                model.toggleSaved(vacancy)
                voice?.play(.tick)
            } : nil,
            onOpen: { vacancy in
                guard let index = voiceVacancies.firstIndex(where: { $0.id == vacancy.id }) else { return }
                _ = openVacancy(at: index)
            },
            onTask: { task, vacancy in run(task, on: [vacancy]) },
            onToggleCompare: toggleCompare,
            onCompare: compareChosen,
            onClearCompare: { compareIDs = [] },
            savedCount: model.canSaveVacancies ? model.savedVacancies.count : 0,
            onShowSaved: openSavedVacancies
        )
    }

    /// Talking with the orb in the middle of the screen, not small above the voice bar.
    private var isVoiceStageUp: Bool {
        isTalking && !orbMotion.isLow
    }

    private var practiceBar: VacancyPracticeBar? {
        if let practice = model.practice { return VacancyPracticeBar(vacancy: practice, onStop: stopPractice) }
        // Ended, and Ayla said her last word: the report is one tap away.
        guard let finished = model.finishedPractice, !model.isAnswering else { return nil }
        return VacancyPracticeBar(vacancy: finished.vacancy, onStop: {}) {
            if isTalking { stopVoice() }
            practiceReport = PracticeReportRequest(vacancy: finished.vacancy, turns: model.finishedPracticeTurns(), items: vault?.items ?? [])
            reportVacancy = finished.vacancy
        }
    }

    /// A button on a vacancy: the question goes in the chat as yours, and Ayla answers it, out loud while talking.
    private func run(_ task: AylaRequest.VacancyTask, on vacancies: [Vacancy]) {
        // "Solliciteren" opens the CV and the letter for this vacancy; without the vault Ayla helps in the chat instead.
        if task == .prepare, let vacancy = vacancies.first, vault != nil {
            openApplication(for: vacancy)
            return
        }
        guard let question = model.question(for: task, about: vacancies) else { return }
        PaveHaptics.tap(.medium)
        if task == .compare { compareIDs = [] }
        // With AirPods in, practising is talking: Ayla asks out loud, you answer out loud, hands free.
        if task == .interview, !isTalking, AylaHeadGestures.hasBluetoothHeadphones {
            startVoice()
            Task {
                for _ in 0..<30 where voice?.isActive != true {
                    try? await Task.sleep(for: .milliseconds(100))
                }
                guard isTalking else { return }
                askAyla(question)
            }
            return
        }
        voice?.play(.tick)
        askAyla(question)
    }

    private func openApplication(for vacancy: Vacancy) {
        guard let vault else { return }
        PaveHaptics.tap(.medium)
        if isTalking { stopVoice() }
        Task {
            application = await ApplicationStudioModel.open(for: vacancy, vault: vault, profile: profile, firstName: model.firstName, service: model.service)
        }
    }

    private func toggleCompare(_ vacancy: Vacancy) {
        if let index = compareIDs.firstIndex(of: vacancy.id) {
            compareIDs.remove(at: index)
        } else if compareIDs.count < 3 {
            compareIDs.append(vacancy.id)
        }
    }

    private func compareChosen() {
        let all = latestVacancies + model.savedVacancies.map(\.vacancy)
        let chosen = compareIDs.compactMap { id in all.first { $0.id == id } }
        run(.compare, on: chosen)
    }

    private func stopPractice() {
        guard let question = model.stopPracticeQuestion() else { return }
        askAyla(question)
    }

    private func moveVacancy(by step: Int) {
        let next = vacancyIndex + step
        guard voiceVacancies.indices.contains(next) else {
            PaveHaptics.tap(.soft)
            return
        }
        withAnimation(.snappy(duration: 0.25)) { vacancyIndex = next }
        PaveHaptics.selection()
        voice?.play(.tick)
    }

    /// Ayla tells more about this one: why it fits and what is still missing.
    private func chooseVacancy() {
        let vacancies = voiceVacancies
        guard let voice, !vacancies.isEmpty else { return }
        PaveHaptics.tap(.medium)
        voice.play(.tick)
        voice.send(typed: AylaMessages.vacancyAsk(vacancies[min(vacancyIndex, vacancies.count - 1)]), checksYes: false)
    }

    /// A yes in words to "Zal ik het in je kluis zetten?": Ayla puts it in the vault, without the form. When something
    /// required is missing, or the save fails, the form opens instead, so nothing is saved halfway out of sight.
    private func addEvidenceForUser(from reply: AylaReply, saying words: String?) {
        guard let vault, !isSavingForUser else { return }
        isSavingForUser = true
        let analysis = model.analysis(for: reply)
        let excluded = excludedFiles[reply.id] ?? []
        let documents = (analysis?.uploads ?? model.uploads(for: reply.proposedAction?.vaultItem)).filter { !excluded.contains($0.checksum) }
        PaveHaptics.tap(.light)
        Task {
            defer { isSavingForUser = false }
            if vault.state != .ready { await vault.load() }
            let flow = VaultAddEvidenceModel.proposed(by: reply, vault: vault, documents: documents, analysis: excluded.isEmpty ? analysis : nil)
            if flow.aylaFill != .reading, flow.aylaProposals.count <= 1, await flow.saveFromChat() {
                let talking = isTalking ? voice : nil
                // Without a logo or cover the bar asks for them first, as on the web; not while talking hands-free.
                if talking == nil, let id = flow.savedItemID, let step = await lookStep(for: id, reply: reply, title: flow.draft.title, uploads: flow.documents, words: words) {
                    model.noteAdded(replyID: reply.id, itemID: id, uploads: flow.documents)
                    startWave()
                    withAnimation(.spring(duration: 0.4, bounce: 0.12)) { lookStep = step }
                    return
                }
                model.markAdded(
                    replyID: reply.id, itemID: flow.savedItemID, title: flow.draft.title, uploads: flow.documents, saying: words,
                    deliver: talking.map { voice in { voice.send(typed: $0, checksYes: false) } }
                )
                talking?.play(.saved)
                startWave(fromOrb: talking != nil)
            } else {
                if isTalking { stopVoice() }
                addingFromReplyID = reply.id
                addEvidence = flow
            }
        }
    }

    // MARK: Logo and cover after adding from the chat

    struct LookStep: Equatable {
        let itemID: String
        let title: String
        let words: String?
        var needsLogo: Bool
        var needsCover: Bool
        var problem: String?
    }

    /// What the new item still lacks of its look; nil when it has a logo and a cover.
    private func lookStep(for itemID: String, reply: AylaReply, title: String, uploads: [VaultUpload], words: String?) async -> LookStep? {
        guard let vault else { return nil }
        if !vault.items.contains(where: { $0.id == itemID }) { await vault.load() }
        guard let item = vault.items.first(where: { $0.id == itemID }) else { return nil }
        let needsLogo = vault.logo(of: item) == nil
        let needsCover = vault.cover(of: item) == nil
        guard needsLogo || needsCover else { return nil }
        return LookStep(itemID: itemID, title: title, words: words, needsLogo: needsLogo, needsCover: needsCover)
    }

    private var lookChoices: [AylaChoice] {
        guard let lookStep else { return [] }
        return (lookStep.needsLogo ? [AylaChoice(id: "logo", label: AylaMessages.lookLogo)] : [])
            + (lookStep.needsCover ? [AylaChoice(id: "cover", label: AylaMessages.lookCover)] : [])
            + [AylaChoice(id: "done", label: AylaMessages.lookDone)]
    }

    private func chooseLook(_ choice: AylaChoice) {
        switch choice.id {
        case "logo": logoSource = .photos
        case "cover": coverSource = .photos
        default: finishLook()
        }
    }

    /// A picked logo or cover goes onto the item; once both are there, the step is done by itself.
    private func lookPicked(_ result: Result<VaultUpload, VaultUpload.Problem>, role: VaultFileRole) {
        guard let step = lookStep, let vault, case .success(let upload) = result else {
            if case .failure = result { lookStep?.problem = AylaMessages.lookFailed }
            return
        }
        Task {
            do {
                try await vault.attach(upload, to: step.itemID)
                PaveHaptics.success()
                withAnimation(.snappy(duration: 0.25)) {
                    if role == .logo { lookStep?.needsLogo = false } else { lookStep?.needsCover = false }
                    lookStep?.problem = nil
                }
                if lookStep?.needsLogo == false, lookStep?.needsCover == false { finishLook() }
            } catch {
                lookStep?.problem = AylaMessages.lookFailed
            }
        }
    }

    /// The look step is done: only now does Ayla hear it is in the vault, and she asks what is next.
    private func finishLook() {
        guard let step = lookStep else { return }
        withAnimation(.easeOut(duration: 0.2)) { lookStep = nil }
        model.tellAdded(title: step.title, saying: step.words)
    }

    /// "Zelf invullen" on the card, as on the web: the form, empty, with the chat's files.
    private func fillMyself(from reply: AylaReply) {
        guard let vault else { return }
        let analysis = model.analysis(for: reply)
        let excluded = excludedFiles[reply.id] ?? []
        let documents = (analysis?.uploads ?? model.uploads(for: reply.proposedAction?.vaultItem)).filter { !excluded.contains($0.checksum) }
        let category = reply.proposedAction?.vaultItem?.category.category ?? .projects
        PaveHaptics.tap(.light)
        if isTalking { stopVoice() }
        addingFromReplyID = reply.id
        Task {
            if vault.state != .ready { await vault.load() }
            addEvidence = .filledByYou(vault: vault, category: category, documents: documents)
        }
    }

    private func send(_ text: String? = nil) {
        // Nothing but "open kluis": the page opens, and Ayla does not answer on top of that.
        if text == nil, !model.isAnswering, model.attachments.isEmpty, let screen = AylaScreenRequest.screenOnlyAsked(in: model.draft) {
            dictation.stop()
            isComposerFocused = false
            model.draft = ""
            showsShelfReply = false
            openPage(AylaReply.Navigation(screen: screen))
            return
        }
        // Something she does in the app herself needs no answer, and mostly no connection either.
        if text == nil, model.attachments.isEmpty, runAppCommand(model.draft) != nil {
            model.draft = ""
            return
        }
        guard connection.isOnline, !isSavingForUser else { return }
        localReply = nil
        dictation.stop()
        isComposerFocused = false
        let message = text ?? model.draft
        let words = message.trimmingCharacters(in: .whitespacesAndNewlines)
        if text == nil, !model.isAnswering, AylaVaultOffer.isConfirmation(words), handleYes(saying: words) {
            model.draft = ""
            return
        }
        if text == nil, !model.isAnswering, choosesVaultItems(words) {
            model.draft = ""
            return
        }
        model.send(message)
    }


    private var isVoiceActive: Bool { voice?.isActive == true }

    private enum OrbPlace {
        /// Large in the middle.
        case center
        /// Small above the voice bar.
        case bar
    }

    /// A place of the orb moved (the keyboard, turning the device): the orb glides along. The first time it is
    /// simply there.
    private func place(_ place: OrbPlace, at frame: CGRect) {
        let old = place == .center ? stageSlot : barSlot
        guard old != frame else { return }
        let update = {
            switch place {
            case .center: stageSlot = frame
            case .bar: barSlot = frame
            }
        }
        if old.isEmpty || reduceMotion {
            update()
        } else {
            withAnimation(.smooth(duration: 0.35), update)
        }
    }

    /// Where the orb is on screen, once it has arrived.
    private var orbFrame: CGRect {
        AylaOrbTrack<EmptyView>.frame(of: orbMotion, stage: stageSlot, bar: barSlot)
    }

    /// Talking full screen: at the start of an empty chat and on iPhone, until the orb is dragged down. On iPad and
    /// the open Duo there is room for both, so with a conversation the orb sits above the voice bar.
    private var wantsVoiceStage: Bool {
        guard !model.isLoadingConversation else { return false }
        return prefersVoiceStage ?? (model.entries.isEmpty || sizeClass == .compact)
    }

    private var canDragOrb: Bool {
        isTalking && !model.isLoadingConversation
    }

    /// How far the orb travels between its places.
    private var orbTravel: CGFloat {
        guard !stageSlot.isEmpty, !barSlot.isEmpty else { return 300 }
        return max(120, barSlot.midY - stageSlot.midY)
    }

    /// The conversation shows when not talking, and while talking only once the small orb has landed above the
    /// voice bar.
    private var showsConversation: Bool {
        !isTalking || (orbMotion.isLow && orbMotion.hasArrived)
    }

    /// Like ChatGPT: drag the large orb down to see the conversation, or the small one up to talk full screen. The
    /// orb does not follow the finger: it gives a little, like elastic, and stretches towards it. Let go far enough,
    /// or flick, and it jumps to its other place, popping to its new size on the way; otherwise it springs back.
    private var orbDragGesture: some Gesture {
        DragGesture(minimumDistance: 6, coordinateSpace: .global)
            .updating($isHoldingOrb) { _, isHolding, _ in isHolding = true }
            .onChanged { value in
                if !orbMotion.isDragging { orbMotion.grab() }
                let finger = orbMotion.drag(by: value.translation.height)
                isOrbReadyToSwitch = finger * orbDirection > AylaOrbMotion.switchDistance
            }
            .onEnded { value in
                isOrbReadyToSwitch = false
                let pulled = value.translation.height * orbDirection
                let heading = value.predictedEndTranslation.height * orbDirection
                let isFlickedBack = value.velocity.height * orbDirection < -300
                let switches = (pulled > AylaOrbMotion.switchDistance && !isFlickedBack) || heading > AylaOrbMotion.flickDistance
                guard switches else {
                    orbSpringBacks += 1
                    orbMotion.letGo(velocity: value.velocity.height, reduceMotion: reduceMotion)
                    return
                }
                orbSnaps += 1
                orbMotion.switchPlace(velocity: value.velocity.height, travel: orbTravel, reduceMotion: reduceMotion) {
                    orbLandings += 1
                }
                prefersVoiceStage = !orbMotion.isLow
            }
    }

    /// Down from the middle, up from the voice bar.
    private var orbDirection: CGFloat {
        orbMotion.isLow ? -1 : 1
    }

    private var isOutroRunning: Bool {
        if case .outro = introPhase { true } else { false }
    }

    /// Talking with Ayla needs her server; with the demo sign-in there is no voice button.
    private var voiceAction: (() -> Void)? {
        guard model.isAvailable else { return nil }
        return { startVoice() }
    }

    private var voiceProblemBinding: Binding<Bool> {
        Binding(get: { voiceProblem != nil }, set: { if !$0 { voiceProblem = nil } })
    }

    /// Starts the spoken conversation. The orb comes out of the voice button: its blocks burst out of it and swirl
    /// into place, after which the field around the orb rolls out.
    private func startVoice() {
        dictation.stop()
        readAloud.stop()
        isComposerFocused = false
        isAttachMenuOpen = false
        let session = voice ?? AylaVoiceSession(model: model)
        session.onYes = { handleYes(saying: $0) }
        session.hints = { voiceHints }
        voice = session
        stageSlot = .zero
        barSlot = .zero
        orbMotion.jump(to: wantsVoiceStage ? 0 : 1)
        withAnimation(voiceAnimation) { isTalking = true }
        fieldRevealedAt = nil
        if reduceMotion {
            introPhase = nil
            isOrbHidden = false
            fieldRevealedAt = .now
        } else {
            let phase = AylaVoiceIntro.Phase.intro(.now)
            introPhase = phase
            isOrbHidden = true
            Task {
                try? await Task.sleep(for: AylaVoiceIntro.introArrival)
                guard introPhase == phase else { return }
                isOrbHidden = false
                fieldRevealedAt = .now
                try? await Task.sleep(for: AylaVoiceIntro.introDuration - AylaVoiceIntro.introArrival)
                if introPhase == phase { introPhase = nil }
            }
        }
        Task {
            await session.start()
            if let problem = session.problem {
                withAnimation(voiceAnimation) { isTalking = false }
                voiceProblem = problem
                introPhase = nil
                isOrbHidden = false
            }
        }
    }

    /// Stops the spoken conversation: the orb falls apart into its blocks, which swirl back into the voice button.
    private func stopVoice() {
        guard let voice else { return }
        isAttachMenuOpen = false
        fieldRevealedAt = nil
        if !reduceMotion {
            outroOrbFrame = orbFrame
            let phase = AylaVoiceIntro.Phase.outro(.now)
            introPhase = phase
            Task {
                try? await Task.sleep(for: AylaVoiceIntro.outroDuration)
                if introPhase == phase { introPhase = nil }
            }
        }
        withAnimation(voiceAnimation) { isTalking = false }
        voice.stop()
    }

    /// Text field and voice bar melt into each other with this.
    private var voiceAnimation: Animation {
        reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.55, bounce: 0.2)
    }

    private var fileProblemBinding: Binding<Bool> {
        Binding(get: { fileProblem != nil }, set: { if !$0 { fileProblem = nil } })
    }

    private func toggleAttachMenu() {
        isComposerFocused = false
        isAttachMenuOpen.toggle()
    }

    private func chooseFile() {
        isAttachMenuOpen = false
        isChoosingFile = true
    }

    static func sources(in entry: AylaChatModel.Entry) -> [AylaBlock.Source]? {
        entry.reply?.blocks.lazy.compactMap { block -> [AylaBlock.Source]? in
            if case .sources(let items) = block { return items }
            return nil
        }.first
    }

    static func educations(in entry: AylaChatModel.Entry) -> [AylaEducation] {
        entry.reply?.blocks.lazy.compactMap { block -> [AylaEducation]? in
            if case .educations(let items, _) = block { return items }
            return nil
        }.first ?? []
    }

    /// A study from Ayla's results into the plan of this chat as a step, or, without a plan, into a plan of its own
    /// that this chat then belongs to.
    private func putInPlan(_ education: AylaEducation) {
        guard let plans else { return }
        if let plan = chatPlan {
            guard !plan.steps.contains(where: { $0.metadata[AylaEducation.idKey] == education.id }) else { return }
            withAnimation(.easeOut(duration: 0.2)) { plans.addStepAfterCurrent(EducationMessages.step(for: education), to: plan.id) }
            PaveHaptics.success()
            AccessibilityNotification.Announcement(EducationMessages.addedTo(plan.name)).post()
            // The flow goes on: Ayla says what the step of now is and offers help with it, as on the web.
            model.continueAfter([.init("addPlanStep", ok: true, said: education.cardResult(addedTo: plan.name))], spoken: false, otherwise: nil)
            return
        }
        Task {
            guard let made = await plans.create(name: education.name, goal: EducationMessages.template(for: education).goal, from: EducationMessages.template(for: education)) else { return }
            putChat(in: made)
            PaveHaptics.success()
            AccessibilityNotification.Announcement(EducationMessages.planMade(made.name)).post()
            model.continueAfter([.init("workOnPlan", ok: true, said: education.cardResult(madePlan: made.name))], spoken: false, otherwise: nil)
        }
    }

    /// The plan this chat is in, or that it will start in.
    private var chatPlan: PavePlan? {
        plans?.activePlan(conversationID: model.conversationID, newChatPlanID: model.newChatPlan?.planID)
    }

    /// "Plan toevoegen": a chat that exists moves into the plan; a new one starts in it with its first message.
    private func putChat(in plan: PavePlan) {
        if let id = model.conversationID {
            if let old = chatPlan, old.id != plan.id { plans?.detach(conversationID: id, from: old.id) }
            let title = model.conversationList.conversations.first { $0.id == id }?.title ?? ""
            plans?.attach(conversationID: id, title: title, to: plan.id)
        } else {
            model.startInPlan(plan.id)
        }
    }

    private func takeChatOutOfPlan() {
        guard let plan = chatPlan else { return }
        if let id = model.conversationID {
            plans?.detach(conversationID: id, from: plan.id)
        } else {
            model.startInPlan(nil)
        }
    }

    private var attachMenu: some View {
        AylaAttachMenu(
            onAddFile: { chooseFile() },
            onPhoto: { isAttachMenuOpen = false; isChoosingPhotos = true },
            onPickItem: vault == nil || vault?.state == .ready && vault?.items.isEmpty == true ? nil : { isAttachMenuOpen = false; picksVaultItem = true },
            onScan: scanAction,
            onPaste: { addPasted() },
            onPickPlan: plans == nil ? nil : { isAttachMenuOpen = false; picksPlan = true },
            planName: chatPlan?.name
        )
    }

    /// Photos from the library, several at once: each becomes a JPEG without its location, written to a file of our
    /// own and read like a chosen file, one after the other so their names stay apart.
    private func addPhotos(_ items: [PhotosPickerItem]) async {
        let model = model
        let day = Date.now.formatted(.iso8601.year().month().day())
        for item in items {
            guard model.attachments.count < AylaAttachment.maxCount else {
                fileProblem = AylaMessages.tooManyFiles
                return
            }
            guard let data = try? await item.loadTransferable(type: Data.self), let jpeg = await Self.jpeg(from: data) else {
                fileProblem = AylaMessages.fileUnreadable
                continue
            }
            let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString, directoryHint: .isDirectory)
            defer { try? FileManager.default.removeItem(at: folder) }
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                let url = folder.appending(path: model.uniqueAttachmentName("Foto \(day).jpeg"))
                try jpeg.write(to: url)
                let file = try await AttachmentReader.file(url)
                model.attach(file.attachment, upload: file.upload ?? VaultUpload(data: jpeg, fileName: url.lastPathComponent, mimeType: "image/jpeg"))
                PaveHaptics.tap(.light)
            } catch {
                fileProblem = AylaMessages.fileUnreadable
            }
        }
    }

    private func addFiles(_ result: Result<[URL], any Error>) {
        guard case .success(let urls) = result else { return }
        let model = model
        Task {
            for url in urls {
                guard model.attachments.count < AylaAttachment.maxCount else {
                    fileProblem = AylaMessages.tooManyFiles
                    return
                }
                if let file = try? await AttachmentReader.file(url) {
                    model.attach(file.attachment, upload: file.upload)
                } else {
                    fileProblem = AylaMessages.fileUnreadable
                }
            }
        }
    }

    /// Only where the device has a camera that can scan documents.
    private var scanAction: (() -> Void)? {
        guard DocumentScanner.isAvailable else { return nil }
        return { scanDocument() }
    }

    private func scanDocument() {
        isAttachMenuOpen = false
        isScanning = true
    }

    private func addScan(_ pages: [CGImage]) {
        guard !pages.isEmpty else { return }
        let name = "Scan \(Date.now.formatted(.dateTime.day().month(.abbreviated).locale(Locale(identifier: "nl_NL")))).pdf"
        let model = model
        Task {
            guard model.attachments.count < AylaAttachment.maxCount else {
                fileProblem = AylaMessages.tooManyFiles
                return
            }
            if let file = try? await AttachmentReader.file(pages: pages, name: name) {
                model.attach(file.attachment, upload: file.upload)
                PaveHaptics.success()
            } else {
                fileProblem = AylaMessages.fileUnreadable
            }
        }
    }

    private func addPasted() {
        isAttachMenuOpen = false
        guard model.attachments.count < AylaAttachment.maxCount else {
            fileProblem = AylaMessages.tooManyFiles
            return
        }
        let url: URL
        do {
            url = try AttachmentReader.clipboardFile()
        } catch AttachmentReader.Failure.refused {
            fileProblem = AylaMessages.pasteRefused
            return
        } catch {
            fileProblem = AylaMessages.fileUnreadable
            return
        }
        let model = model
        Task {
            defer { try? FileManager.default.removeItem(at: url.deletingLastPathComponent()) }
            if let file = try? await AttachmentReader.file(url) {
                model.attach(file.attachment, upload: file.upload)
                PaveHaptics.tap(.light)
            } else {
                fileProblem = AylaMessages.fileUnreadable
            }
        }
    }

    /// Files dragged in or pasted: read on the device, like a chosen file.
    private func addProviders(_ providers: [NSItemProvider]) {
        let model = model
        Task {
            for provider in providers {
                guard model.attachments.count < AylaAttachment.maxCount else {
                    fileProblem = AylaMessages.tooManyFiles
                    return
                }
                if let file = try? await AttachmentReader.file(provider) {
                    model.attach(file.attachment, upload: file.upload)
                    PaveHaptics.tap(.light)
                } else {
                    fileProblem = AylaMessages.fileUnreadable
                }
            }
        }
    }

    private func scrollToBottom() {
        Task {
            await Task.yield()
            withAnimation(.easeOut(duration: 0.3)) { scrollPosition.scrollTo(edge: .bottom) }
        }
    }

    /// The vacancies of one of Ayla's answers, over the chat as the vault is; a new search while they are open just
    /// shows the new ones.
    private func openVacancies(from entryID: String) {
        vacancyTab = .found
        openVacanciesID = entryID
        pageDriver.vacancy = nil
        if shelf != .vacancies { openShelf(.vacancies) }
        // A question under the vacancies (may she show what fits you?) is answered on top of them.
        if let entry = model.entries.first(where: { $0.id == entryID }), model.question(for: entry) != nil, entry.id == model.entries.last?.id {
            showsShelfReply = true
        }
    }

    /// The vacancies of Ayla's newest search in this chat.
    private var latestVacancies: [Vacancy] {
        model.entries.last { !Self.vacancies(in: $0).isEmpty }.map(Self.vacancies(in:)) ?? []
    }

    /// What "de tweede" means: the list in the open panel, or else the newest search.
    private var shownVacancies: [Vacancy] {
        guard shelf == .vacancies else { return latestVacancies }
        return VacancyList.shown(vacancyTab, found: openVacancies ?? [], model: model)
    }

    /// "Open de tweede vacature": the list opens if needed, then that vacancy inside it.
    private func openVacancy(at place: Int) -> String {
        let vacancies = shownVacancies
        guard !vacancies.isEmpty else { return "Er zijn nog geen vacatures in dit gesprek. Vraag me eerst vacatures te zoeken." }
        let index = place == -1 ? vacancies.count - 1 : place
        guard vacancies.indices.contains(index) else { return "Zo veel vacatures zijn er niet. Er zijn er \(vacancies.count)." }
        if shelf != .vacancies, let entry = model.entries.last(where: { !Self.vacancies(in: $0).isEmpty }) {
            openVacancies(from: entry.id)
        }
        let vacancy = vacancies[index]
        Task {
            try? await Task.sleep(for: .milliseconds(shelf == .vacancies ? 0 : 500))
            pageDriver.vacancy = vacancy
        }
        return "Ik open \(vacancy.title) bij \(vacancy.company)."
    }

    /// "Bewaar deze vacature": the one under the orb while talking, the only one, or the one named by its place.
    private func saveVacancy(at place: Int?) -> String {
        let vacancies = shownVacancies
        guard model.canSaveVacancies else { return "Vacatures bewaren kan nog niet. Dit komt beschikbaar zodra PAVE is bijgewerkt." }
        guard !vacancies.isEmpty else { return "Er zijn nog geen vacatures in dit gesprek. Vraag me eerst vacatures te zoeken." }
        let index: Int?
        if let place {
            index = place == -1 ? vacancies.count - 1 : vacancies.indices.contains(place) ? place : nil
        } else if let open = pageDriver.vacancy, shelf == .vacancies {
            index = vacancies.firstIndex { $0.id == open.id }
            if index == nil {
                guard !model.isSaved(open) else { return "\(open.title) bij \(open.company) had je al bewaard." }
                model.toggleSaved(open)
                return "Ik heb \(open.title) bij \(open.company) bewaard."
            }
        } else {
            index = browsesByHead ? min(vacancyIndex, vacancies.count - 1) : vacancies.count == 1 ? 0 : nil
        }
        guard let index else {
            return place == nil
                ? "Welke vacature wil je bewaren? Zeg bijvoorbeeld: bewaar de tweede."
                : "Zo veel vacatures zijn er niet. Er zijn er \(vacancies.count)."
        }
        let vacancy = vacancies[index]
        guard !model.isSaved(vacancy) else { return "\(vacancy.title) bij \(vacancy.company) had je al bewaard." }
        model.toggleSaved(vacancy)
        return "Ik heb \(vacancy.title) bij \(vacancy.company) bewaard."
    }

    /// The kept vacancies, from the panel or when you ask Ayla for them.
    private func openSavedVacancies() {
        vacancyTab = .saved
        // The found ones of this chat stay one tab away.
        if shelf != .vacancies { openVacanciesID = model.entries.last { !Self.vacancies(in: $0).isEmpty }?.id ?? Self.savedVacanciesID }
        pageDriver.vacancy = nil
        if shelf != .vacancies { openShelf(.vacancies) }
    }

    /// A shortcut on the home screen: Kluis, Plan and Profiel over the chat, Vacatures and Berichten in the menu.
    private func openShortcut(_ shortcut: PaveHomeShortcut) {
        switch shortcut {
        case .vault: openShelf(.vault)
        case .plan: openShelf(.plan)
        case .profile: openShelf(.profile)
        case .vacancies:
            PaveHaptics.selection()
            openDestination?(.vacancies)
        case .messages:
            PaveHaptics.selection()
            openDestination?(.messages)
        }
    }

    private func openShelf(_ next: AylaShelf) {
        PaveHaptics.selection()
        if let shelf { model.hideScreen(shelf.screen) }
        if next != .vacancies { openVacanciesID = nil }
        vaultDetent = next == .vacancies ? .fraction(0.62) : .large
        shelf = next
        model.showScreen(next.screen)
        if next == .vault {
            let vault = vault
            model.itemOnScreen = { vault?.openItemID }
        }
    }

    /// A page Ayla opens, from her answer or the button under it: over the chat, like the start chips, so the
    /// conversation stays where it is. A vault item opens inside the vault.
    /// The page her answer asked for, after her actions. A setting she just changed stays in view a moment first;
    /// when that page is Instellingen itself, it simply stays open.
    private func openPageAfterActions() async {
        guard let navigation = model.takeNavigationAfterActions() else { return }
        if shelf == .settings, settingsOpenedForChange {
            if navigation.screen == .settings {
                settingsOpenedForChange = false
                settingsClose?.cancel()
                return
            }
            try? await Task.sleep(for: .milliseconds(2400))
        }
        openPage(navigation)
    }

    private func openPage(_ navigation: AylaReply.Navigation) {
        guard let place = AylaShelf(navigation.screen) else { return }
        if navigation.screen == .vaultItem, let id = navigation.itemId { vault?.itemToOpen = id }
        if shelf == place { return }
        openShelf(place)
    }

    /// A page that sits low over the chat on a phone leaves the top of the chat free: her answer goes there. A page
    /// that fills the screen, or a sheet in the middle of a wide screen, carries it on its own top edge.
    private var replyFloatsOverChat: Bool { sizeClass == .compact && vaultDetent != .large }

    /// Her answer shows at the top of the chat. The conversation under it says the same, so it steps back until the
    /// answer is tapped away.
    private var holdsTop: Bool { replyIsOverChat || shelf != nil }

    private var replyIsOverChat: Bool {
        shelf != nil && replyFloatsOverChat && showsShelfReply && (!isTalking || showsVoiceText) && shelfReply != nil
    }

    /// Her answer lies over her name in the bar, so the name steps aside while it shows.
    private var replyCoversTitle: Bool { replyIsOverChat && toolbarIsBeside }

    /// The room the status bar takes at the top of the screen, without the navigation bar.
    private static var windowTopInset: CGFloat {
        UIApplication.shared.connectedScenes
            .compactMap { ($0 as? UIWindowScene)?.keyWindow }
            .first?.safeAreaInsets.top ?? 0
    }

    /// Ayla's answer while a page is open, floating over what is under it.
    @ViewBuilder
    private func shelfReplyBubble(topPadding: CGFloat, lineLimit: Int) -> some View {
        // While talking the bubble follows "Tekst bij de stem" in Settings: off means her voice and the glow only.
        if showsShelfReply, !isTalking || showsVoiceText, let reply = shelfReply {
            AylaShelfReply(
                text: reply.text, thinking: model.activity.map(AylaMessages.activity) ?? AylaMessages.thinking, choices: reply.choices,
                topPadding: topPadding, lineLimit: lineLimit, onChoose: { choose($0) }
            ) {
                showsShelfReply = false
            }
            .transition(.move(edge: .top).combined(with: .opacity))
        }
    }

    /// What the card on top of an open page says: nothing yet while Ayla thinks, then her answer as it comes in.
    private var shelfReply: (text: String?, choices: [String])? {
        if let localReply, !model.isAnswering { return (localReply, []) }
        if model.phase == .thinking { return (nil, []) }
        guard let last = model.entries.last, last.role == .ayla else { return nil }
        let choices = model.isAnswering ? [] : (model.question(for: last)?.choices.map(\.label) ?? [])
        return (last.text, choices)
    }

    /// "Zet het thema op blauw", "open de map Stages", "ga terug": Ayla does it in the app, where you can see it.
    /// Returns what she says, or nil when the words are not something to do here.
    private func runAppCommand(_ text: String) -> String? {
        guard addEvidence == nil, !isSavingForUser else { return nil }
        // "Laat mezelf kiezen" to her question about the vault, typed or said: the picker opens, and she says so
        // instead of taking it for an answer she does not understand.
        if choosesVaultItems(text) {
            if !isTalking { AccessibilityNotification.Announcement(AylaMessages.chooseYourself).post() }
            return AylaMessages.chooseYourself
        }
        // Ja to "Zal ik dit gesprek verwijderen?": now she does it, once.
        if let waiting = model.actionsWaitingForYes, AylaVaultOffer.isPlainYes(text) {
            // She only says it is done when it can be done: evidence that is not there, or a chat not in the list yet.
            let items = (vault?.items ?? []).map { AylaAppCommand.Named(id: $0.id, name: $0.title) }
            let missing = waiting.actions.lazy.compactMap { action -> String? in
                switch action.kind {
                case "deleteEvidence", "allowAyla": AylaAppAction.best(action.target, in: items) == nil ? AylaMessages.actionNoItem(action.target ?? "") : nil
                case "deleteChat": model.currentConversation == nil ? AylaMessages.actionNoCurrentChat : nil
                case "deletePlan": plans.flatMap { AylaPlanActions(plans: $0, chatPlan: nil).plan(named: action.target) } == nil ? AylaMessages.actionNoPlan(action.target) : nil
                default: nil
                }
            }.first
            // "Verwijder mijn plan en begin een nieuw": once the old one is gone, she asks what the new one is about.
            let startsOver = waiting.actions.contains { $0.kind == "deletePlan" } && model.asked(matching: AylaVaultOffer.startsOver)
            let done = missing ?? (AylaActionWords.done(waiting.actions) + (startsOver ? " " + AylaMessages.askNewPlanGoal : ""))
            model.confirmActions(replyID: waiting.replyID, saying: text.trimmingCharacters(in: .whitespacesAndNewlines), done: done)
            if missing == nil { Task { await run(waiting.actions) } }
            if !isTalking { AccessibilityNotification.Announcement(done).post() }
            return done
        }
        // Sharing: she opens it filled in, and you check and confirm it with Face ID; she never shares by herself.
        if let shareCommand = AylaShareCommand.command(in: text), let shareFromAyla {
            dictation.stop()
            isComposerFocused = false
            let said = AylaMessages.shareSaid(shareCommand)
            shareFromAyla(shareCommand)
            if !isTalking { AccessibilityNotification.Announcement(said).post() }
            return said
        }
        let folders = vault?.folders.map { AylaAppCommand.Named(id: $0.id, name: $0.name) } ?? []
        let items = vault?.items.map { AylaAppCommand.Named(id: $0.id, name: $0.title) } ?? []
        guard let command = AylaAppCommand.command(in: text, folders: folders, items: items, inSettings: shelf == .settings) else { return nil }
        if command == .back || command == .close, shelf == nil { return nil }
        switch command {
        case .theme, .textSize, .textSizeStep, .vaultLayout, .displayMode:
            if profile == nil { return nil }
        default:
            break
        }
        dictation.stop()
        isComposerFocused = false
        let said = perform(command)
        localReply = command.changesSomething ? said : nil
        showsShelfReply = command.changesSomething
        // Typed, the change is only seen; VoiceOver hears it. Spoken, Ayla says it herself.
        if !isTalking { AccessibilityNotification.Announcement(said).post() }
        return said
    }

    /// Searching vacancies as steps she ticks off, like what she does in the app: search, compare, show. The server
    /// says where she is (`AylaActivity`).
    private func followSearch(_ activity: AylaActivity?) {
        switch activity {
        case .searchingVacancies:
            actionRun = UUID()
            showsSearchSteps = true
            withAnimation(.easeOut(duration: 0.2)) {
                actionSteps = [
                    AylaActionStep(id: 0, title: AylaMessages.searchStepFind, state: .running),
                    AylaActionStep(id: 1, title: AylaMessages.searchStepCompare(withVault: true)),
                    AylaActionStep(id: 2, title: AylaMessages.searchStepShow),
                ]
            }
        case .comparingVacancies(let count, let withVault, _):
            guard showsSearchSteps else { return }
            withAnimation(.easeOut(duration: 0.2)) {
                actionSteps = [
                    AylaActionStep(id: 0, title: AylaMessages.searchStepFound(count), state: .done),
                    AylaActionStep(id: 1, title: AylaMessages.searchStepCompare(withVault: withVault), state: .running),
                    AylaActionStep(id: 2, title: AylaMessages.searchStepShow),
                ]
            }
        default:
            break
        }
    }

    private func finishSearchSteps() {
        showsSearchSteps = false
        let found = model.entries.last.map { !Self.vacancies(in: $0).isEmpty } ?? false
        guard found else {
            withAnimation(.easeOut(duration: 0.25)) { actionSteps = [] }
            return
        }
        let token = UUID()
        actionRun = token
        withAnimation(.easeOut(duration: 0.2)) {
            actionSteps = actionSteps.map { AylaActionStep(id: $0.id, title: $0.title, state: .done) }
        }
        Task {
            try? await Task.sleep(for: .seconds(4))
            guard actionRun == token else { return }
            withAnimation(.easeOut(duration: 0.25)) { actionSteps = [] }
        }
    }

    /// Carries out what Ayla chose to do, one thing after the other, with a line per step so you follow her, also
    /// when you only talk. What could not be done is said in the chat and to VoiceOver.
    private func run(_ actions: [AylaAppAction], continues: Bool = false) async {
        let token = UUID()
        actionRun = token
        showsSearchSteps = false
        withAnimation(.easeOut(duration: 0.2)) {
            actionSteps = actions.enumerated().map { AylaActionStep(id: $0.offset, title: AylaActionWords.doing($0.element)) }
        }
        var said: [String] = []
        var results: [AylaRequest.ActionResult] = []
        for (index, action) in actions.enumerated() {
            if index > 0 { try? await Task.sleep(for: .milliseconds(700)) }
            guard actionRun == token else { return }
            actionSteps[index].state = .running
            // Outside PAVE (Lock Screen, Dynamic Island) only how far she is, never what it is about.
            voice?.doingNote = AylaMessages.voiceStep(index + 1, of: actions.count)
            let outcome = await perform(action)
            guard actionRun == token, actionSteps.indices.contains(index) else { return }
            switch outcome {
            case .done:
                actionSteps[index].state = .done
                results.append(AylaRequest.ActionResult(action.kind, ok: true))
            case .said(let words):
                actionSteps[index].state = .done
                said.append(words)
                results.append(AylaRequest.ActionResult(action.kind, ok: true, said: words))
            case .failed(let words):
                actionSteps[index].state = .failed
                said.append(words)
                results.append(AylaRequest.ActionResult(action.kind, ok: false, said: words))
                PaveHaptics.tap(.rigid)
            }
        }
        voice?.doingNote = nil
        await openPageAfterActions()
        if shelf != nil { showsShelfReply = true }
        // She asked to hear what came of it, or something did not work: she looks at the result and goes on herself
        // (another way, the next steps), instead of the app only saying it failed.
        // Only then: when all went well she has said what she did, and a round of her own would be her talking again
        // without being asked. A job too big for one go shows by a full list of steps.
        let hasMore = continues && actions.count >= AylaChatModel.stepsPerRound
        // Reading evidence is the start of her answer: with the files she goes on at once, also after your Ja.
        let reads = actions.contains { $0.kind == "readEvidence" } && results.contains { $0.kind == "readEvidence" && $0.ok }
        let goesOn = ((hasMore || results.contains { !$0.ok }) && !actions.contains(where: \.needsConfirmation) || reads) && model.canContinue
        if goesOn {
            try? await Task.sleep(for: .milliseconds(500))
            guard actionRun == token else { return }
            let otherwise = said.isEmpty ? nil : said.joined(separator: " ")
            if let voice, isTalking {
                model.continueAfter(results, spoken: true, otherwise: otherwise)
                voice.send(typed: AylaChatModel.followUpText, checksYes: false)
            } else {
                model.continueAfter(results, spoken: false, otherwise: otherwise)
            }
            try? await Task.sleep(for: .seconds(2.2))
            guard actionRun == token else { return }
            withAnimation(.easeOut(duration: 0.25)) { actionSteps = [] }
            return
        }
        if !said.isEmpty {
            let words = said.joined(separator: " ")
            model.say(words)
            AccessibilityNotification.Announcement(words).post()
        }
        // The steps stay a moment, so you see they are done, and then make room again.
        try? await Task.sleep(for: .seconds(said.isEmpty ? 5 : 8))
        guard actionRun == token else { return }
        withAnimation(.easeOut(duration: 0.25)) { actionSteps = [] }
    }

    private enum ActionOutcome {
        case done
        /// Done, with something to tell that her own words could not know ("De map bestond al").
        case said(String)
        case failed(String)
    }

    /// What the small orb says next to it on an open page.
    private func shelfVoiceStatus(_ voice: AylaVoiceSession) -> String {
        if heldForPicking { return AylaMessages.voiceHolds }
        if voice.isMuted { return AylaMessages.voiceMuted }
        switch voice.state {
        case .starting, .off: return AylaMessages.voiceStarting
        case .listening: return AylaMessages.voiceListening
        case .thinking: return model.activity.map(AylaMessages.activity) ?? AylaMessages.thinking
        case .speaking: return AylaMessages.voiceSpeaking
        }
    }

    /// How the app is set right now, for Ayla.
    private var appStateNow: AylaRequest.AppState {
        let chat = model.currentConversation
        return AylaRequest.AppState(
            theme: profile?.theme.rawValue,
            textSize: profile?.textSize.rawValue,
            displayMode: profile?.displayMode.rawValue,
            vaultLayout: profile?.vaultLayout.rawValue,
            voiceText: showsVoiceText,
            animations: !UserDefaults.standard.bool(forKey: PaveAppearance.animationsOffKey),
            memory: memory.state == .ready ? memory.memories.isEnabled : nil,
            chatTitle: chat?.title,
            chatPinned: chat?.isPinned,
            seeing: seeingNow,
            font: PaveFontStore.shared.style.rawValue,
            plans: plans.map { AylaPlanActions.lines($0.plans) },
            projects: model.conversationList.projects.map(\.name),
            invitations: sharing?.fairApplications.map(AylaPlanActions.invitationLines),
            applications: AylaPlanActions.applicationLines(ApplicationStore().all()),
            readFiles: model.readFileTitles
        )
    }

    /// What is on screen right now, in a few words for Ayla: the page, the tab, the card. No vault content and no
    /// names from the vault; a vacancy that is open goes along as itself (`showVacancy`).
    private var seeingNow: String {
        if picksVaultItem { return "het keuzescherm om items uit de kluis te kiezen" }
        if addEvidence != nil { return "het formulier om bewijs aan de kluis toe te voegen" }
        if showsMemory { return "wat Ayla over de gebruiker onthoudt" }
        switch shelf {
        case .settings?:
            return pageDriver.settingsDepth > 0 ? "een pagina van Instellingen\(pageDriver.settingsPage.map { " (\($0.title))" } ?? "")" : "Instellingen"
        case .vault?:
            if vault?.openItemID != nil { return "de kluis, met één bewijsstuk open" }
            return pageDriver.vaultDepth > 0 ? "de kluis, in een map" : "de kluis"
        case .notifications?: return "de meldingen"
        case .plan?:
            guard let open = plans?.plans.first(where: { $0.id == plans?.openPlanID }) else { return "de lijst met plannen" }
            return "het plan \"\(open.name.replacingOccurrences(of: "\"", with: "'"))\", helemaal open"
        case .profile?: return "het profiel"
        case .vacancies?:
            if pageDriver.vacancy != nil { return "één vacature, helemaal open" }
            let shown = VacancyList.shown(vacancyTab, found: openVacancies ?? [], model: model)
            return "de lijst met vacatures, tabblad \(vacancyTab == .saved ? AylaMessages.vacancySavedTab : vacancyTab == .applications ? AylaMessages.vacancyApplicationsTab : AylaMessages.vacancyFound), \(shown.count) in de lijst"
        case nil:
            guard isTalking else { return "de chat" }
            let vacancies = voiceVacancies
            guard browsesByHead, !vacancies.isEmpty else { return "het gesprek met de bol" }
            return "het gesprek met de bol, met vacature \(min(vacancyIndex, vacancies.count - 1) + 1) van \(vacancies.count) op de kaart eronder"
        }
    }

    /// The vacancy on the card under the orb, so a question about "deze" is about that one.
    private var cardVacancy: Vacancy? {
        let vacancies = voiceVacancies
        guard shelf == nil, browsesByHead, !vacancies.isEmpty else { return nil }
        return vacancies[min(vacancyIndex, vacancies.count - 1)]
    }

    /// One action of Ayla's. Returns what there is to say about it: why it could not be done, or what came of it when
    /// her own words could not know that; nil when it simply happened.
    private func perform(_ action: AylaAppAction) async -> ActionOutcome {
        let folders = vault?.folders.map { AylaAppCommand.Named(id: $0.id, name: $0.name) } ?? []
        if let command = action.command(folders: folders) {
            if (command == .back || command == .close), shelf == nil { return .done }
            let said = perform(command)
            switch command {
            case .saveVacancy, .openVacancy, .textSizeStep: return .said(said)
            default: return .done
            }
        }
        func item() -> VaultItem? {
            // "Dit": the piece of evidence that is open in the vault.
            if AylaAppAction.meansOnScreen(action.target) { return vault?.items.first { $0.id == vault?.openItemID } }
            let named = (vault?.items ?? []).map { AylaAppCommand.Named(id: $0.id, name: $0.title) }
            return AylaAppAction.best(action.target, in: named).flatMap { found in vault?.items.first { $0.id == found.id } }
        }
        func folder(_ name: String?) -> VaultFolder? {
            if AylaAppAction.meansOnScreen(name) { return vault?.folders.first { $0.id == vault?.openFolderID } }
            return AylaAppAction.best(name, in: folders).flatMap { found in vault?.folders.first { $0.id == found.id } }
        }
        /// The open conversation, once the list knows it (a new one takes a moment).
        func chat() async -> AylaConversation? {
            for _ in 0..<12 where model.currentConversation == nil { try? await Task.sleep(for: .milliseconds(150)) }
            return model.currentConversation
        }
        switch action.kind {
        case "openFolder":
            // She cannot tell a folder from evidence by its name: no folder called this, then the evidence called this opens.
            guard let item = item() else { return .failed(AylaMessages.actionNoFolder(action.target ?? "")) }
            openPage(AylaReply.Navigation(screen: .vaultItem, itemId: item.id))
        case "openEvidence":
            guard let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            openPage(AylaReply.Navigation(screen: .vaultItem, itemId: item.id))
        case "openSettingsPage", "setTheme", "setTextSize", "setDisplayMode", "setVaultLayout", "setVoiceText", "setChatsInSearch", "openVacancy", "saveVacancy":
            return .failed(AylaMessages.actionUnknownValue)
        case "openMemory":
            closingShelf { showsMemory = true }
        case "newChat":
            closeShelf()
            model.newConversation()
        case "openChat":
            let chats = model.conversationList.conversations.filter { !$0.isArchived && (!$0.isLocked || model.showsLockedChats) }
            guard let found = AylaAppAction.best(action.target, in: chats.map { AylaAppCommand.Named(id: $0.id, name: $0.title) }),
                  let chat = chats.first(where: { $0.id == found.id }) else { return .failed(AylaMessages.actionNoChat(action.target ?? "")) }
            closeShelf()
            await model.open(chat)
        case "renameChat":
            guard let title = action.value, let chat = await chat() else { return .failed(AylaMessages.actionNoCurrentChat) }
            model.rename(chat, to: title)
        case "pinChat":
            guard let isOn = action.isOn else { return .failed(AylaMessages.actionUnknownValue) }
            guard let chat = await chat() else { return .failed(AylaMessages.actionNoCurrentChat) }
            if chat.isPinned != isOn { model.togglePin(chat) }
        case "archiveChat":
            guard let chat = await chat() else { return .failed(AylaMessages.actionNoCurrentChat) }
            model.setArchived(true, [chat])
        case "setChatExpiry":
            guard let expiry = action.expiry else { return .failed(AylaMessages.actionUnknownValue) }
            guard let chat = await chat() else { return .failed(AylaMessages.actionNoCurrentChat) }
            model.setExpiry(expiry, chat)
        case "deleteChat":
            guard let chat = await chat() else { return .failed(AylaMessages.actionNoCurrentChat) }
            model.delete(chat)
        case "setAnimations":
            guard let isOn = action.isOn else { return .failed(AylaMessages.actionUnknownValue) }
            inSettings(.appearance) { UserDefaults.standard.set(!isOn, forKey: PaveAppearance.animationsOffKey) }
        case "setMemory":
            guard let isOn = action.isOn else { return .failed(AylaMessages.actionUnknownValue) }
            inSettings(.ayla) { memory.setEnabled(isOn) }
        case "forgetAll":
            memory.forgetAll()
        case "createFolder":
            guard let vault, let name = action.value else { return .failed(AylaMessages.actionUnavailable) }
            let existing = folder(name)
            let made = existing == nil ? await vault.createFolder(named: name, color: VaultFolderColor.presets[0], icon: VaultFolderIcon.allCases[0]) : existing
            guard let made else { return .failed(AylaMessages.actionUnavailable) }
            openPage(AylaReply.Navigation(screen: .vault))
            pageDriver.vaultFolderID = made.id
            return existing == nil ? .done : .said(AylaMessages.actionFolderExists(made.name))
        case "moveToFolder":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            guard let folder = folder(action.value) else { return .failed(AylaMessages.actionNoFolder(action.value ?? "")) }
            if !item.folderIDs.contains(folder.id) { await vault.toggle(folder, for: item) }
            openPage(AylaReply.Navigation(screen: .vault))
            pageDriver.vaultFolderID = folder.id
        case "archiveEvidence":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            guard await vault.setArchived(true, item) else { return .failed(AylaMessages.actionUnavailable) }
        case "allowAyla":
            guard let isOn = action.isOn else { return .failed(AylaMessages.actionUnknownValue) }
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            do {
                try await vault.setAylaAllowed(isOn, itemID: item.id)
                await vault.load()
            } catch {
                return .failed(AylaMessages.actionUnavailable)
            }
        case "requestVerification":
            guard let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            if isTalking { stopVoice() }
            closingShelf { confirmationItem = item }
        case "deleteEvidence":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            await vault.delete(item)
        case "signOut":
            try? await Task.sleep(for: .milliseconds(900))
            appState.signOut()
        case "openNotifications":
            guard let openDestination else { return .failed(AylaMessages.actionUnavailable) }
            closeShelf()
            openDestination(.notifications)
        case "openApplications":
            guard let openDestination else { return .failed(AylaMessages.actionUnavailable) }
            closeShelf()
            model.opensApplications = true
            openDestination(.vacancies)
        case "openApplication":
            // An application you already have by its job or company; else the vacancy that is open or the one counted.
            let drafts = ApplicationStore().all()
            let named = drafts.map { AylaAppCommand.Named(id: $0.id, name: "\($0.vacancy.title) \($0.vacancy.company)") }
            let known = AylaAppAction.best(action.target, in: named).flatMap { found in drafts.first { $0.id == found.id }?.vacancy }
            let shown = shownVacancies
            let counted = action.place.flatMap { place in shown.indices.contains(place == -1 ? shown.count - 1 : place) ? shown[place == -1 ? shown.count - 1 : place] : nil }
            // A vacancy on the cards by its job or company ("Magazijnmedewerker Olympia"): a new application for it.
            let onCards = AylaAppAction.best(action.target, in: shown.map { AylaAppCommand.Named(id: $0.id, name: "\($0.title) \($0.company)") })
                .flatMap { found in shown.first { $0.id == found.id } }
            guard let vacancy = known ?? counted ?? onCards ?? pageDriver.vacancy ?? (drafts.count == 1 ? drafts[0].vacancy : nil) else {
                // A job or company PAVE has not seen, such as one found elsewhere: the form for a new application, with it filled in.
                guard let company = AylaApplicationTarget.company(from: action.target) else { return .failed(AylaMessages.actionNoApplication) }
                closeShelf()
                model.request(.newApplication(company: company))
                return .done
            }
            closeShelf()
            model.request(.application(vacancy))
        case "openProject":
            let projects = model.conversationList.projects
            guard let found = AylaAppAction.best(action.target, in: projects.map { AylaAppCommand.Named(id: $0.id, name: $0.name) }),
                  let project = projects.first(where: { $0.id == found.id }) else { return .failed(AylaMessages.actionNoProject(action.target ?? "")) }
            closeShelf()
            model.openPage(of: project)
        case "setFontStyle":
            guard let style = PaveFontStyle(rawValue: action.value?.lowercased() ?? "") else { return .failed(AylaMessages.actionUnknownValue) }
            inSettings(.appearance) { PaveFontStore.shared.style = style }
        case "workOnPlan":
            // On with a plan here: this chat joins it, so from her next answer she sees every step of it.
            guard let plans else { return .failed(AylaMessages.actionUnavailable) }
            guard let plan = AylaPlanActions(plans: plans, chatPlan: chatPlan).plan(named: action.target) else {
                return .failed(AylaMessages.actionNoPlan(action.target))
            }
            if chatPlan?.id != plan.id { putChat(in: plan) }
        case "openPlan":
            guard let plans, let openPlan else { return .failed(AylaMessages.actionUnavailable) }
            guard let plan = AylaPlanActions(plans: plans, chatPlan: plans.plan(containing: model.conversationID)).plan(named: action.target) else {
                return .failed(AylaMessages.actionNoPlan(action.target))
            }
            closeShelf()
            openPlan(plan.id)
        case "openMail", "summarizeMail", "replyMail":
            guard let email, let openDestination else { return .failed(AylaMessages.actionUnavailable) }
            guard email.hasAccounts else { return .failed(AylaMessages.actionNoMailbox) }
            guard let thread = email.thread(matching: action.target) else { return .failed(AylaMessages.actionNoMail(action.target ?? "")) }
            switch action.kind {
            case "summarizeMail": email.aylaRequest = (thread.id, .summarize, "")
            case "replyMail": email.aylaRequest = (thread.id, .suggestReply, action.value ?? "")
            default: break
            }
            closeShelf()
            email.threadToOpen = thread.id
            openDestination(.messages)
        case "renamePlanStep", "describePlanStep":
            guard let plans else { return .failed(AylaMessages.actionUnavailable) }
            let planActions = AylaPlanActions(plans: plans, chatPlan: plans.plan(containing: model.conversationID))
            let problem = action.kind == "renamePlanStep"
                ? planActions.editStep(action.target, newTitle: action.value)
                : planActions.editStep(action.target, summary: action.value ?? "")
            if let problem { return .failed(problem) }
        case "answerInvitation":
            guard let sharing, let isOn = action.isOn ?? (action.value?.lowercased() == "yes" ? true : action.value?.lowercased() == "no" ? false : nil) else {
                return .failed(AylaMessages.actionUnknownValue)
            }
            guard let application = AylaPlanActions.invitation(action.target, in: sharing.fairApplications ?? []) else {
                return .failed(AylaMessages.actionNoInvitation(action.target ?? ""))
            }
            await sharing.answer(application, accepted: isOn)
            // Said yes to a talk at a set moment: the calendar opens at once, and you save it there yourself.
            if isOn, application.invitedFor != nil, let answered = sharing.fairApplications?.first(where: { $0.id == application.id }), answered.answer == .accepted {
                if isTalking { stopVoice() }
                closingShelf { calendarTalk = answered }
                return .said(AylaMessages.actionInvitationAccepted(FairApplicationDetail.employerName(application)))
            }
            return .said(AylaMessages.actionInvitationAnswered(FairApplicationDetail.employerName(application), accepted: isOn))
        case "addTalkToCalendar":
            guard let sharing, let application = AylaPlanActions.invitation(action.target, in: sharing.fairApplications ?? []) else {
                return .failed(AylaMessages.actionNoInvitation(action.target ?? ""))
            }
            guard application.answer == .accepted, application.invitedFor != nil else { return .failed(AylaMessages.actionInvitationNotAccepted) }
            if isTalking { stopVoice() }
            closingShelf { calendarTalk = application }
        case "editEvidence":
            guard vault != nil, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            if isTalking { stopVoice() }
            closingShelf { evidenceEdit = EvidenceEdit(item: item, changes: action.value) }
        case "restoreEvidence":
            guard let vault else { return .failed(AylaMessages.actionUnavailable) }
            let named = vault.archived.map { AylaAppCommand.Named(id: $0.id, name: $0.title) }
            guard let found = AylaAppAction.best(action.target, in: named), let item = vault.archived.first(where: { $0.id == found.id }) else {
                return .failed(AylaMessages.actionNotArchived(action.target ?? ""))
            }
            guard await vault.setArchived(false, item) else { return .failed(AylaMessages.actionUnavailable) }
        case "addSkill":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            guard let skill = action.value?.trimmingCharacters(in: .whitespaces), !skill.isEmpty else { return .failed(AylaMessages.actionUnknownValue) }
            if item.skills.contains(where: { $0.caseInsensitiveCompare(skill) == .orderedSame }) { return .said(AylaMessages.actionSkillThere(skill)) }
            do {
                try await vault.addSkills([skill], to: item.id)
                await vault.load()
            } catch {
                return .failed(AylaMessages.actionUnavailable)
            }
        case "linkEvidenceToStep":
            guard let plans, let vault else { return .failed(AylaMessages.actionUnavailable) }
            let named = vault.items.map { AylaAppCommand.Named(id: $0.id, name: $0.title) }
            guard let found = AylaAppAction.best(action.value, in: named), let item = vault.items.first(where: { $0.id == found.id }) else {
                return .failed(AylaMessages.actionNoItem(action.value ?? ""))
            }
            if let problem = AylaPlanActions(plans: plans, chatPlan: plans.plan(containing: model.conversationID)).link(evidence: item, toStep: action.target) {
                return .failed(problem)
            }
        case "setStepDue", "moveStep":
            guard let plans else { return .failed(AylaMessages.actionUnavailable) }
            let planActions = AylaPlanActions(plans: plans, chatPlan: plans.plan(containing: model.conversationID))
            let problem = action.kind == "setStepDue" ? planActions.setDue(action.target, to: action.value) : planActions.moveStep(action.target, before: action.value)
            if let problem { return .failed(problem) }
        case "setApplicationStatus":
            guard let status = ApplicationStatus(rawValue: action.value ?? "") else { return .failed(AylaMessages.actionUnknownValue) }
            let store = ApplicationStore()
            guard var draft = AylaPlanActions.application(action.target, in: store.all()) else { return .failed(AylaMessages.actionNoApplicationFound(action.target ?? "")) }
            var tracking = draft.progress
            if status == .sent { tracking.send() } else { tracking.set(status) }
            draft.tracking = tracking
            store.save(draft)
        case "startPractice":
            let known = ApplicationStore().all().map(\.vacancy) + model.savedVacancies.map(\.vacancy) + model.latestVacancySearch.vacancies
            let named = known.map { AylaAppCommand.Named(id: $0.id, name: "\($0.title) \($0.company)") }
            guard let found = AylaAppAction.best(action.target, in: named), let vacancy = known.first(where: { $0.id == found.id }) else {
                return .failed(AylaMessages.actionNoApplicationFound(action.target ?? ""))
            }
            run(.interview, on: [vacancy])
        case "attachToEvidence":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            let files = model.conversationUploads
            let named = files.map { AylaAppCommand.Named(id: $0.fileName, name: $0.fileName) }
            let wantsLast = ["last", "laatste", ""].contains(action.value?.lowercased() ?? "")
            let upload = wantsLast ? files.last : AylaAppAction.best(action.value, in: named).flatMap { found in files.last { $0.fileName == found.id } }
            guard let upload else { return .failed(AylaMessages.actionNoChatFile) }
            do {
                try await vault.attach(upload, to: item.id)
                await vault.load()
            } catch {
                return .failed(AylaMessages.actionUnavailable)
            }
        case "makeSelection":
            guard let shareFromAyla, let vault, let name = action.value?.trimmingCharacters(in: .whitespaces), !name.isEmpty else {
                return .failed(AylaMessages.actionUnavailable)
            }
            let titles = (action.target ?? "").split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }
            let named = vault.items.map { AylaAppCommand.Named(id: $0.id, name: $0.title) }
            let ids = titles.compactMap { AylaAppAction.best($0, in: named)?.id }
            guard !ids.isEmpty else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            let lowered = name.lowercased()
            let template: ShareTemplate = lowered.contains("beurs") ? .fair
                : ["opleiding", "school", "studie", "study"].contains(where: lowered.contains) ? .education : .employer
            closeShelf()
            shareFromAyla(.selection(name: name, template: template, itemIDs: Array(Set(ids))))
        case "setLanguage":
            guard let language = PaveLanguage(rawValue: action.value ?? "") else { return .failed(AylaMessages.actionUnknownValue) }
            PaveLanguageStore.shared.select(language)
        case "addToCalendar":
            guard let moment = AylaCalendarMoment(title: action.target ?? "", value: action.value ?? "") else { return .failed(AylaMessages.actionBadDate) }
            if isTalking { stopVoice() }
            closingShelf { calendarMoment = moment }
        case "writeMail":
            // Her answer is the mail itself; you read it, change it and send it yourself.
            let target = action.target ?? ""
            let draft = EmailDraft(to: target.contains("@") ? target : "", subject: action.value ?? "", text: model.lastReply?.text ?? "")
            if isTalking { stopVoice() }
            if let email, email.hasAccounts {
                closingShelf { mailDraft = draft }
            } else if let url = draft.mailtoURL {
                openURL(url)
            } else {
                return .failed(AylaMessages.actionUnavailable)
            }
            return .said(AylaMessages.actionMailOpened)
        case "addProjectSource":
            guard let vault, let item = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            let projects = model.conversationList.projects
            let here = model.currentConversation?.projectID.flatMap { id in projects.first { $0.id == id } } ?? model.openProject
            let named = action.value.flatMap { name in AylaAppAction.best(name, in: projects.map { AylaAppCommand.Named(id: $0.id, name: $0.name) }) }
            let project = named.flatMap { found in projects.first { $0.id == found.id } } ?? (action.value == nil ? here : nil)
            guard let project else { return .failed(action.value.map(AylaMessages.actionNoProject) ?? AylaMessages.actionNoProjectHere) }
            // A source is only of use when she may see it; you said yes to that with this action.
            if item.aylaAllowedAt == nil {
                do {
                    try await vault.setAylaAllowed(true, itemID: item.id)
                } catch {
                    return .failed(AylaMessages.actionUnavailable)
                }
            }
            await model.addSources([item.id], to: project)
            if model.sourcesProblem != nil { return .failed(AylaMessages.actionUnavailable) }
        case "readEvidence":
            // After your Ja: the files of that evidence go with her next round, read on this iPhone, and are not kept.
            guard let vault, let found = item() else { return .failed(AylaMessages.actionNoItem(action.target ?? "")) }
            let files = Array((vault.documents(of: found) + [vault.cover(of: found)].compactMap { $0 }).prefix(4))
            guard !files.isEmpty else { return .failed(AylaMessages.actionNoFiles(found.title)) }
            var read: [AylaAttachment] = []
            for file in files {
                guard let data = await vault.data(of: file),
                      let attachment = try? await AttachmentReader.read(data: data, name: file.name, mimeType: file.mimeType) else { continue }
                read.append(attachment)
            }
            guard !read.isEmpty else { return .failed(AylaMessages.actionFilesUnreadable(found.title)) }
            model.letRead(read, of: found.title)
        case "deletePlan":
            guard let plans, let plan = AylaPlanActions(plans: plans, chatPlan: nil).plan(named: action.target) else {
                return .failed(AylaMessages.actionNoPlan(action.target))
            }
            await plans.delete(plan.id)
        case "addPlanStep", "markPlanStep", "removePlanStep", "linkPlanToProject":
            guard let plans else { return .failed(AylaMessages.actionUnavailable) }
            let planActions = AylaPlanActions(plans: plans, chatPlan: plans.plan(containing: model.conversationID))
            let problem: String? = switch action.kind {
            case "addPlanStep": planActions.addStep(action.value, toPlanNamed: action.target)
            case "markPlanStep": planActions.markStep(action.target, as: action.value)
            case "removePlanStep": planActions.removeStep(action.target)
            default:
                planActions.link(planNamed: action.target, toProjectNamed: action.value, projects: model.conversationList.projects) { plan, project in
                    for chat in model.conversationList.conversations where plan.conversations.contains(where: { $0.id == chat.id }) && chat.projectID != project?.id {
                        model.move(chat, to: project)
                    }
                }
            }
            if let problem { return .failed(problem) }
        case "makeVacancyPlan":
            guard let plans, plans.isAvailable else { return .failed(AylaMessages.actionUnavailable) }
            let shown = shownVacancies
            let counted = action.place.flatMap { place in shown.indices.contains(place == -1 ? shown.count - 1 : place) ? shown[place == -1 ? shown.count - 1 : place] : nil }
            guard let vacancy = counted ?? pageDriver.vacancy ?? (shown.count == 1 ? shown[0] : nil) else { return .failed(AylaMessages.actionNoVacancyForPlan) }
            if let existing = plans.plans.first(where: { PlanVacancy.vacancyID(of: $0) == vacancy.id }) { return .said(AylaMessages.actionPlanMade(existing.name)) }
            let template = PlanVacancy.template(for: vacancy)
            guard let made = await plans.create(name: template.name, goal: template.goal, from: template) else { return .failed(AylaMessages.actionUnavailable) }
            return .said(AylaMessages.actionPlanMade(made.name))
        case "shareWith":
            guard let shareFromAyla, let who = action.value, !who.isEmpty else { return .failed(AylaMessages.actionUnavailable) }
            closeShelf()
            let days = action.target.flatMap { Int($0.filter(\.isNumber)) }
            let duration = days.map { days in ShareDuration.allCases.min { abs($0.days - days) < abs($1.days - days) } } ?? nil
            shareFromAyla(.share(organisation: who, duration: duration, withApplication: false))
        case "stopSharing":
            guard let shareFromAyla, let who = action.value, !who.isEmpty else { return .failed(AylaMessages.actionUnavailable) }
            // Only a share that is live can be stopped; otherwise she hears it instead of saying she opened it.
            if let sharing {
                if sharing.shares.isEmpty { await sharing.load() }
                guard sharing.live(named: who) != nil else { return .failed(AylaMessages.actionNotSharing(who)) }
            }
            closeShelf()
            shareFromAyla(.stop(organisation: who))
        case "showShares":
            guard let shareFromAyla else { return .failed(AylaMessages.actionUnavailable) }
            closeShelf()
            shareFromAyla(.showShares)
        default:
            return .failed(AylaMessages.actionUnavailable)
        }
        return .done
    }

    private func perform(_ command: AylaAppCommand) -> String {
        switch command {
        case .settingsPage(let page):
            let destination = SettingsScreen.SettingsDestination(rawValue: page.rawValue) ?? .appearance
            inSettings(destination, staysOpen: true) {}
            return "Ik open \(destination.title)."
        case .theme(let theme):
            inSettings(.appearance) { await profile?.setTheme(theme) }
            return "Je thema is nu \(SettingsMessages.title(theme).lowercased())."
        case .textSize(let size):
            inSettings(.appearance) { await profile?.setTextSize(size) }
            return "Je tekst staat nu op \(SettingsMessages.title(size).lowercased())."
        case .textSizeStep(let step):
            let sizes = PaveTextSize.allCases
            let now = sizes.firstIndex(of: profile?.textSize ?? .standard) ?? 1
            let next = sizes[min(max(now + step, 0), sizes.count - 1)]
            guard next != sizes[now] else {
                inSettings(.appearance) {}
                return step > 0 ? "Je tekst staat al op de grootste stand." : "Je tekst staat al op de kleinste stand."
            }
            inSettings(.appearance) { await profile?.setTextSize(next) }
            return "Je tekst staat nu op \(SettingsMessages.title(next).lowercased())."
        case .displayMode(let mode):
            inSettings(.appearance) { await profile?.setDisplayMode(mode) }
            return switch mode {
            case .auto: "PAVE volgt nu de instelling van je apparaat."
            case .light: "PAVE is nu licht."
            case .dark: "PAVE is nu donker."
            }
        case .vaultLayout(let layout):
            inSettings(.appearance) { await profile?.setVaultLayout(layout) }
            return "Je kluis opent nu als \(layout == .list ? "lijst" : "raster")."
        case .voiceText(let isOn):
            inSettings(.ayla) {
                showsVoiceText = isOn
                WatchBridge.shared.update()
            }
            return "Tekst bij praten met Ayla staat nu \(isOn ? "aan" : "uit")."
        case .chatsInSearch(let isOn):
            inSettings(.privacy) { UserDefaults.standard.set(isOn, forKey: AylaSpotlight.settingKey) }
            return isOn ? "Je chats zijn nu vindbaar in iPhone-zoeken." : "Je chats zijn niet meer vindbaar in iPhone-zoeken."
        case .vaultFolder(let id):
            openPage(AylaReply.Navigation(screen: .vault))
            pageDriver.vaultFolderID = id
            return "Ik open de map \(vault?.folders.first { $0.id == id }?.name ?? "")."
        case .vaultItem(let id):
            openPage(AylaReply.Navigation(screen: .vaultItem, itemId: id))
            return "Ik open \(vault?.items.first { $0.id == id }?.title ?? "het")."
        case .saveVacancy(let place):
            return saveVacancy(at: place)
        case .openSavedVacancies:
            openSavedVacancies()
            return "Hier zijn je bewaarde vacatures."
        case .openVacancies:
            guard let entry = model.entries.last(where: { !Self.vacancies(in: $0).isEmpty }) else {
                return "Er zijn nog geen vacatures in dit gesprek. Vraag me eerst vacatures te zoeken."
            }
            openVacancies(from: entry.id)
            return "Hier zijn de vacatures."
        case .openVacancy(let place):
            return openVacancy(at: place)
        case .back:
            if shelf == .vacancies, pageDriver.vacancy != nil {
                PaveHaptics.selection()
                pageDriver.vacancy = nil
                return "Ik ga een stap terug."
            }
            // Nothing to go back from: the page itself closes.
            let depth = shelf == .settings ? pageDriver.settingsDepth : shelf == .vault ? pageDriver.vaultDepth : 0
            guard depth > 0 else {
                closeShelf()
                return "Ik sluit het."
            }
            PaveHaptics.selection()
            pageDriver.backSteps += 1
            return "Ik ga een stap terug."
        case .close:
            closeShelf()
            return "Ik sluit het."
        }
    }

    /// Opens Instellingen on the right page and then makes the change, a moment apart, so you see Ayla do it.
    /// `staysOpen`: you asked to see the page itself. For a change she makes, Instellingen comes up, you see it
    /// change, and it goes down again by itself, unless it was you who had it open.
    private func inSettings(_ page: SettingsScreen.SettingsDestination, staysOpen: Bool = false, change: @escaping () async -> Void) {
        let wasOpen = shelf == .settings
        if !wasOpen { settingsOpenedForChange = !staysOpen } else if staysOpen { settingsOpenedForChange = false }
        openPage(AylaReply.Navigation(screen: .settings))
        pageDriver.settingsPage = page
        // Going down waits for the last change: a next one in the same breath starts the wait again, and never
        // stops a change that is still to come.
        settingsClose?.cancel()
        Task {
            try? await Task.sleep(for: .milliseconds(wasOpen ? 700 : 1300))
            await change()
            PaveHaptics.success()
            settingsClose?.cancel()
            settingsClose = Task {
                // Long enough to see what changed.
                try? await Task.sleep(for: .milliseconds(1700))
                guard !Task.isCancelled, settingsOpenedForChange, shelf == .settings else { return }
                settingsOpenedForChange = false
                closeShelf()
            }
        }
    }

    /// A chat from a notification: the panel closes and the chat opens, a locked one only through the PIN.
    private func openChatFromNotification(_ id: String) {
        let known = model.conversationList.conversations.first { $0.id == id }
        if let known, (known.isLocked && !model.showsLockedChats) || known.isArchived { return }
        closingShelf {
            Task { await model.open(known ?? AylaConversation(id: id, title: "", updatedAt: .now)) }
        }
    }

    private func closeShelf() {
        showsShelfReply = false
        localReply = nil
        guard let shelf else { return }
        if shelf == .vacancies { model.showVacancy(nil) }
        model.hideScreen(shelf.screen)
        self.shelf = nil
    }

    /// Something that opens over the chat waits until the sheet from the start chips is gone.
    private func closingShelf(then action: @escaping () -> Void) {
        guard shelf != nil else { return action() }
        afterShelf = action
        closeShelf()
    }

    private func cancelDictation() {
        dictation.stop()
        model.draft = draftBeforeDictation
    }

    private func finishDictation() {
        dictation.stop()
    }

    private func toggleDictation() {
        if dictation.isListening {
            dictation.stop()
            return
        }
        draftBeforeDictation = model.draft
        isAttachMenuOpen = false
        let prefix = model.draft.isEmpty ? "" : model.draft + " "
        let model = model
        Task {
            await dictation.start { text in model.draft = prefix + text }
        }
    }

    /// The messages with the space above each one (more when the other side starts a turn), and the time above the
    /// first one and after a pause, as in Messages.
    private static func rows(_ entries: [AylaChatModel.Entry]) -> [(entry: AylaChatModel.Entry, spacing: CGFloat, time: String?)] {
        entries.indices.map { index in
            let entry = entries[index]
            let previous = index > 0 ? entries[index - 1] : nil
            let time = AylaTimeline.showsTime(before: entry.sentAt, after: previous?.sentAt)
                ? AylaTimeline.label(for: entry.sentAt) : nil
            guard let previous else { return (entry, 0, time) }
            return (entry, time != nil ? 28 : previous.role != entry.role ? 25 : 12, time)
        }
    }

    private static func vacancies(in entry: AylaChatModel.Entry) -> [Vacancy] {
        (entry.reply?.blocks ?? []).flatMap { block -> [Vacancy] in
            if case .vacancies(let items, _) = block { items } else { [] }
        }
    }

    /// What Ayla searched for to find them.
    private static func search(in entry: AylaChatModel.Entry) -> VacancySearch? {
        (entry.reply?.blocks ?? []).lazy.compactMap { block -> VacancySearch? in
            if case .vacancies(_, let search) = block { search } else { nil }
        }.first
    }
}

private extension View {
    func transform(_ change: (Self) -> some View) -> some View {
        change(self)
    }
}

/// Evidence Ayla opens for you to change, with what she filled in.
struct EvidenceEdit: Identifiable {
    let item: VaultItem
    let changes: String?
    var id: String { item.id }
}

/// A new application for a company PAVE did not know; the sheet is built from it, so it always has the company.
private struct NewApplicationRequest: Identifiable {
    let id = UUID()
    let company: String
}
