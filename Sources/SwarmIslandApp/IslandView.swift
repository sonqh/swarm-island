// Implements: REQ-UI-001
import SwarmIslandCore
import SwiftUI

/// The black shape and the content for the mode. It takes values and closures only.
struct IslandView: View {
    let state: IslandState
    let camera: CGSize
    let screen: CGSize
    /// On a screen without a camera housing the shape hangs free, so all four corners are round.
    var isBelowMenuBar = false
    /// A new number is a new drawing to move to. `onSettled` answers it when the shape has its new size.
    var revision = 0
    /// Replaces the setting of macOS in a test.
    var reducesMotion: Bool?
    var send: (IslandEvent) -> Void = { _ in }
    var onSettings: () -> Void = {}
    var shelfActions = ShelfActions()
    var onSettled: @MainActor () -> Void = {}

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// What the shape shows now. It follows `state` with the motion.
    @State private var drawn: IslandState?

    private var largerText: Bool { state.settings.largerText }

    var body: some View {
        let mode = Layout.mode(for: drawn ?? state)
        let width = Layout.size(
            for: mode, camera: camera, screen: screen, contentHeight: 0, largerText: largerText
        ).width
        let radius = Layout.bottomCornerRadius(for: mode)
        let concaveRadius = isBelowMenuBar ? 0 : Layout.concaveTopRadius(for: mode)
        let shape = IslandShape(
            topRadius: isBelowMenuBar ? radius : 0, bottomRadius: radius, concaveRadius: concaveRadius)

        content(for: mode)
            .frame(width: width)
            .padding(.horizontal, concaveRadius)
            .background(Theme.background.color)
            .clipShape(shape)
            .environment(\.largerText, largerText)
            .environment(\.isPrivate, state.settings.privateMode)
            .onAppear { drawn = state }
            .onChange(of: Drawing(state: state, revision: revision)) { _, next in
                move(to: next.state)
            }
    }

    private struct Drawing: Equatable {
        let state: IslandState
        let revision: Int
    }

