// Implements: REQ-UI-001
import SwarmIslandCore
import SwiftUI

/// The black shape and the content for the mode. It takes values and closures only.
struct IslandView: View {
    let presentation: Presentation
    let camera: CGSize
    let screen: CGSize
    var largerText = false
    var onClick: () -> Void = {}
    var onSettings: () -> Void = {}

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let mode = Layout.mode(for: presentation)
        let width = Layout.size(
            for: mode, camera: camera, screen: screen, contentHeight: 0, largerText: largerText
        ).width
        let shape = UnevenRoundedRectangle(
            bottomLeadingRadius: Layout.bottomCornerRadius(for: mode),
            bottomTrailingRadius: Layout.bottomCornerRadius(for: mode))

        content(for: mode)
            .frame(width: width)
            .background(Theme.background.color)
            .clipShape(shape)
            .animation(Theme.motion(opening: mode != .idle, reduceMotion: reduceMotion), value: mode)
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
                band
                HomeView(largerText: largerText, onSettings: onSettings)
            }
        }
    }

    /// The strip beside the camera. Content starts below it, so no text crosses the camera.
    private var band: some View {
        Color.clear.frame(height: camera.height)
    }
}
