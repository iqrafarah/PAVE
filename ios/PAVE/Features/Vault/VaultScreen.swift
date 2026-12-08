import PAVECore
import SwiftUI

/// Your vault: folders on top, then everything in it as tiles or a list. A folder opens as a page of its own, as on the
/// web; back brings you to the whole vault. The sheets and questions live here, once, for every page. It reads and
/// writes your own Supabase rows.
struct VaultScreen: View {
    @Environment(VaultModel.self) private var model
    let onShowMenu: (() -> Void)?

    @State private var path: [FolderRoute] = []
    @Environment(AylaPageDriver.self) private var driver: AylaPageDriver?
    @State private var openedItem: VaultItem?
    @State private var editedItem: VaultItem?
    @State private var confirmedItem: VaultItem?
    @State private var addFlow: VaultAddEvidenceModel?
    /// Just added: it opens once the sheet is gone, or its verification request does.
    @State private var added: (id: String, requestsVerification: Bool)?
    @State private var deletedItem: VaultItem?
    @State private var folderSheet: FolderSheet?
    @State private var deletedFolder: VaultFolder?
    @State private var isScanning = false
    @State private var scanFolder: VaultFolder?
    /// Adding in a folder asks first: evidence you already have, or new evidence.
    @State private var addChoiceFolder: VaultFolder?
    @State private var existingFolder: VaultFolder?
    @Environment(PaveCameraControl.self) private var cameraControl: PaveCameraControl?

    /// The folder that is open, when it is one of your own ("Alle mappen" is none).
    private var openFolderID: String? {
        guard let route = path.last, route != .all else { return nil }
        return route.id
    }

    /// Tells the vault what is open on screen, and that nothing is once the vault closes.
    private struct OpenInVault: ViewModifier {
        let model: VaultModel
        let itemID: String?
        let folderID: String?

        func body(content: Content) -> some View {
            content
                .onChange(of: itemID, initial: true) { _, id in model.openItemID = id }
                .onChange(of: folderID, initial: true) { _, id in model.openFolderID = id }
                .onDisappear {
                    model.openItemID = nil
                    model.openFolderID = nil
                }
        }
    }

    private struct FolderRoute: Hashable {
        let id: String

        /// "Alle mappen", which is not a folder of its own.
        static let all = FolderRoute(id: "alle-mappen")
    }

    private enum FolderSheet: Identifiable {
        case new
        case edit(VaultFolder)

        var id: String {
            switch self {
            case .new: "new"
            case .edit(let folder): folder.id
            }
        }
    }

    private var actions: VaultActions {
        VaultActions(
            open: { openedItem = $0 },
            edit: { editedItem = $0 },
            requestConfirmation: { confirmedItem = $0 },
            delete: { deletedItem = $0 },
            add: add,
            scan: scan,
            newFolder: { folderSheet = .new },
            openFolder: { folder in
                PaveHaptics.selection()
                path.append(FolderRoute(id: folder.id))
            },
            openAllFolders: {
                PaveHaptics.selection()
                path.append(.all)
            },
            editFolder: { folderSheet = .edit($0) },
            deleteFolder: { deletedFolder = $0 }
        )
    }

    /// The vault with its pages, split from the sheets and dialogs in `body` so Swift can check both in time.
    private var routedContent: some View {
        content
            .background(Color.canvas.ignoresSafeArea())
            .navigationTitle("Kluis")
            .mainScreenToolbar("Kluis", onShowMenu: onShowMenu)
            .navigationDestination(for: FolderRoute.self) { route in
                Group {
                    if route == .all {
                        VaultAllFoldersPage(actions: actions)
                    } else {
                        VaultLibraryPage(folderID: route.id, actions: actions)
                    }
                }
                .navigationBarTitleDisplayMode(.inline)
                .toolbarBackgroundVisibility(.hidden, for: .navigationBar)
            }
            .task { await model.load() }
    }

    /// The evidence open as a page, by id: back closes it.
    private var openedItemID: Binding<String?> {
        Binding(get: { openedItem?.id }, set: { id in if id == nil { openedItem = nil } })
    }

