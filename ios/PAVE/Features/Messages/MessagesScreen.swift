import SwiftUI

/// Berichten: your e-mail conversations with people, as in Messages. Its own place in the menu, so mail is never
/// mistaken for a chat with Ayla, and Meldingen keeps only what PAVE tells you.
struct MessagesScreen: View {
    let onShowMenu: (() -> Void)?

    @Environment(EmailModel.self) private var email
    @Environment(\.toolbarIsBeside) private var toolbarIsBeside
    @Environment(\.hidesScreenButtons) private var hidesScreenButtons
    @State private var searchText = ""
    @State private var showsAccounts = false
    @State private var composes = false
    @State private var showsTrash = false
    @State private var openedThreadID: String?
    @State private var readIDs: Set<String> = []
    /// A conversation just deleted; it goes to the bin of the mailbox once "Ongedaan maken" is gone.
    @State private var undoThreadID: String?

    private var conversations: [PaveNotification] {
        let matches = email.threadIDs(matching: searchText)
        return email.notifications
            .filter {
                searchText.isEmpty || $0.emailThreadID.map(matches.contains) == true || [
                    $0.title, $0.personName, $0.emailPreview ?? ""
                ].joined(separator: " ").localizedCaseInsensitiveContains(searchText)
            }
            .sorted { $0.date > $1.date }
    }

    private var hasUnread: Bool { email.unreadCount > 0 }

    var body: some View {
        NavigationStack {
            List {
                Group {
                    if let problem = email.problem {
                        Text(problem)
                            .textStyle(.caption)
                            .foregroundStyle(Color.statusRejected)
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.panel, in: .rect(cornerRadius: 12))
                    }
                    if email.hasAccounts {
                        PaveSearchField(text: $searchText, prompt: "Zoek in berichten")
                    }
                }
                .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0))
                .listRowSeparator(.hidden)
                .listRowBackground(Color.clear)

