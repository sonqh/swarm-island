// Implements: REQ-RES-001
import Foundation
import Observation
import SwarmIslandCore

struct WorkCounter: Equatable {
    var deadlinesSet = 0
    var effectsRun = 0
    var stateAssignments = 0
}

@MainActor @Observable
final class IslandStore {
    private(set) var state: IslandState
    @ObservationIgnored private(set) var work = WorkCounter()

    init(
        state: IslandState, time: any TimeSource, scheduler: any WakeScheduler,
        perform: @escaping @MainActor (IslandEffect) -> Void
    ) {
        self.state = state
    }

    func send(_ event: IslandEvent) {}
}