    var body: some View {
        NavigationStack(path: $path) {
            routedContent
                // Ayla pointed to one item: open it once the vault is there.
                .onChange(of: model.itemToOpen, initial: true) { openRequestedItem() }
                .onChange(of: model.state) { openRequestedItem() }
                // Ayla opens a folder or goes back when you ask her to.
                .onChange(of: driver?.vaultFolderID, initial: true) {
                    guard let id = driver?.vaultFolderID else { return }
                    driver?.vaultFolderID = nil
                    openedItem = nil
                    if path != [FolderRoute(id: id)] { path = [FolderRoute(id: id)] }
                }
                .onChange(of: driver?.backSteps) {
                    if openedItem != nil { openedItem = nil } else if !path.isEmpty { path.removeLast() }
                }
                .onChange(of: path.count + (openedItem == nil ? 0 : 1), initial: true) { _, depth in
                    driver?.vaultDepth = depth
                }
                .onDisappear { driver?.vaultDepth = 0 }
                // What is open here, for Ayla: "dit" and "deze map" are about it.
                .modifier(OpenInVault(model: model, itemID: openedItem?.id, folderID: openFolderID))
                // A folder that is gone (deleted here or on another device) closes.
                .onChange(of: model.folders.map(\.id)) { _, ids in
                    path.removeAll { $0 != .all && !ids.contains($0.id) }
                }
                // Evidence opens as a page in the vault (back button), also when the vault is a sheet over the chat:
                // no card on a card.
                .navigationDestination(item: openedItemID) { id in
                    VaultItemDetailView(itemID: id, onShowMenu: onShowMenu, isPushed: true)
                }
                .sheet(item: $editedItem) { item in
                    VaultEvidenceEditor(vault: model, item: item)
                        .paveSheet()
                }
                .sheet(item: $confirmedItem) { item in
                    VaultRequestConfirmationSheet(
                        item: item,
                        documentCount: model.documents(of: item).count,
                        onSend: { request in
                            await model.requestValidation(for: item, request)
                        }
                    )
                        .paveSheet()
                }
                // The document scanner of iOS needs the camera that knopmodus holds: knopmodus waits meanwhile.
                .fullScreenCover(isPresented: $isScanning, onDismiss: { cameraControl?.isSuspended = false }) {
                    DocumentScanner(
                        onScan: { pages in
                            isScanning = false
                            Task { await addScan(pages) }
                        },
                        onCancel: { isScanning = false }
                    )
                    .ignoresSafeArea()
                }
                .sheet(item: $addFlow, onDismiss: openAdded) { flow in
                    VaultAddEvidenceSheet(flow: flow) { added = ($0, $1) }
                        .paveSheet()
                }
                .sheet(item: $folderSheet) { sheet in
                    Group {
                        switch sheet {
                        case .new:
                            VaultFolderEditor(folder: nil, style: nil) { folder in
                                path = [FolderRoute(id: folder.id)]
                            }
                        case .edit(let folder):
                            VaultFolderEditor(folder: folder, style: model.style(of: folder))
                        }
                    }
                    .presentationDragIndicator(.visible)
                    .paveSheet()
                }
        }
        // On the stack itself, not on the vault under it: the questions show on every page, also in a folder or in
        // "Alle mappen" (on the hidden page under it, iOS showed nothing and deleting did nothing).
        .confirmationDialog("Uit je kluis verwijderen?", isPresented: isPresented($deletedItem), titleVisibility: .visible, presenting: deletedItem) { item in
            Button("Verwijderen", role: .destructive) {
                PaveHaptics.tap(.heavy)
                Task { await model.delete(item) }
            }
        } message: { _ in
            Text(VaultMessages.deleteItemMessage)
        }
        .modifier(AddInFolder(choiceFolder: $addChoiceFolder, existingFolder: $existingFolder, addNew: addNew))
        .confirmationDialog("Map verwijderen?", isPresented: isPresented($deletedFolder), titleVisibility: .visible, presenting: deletedFolder) { folder in
            Button("Map verwijderen", role: .destructive) {
                path.removeAll { $0.id == folder.id }
                Task { await model.deleteFolder(folder) }
            }
        } message: { _ in
            Text(VaultMessages.deleteFolderMessage)
        }
        .alert("Dat lukte niet", isPresented: Binding(get: { model.problem != nil && addFlow == nil && editedItem == nil && openedItem == nil && folderSheet == nil }, set: { if !$0 { model.problem = nil } })) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(model.problem ?? "")
        }
        .tint(.paveAccent)
    }

    @ViewBuilder
    private var content: some View {
        switch model.state {
        case .loading:
            ScrollView {
                VaultLoadingView()
                    .padding(.horizontal, 20)
                    .padding(.top, 12)
                    .frame(maxWidth: 1000)
                    .frame(maxWidth: .infinity)
            }
            .scrollDisabled(true)
        case .unavailable:
            PaveEmptyState(icon: .iconFolderSolid, title: VaultMessages.notInDemoTitle, message: VaultMessages.notInDemoMessage)
                .padding(20)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        case .failed(let error):
            VStack(spacing: 20) {
                PaveEmptyState(
                    icon: error == .noConnection ? .iconSignalSlash : .iconExclamationCircleSolid,
                    title: VaultMessages.loadFailedTitle,
                    message: VaultMessages.message(for: error)
                )
                PaveSecondaryButton(title: "Opnieuw proberen", icon: .iconArrowPath) {
                    Task { await model.retry() }
                }
                .frame(maxWidth: 260)
            }
            .padding(20)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        case .ready:
            VaultLibraryPage(folderID: nil, actions: actions)
        }
    }

    /// A draft closed less than half a minute ago comes back; otherwise new evidence, in the open folder and in the
    /// folder of its kind. Adding from an example folder starts with its kind, such as Project in Projecten.
    /// After adding: the new evidence opens, or straight away its verification request when that was asked.
    private func openAdded() {
        guard let added, let item = model.items.first(where: { $0.id == added.id }) else { return }
        self.added = nil
        if added.requestsVerification { confirmedItem = item } else { openedItem = item }
    }

    /// In a folder you first choose between evidence you already have and new evidence; when all your evidence is in
    /// that folder already (or there is none yet), that question is skipped. A draft just closed comes back right away.
    private func add(_ folder: VaultFolder?) {
        if let folder, !model.hasDraft, model.items.contains(where: { !$0.folderIDs.contains(folder.id) }) {
            addChoiceFolder = folder
            return
        }
        addNew(folder)
    }

    private func addNew(_ folder: VaultFolder?) {
        if let draft = model.takeDraft() {
            addFlow = draft
            return
        }
        let example = folder.flatMap { folder in
            VaultExampleFolders.all.first { $0.name.localizedCaseInsensitiveCompare(folder.name) == .orderedSame }
        }
        addFlow = VaultAddEvidenceModel(vault: model, category: example?.category ?? .projects, folderID: folder?.id)
    }

    /// A full press of the Camera Control button in the vault: scan a document, then adding evidence opens with it and
    /// Ayla fills it in. Without a scanner (the simulator) adding evidence simply opens.
    private func scan(_ folder: VaultFolder?) {
        guard DocumentScanner.isAvailable else {
            addNew(folder)
            return
        }
        scanFolder = folder
        cameraControl?.isSuspended = true
        Task {
            // A moment for knopmodus to let go of the camera.
            try? await Task.sleep(for: .milliseconds(350))
            isScanning = true
        }
    }

    private func addScan(_ pages: [CGImage]) async {
        guard !pages.isEmpty else { return }
        let day = Date.now.formatted(.iso8601.year().month().day())
        guard let file = try? await AttachmentReader.file(pages: pages, name: "Scan \(day).pdf"), let upload = file.upload else {
            model.problem = VaultMessages.scanFailed
            return
        }
        let example = scanFolder.flatMap { folder in
            VaultExampleFolders.all.first { $0.name.localizedCaseInsensitiveCompare(folder.name) == .orderedSame }
        }
        let flow = VaultAddEvidenceModel(vault: model, category: example?.category ?? .projects, folderID: scanFolder?.id)
        flow.pick(.success(upload))
        flow.fillWithAyla()
        addFlow = flow
    }

    private func openRequestedItem() {
        guard let id = model.itemToOpen, model.state == .ready else { return }
        model.itemToOpen = nil
        openedItem = model.items.first { $0.id == id }
    }

    private func isPresented<Value>(_ value: Binding<Value?>) -> Binding<Bool> {
        Binding(get: { value.wrappedValue != nil }, set: { if !$0 { value.wrappedValue = nil } })
    }
}

