// swift-tools-version: 6.2
import PackageDescription

let package = Package(
    name: "SwarmIsland",
    platforms: [.macOS("27.0")],
    targets: [
        .target(name: "SwarmIslandCore"),
        .target(name: "SwarmIslandSystem", dependencies: ["SwarmIslandCore"]),
        .executableTarget(name: "SwarmIslandApp", dependencies: ["SwarmIslandCore", "SwarmIslandSystem"]),
        .testTarget(name: "SwarmIslandCoreTests", dependencies: ["SwarmIslandCore"]),
        .testTarget(name: "SwarmIslandSystemTests", dependencies: ["SwarmIslandSystem"]),
        .testTarget(name: "SwarmIslandAppTests", dependencies: ["SwarmIslandApp"]),
    ],
    swiftLanguageModes: [.v6]
)
