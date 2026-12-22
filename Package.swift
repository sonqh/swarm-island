// swift-tools-version: 6.2
import PackageDescription
let package = Package(
    name: "SwarmIsland",
    platforms: [.macOS("27.0")],
    targets: [
        .target(name: "SwarmIslandCore"),
        .testTarget(name: "SwarmIslandCoreTests", dependencies: ["SwarmIslandCore"]),
    ],
    swiftLanguageModes: [.v6]
)