#Preview("Kluis") {
    VaultScreen(onShowMenu: {})
        .environment(VaultModel(previewContents: .preview))
}

#Preview("Leeg") {
    VaultScreen(onShowMenu: {})
        .environment(VaultModel(previewContents: VaultContents()))
}

#Preview("Demo") {
    VaultScreen(onShowMenu: {})
        .environment(VaultModel(service: nil))
}

/// Adding in a folder: first "Bestaand bewijs" or "Nieuw bewijs", then the list of evidence you already have.
private struct AddInFolder: ViewModifier {
    @Binding var choiceFolder: VaultFolder?
    @Binding var existingFolder: VaultFolder?
    let addNew: (VaultFolder?) -> Void

    func body(content: Content) -> some View {
        content
            .confirmationDialog(
                Text(VaultMessages.addToFolder(choiceFolder?.name ?? "")),
                isPresented: Binding(get: { choiceFolder != nil }, set: { if !$0 { choiceFolder = nil } }),
                titleVisibility: .visible,
                presenting: choiceFolder
            ) { folder in
                Button(VaultMessages.existingEvidence) { existingFolder = folder }
                Button(VaultMessages.newEvidence) { addNew(folder) }
            }
            .sheet(item: $existingFolder) { folder in
                VaultFolderItemPicker(folder: folder)
            }
    }
}