    /// The completion also comes without motion, at once.
    private func move(to next: IslandState) {
        let mode = Layout.mode(for: next)
        // Only a new shape moves. A new text or row in the same shape just appears.
        let animation =
            mode == drawn.map(Layout.mode)
            ? nil : Theme.motion(opening: mode != .idle, reduceMotion: reducesMotion ?? reduceMotion)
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
        case .compact:
            Button {
                send(.clicked)
            } label: {
                if let activity = (drawn ?? state).glance.activity {
                    CompactView(activity: activity, camera: camera).contentShape(Rectangle())
                }
            }
            .buttonStyle(.plain)
        case .drop:
            VStack(spacing: 0) {
                if isBelowMenuBar {
                    Color.clear.frame(height: Layout.dropMargin - Layout.dropTopMargin)
                } else {
                    band
                }
                DropView(files: (drawn ?? state).draggedFiles ?? 1)
            }
        case .idle:
            Button {
                send(.clicked)
            } label: {
                band.contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("SwarmIsland")
        case .hud:
            Button {
                send(.clicked)
            } label: {
                VStack(spacing: 0) {
                    if isBelowMenuBar {
                        Color.clear.frame(height: Layout.freeTopPadding - Layout.peekTopPadding)
                    } else {
                        band
                    }
                    if let hud = (drawn ?? state).hud { HudView(hud: hud) }
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        case .peek:
            Button {
                send(.clicked)
            } label: {
                VStack(spacing: 0) {
                    band
                    PeekView(glance: state.glance)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        case .open:
            // While the island closes, the rows of the last drawing stay.
            let shown = drawn ?? state
            if case .open(let screen) = shown.presentation {
                switch screen {
                case .home, .today: ScreenFocusScope { open(screen, shown) }.id(screen)
                default: open(screen, shown)
                }
            }
        }
    }

    private func open(_ screen: Screen, _ state: IslandState) -> some View {
        VStack(spacing: 0) {
            top(of: screen, state)
            content(of: screen, state)
        }
    }

    @ViewBuilder
    private func content(of screen: Screen, _ state: IslandState) -> some View {
        switch screen {
        case .home:
            HomeView(state: state, send: send, onSettings: onSettings)
        case .shelf:
            ShelfView(
                shelf: state.shelf, isPrivate: state.settings.privateMode, actions: shelfActions, send: send)
        case .timer: TimerView(timer: state.timer, ended: state.endedTimer, send: send)
        case .customTimer: CustomTimerView(send: send)
        case .today: TodayView(state: state, send: send)
        }
    }

    /// The space above a screen. Beside the camera it has the Back button.
    @ViewBuilder
    private func top(of screen: Screen, _ state: IslandState) -> some View {
        if let parent = screen.parent {
            band
                .frame(minHeight: Layout.buttonHeight)
                .overlay(alignment: .leading) { backButton(to: parent, state) }
                .padding(.top, isBelowMenuBar ? Layout.rowVerticalPadding : 0)
                .padding(.bottom, isBelowMenuBar ? 0 : Layout.openTopPadding)
        } else if isBelowMenuBar {
            Color.clear.frame(height: Layout.freeTopPadding)
        } else {
            band.padding(.bottom, Layout.openTopPadding)
        }
    }

    private func backButton(to parent: Screen, _ state: IslandState) -> some View {
        // Today can have no other control.
        let takesFocus =
            state.presentation == .open(.today) && state.calendarAccess != .undecided
            && TodayView.firstControl(state) == nil
        return IslandButton(
            look: .plain, takesFocus: takesFocus, catchesFocus: state.presentation == .open(.today)
        ) {
            send(.back)
        } label: {
            ViewThatFits(in: .horizontal) {
                Label(parent.title, systemImage: "chevron.left").lineLimit(1)
                Image(systemName: "chevron.left")
            }
        }
        .accessibilityLabel("Back to \(parent.title)")
        .frame(maxWidth: Layout.backWidth(camera: camera), alignment: .leading)
        .padding(.leading, Layout.openSidePadding - Layout.plainButtonSidePadding)
    }

    /// The strip beside the camera. Content starts below it, so no text crosses the camera.
    private var band: some View {
        Color.clear.frame(height: camera.height)
    }
}

/// Round at the bottom. At the camera it widens to the top edge of the screen with two concave corners.
private struct IslandShape: Shape {
    var topRadius: CGFloat
    var bottomRadius: CGFloat
    var concaveRadius: CGFloat

    var animatableData: AnimatablePair<CGFloat, AnimatablePair<CGFloat, CGFloat>> {
        get { AnimatablePair(topRadius, AnimatablePair(bottomRadius, concaveRadius)) }
        set {
            topRadius = newValue.first
            bottomRadius = newValue.second.first
            concaveRadius = newValue.second.second
        }
    }

    func path(in rect: CGRect) -> Path {
        let body = rect.insetBy(dx: concaveRadius, dy: 0)
        let rounded = UnevenRoundedRectangle(
            topLeadingRadius: topRadius, bottomLeadingRadius: bottomRadius,
            bottomTrailingRadius: bottomRadius, topTrailingRadius: topRadius
        ).path(in: body)
        guard concaveRadius > 0 else { return rounded }
        // A strip across the top, minus a circle below each end.
        var strip = Path(CGRect(x: rect.minX, y: rect.minY, width: rect.width, height: concaveRadius))
        for x in [rect.minX, rect.maxX] {
            strip = strip.subtracting(
                Path(
                    ellipseIn: CGRect(
                        x: x - concaveRadius, y: rect.minY, width: 2 * concaveRadius,
                        height: 2 * concaveRadius)))
        }
        return rounded.union(strip)
    }
}

extension Screen {
    var title: String {
        switch self {
        case .home: "Home"
        case .shelf: "Shelf"
        case .timer, .customTimer: "Timer"
        case .today: "Today"
        }
    }
}
