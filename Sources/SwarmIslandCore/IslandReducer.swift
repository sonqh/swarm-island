import Foundation

public enum IslandReducer {
    public static func reduce(_ state: inout IslandState, _ event: IslandEvent, now: Date) -> [IslandEffect] {
        []
    }

    public static func nextDeadline(_ state: IslandState) -> Date? {
        nil
    }
}
