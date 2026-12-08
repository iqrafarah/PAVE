import Foundation
import OSLog

/// The account's own name, photo and preferences in `profiles` (migration 20261112170000), with the session of the user.
public protocol ProfileService: Sendable {
    func profile() async throws -> PaveProfile
    func setPreferredName(_ name: String?) async throws
    func setPreferences(theme: PaveThemeColor, customColor: UInt32?, textSize: PaveTextSize, vaultLayout: PaveVaultLayout) async throws
    /// How long chats stay and what Ayla may do with the archive; nil before the migration (20261120120000).
    func retention() async throws -> PaveRetention?
    func setRetention(_ retention: PaveRetention) async throws
    /// Licht, Donker or Automatisch, the same as on the web; nil before the migration (20261119140000).
    func displayMode() async throws -> PaveDisplayMode?
    func setDisplayMode(_ mode: PaveDisplayMode) async throws
    /// Instellingen › Taal, the same on every device; nil before the migration (20261126120000).
    func language() async throws -> PaveAccountLanguage?
    /// A language code such as "en", or nil to follow the device again.
    func setLanguage(_ code: String?) async throws
    /// The shortcuts on the home screen, the same on every device; nil before the migration (20261205120000).
    func homeShortcuts() async throws -> [PaveHomeShortcut]?
    func setHomeShortcuts(_ shortcuts: [PaveHomeShortcut]) async throws
    /// Uploads a JPEG as the new photo and returns its path; the old one is removed.
    func setAvatar(_ jpeg: Data, replacing oldPath: String?) async throws -> String
    func removeAvatar(_ path: String) async throws
    func avatarData(_ path: String) async throws -> Data
}

public struct SupabaseProfileService: ProfileService {
    static let logger = Logger(subsystem: "nl.fontys.pave", category: "profile")
    public static let bucket = "pave-avatars"

    private let restURL: URL
    private let storageURL: URL
    private let publishableKey: String
    private let session: URLSession
    private let accessToken: @Sendable () async -> String?

    public init(projectURL: URL, publishableKey: String, session: URLSession = .shared, accessToken: @escaping @Sendable () async -> String?) {
        restURL = projectURL.appending(path: "rest/v1")
        storageURL = projectURL.appending(path: "storage/v1")
        self.publishableKey = publishableKey
        self.session = session
        self.accessToken = accessToken
    }

    public func profile() async throws -> PaveProfile {
        let userID = try await currentUserID()
        do {
            let data = try await send(try await request(profileURL(userID, select: "preferred_name,full_name,email,avatar_url,avatar_path,theme_color,theme_custom_color,text_size,vault_layout")))
            guard let row = try? JSONDecoder().decode([SettingsProfileRow].self, from: data).first else { return PaveProfile() }
            return row.profile(canChangeSettings: true)
        } catch ProfileError.notSetUp {
            // Before the migration: the name and photo from the organisation, nothing to change yet.
            let data = try await send(try await request(profileURL(userID, select: "preferred_name,full_name,email,avatar_url")))
            let row = try? JSONDecoder().decode([SettingsProfileRow].self, from: data).first
            return row?.profile(canChangeSettings: false) ?? PaveProfile(canChangeSettings: false)
        }
    }

    public func setPreferredName(_ name: String?) async throws {
        try await patch(["preferred_name": name.map { $0 as Any } ?? NSNull()])
    }

    public func setPreferences(theme: PaveThemeColor, customColor: UInt32?, textSize: PaveTextSize, vaultLayout: PaveVaultLayout) async throws {
        try await patch([
            "theme_color": theme.rawValue,
            "theme_custom_color": customColor.map { PaveThemeColor.hex($0) as Any } ?? NSNull(),
            "text_size": textSize.rawValue,
            "vault_layout": vaultLayout.rawValue,
        ])
    }

    public func retention() async throws -> PaveRetention? {
        let userID = try await currentUserID()
        do {
            let data = try await send(try await request(profileURL(userID, select: "chat_expiry_days,chat_expiry_from,chat_expiry_keeps_pinned,chat_expiry_keeps_locked,ayla_uses_archive")))
            return (try? JSONDecoder().decode([RetentionRow].self, from: data).first)?.retention ?? PaveRetention()
        } catch ProfileError.notSetUp {
            return nil
        }
    }

