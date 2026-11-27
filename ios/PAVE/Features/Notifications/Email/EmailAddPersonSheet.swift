import SwiftUI

/// "Iemand toevoegen" to an e-mail conversation: type an address, pick someone you have mailed, or choose from
/// Contacten. They go in Cc on your next reply.
struct EmailAddPersonSheet: View {
    /// Already on the conversation: not suggested again.
    let excluded: Set<String>
    let onAdd: (EmailAddress) -> Void

    @Environment(EmailModel.self) private var email
    @Environment(\.dismiss) private var dismiss
    @State private var typed = ""
    @State private var isChoosingContact = false
    @FocusState private var isFocused: Bool

    private var typedAddress: EmailAddress? {
        let address = typed.trimmingCharacters(in: .whitespaces).lowercased()
        guard address.contains("@"), address.contains("."), !address.contains(" ") else { return nil }
        return EmailAddress(name: nil, address: address)
    }

    private var suggestions: [EmailAddress] {
        email.suggestedPeople(matching: typed, limit: 10)
            .filter { !excluded.contains($0.address.lowercased()) }
            .prefix(6)
            .map(\.self)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("naam@voorbeeld.nl", text: $typed)
                        .textStyle(.bodyMedium)
                        .keyboardType(.emailAddress)
                        .textContentType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .focused($isFocused)
                        .submitLabel(.done)
                        .onSubmit { if let typedAddress { add(typedAddress) } }
                        .accessibilityLabel("E-mailadres")
                    ForEach(suggestions, id: \.address) { person in
                        Button { add(person) } label: {
                            EmailSuggestionRow(person: person, typed: typed)
                        }
                        .buttonStyle(.plain)
                    }
                    Button { isChoosingContact = true } label: {
                        Label("Kies uit Contacten", tinted: .iconUserGroupSolid)
                            .textStyle(.bodyMedium)
                            .foregroundStyle(Color.paveAccent)
                    }
                } footer: {
                    Text("Ze krijgen je volgende antwoord in Cc en zitten daarna in het gesprek.")
                        .textStyle(.caption)
                }
            }
            .scrollContentBackground(.hidden)
            .background(Color.canvas.ignoresSafeArea())
            .navigationTitle("Iemand toevoegen")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Annuleer") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Voeg toe") { if let typedAddress { add(typedAddress) } }
                        .disabled(typedAddress == nil)
                }
            }
            .emailContactPicker(isPresented: $isChoosingContact) { add($0) }
        }
        .presentationDetents([.medium, .large])
        .presentationBackground(Color.canvas)
        .onAppear { isFocused = true }
    }

    private func add(_ person: EmailAddress) {
        PaveHaptics.selection()
        onAdd(person)
        dismiss()
    }
}
