// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "SwarmIsland",
    platforms: [.macOS("27.0")],
    targets: [
        .target(name: "SwarmIslandCore"),
        .target(name: "SwarmIslandSystem", dependencies: ["SwarmIslandCore"]),
        .executableTarget(name: "SwarmIslandApp", dependencies: ["SwarmIslandCore", "SwarmIslandSystem"]),
        .target(
            name: "SwarmIslandTestSupport", dependencies: ["SwarmIslandCore"], path: "Tests/SwarmIslandTestSupport"),
        .testTarget(name: "SwarmIslandCoreTests", dependencies: ["SwarmIslandCore", "SwarmIslandTestSupport"]),
        .testTarget(name: "SwarmIslandSystemTests", dependencies: ["SwarmIslandSystem"]),
        .testTarget(name: "SwarmIslandAppTests", dependencies: ["SwarmIslandApp", "SwarmIslandTestSupport"]),
    ],
    swiftLanguageModes: [.v6]
)
