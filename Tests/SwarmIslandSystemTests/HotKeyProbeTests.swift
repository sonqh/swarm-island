import Carbon.HIToolbox
import Foundation
import Testing

// Temporary: does macOS refuse keys that another process owns, and with which option?
@MainActor
struct HotKeyProbeTests {
    @Test func probe() throws {
        let file = FileManager.default.temporaryDirectory.appending(path: "owner.swift")
        try """
        import Carbon.HIToolbox
        import Foundation
        for (code, options) in [(UInt32(49), UInt32(0)), (UInt32(50), UInt32(1))] {
            var ref: EventHotKeyRef?
            let s = RegisterEventHotKey(code, UInt32(optionKey), EventHotKeyID(signature: 1, id: code), GetEventDispatcherTarget(), options, &ref)
            print("owner", code, options, s)
        }
        fflush(stdout)
        _ = readLine()
        """.write(to: file, atomically: true, encoding: .utf8)
        let owner = Process()
        owner.executableURL = URL(filePath: "/usr/bin/swift")
        owner.arguments = [file.path()]
        let (input, output) = (Pipe(), Pipe())
        owner.standardInput = input
        owner.standardOutput = output
        try owner.run()
        var text = ""
        while text.split(separator: "\n").count < 2 {
            let data = output.fileHandleForReading.availableData
            if data.isEmpty { break }
            text += String(decoding: data, as: UTF8.self)
        }
        for code in [UInt32(49), 50] {
            for options in [UInt32(0), 1] {
                var ref: EventHotKeyRef?
                let status = RegisterEventHotKey(
                    code, UInt32(optionKey), EventHotKeyID(signature: 2, id: code),
                    GetEventDispatcherTarget(), options, &ref)
                text += "mine \(code) \(options) \(status)\n"
                if let ref { UnregisterEventHotKey(ref) }
            }
        }
        input.fileHandleForWriting.closeFile()
        for line in text.split(separator: "\n") { print("PROBE \(line)") }
    }
}
