import Foundation
import PAVECore
import Testing
@testable import PAVE

@MainActor
struct PageOnboardingModelTests {
    private func device() -> UserDefaults {
        UserDefaults(suiteName: "page-onboarding-\(UUID().uuidString)")!
    }

    @Test func navigationWaitsForTheRequestedPageToBeReady() {
        let model = PageOnboardingModel(defaults: device())
        model.startIfReady(on: .vault, targets: ["page-ready-vault"], allowed: true)
        #expect(!model.isShowing)
        model.request(.vault, allowed: true)
        model.startIfReady(on: .plan, targets: ["page-ready-plan"], allowed: true)
        model.startIfReady(on: .vault, targets: [], allowed: true)
        #expect(!model.isShowing)
        model.startIfReady(on: .vault, targets: ["page-ready-vault"], allowed: true)
        #expect(model.isShowing)
        #expect(model.steps.count == 4)
    }

    @Test func optionalEmailStepsFollowTheAvailableAccountControls() {
        for (targets, count) in [
            (["page-ready-messages", "messages-connect"], 2),
            (["page-ready-messages", "messages-compose", "messages-search", "messages-more"], 4)
        ] {
            let model = PageOnboardingModel(defaults: device())
            model.request(.messages, allowed: true)
            model.startIfReady(on: .messages, targets: Set(targets), allowed: true)
            #expect(model.steps.count == count)
            model.previous()
            #expect(model.step == 0)
            for _ in 0..<count { model.next() }
            #expect(!model.isShowing)
        }
    }

    @Test func displayIsRememberedAcrossReopeningAndOtherWindows() {
        let defaults = device()
        let first = PageOnboardingModel(defaults: defaults)
        let second = PageOnboardingModel(defaults: defaults)
        first.request(.vault, allowed: true)
        second.request(.vault, allowed: true)
        first.startIfReady(on: .vault, targets: ["page-ready-vault"], allowed: true)
        first.cancel()
        second.startIfReady(on: .vault, targets: ["page-ready-vault"], allowed: true)
        #expect(!second.isShowing)
        let reopened = PageOnboardingModel(defaults: defaults)
        reopened.request(.vault, allowed: true)
        #expect(reopened.pending == nil)
    }

    @Test func toolbarTopicsAreKeptWhenTheirAnchorsArriveAfterTheContent() {
        let model = PageOnboardingModel(defaults: device())
        model.request(.messages, allowed: true)
        model.startIfReady(on: .messages, targets: ["page-ready-messages", "available-messages-compose", "available-messages-search", "available-messages-more"], allowed: true)
        #expect(model.steps.count == 4)
        #expect(!model.steps.contains { $0.target == "messages-connect" })
    }

    @Test func initialNoSuppressesPageToursAndRestartResetsTheirHistory() async {
        let defaults = device()
        PaveAccount.set("ravi", in: defaults)
        let initial = OnboardingModel(defaults: defaults)
        initial.load()
        initial.showInvitation()
        await initial.decline()
        let pages = PageOnboardingModel(defaults: defaults)
        pages.request(.vault, allowed: initial.allowsPageOnboarding)
        #expect(pages.pending == nil)
        defaults.set(["vault"], forKey: PageOnboardingModel.seenKey)
        initial.restart()
        #expect(defaults.stringArray(forKey: PageOnboardingModel.seenKey) == nil)
        #expect(!initial.allowsPageOnboarding)
        await initial.skip()
        pages.request(.vault, allowed: initial.allowsPageOnboarding)
        #expect(pages.pending == .vault)
        pages.request(.ayla, allowed: true)
        #expect(pages.pending == nil)
    }

    @Test func leavingCancelsPendingAndVisibleExplanations() {
        let model = PageOnboardingModel(defaults: device())
        model.request(.vault, allowed: true)
        model.navigated(to: .plan)
        #expect(model.pending == nil)
        model.request(.vault, allowed: true)
        model.startIfReady(on: .vault, targets: ["page-ready-vault"], allowed: true)
        model.navigated(to: .messages)
        #expect(!model.isShowing)
    }
}
