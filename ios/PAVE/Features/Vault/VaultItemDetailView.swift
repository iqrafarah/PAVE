import PAVECore
import SwiftUI

/// Everything about one item: where it comes from, whether it is confirmed and what you can do with it.
struct VaultItemDetailView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(VaultModel.self) private var model
    let itemID: String
    var onShowMenu: (() -> Void)? = nil
    /// A page in the vault's stack (back button) instead of a sheet of its own over the vault.
    var isPushed = false
    @State private var isEditing = false
    @State private var requestsConfirmation = false
    @Environment(\.askAylaAbout) private var askAylaAbout
    /// Asking Ayla about an item she may not use yet: first the choice to allow it.
    @State private var asksPermission = false
    @State private var confirmsDelete = false
    @State private var look: VaultLogoLook?
    /// The file the Camera Control button opens.
    @State private var openFileID: String?
    @Environment(PaveCameraControl.self) private var cameraControl: PaveCameraControl?
    @State private var isDownloading = false
    @State private var download: VaultDownload?
    @State private var downloadFailed = false

    /// Also an archived item, opened from Instellingen › Archief: it can be looked at and put back, not changed or sent.
    private var item: VaultItem? { model.items.first { $0.id == itemID } ?? model.archived.first { $0.id == itemID } }
    private var isArchived: Bool { model.archived.contains { $0.id == itemID } }
    /// Opened from "Bewijs geverifieerd" or "Bewijs afgewezen": the status turns from "In afwachting" into the result,
    /// once. Kept for this view, so it does not turn again when the vault reloads.
    @State private var newsFrom: VaultStatusMorph.Badge?

    /// "Wat betekent dit?": the status with a small (i); a tap shows what it means, the steps and what you can do.
    @State private var showsStatusInfo = false

    private func statusButton(_ item: VaultItem) -> some View {
        Button {
            PaveHaptics.selection()
            showsStatusInfo = true
        } label: {
            HStack(spacing: 6) {
                if let news = statusNews(for: item) {
                    news
                } else {
                    VaultStatusBadge(item: item)
                }
                Image(.iconInformationCircle)
                    .renderingMode(.template)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 16, height: 16)
                    .foregroundStyle(Color.inkMuted)
                    .accessibilityHidden(true)
            }
            .frame(minHeight: 44)
            .contentShape(.rect)
        }
        .buttonStyle(.pave)
        .accessibilityHint(VaultMessages.statusInfoHint)
        .popover(isPresented: $showsStatusInfo, attachmentAnchor: .rect(.bounds), arrowEdge: .top) {
            VaultStatusInfo(item: item, onRequest: isArchived || item.status == .verified || item.isAwaitingReview ? nil : {
                showsStatusInfo = false
                requestsConfirmation = true
            })
            .presentationCompactAdaptation(.popover)
        }
    }

    private func statusNews(for item: VaultItem) -> VaultStatusMorph? {
        guard let newsFrom, !item.isAwaitingReview, item.status != .toVerify else { return nil }
        return VaultStatusMorph(from: newsFrom, to: .init(status: item.status), delay: .milliseconds(600), hapticOnChange: item.status == .verified)
    }

    var body: some View {
        if isPushed { page } else { NavigationStack { page } }
    }

    private var page: some View {
            Group {
                if let item {
                    content(item)
                } else {
                    Color.canvas.onAppear { dismiss() }
                }
            }
            .background(Color.canvas.ignoresSafeArea())
            .onAppear {
                guard model.statusNews == itemID else { return }
                model.statusNews = nil
                newsFrom = .init(status: .toVerify, isAwaitingReview: true)
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if !isPushed {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Klaar") { dismiss() }
                    }
                }
            }
            .sheet(isPresented: $isEditing) {
                if let item { VaultEvidenceEditor(vault: model, item: item).paveSheet() }
            }
            .sheet(item: $download) { VaultShareSheet(urls: $0.urls).presentationDetents([.medium, .large]) }
            .alert(VaultMessages.downloadFailed, isPresented: $downloadFailed) {
                Button("OK", role: .cancel) {}
            }
            .sheet(isPresented: $requestsConfirmation) {
                if let item {
                    VaultRequestConfirmationSheet(
                        item: item,
                        documentCount: model.documents(of: item).count,
                        onSend: { request in
                            await model.requestValidation(for: item, request)
                        }
                    ).paveSheet()
                }
            }
            .confirmationDialog(AylaMessages.askNotAllowedTitle, isPresented: $asksPermission, titleVisibility: .visible) {
                Button(AylaMessages.askAllow) {
                    guard let item else { return }
                    Task {
                        try? await model.setAylaAllowed(true, itemID: item.id)
                        await model.load()
                        startAsking(about: item)
                    }
                }
                Button(AylaMessages.askWithout) {
                    if let item { startAsking(about: item) }
                }
                Button("Annuleren", role: .cancel) {}
            } message: {
                Text(AylaMessages.askNotAllowedMessage)
            }
            .confirmationDialog("Uit je kluis verwijderen?", isPresented: $confirmsDelete, titleVisibility: .visible) {
                Button("Verwijderen", role: .destructive) {
                    guard let item else { return }
                    PaveHaptics.tap(.heavy)
                    Task { await model.delete(item) }
                }
            } message: {
                Text(VaultMessages.deleteItemMessage)
            }
            .tint(.paveAccent)
            .cameraControlMenus("item-\(itemID)", menus: cameraMenus, press: { dismiss() })
    }

    /// Knopmodus on an item: its actions and its files; a full press without a choice closes it (Klaar).
    private var cameraMenus: [CameraMenu] {
        guard let item else { return [] }
        var actions: [(String, () -> Void)] = []
        if askAylaAbout != nil { actions.append((AylaMessages.askAboutItem, { ask(about: item) })) }
        if isArchived {
            actions.append((RetentionMessages.restore, { restore(item) }))
        } else {
            actions.append(("Aanpassen", { isEditing = true }))
            if item.status != .verified { actions.append((VaultMessages.requestAction, { requestsConfirmation = true })) }
        }
        actions.append(("Klaar", { dismiss() }))
        var menus = [CameraMenu(id: "item-actions", title: "Acties", symbol: "ellipsis.circle", items: actions.map(\.0), onPress: { index in
            if actions.indices.contains(index) { actions[index].1() }
        })]
        let files = model.documents(of: item)
        if !files.isEmpty {
            menus.append(CameraMenu(id: "item-files", title: "Bestanden", symbol: "doc.on.doc", items: files.map(\.name), keys: files.map(\.id), onPress: { index in
                if files.indices.contains(index) { openFileID = files[index].id }
            }))
        }
        return menus
    }

    private func content(_ item: VaultItem) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack(alignment: .top, spacing: 14) {
                    VaultLogoAvatar(look: look, name: item.organisationName ?? item.title, fileName: item.firstDocumentName ?? "", size: 56)
                        .task(id: model.logo(of: item)?.id) {
                            guard let logo = model.logo(of: item) else { look = nil; return }
                            let loaded = await model.look(of: logo)
                            withAnimation(.easeOut(duration: 0.25)) { look = loaded }
                        }
                    VStack(alignment: .leading, spacing: 8) {
                        Text(item.category.singularTitle)
                            .textStyle(.caption)
                            .foregroundStyle(Color.inkMuted)
                        Text(item.title)
                            .textStyle(.emptyTitle)
                            .foregroundStyle(Color.ink)
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityAddTraits(.isHeader)
                        statusButton(item)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    // In the content rather than the navigation bar: on the outer display of the iPhone Duo the bar puts
                    // its buttons in the status column, where the sheet does not reach.
                    if !isArchived {
                    Menu {
                        VaultItemActionButtons(
                            item: item,
                            onEdit: { isEditing = true },
                            onRequestConfirmation: { requestsConfirmation = true },
                            onDelete: { confirmsDelete = true }
                        )
                    } label: {
                        Image(.iconEllipsis)
                            .renderingMode(.template)
                            .foregroundStyle(Color.ink)
                            .paveIconFrame(44)
                            .background(Color.paveSurfaceTint, in: .circle)
                            .contentShape(.circle)
                    }
                    .accessibilityLabel("Meer")
                    }
                }

                section("Status") {
                    VStack(alignment: .leading, spacing: 14) {
                        Text(item.isAwaitingReview
                             ? VaultMessages.awaitingReviewExplanation(item.lastRequest?.organisationName)
                             : item.status.explanation)
                            .textStyle(.bodyMedium)
                            .foregroundStyle(Color.ink)
                            .fixedSize(horizontal: false, vertical: true)
                        if let reason = item.rejectionReason {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(VaultMessages.rejectionReasonTitle(item.lastRequest?.organisationName))
                                    .textStyle(.caption)
                                    .foregroundStyle(Color.inkMuted)
                                Text(reason)
                                    .textStyle(.bodyMedium)
                                    .foregroundStyle(Color.ink)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.statusRejectedSurface, in: .rect(cornerRadius: 12))
                        }
                        // Also after a change: a verified item that was changed is Niet geverifieerd again and can be sent anew.
                        // While a request is open there is nothing to send: the reviewer decides first.
                        if !isArchived, item.status != .verified, !item.isAwaitingReview {
                            PaveSecondaryButton(
                                title: item.status == .rejected ? VaultMessages.requestAgainAction : VaultMessages.requestAction,
                                icon: .iconCheckBadgeSolid
                            ) {
                                requestsConfirmation = true
                            }
                        }
                    }
                }

                section("Gegevens") {
                    VStack(alignment: .leading, spacing: 12) {
                        if let place = item.place {
                            PaveIconLabel(icon: .iconVaultBuildingOutline, text: place)
                        }
                        if let period = item.period {
                            PaveIconLabel(icon: .iconVaultCalendarOutline, text: period)
                        }
                        let folders = model.folders(of: item)
                        if !folders.isEmpty {
                            PaveIconLabel(icon: .iconFolderSolid, text: VaultMessages.inFolders(folders.map(\.name)))
                        }
                        PaveIconLabel(icon: .iconInformationCircle, text: "\(item.source.title), \(VaultDay(item.createdAt).full)")
                    }
                }

                if let description = item.description, !description.isEmpty {
                    section("Omschrijving") {
                        Text(description)
                            .textStyle(.bodyMedium)
                            .foregroundStyle(Color.ink)
                            .fixedSize(horizontal: false, vertical: true)
                            .textSelection(.enabled)
                    }
                }

                if !item.skills.isEmpty {
                    section("Vaardigheden") {
                        FlowLayout(spacing: 6) {
                            ForEach(item.skills, id: \.self) { VaultSkillChip(text: $0) }
                        }
                    }
                }

                let documents = model.documents(of: item)
                if !documents.isEmpty {
                    section("Bestanden") {
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 96, maximum: 140), spacing: 12, alignment: .top)], alignment: .leading, spacing: 14) {
                            ForEach(documents) { file in
                                VaultFileTile(
                                    file: file,
                                    isChosen: cameraControl?.highlight.map { $0.menu == "item-files" && $0.key == file.id } ?? false,
                                    openRequest: $openFileID
                                )
                            }
                        }
                        if documents.count > 1 {
                            Button {
                                downloadAll(documents)
                            } label: {
                                Label {
                                    Text(VaultMessages.downloadAll)
                                } icon: {
                                    Image(.iconDownload)
                                        .renderingMode(.template)
                                        .resizable()
                                        .scaledToFit()
                                        .paveIconFrame(18)
                                        .opacity(isDownloading ? 0.4 : 1)
                                }
                                    .textStyle(.label)
                                    .foregroundStyle(Color.paveAccent)
                                    .frame(minHeight: 44)
                            }
                            .buttonStyle(.pave)
                            .disabled(isDownloading)
                        }
                    }
                }

                if askAylaAbout != nil {
                    PavePrimaryButton(title: AylaMessages.askAboutItem) { ask(about: item) }
                }
                if isArchived {
                    PaveSecondaryButton(title: RetentionMessages.restore, icon: .iconArrowUturnLeftSolid) { restore(item) }
                } else {
                    PaveSecondaryButton(title: "Aanpassen", icon: .iconPencil) { isEditing = true }
                }
            }
            .padding(20)
            .frame(maxWidth: 560, alignment: .leading)
            .frame(maxWidth: .infinity)
        }
    }

    private func restore(_ item: VaultItem) {
        Task {
            if await model.setArchived(false, item) { PaveHaptics.success() }
        }
    }

    private func downloadAll(_ files: [VaultItem.File]) {
        isDownloading = true
        Task {
            defer { isDownloading = false }
            if let ready = await model.download(files) {
                download = ready
            } else {
                PaveHaptics.error()
                downloadFailed = true
            }
        }
    }

    /// Ayla only sees the item when she may use it; otherwise the user chooses first.
    private func ask(about item: VaultItem) {
        if item.aylaAllowedAt == nil {
            asksPermission = true
        } else {
            startAsking(about: item)
        }
    }

    private func startAsking(about item: VaultItem) {
        dismiss()
        askAylaAbout?(item)
    }

    private func section(_ title: String, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .textStyle(.label)
                .foregroundStyle(Color.inkMuted)
                .accessibilityAddTraits(.isHeader)
            content()
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(16)
                .background(Color.panel, in: .rect(cornerRadius: 16))
                .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(Color.cardBorder) }
        }
    }
}

#Preview {
    VaultItemDetailView(itemID: "teamleider")
        .environment(VaultModel(previewContents: .preview))
}
