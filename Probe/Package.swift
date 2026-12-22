// swift-tools-version: 6.2
import PackageDescription
let package = Package(
    name: "Probe",
    platforms: [.macOS("27.0")],
    targets: [
        .executableTarget(name: "Probe"),
        .testTarget(name: "ProbeTests", dependencies: ["Probe"]),
    ],
    swiftLanguageModes: [.v6]
)
