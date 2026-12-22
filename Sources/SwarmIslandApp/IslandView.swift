// Implements: REQ-UI-001
import SwarmIslandCore
import SwiftUI

/// The black shape and the content for the mode. It takes values and closures only.
struct IslandView: View {
    let presentation: Presentation
    let camera: CGSize
    let screen: CGSize
    var largerText = false
    /// On a screen without a camera housing the shape hangs free, so all four corners are round.
    var isBelowMenuBar = false
    /// A new number is a new drawing to move to. `onSettled` answers it when the shape has its new size.
    var revision = 0
    /// Replaces the setting of macOS in a test.
    var reducesMotion: Bool?
    var onClick: () -> Void = {}
    var onSettings: () -> Void = {}
    var onSettled: @MainActor () -> Void = {}

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// What the shape shows now. It follows `presentation` with the motion.
    @State private var drawn: Presentation?

    var body: some View {
        let mode = Layout.mode(for: drawn ?? presentation)
        let width = Layout.size(
            for: mode, camera: camera, screen: screen, contentHeight: 0, largerText: largerText
        ).width
        let radius = Layout.bottomCornerRadius(for: mode)
        let topRadius = isBelowMenuBar ? radius : 0
        let shape = UnevenRoundedRectangle(
            topLeadingRadius: topRadius, bottomLeadingRadius: radius, bottomTrailingRadius: radius,
            topTrailingRadius: topRadius)

        content(for: mode)
            .frame(width: width)
            .background(Theme.background.color)
            .clipShape(shape)
            .onAppear { drawn = presentation }
            .onChange(of: Drawing(presentation: presentation, revision: revision)) { _, next in
                move(to: next.presentation)
            }
    }

    private struct Drawing: Equatable {
        let presentation: Presentation
        let revision: Int
    }

    /// The completion also comes without motion, at once.
    private func move(to next: Presentation) {
        let animation = Theme.motion(
            opening: Layout.mode(for: next) != .idle, reduceMotion: reducesMotion ?? reduceMotion)
        let settled = onSettled
        withAnimation(animation) {
            drawn = next
        } completion: {
            // Later, because a window must not change its size while SwiftUI updates the view.
            Task { @MainActor in settled() }
        }
    }

    @ViewBuilder
    private func content(for mode: IslandMode) -> some View {
        switch mode {
        case .idle, .compact:
            Button(action: onClick) {
                band.contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("SwarmIsland")
        case .peek:
            Button(action: onClick) {
                VStack(spacing: 0) {
                    band
                    PeekView(largerText: largerText)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        case .open:
            VStack(spacing: 0) {
                if isBelowMenuBar {
                    Color.clear.frame(height: Layout.freeTopPadding)
                } else {
                    band
                }
                HomeView(largerText: largerText, onSettings: onSettings)
            }
        }
    }

    /// The strip beside the camera. Content starts below it, so no text crosses the camera.
    private var band: some View {
        Color.clear.frame(height: camera.height)
    }
}
