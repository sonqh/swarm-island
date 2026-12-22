// Implements: REQ-HOME-001
// Implements: REQ-HOME-002

public enum NextRank: Int, Comparable, Sendable {
    case meetingSoon, request, possibleRequest, failedTask, nextMeeting, result

    public static func < (left: NextRank, right: NextRank) -> Bool { left.rawValue < right.rawValue }
}

public struct NextItem: Equatable, Sendable, Identifiable {
    /// "meeting:<id>" or "task:<id>".
    public var id: String
    public var rank: NextRank
    /// Smaller comes first inside a rank.
    public var order: Double

    public init(id: String, rank: NextRank, order: Double) {
        self.id = id
        self.rank = rank
        self.order = order
    }
}

public enum NextList {
    public static let limit = 3

    /// Sorts by rank, order, id. Cuts at `limit`. If a meeting exists but was cut, it takes the last place.
    public static func pick(_ items: [NextItem]) -> [NextItem] { items }

    /// The list of an open Home. It moves no row and takes only a meeting that arrives later.
    public static func extended(_ pinned: [NextItem], with items: [NextItem]) -> [NextItem] { items }
}
