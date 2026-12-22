// Implements: REQ-RES-001
import Foundation
import Observation
import SwarmIslandCore

/// Lets a test prove silence.
struct WorkCounter: Equatable {
    var deadlinesSet = 0
    var effectsRun = 0
    var stateAssignments = 0
}

/// The only mutable copy of the state.
@MainActor @Observable
final class IslandStore {
    private(set) var state: IslandState
    @ObservationIgnored private(set) var work = WorkCounter()
    @ObservationIgnored private let time: any TimeSource
    @ObservationIgnored private let scheduler: any WakeScheduler
    @ObservationIgnored private let perform: @MainActor (IslandEffect) -> Void

    init(
        state: IslandState, time: any TimeSource, scheduler: any WakeScheduler,
        perform: @escaping @MainActor (IslandEffect) -> Void
    ) {
        self.state = state
        self.time = time
        self.scheduler = scheduler
        self.perform = perform
    }

    func send(_ event: IslandEvent) {
        var next = state
        let effects = IslandReducer.reduce(&next, event, now: time.now)
        if next != state {
            state = next
            work.stateAssignments += 1
        }
        for effect in effects {
            work.effectsRun += 1
            perform(effect)
        }
        // Read the state again, because an effect can send an event before this line.
        // Set the deadline also when it did not change, so that a clock change starts the wait again.
        let deadline = IslandReducer.nextDeadline(state)
        if deadline != nil {
            work.deadlinesSet += 1
        }
        scheduler.set(deadline) { [weak self] in
            self?.send(.deadline)
        }
    }
}
