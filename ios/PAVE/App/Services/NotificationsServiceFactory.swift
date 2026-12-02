import Foundation
import PAVECore

enum NotificationsServiceFactory {
    static func make(auth: any AuthService, bundle: Bundle = .main) -> SupabaseNotificationsService? {
        guard
            !(auth is MockAuthService),
            let urlString = bundle.paveSetting("SupabaseURL"),
            let url = URL(string: urlString), url.host() != nil,
            let key = bundle.paveSetting("SupabasePublishableKey"),
            !key.isEmpty
        else { return nil }
        return SupabaseNotificationsService(projectURL: url, publishableKey: key) { await auth.accessToken() }
    }
}