    public func displayMode() async throws -> PaveDisplayMode? {
        let userID = try await currentUserID()
        do {
            let data = try await send(try await request(profileURL(userID, select: "display_mode")))
            let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]]
            return (rows?.first?["display_mode"] as? String).flatMap(PaveDisplayMode.init(rawValue:)) ?? .auto
        } catch ProfileError.notSetUp {
            return nil
        }
    }

    public func setDisplayMode(_ mode: PaveDisplayMode) async throws {
        try await patch(["display_mode": mode.rawValue])
    }

    public func language() async throws -> PaveAccountLanguage? {
        let userID = try await currentUserID()
        do {
            let data = try await send(try await request(profileURL(userID, select: "language")))
            let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]]
            return PaveAccountLanguage(code: rows?.first?["language"] as? String)
        } catch ProfileError.notSetUp {
            return nil
        }
    }

    public func setLanguage(_ code: String?) async throws {
        try await patch(["language": code.map { $0 as Any } ?? NSNull()])
    }

    public func homeShortcuts() async throws -> [PaveHomeShortcut]? {
        let userID = try await currentUserID()
        do {
            let data = try await send(try await request(profileURL(userID, select: "home_shortcuts")))
            let rows = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]]
            // Null until chosen: then Kluis, Plan and Profiel.
            return PaveHomeShortcut.normalised(rows?.first?["home_shortcuts"] as? [String])
        } catch ProfileError.notSetUp {
            return nil
        }
    }

    public func setHomeShortcuts(_ shortcuts: [PaveHomeShortcut]) async throws {
        try await patch(["home_shortcuts": shortcuts.map(\.rawValue)])
    }

    public func setRetention(_ retention: PaveRetention) async throws {
        try await patch([
            "chat_expiry_days": retention.chatExpiry.days.map { $0 as Any } ?? NSNull(),
            "chat_expiry_from": retention.chatExpiry.start.rawValue,
            "chat_expiry_keeps_pinned": retention.chatExpiry.keepsPinned,
            "chat_expiry_keeps_locked": retention.chatExpiry.keepsLocked,
            "ayla_uses_archive": retention.aylaUsesArchive,
        ])
    }

    public func setAvatar(_ jpeg: Data, replacing oldPath: String?) async throws -> String {
        let userID = try await currentUserID()
        let path = "\(userID)/\(UUID().uuidString.lowercased()).jpg"
        var upload = try await request(storageURL.appending(path: "object/\(Self.bucket)/\(path)"), method: "POST")
        upload.setValue("image/jpeg", forHTTPHeaderField: "Content-Type")
        upload.setValue("false", forHTTPHeaderField: "x-upsert")
        upload.httpBody = jpeg
        upload.timeoutInterval = 60
        _ = try await send(upload)
        do {
            try await patch(["avatar_path": path])
        } catch {
            await removeObjects([path])
            throw error
        }
        if let oldPath { await removeObjects([oldPath]) }
        return path
    }

    public func removeAvatar(_ path: String) async throws {
        try await patch(["avatar_path": NSNull()])
        await removeObjects([path])
    }

    public func avatarData(_ path: String) async throws -> Data {
        var urlRequest = try await request(storageURL.appending(path: "object/authenticated/\(Self.bucket)/\(path)"))
        urlRequest.setValue("*/*", forHTTPHeaderField: "Accept")
        return try await send(urlRequest)
    }

    private func patch(_ fields: [String: Any]) async throws {
        let userID = try await currentUserID()
        var urlRequest = try await request(profileURL(userID, select: "id"), method: "PATCH")
        urlRequest.setValue("application/json", forHTTPHeaderField: "Content-Type")
        urlRequest.setValue("return=representation", forHTTPHeaderField: "Prefer")
        urlRequest.httpBody = try JSONSerialization.data(withJSONObject: fields)
        let data = try await send(urlRequest)
        // Row-level security turns a refused change into "nothing changed": that is not a success.
        guard let rows = try? JSONSerialization.jsonObject(with: data) as? [Any], !rows.isEmpty else { throw ProfileError.notAllowed }
    }

    private func removeObjects(_ paths: [String]) async {
        guard var urlRequest = try? await request(storageURL.appending(path: "object/\(Self.bucket)"), method: "DELETE") else { return }
        urlRequest.setValue("application/json", forHTTPHeaderField: "Content-Type")
        urlRequest.httpBody = try? JSONSerialization.data(withJSONObject: ["prefixes": paths])
        _ = try? await send(urlRequest)
    }

    private func profileURL(_ userID: String, select: String) -> URL {
        var components = URLComponents(url: restURL.appending(path: "profiles"), resolvingAgainstBaseURL: false)!
        components.queryItems = [URLQueryItem(name: "select", value: select), URLQueryItem(name: "id", value: "eq.\(userID)")]
        return components.url!
    }

    private func currentUserID() async throws -> String {
        guard let token = await accessToken(), let id = SupabaseVaultService.userID(fromToken: token) else { throw ProfileError.notSignedIn }
        return id
    }

    private func request(_ url: URL, method: String = "GET") async throws -> URLRequest {
        guard let token = await accessToken() else { throw ProfileError.notSignedIn }
        var urlRequest = URLRequest(url: url)
        urlRequest.httpMethod = method
        urlRequest.timeoutInterval = 20
        urlRequest.setValue(publishableKey, forHTTPHeaderField: "apikey")
        urlRequest.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return urlRequest
    }

    private func send(_ urlRequest: URLRequest) async throws -> Data {
        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: urlRequest)
        } catch is URLError {
            throw ProfileError.noConnection
        }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        if (200..<300).contains(status) { return data }
        throw Self.error(status: status, body: data)
    }

    static func error(status: Int, body: Data) -> ProfileError {
        let detail = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any]
        let code = detail?["code"] as? String
        let message = (detail?["message"] as? String ?? detail?["error"] as? String ?? "").lowercased()
        logger.error("Profile request failed: \(status, privacy: .public) \(code ?? "-", privacy: .public)")
        if ["PGRST204", "42703"].contains(code) || message.contains("bucket not found") { return .notSetUp }
        if code == "42501" || status == 403 { return .notAllowed }
        if status == 401 { return .notSignedIn }
        return .unavailable
    }
}

