import Foundation
import PAVECore
import Testing
@testable import PAVE

@MainActor
struct OnboardingModelTests {
    private func device(_ user: String) -> UserDefaults {
        let defaults = UserDefaults(suiteName: "onboarding-\(UUID().uuidString)")!
        PaveAccount.set(user, in: defaults)
        return defaults
    }

    @Test func invitationIsNonModalAndAppearsOnceEvenWithoutAnAnswer() {
        let defaults = device("ravi")
        let first = OnboardingModel(defaults: defaults)
        first.load()
        #expect(first.canInvite)
        #expect(!first.isInvited)
        #expect(first.showInvitation())
        #expect(first.isInvited)
        #expect(!first.isShowing)
        let reopened = OnboardingModel(defaults: defaults)
        reopened.load()
        #expect(!reopened.canInvite)
        #expect(!reopened.isInvited)
        #expect(!reopened.isActive)
    }

    @Test func noIsLocalToTheDeviceAndAnotherDeviceCanAsk() async {
        let defaults = device("ravi")
        let phone = OnboardingModel(defaults: defaults)
        phone.load()
        phone.showInvitation()
        await phone.decline()
        let reopened = OnboardingModel(defaults: defaults)
        reopened.load()
        #expect(!reopened.canInvite)
        let laptop = OnboardingModel(defaults: device("ravi"))
        laptop.load()
        #expect(laptop.canInvite)
    }

    @Test func anInterruptedTourResumesAndCanBeSkipped() async {
        let defaults = device("ravi")
        let first = OnboardingModel(defaults: defaults)
        first.load()
        first.showInvitation()
        await first.accept()
        await first.next()
        let next = OnboardingModel(defaults: defaults)
        next.load()
        #expect(next.progress?.step == 1)
        #expect(next.isActive)
        #expect(!next.canInvite)
        await next.skip()
        let reopened = OnboardingModel(defaults: defaults)
        reopened.load()
        #expect(!reopened.isShowing)
    }

    @Test func anotherAccountOnTheSameDeviceIsNotInvitedOrShownOldProgress() async {
        let defaults = device("ravi")
        let first = OnboardingModel(defaults: defaults)
        first.load()
        first.showInvitation()
        await first.accept()
        await first.next()
        PaveAccount.set("nina", in: defaults)
        let other = OnboardingModel(defaults: defaults)
        other.load()
        #expect(!other.canInvite)
        #expect(other.progress == nil)
        #expect(!other.isActive)
    }

    @Test func anOldModelCannotStartATourForTheNextAccount() async {
        let defaults = device("ravi")
        let first = OnboardingModel(defaults: defaults)
        first.load()
        first.showInvitation()
        PaveAccount.set("nina", in: defaults)
        await first.accept()
        first.restart()
        #expect(first.progress == nil)
        #expect(defaults.data(forKey: PaveAccount.key("onboarding.progress", in: defaults)) == nil)
    }

    @Test func manualRestartReturnsEveryPreviousStatusToWelcome() throws {
        for status in [OnboardingProgress.Status.completed, .declined, .skipped, .inProgress] {
            let defaults = device("ravi")
            defaults.set(try JSONEncoder().encode(OnboardingProgress(status: status, step: 2)), forKey: PaveAccount.key("onboarding.progress", in: defaults))
            let model = OnboardingModel(defaults: defaults)
            model.load()
            // Before the restart there is no page; after it the start page, so the app leaves Instellingen.
            #expect(model.page == (status == .inProgress ? .ayla : nil))
            model.restart()
            #expect(model.isActive)
            #expect(model.progress?.step == 0)
            #expect(model.page == .ayla)
            #expect(!model.isInvited)
            let reopened = OnboardingModel(defaults: defaults)
            reopened.load()
            #expect(reopened.isActive)
            #expect(reopened.progress?.step == 0)
            #expect(!reopened.canInvite)
        }
    }

    @Test func manualStartAlsoMarksTheDeviceAsIntroduced() async {
        let defaults = device("ravi")
        let model = OnboardingModel(defaults: defaults)
        model.restart()
        #expect(model.progress == nil)
        model.load()
        model.restart()
        await model.skip()
        PaveAccount.set("nina", in: defaults)
        let other = OnboardingModel(defaults: defaults)
        other.load()
        #expect(!other.canInvite)
        #expect(other.progress == nil)
    }

    @Test func legacyLocalProgressStartsTheShortTourAtWelcome() {
        let defaults = device("ravi")
        defaults.set(Data(#"{"progress":{"version":1,"status":"inProgress","step":3},"pending":true,"updatedAt":1}"#.utf8), forKey: PaveAccount.key("onboarding.progress", in: defaults))
        let model = OnboardingModel(defaults: defaults)
        model.load()
        #expect(model.progress?.step == 0)
        #expect(model.isActive)
        #expect(!model.canInvite)
    }

    @Test func theTourGoesThroughTheMenuAndOpensEachPage() async {
        let model = OnboardingModel(defaults: device("ravi"))
        model.load()
        model.showInvitation()
        await model.accept()
        let expected: [(String?, MainDestination?)] = [
            (nil, .ayla),
            ("menu-button", .ayla),
            ("search", .ayla),
            ("notifications", .notifications),
            ("ayla", .ayla),
            ("chats", .ayla),
            ("vault", .vault),
            ("vacancies", .vacancies),
            ("plan", .plan),
            ("messages", .messages),
            ("profile", .profile),
            ("settings", .settings),
            (nil, .ayla)
        ]
        #expect(expected.count == OnboardingProgress.stepCount)
        for (target, page) in expected {
            #expect(model.target == target)
            #expect(model.page == page)
            await model.next()
        }
        #expect(model.progress?.status == .completed)
        #expect(model.target == nil)
    }

    @Test func skipWorksFromEveryStep() async {
        for step in 0..<OnboardingProgress.stepCount {
            let model = OnboardingModel(defaults: device("ravi"))
            model.load()
            model.showInvitation()
            await model.accept()
            for _ in 0..<step { await model.next() }
            await model.skip()
            #expect(model.progress?.status == .skipped)
            #expect(!model.isShowing)
        }
    }
}