                if searchText.isEmpty, !email.pinnedThreads.isEmpty {
                    EmailPinnedGrid(threads: email.pinnedThreads) { openedThreadID = $0 } onUnpin: { id in
                        PaveHaptics.selection()
                        withAnimation(.snappy) { email.unpin(id) }
                    } onDelete: { id in
                        PaveHaptics.tap(.medium)
                        delete(id)
                    }
                    .listRowInsets(EdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0))
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.clear)
                }

                content
            }
            .listStyle(.insetGrouped)
            .scrollContentBackground(.hidden)
            .contentMargins(.top, 8, for: .scrollContent)
            .animation(.snappy, value: conversations.map(\.id))
            .refreshable { await email.refresh() }
            .safeAreaInset(edge: .bottom, spacing: 12) {
                VStack(alignment: .trailing, spacing: 12) {
                    if email.hasAccounts, !toolbarIsBeside {
                        // Clear of the rounded bottom corner of the screen (it sat in it on iPhone Duo), not just
                        // the home indicator.
                        newMessageButton
                            .padding(.trailing, 24)
                            .padding(.bottom, undoThreadID == nil ? 16 : 0)
                    }
                    if let id = undoThreadID {
                        AylaUndoBar(message: "Gesprek verwijderd") {
                            PaveHaptics.success()
                            withAnimation(.snappy) { email.undoDelete(id) }
                            undoThreadID = nil
                        }
                        .padding(.horizontal, 16)
                        .frame(maxWidth: 560)
                        .frame(maxWidth: .infinity)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .trailing)
            }
            .overlay {
                // Outer display of iPhone Duo: in the bar along the side, under the menu buttons.
                if email.hasAccounts, toolbarIsBeside, !hidesScreenButtons {
                    sideNewMessageButton
                }
            }
            .animation(.snappy, value: undoThreadID)
            .task(id: undoThreadID) {
                guard undoThreadID != nil else { return }
                try? await Task.sleep(for: .seconds(EmailModel.undoSeconds))
                guard !Task.isCancelled else { return }
                undoThreadID = nil
            }
            .background(Color.canvas.ignoresSafeArea())
            .mainScreenToolbar(MainDestination.messages.title, onShowMenu: onShowMenu)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    moreMenu
                }
            }
            .navigationDestination(isPresented: Binding(
                get: { openedThreadID != nil },
                set: { if !$0 { openedThreadID = nil } }
            )) {
                if let id = openedThreadID { EmailThreadScreen(threadID: id) }
            }
            .sheet(isPresented: $composes) {
                EmailComposeSheet { threadID in openedThreadID = threadID }
            }
            .navigationDestination(isPresented: $showsAccounts) {
                EmailAccountsScreen()
            }
            .navigationDestination(isPresented: $showsTrash) {
                NotificationTrashScreen(notifications: email.deletedNotifications) { id in
                    guard let thread = EmailModel.threadID(fromNotification: id) else { return false }
                    return await email.restore(thread)
                }
            }
        }
        .tint(.paveAccent)
        .onChange(of: email.threadToOpen, initial: true) { _, id in
            guard let id else { return }
            openedThreadID = id
            email.threadToOpen = nil
        }
        .task { await email.refresh() }
    }

    @ViewBuilder
    private var content: some View {
        if !email.hasAccounts {
            VStack(spacing: 16) {
                PaveEmptyState(
                    icon: .iconEnvelopeSolid,
                    title: "Je e-mail in PAVE",
                    message: "Koppel iCloud Mail en beantwoord e-mails als een chat."
                )
                PavePrimaryButton(title: "Koppel iCloud Mail") { showsAccounts = true }
                    .frame(maxWidth: 320)
            }
            .padding(.top, 30)
            .frame(maxWidth: .infinity)
            .notificationListRow()
        } else if conversations.isEmpty {
            Group {
                if searchText.isEmpty {
                    if email.pinnedThreads.isEmpty {
                        PaveEmptyState(
                            icon: .iconEnvelopeOpenSolid,
                            title: "Geen berichten",
                            message: "E-mails van mensen die je kent staan hier. Begin een gesprek met de plus."
                        )
                    }
                } else {
                    PaveEmptyState(icon: .iconSearch, title: "Niets gevonden", message: "Probeer een andere zoekterm.")
                }
            }
            .padding(.top, 30)
            .frame(maxWidth: .infinity)
            .notificationListRow()
        } else {
            // As in Meldingen and on the web: Vandaag, Deze week and Eerder, each a small title above its own panel.
            ForEach(conversationSections, id: \.title) { section in
                Section {
                    ForEach(section.items) { row($0) }
                } header: {
                    Text(section.title)
                        .textStyle(.caption)
                        .foregroundStyle(Color.inkMuted)
                        .textCase(nil)
                        .accessibilityAddTraits(.isHeader)
                }
            }
        }
    }

    private var conversationSections: [(title: String, items: [PaveNotification])] {
        let calendar = Calendar.current
        let groups = Dictionary(grouping: conversations) { item -> String in
            if calendar.isDateInToday(item.date) { return "Vandaag" }
            if let week = calendar.date(byAdding: .day, value: -6, to: calendar.startOfDay(for: .now)), item.date >= week {
                return "Deze week"
            }
            return "Eerder"
        }
        return ["Vandaag", "Deze week", "Eerder"].compactMap { title in
            groups[title].map { (title: title, items: $0) }
        }
    }

    /// On the outer display of iPhone Duo the plus sits at the bottom of the bar along the side, in line with the
    /// menu buttons above it and where the open menu shows the bell and your account.
    private var sideNewMessageButton: some View {
        GeometryReader { proxy in
            let insets = proxy.safeAreaInsets
            newMessageButton(size: 48)
                .position(
                    x: proxy.size.width + insets.trailing / 2,
                    y: proxy.size.height + insets.bottom - max(16, insets.bottom) - 26
                )
        }
    }

    /// A new conversation, as in WhatsApp: a round green button at the bottom right, within reach of your thumb.
    private var newMessageButton: some View { newMessageButton(size: 56) }

    private func newMessageButton(size: CGFloat) -> some View {
        Button {
            PaveHaptics.tap(.light)
            composes = true
        } label: {
            Image(.iconPlus)
                .renderingMode(.template)
                .resizable()
                .scaledToFit()
                .frame(width: 22, height: 22)
                .foregroundStyle(Color.white)
                .frame(width: size, height: size)
                .contentShape(.circle)
        }
        .buttonStyle(.pave)
        .glassEffect(.regular.tint(Color.paveAccentFill).interactive(), in: .circle)
        .hoverEffect(.highlight)
        .accessibilityLabel("Nieuw bericht")
    }

    /// Everything that is not about one conversation: read them all, the bin and your accounts.
    private var moreMenu: some View {
        Menu {
            Section {
                Button { markAllRead() } label: {
                    Label("Alles als gelezen markeren", tinted: .iconEnvelopeOpenSolid)
                }
                .disabled(!hasUnread)
                Button { showsTrash = true } label: {
                    Label(
                        email.deletedNotifications.isEmpty ? "Recent verwijderd" : "Recent verwijderd (\(email.deletedNotifications.count))",
                        image: .iconTrash
                    )
                }
            }
            Section {
                Button { showsAccounts = true } label: {
                    Label(email.hasAccounts ? "E-mailaccounts" : "E-mailaccount koppelen", tinted: .iconEnvelopeSolid)
                }
            }
        } label: {
            Image(.iconEllipsis)
                .renderingMode(.template)
                .resizable()
                .scaledToFit()
                .frame(width: 18, height: 18)
                .foregroundStyle(Color.ink)
                .frame(minWidth: 44, minHeight: 44)
        }
        .accessibilityLabel("Meer")
    }

    /// Opens the conversation; swipe left or hold it to delete.
    private func row(_ conversation: PaveNotification) -> some View {
        Button { open(conversation) } label: {
            NotificationInboxRow(notification: conversation, isUnread: isUnread(conversation))
        }
        .buttonStyle(.plain)
        .listRowBackground(Color.panel)
        .listRowInsets(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 14))
        .swipeActions(edge: .trailing, allowsFullSwipe: true) {
            Button(role: .destructive) { deleteRow(conversation) } label: {
                Label("Verwijderen", tinted: .iconTrash)
            }
            .tint(.red)
        }
        .swipeActions(edge: .leading, allowsFullSwipe: true) {
            if let id = conversation.emailThreadID, email.canPinMore, !conversation.emailIsLocked {
                Button { pin(id) } label: { Label("Vastzetten", tinted: .iconBookmarkSolid) }
                    .tint(.paveAccent)
            }
            if isUnread(conversation) {
                Button { markRead(conversation) } label: {
                    Label("Gelezen", tinted: .iconEnvelopeOpenSolid)
                }
                .tint(.paveAccent)
            }
        }
        .contextMenu { menu(for: conversation) }
        .accessibilityElement(children: .combine)
        .accessibilityActions { menu(for: conversation) }
    }

    @ViewBuilder
    private func menu(for conversation: PaveNotification) -> some View {
        if isUnread(conversation) {
            Button { markRead(conversation) } label: {
                Label("Markeer als gelezen", tinted: .iconEnvelopeOpenSolid)
            }
        }
        if let id = conversation.emailThreadID {
            if email.canPinMore, !conversation.emailIsLocked {
                Button { pin(id) } label: { Label("Vastzetten", tinted: .iconBookmarkSolid) }
            }
            Button {
                PaveHaptics.selection()
                withAnimation(.snappy) { email.toggleMute(id) }
            } label: {
                if conversation.emailIsMuted {
                    Label("Dempen opheffen", tinted: .iconBellSolid)
                } else {
                    Label("Dempen", tinted: .iconBellSlashSolid)
                }
            }
        }
        Button(role: .destructive) { deleteRow(conversation) } label: {
            Label("Verwijderen", tinted: .iconTrash)
        }
    }

    private func isUnread(_ conversation: PaveNotification) -> Bool {
        conversation.isUnread && !readIDs.contains(conversation.id)
    }

    private func open(_ conversation: PaveNotification) {
        // A locked conversation is only read once the PIN opens it.
        if !conversation.emailIsLocked || email.showsLocked { markRead(conversation) }
        openedThreadID = conversation.emailThreadID
    }

    private func markRead(_ conversation: PaveNotification) {
        guard let thread = conversation.emailThreadID else { return }
        readIDs.insert(conversation.id)
        Task { await email.markRead(thread) }
    }

    private func markAllRead() {
        PaveHaptics.selection()
        readIDs.formUnion(email.notifications.map(\.id))
        Task { await email.markAllRead() }
    }

    private func pin(_ threadID: String) {
        PaveHaptics.selection()
        withAnimation(.snappy) { email.togglePin(threadID) }
    }

    private func deleteRow(_ conversation: PaveNotification) {
        guard let thread = conversation.emailThreadID else { return }
        PaveHaptics.tap(.medium)
        delete(thread)
    }

    /// Goes to the bin of your mailbox, after the few seconds of "Ongedaan maken".
    private func delete(_ threadID: String) {
        withAnimation(.snappy) { email.delete(threadID) }
        undoThreadID = threadID
    }
}
