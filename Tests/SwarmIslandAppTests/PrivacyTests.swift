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
                #expect(usual.values.joined().contains { $0.contains(personal) }, "\(personal) is in no scene")
                for (scene, texts) in hidden {
                    #expect(!texts.contains { $0.contains(personal) }, "\(scene) shows \(personal)")
                }
            }
            #expect(hidden.values.joined().contains { $0.contains("Meeting") })
            #expect(hidden["home-meeting"]?.isEmpty == false && hidden["today"]?.isEmpty == false)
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
