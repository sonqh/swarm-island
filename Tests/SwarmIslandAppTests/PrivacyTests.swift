import AppKit
import SwarmIslandCore
import SwiftUI
import Testing

@testable import SwarmIslandApp

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct PrivacyTests {
        /// Everything that a person can read or hear in the scenes.
        private func texts(isPrivate: Bool) async -> [String: [String]] {
            _ = NSApplication.shared  // CI has no running app.
            turnOnAccessibility()
            var result: [String: [String]] = [:]
            for scene in IslandScene.scenes(isPrivate: isPrivate) {
                let view = NSHostingView(rootView: scene.view)
                let window = NSWindow(
                    contentRect: CGRect(origin: .zero, size: view.fittingSize), styleMask: .borderless,
                    backing: .buffered, defer: false)
                window.isReleasedWhenClosed = false
                window.contentView = view
                window.orderFrontRegardless()
                await wait(until: { !accessibleElements(in: view).isEmpty }, turns: 20)
                result[scene.name] = accessibleElements(in: view).map(\.text)
                window.close()
            }
            return result
        }

        // Covers: SCN-UI-007-2, SCN-MEET-005-1, REQ-MEET-005
        @Test func noSceneShowsAPersonalTextInPrivateMode() async {
            let usual = await texts(isPrivate: false)
            let hidden = await texts(isPrivate: true)

            for personal in IslandScene.personalTexts {
                // Without this the search could look at nothing.
                #expect(
                    usual.values.joined().contains { $0.contains(personal) }, "\(personal) is in no scene")
                for (scene, texts) in hidden {
                    #expect(!texts.contains { $0.contains(personal) }, "\(scene) shows \(personal)")
                }
            }
            #expect(hidden.values.joined().contains { $0.contains("Meeting") })
            #expect(hidden["home-meeting"]?.isEmpty == false && hidden["today"]?.isEmpty == false)
        }

        /// Draws a screen with one file and one meeting that both have `name`.
        private func pixels(_ screen: Screen, name: String, isPrivate: Bool) throws -> Data {
            let now = Date(timeIntervalSinceReferenceDate: 0)
            var state = IslandState()
            state.settings.privateMode = isPrivate
            let file = ShelfItem(
                id: UUID(), bookmark: Data(), name: name, kindLabel: "PDF", byteCount: 1, status: .available)
            let meeting = Meeting(
                id: "a", title: name, start: now.addingTimeInterval(600), end: now.addingTimeInterval(1200),
                place: name)
            let events: [IslandEvent] = [
                .meetings(.read(.granted, [meeting])), .clicked, .show(screen),
                .shelf(.dropped([file], duplicates: 0, rejected: 0)),
            ]
            for event in events { _ = IslandReducer.reduce(&state, event, now: now) }
            let view = NSHostingView(
                rootView: IslandView(
                    state: state, camera: CGSize(width: 200, height: 32),
                    screen: CGSize(width: 1512, height: 982)))
            view.frame = CGRect(origin: .zero, size: view.fittingSize)
            view.layoutSubtreeIfNeeded()
            let bitmap = try #require(view.bitmapImageRepForCachingDisplay(in: view.bounds))
            view.cacheDisplay(in: view.bounds, to: bitmap)
            return try #require(bitmap.tiffRepresentation)
        }

        // A label for VoiceOver can hide what the row draws, so compare the pixels too.
        // Covers: SCN-UI-007-2, SCN-MEET-005-1
        @Test(arguments: [Screen.home, .shelf, .today])
        func theDrawingDoesNotDependOnThePersonalText(screen: Screen) throws {
            _ = NSApplication.shared
            let names = ["Salary", "Quarterly results"]

            let usual = try names.map { try pixels(screen, name: $0, isPrivate: false) }
            let hidden = try names.map { try pixels(screen, name: $0, isPrivate: true) }

            #expect(usual[0] != usual[1])
            #expect(hidden[0] == hidden[1])
        }

        // Covers: SCN-MEET-005-1
        @Test func joinStillWorks() async throws {
            let island = OpenIsland()
            defer { island.presenter.stop() }
            var opened: [URL] = []
            island.presenter.openURL = { opened.append($0) }
            let link = JoinLink(service: "Zoom", url: URL(filePath: "/zoom"))
            let start = island.time.now.addingTimeInterval(600)
            island.store.send(
                .meetings(
                    .read(
                        .granted,
                        [
                            Meeting(
                                id: "a", title: "Salary review", start: start,
                                end: start.addingTimeInterval(600), place: "Room 4", join: link)
                        ])))
            await wait { island.texts.contains { $0.contains("Salary review") } }

            // The mode changes while the row is visible.
            var settings = IslandSettings()
            settings.privateMode = true
            island.store.send(.settingsChanged(settings))
            await wait { island.isEnabled("Join Meeting") == true }
            #expect(island.isEnabled("Join Meeting") == true)
            #expect(!island.texts.contains { $0.contains("Salary") || $0.contains("Room 4") })

            island.store.send(.meetings(.join("a")))
            #expect(opened == [link.url])
        }
    }
}
