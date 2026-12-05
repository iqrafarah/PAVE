public enum PasswordRequirement: CaseIterable, Sendable {
    case minimumLength
    case mixedCase
    case number
    case symbol

    public static let minimumCharacterCount = 12

    /// The symbols Supabase accepts for "Lowercase, uppercase letters, digits and symbols" (see docs/auth.md). Any other
    /// sign, such as € or a space, does not count, so the list and the server agree. Must equal `PASSWORD_SYMBOLS` in
    /// `web/app/utils/auth/passwordRules.ts`.
    public static let symbols = #"!@#$%^&*()_+-=[]{};'\:"|<>?,./`~"#

    public func isMet(by password: String) -> Bool {
        switch self {
        case .minimumLength:
            password.count >= Self.minimumCharacterCount
        case .mixedCase:
            password.contains(where: \.isUppercase) && password.contains(where: \.isLowercase)
        case .number:
            password.contains(where: \.isNumber)
        case .symbol:
            password.contains { Self.symbols.contains($0) }
        }
    }

    /// Must equal the labels in `web/app/utils/auth/passwordRules.ts`.
    public var title: String {
        switch self {
        case .minimumLength: "Minimaal \(Self.minimumCharacterCount) tekens"
        case .mixedCase: "Hoofdletters en kleine letters"
        case .number: "Minimaal één cijfer"
        case .symbol: "Minimaal één speciaal teken"
        }
    }

    public static func allMet(by password: String) -> Bool {
        allCases.allSatisfy { $0.isMet(by: password) }
    }
}
