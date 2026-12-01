import Foundation
import Security

/// Only in a debug build, for the end-to-end tests in PAVEUITests (see docs/e2e.md): a clean start, and a local
/// Supabase instead of the hosted project. A release build has none of this.
enum PaveE2E {
    #if DEBUG
    private static let environment = ProcessInfo.processInfo.environment

    /// Clears what PAVE keeps on this device (Keychain, settings, files) when a test asks for a clean start.
    static func resetIfAsked() {
        guard environment["PAVE_E2E_RESET"] == "1" else { return }
        for itemClass in [kSecClassGenericPassword, kSecClassInternetPassword, kSecClassKey] {
            SecItemDelete([kSecClass as String: itemClass] as CFDictionary)
        }
        if let domain = Bundle.main.bundleIdentifier { UserDefaults.standard.removePersistentDomain(forName: domain) }
        let files = FileManager.default
        for directory in [FileManager.SearchPathDirectory.applicationSupportDirectory, .documentDirectory, .cachesDirectory] {
            guard let folder = files.urls(for: directory, in: .userDomainMask).first else { continue }
            for url in (try? files.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] {
                try? files.removeItem(at: url)
            }
        }
    }

    /// The Supabase of the tests, when they set one.
    static func setting(_ key: String) -> String? {
        switch key {
        case "SupabaseURL": environment["PAVE_E2E_SUPABASE_URL"]
        case "SupabasePublishableKey": environment["PAVE_E2E_SUPABASE_KEY"]
        default: nil
        }
    }
    #else
    static func resetIfAsked() {}
    static func setting(_ key: String) -> String? { nil }
    #endif
}

extension Bundle {
    /// A setting from Info.plist, such as the Supabase project; the end-to-end tests may replace it in a debug build.
    func paveSetting(_ key: String) -> String? {
        PaveE2E.setting(key) ?? object(forInfoDictionaryKey: key) as? String
    }
}
