#if DEBUG
import SwiftUI

/// One picture of the island for review. `SnapshotTests` renders each one.
struct IslandScene {
    let name: String
    let view: AnyView

    @MainActor static let all: [IslandScene] = []
}
#endif