struct RetentionRow: Decodable {
    let chat_expiry_days: Int?
    let chat_expiry_from: String?
    let chat_expiry_keeps_pinned: Bool?
    let chat_expiry_keeps_locked: Bool?
    let ayla_uses_archive: Bool?

    var retention: PaveRetention {
        PaveRetention(
            chatExpiry: ChatExpiry(
                days: chat_expiry_days,
                start: chat_expiry_from.flatMap(ChatExpiry.Start.init(rawValue:)) ?? .lastMessage,
                keepsPinned: chat_expiry_keeps_pinned ?? true,
                keepsLocked: chat_expiry_keeps_locked ?? true
            ),
            aylaUsesArchive: ayla_uses_archive ?? false
        )
    }
}

public extension ProfileService {
    func retention() async throws -> PaveRetention? { nil }
    func setRetention(_ retention: PaveRetention) async throws { throw ProfileError.notSetUp }
    func displayMode() async throws -> PaveDisplayMode? { nil }
    func setDisplayMode(_ mode: PaveDisplayMode) async throws { throw ProfileError.notSetUp }
    func language() async throws -> PaveAccountLanguage? { nil }
    func setLanguage(_ code: String?) async throws { throw ProfileError.notSetUp }
    func homeShortcuts() async throws -> [PaveHomeShortcut]? { nil }
    func setHomeShortcuts(_ shortcuts: [PaveHomeShortcut]) async throws { throw ProfileError.notSetUp }
}

/// The language saved in the account: a code such as "pap", or nil when none was chosen yet.
public struct PaveAccountLanguage: Equatable, Sendable {
    public let code: String?

    public init(code: String?) {
        self.code = code
    }
}

struct SettingsProfileRow: Decodable {
    let preferred_name: String?
    let full_name: String?
    let email: String?
    let avatar_url: String?
    let avatar_path: String?
    let theme_color: String?
    let theme_custom_color: String?
    let text_size: String?
    let vault_layout: String?

    private var customColor: UInt32? { theme_custom_color.flatMap(PaveThemeColor.color(hex:)) }

    /// An own colour without its value falls back to PAVE green.
    private var theme: PaveThemeColor {
        let theme = theme_color.flatMap(PaveThemeColor.init(rawValue:)) ?? .green
        return theme == .custom && customColor == nil ? .green : theme
    }

    func profile(canChangeSettings: Bool) -> PaveProfile {
        PaveProfile(
            preferredName: preferred_name,
            fullName: full_name,
            email: email,
            avatarPath: avatar_path,
            avatarURL: avatar_url.flatMap(URL.init(string:)),
            theme: theme,
            customColor: customColor,
            textSize: text_size.flatMap(PaveTextSize.init(rawValue:)) ?? .standard,
            vaultLayout: vault_layout.flatMap(PaveVaultLayout.init(rawValue:)) ?? .grid,
            canChangeSettings: canChangeSettings
        )
    }
}
