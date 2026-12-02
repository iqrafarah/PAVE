import CryptoKit
import Foundation
import XCTest

/// The local Supabase of the end-to-end tests (`supabase start` in shared/). These are the fixed development keys every
/// local Supabase uses; they open nothing outside this Mac.
enum E2EServer {
    static let url = URL(string: ProcessInfo.processInfo.environment["PAVE_E2E_SUPABASE_URL"] ?? "http://127.0.0.1:55321")!
    static let publishableKey = ProcessInfo.processInfo.environment["PAVE_E2E_SUPABASE_KEY"] ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"
}

/// A fresh account for one test, made the way a real student's is: signed up, with an authenticator app for two-step
/// verification. Every test gets its own, so tests never see each other's data.
struct E2EAccount {
    let email: String
    let password = "PaveTest!2026"
    let firstName = "Ravi"
    let totpSecret: String
    let accessToken: String

    /// The 6-digit code the authenticator app would show now (RFC 6238).
    var code: String { TOTP.code(secret: totpSecret) }

    static func make(_ tag: String) throws -> E2EAccount {
        let email = "\(tag)-\(UUID().uuidString.prefix(8).lowercased())@pave.test"
        let password = "PaveTest!2026"
        let signUp = try request("auth/v1/signup", body: [
            "email": email, "password": password,
            "data": ["first_name": "Ravi", "last_name": "Santoso", "full_name": "Ravi Santoso"],
        ])
        guard let token = signUp["access_token"] as? String else {
            throw E2EError.server("Sign-up gave no session: is e-mail confirmation off in shared/supabase/config.toml?")
        }
        let factor = try request("auth/v1/factors", token: token, body: ["factor_type": "totp", "friendly_name": "E2E"])
        guard let factorID = factor["id"] as? String, let totp = factor["totp"] as? [String: Any], let secret = totp["secret"] as? String else {
            throw E2EError.server("No authenticator secret")
        }
        let challenge = try request("auth/v1/factors/\(factorID)/challenge", token: token, body: [:])
        guard let challengeID = challenge["id"] as? String else { throw E2EError.server("No challenge") }
        let verified = try request("auth/v1/factors/\(factorID)/verify", token: token, body: ["challenge_id": challengeID, "code": TOTP.code(secret: secret)])
        guard let strong = verified["access_token"] as? String else { throw E2EError.server("Two-step verification failed") }
        return E2EAccount(email: email, totpSecret: secret, accessToken: strong)
    }

    /// Adds a row through the REST API as this account, for data a test needs before it starts (row-level security
    /// still applies, as in the app).
    func insert(_ table: String, _ row: [String: Any]) throws {
        _ = try Self.request("rest/v1/\(table)", token: accessToken, body: row, prefer: "return=minimal")
    }

    @discardableResult
    static func request(_ path: String, token: String? = nil, body: [String: Any], prefer: String? = nil) throws -> [String: Any] {
        var request = URLRequest(url: E2EServer.url.appending(path: path), timeoutInterval: 20)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(E2EServer.publishableKey, forHTTPHeaderField: "apikey")
        if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let prefer { request.setValue(prefer, forHTTPHeaderField: "Prefer") }
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        let semaphore = DispatchSemaphore(value: 0)
        nonisolated(unsafe) var result: (Data?, URLResponse?, Error?)
        URLSession.shared.dataTask(with: request) { data, response, error in
            result = (data, response, error)
            semaphore.signal()
        }.resume()
        semaphore.wait()
        if let error = result.2 { throw E2EError.server("\(path): \(error.localizedDescription). Is local Supabase running (ios/scripts/e2e-tests.sh)?") }
        let status = (result.1 as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            throw E2EError.server("\(path) answered \(status): \(String(data: result.0 ?? Data(), encoding: .utf8) ?? "")")
        }
        guard let data = result.0, !data.isEmpty else { return [:] }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
    }
}

enum E2EError: Error, CustomStringConvertible {
    case server(String)
    var description: String { if case .server(let text) = self { text } else { "" } }
}

/// The 6-digit authenticator code (RFC 6238, SHA-1, 30 seconds), as an authenticator app would show it.
enum TOTP {
    static func code(secret: String, at date: Date = .now) -> String {
        let key = base32Decode(secret)
        var counter = UInt64(date.timeIntervalSince1970 / 30).bigEndian
        let message = Data(bytes: &counter, count: 8)
        let mac = Array(HMAC<Insecure.SHA1>.authenticationCode(for: message, using: SymmetricKey(data: key)))
        let offset = Int(mac[mac.count - 1] & 0x0f)
        let value = (UInt32(mac[offset] & 0x7f) << 24) | (UInt32(mac[offset + 1]) << 16)
            | (UInt32(mac[offset + 2]) << 8) | UInt32(mac[offset + 3])
        return String(format: "%06u", value % 1_000_000)
    }

    /// Seconds left before the code changes; a test waits for a fresh code rather than type one that expires.
    static var secondsLeft: Int { 30 - Int(Date.now.timeIntervalSince1970) % 30 }

    private static func base32Decode(_ text: String) -> Data {
        let alphabet = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567")
        var bits = 0
        var buffer: UInt32 = 0
        var bytes = [UInt8]()
        for character in text.uppercased() where character != "=" {
            guard let index = alphabet.firstIndex(of: character) else { continue }
            buffer = (buffer << 5) | UInt32(index)
            bits += 5
            if bits >= 8 {
                bits -= 8
                bytes.append(UInt8((buffer >> UInt32(bits)) & 0xff))
            }
        }
        return Data(bytes)
    }
}
