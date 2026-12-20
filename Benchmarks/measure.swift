// External process sampler. Never ship it in the app.
//
// Usage:
//   swift Benchmarks/measure.swift (--pid N | --name NAME)... [--seconds N] [--interval N]
//       [--max-cpu PERCENT] [--max-steady-mib N] [--max-peak-mib N]
//
// Prints one JSON report. Exit 0: complete and within limits. 1: over a limit.
// 2: usage error. 3: missing evidence, which never counts as a pass.
//
// A process that lives for less than one interval can escape the sampler.
// Use an Instruments trace to count short-lived helpers.
// Select the app with --pid, so that a restart fails the run. Select helpers with --name.

import CoreGraphics
import Darwin
import Foundation

struct Options {
    var pids: [pid_t] = []
    var names: [String] = []
    var seconds = 60.0
    var interval = 1.0
    var maxCPU: Double?
    var maxSteady: Double?
    var maxPeak: Double?
}

struct Usage {
    var start: UInt64
    var cpuTicks: UInt64
    var footprint: UInt64
    var wakeups: UInt64
    var diskBytes: UInt64
}

/// A PID can be reused, so the start time is part of the identity.
struct ProcessKey: Hashable {
    var pid: pid_t
    var start: UInt64
}

func stop(_ code: Int32, _ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(code)
}

func parse(_ arguments: [String]) -> Options {
    var options = Options()
    var rest = arguments[...]
    while let flag = rest.popFirst() {
        guard let value = rest.popFirst() else { stop(2, "missing value for \(flag)") }
        func number() -> Double {
            guard let parsed = Double(value), parsed.isFinite, parsed > 0 else {
                stop(2, "\(flag) needs a positive number")
            }
            return parsed
        }
        switch flag {
        case "--pid":
            guard let pid = pid_t(value), pid > 0 else { stop(2, "--pid needs a process ID") }
            options.pids.append(pid)
        case "--name": options.names.append(value)
        case "--seconds": options.seconds = number()
        case "--interval": options.interval = number()
        case "--max-cpu": options.maxCPU = number()
        case "--max-steady-mib": options.maxSteady = number()
        case "--max-peak-mib": options.maxPeak = number()
        default: stop(2, "unknown flag \(flag)")
        }
    }
    if options.pids.isEmpty && options.names.isEmpty { stop(2, "give at least one --pid or --name") }
    if options.interval > options.seconds { stop(2, "--interval cannot exceed --seconds") }
    return options
}

func usage(of pid: pid_t) -> Usage? {
    var info = rusage_info_v4()
    let result = withUnsafeMutablePointer(to: &info) { pointer in
        pointer.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) {
            proc_pid_rusage(pid, RUSAGE_INFO_V4, $0)
        }
    }
    // macOS still returns counters for an exited process that its parent has not collected.
    // Report it as gone. Otherwise a crashed app would look like a quiet one.
    guard result == 0, info.ri_proc_exit_abstime == 0 else { return nil }
    return Usage(
        start: info.ri_proc_start_abstime,
        cpuTicks: info.ri_user_time + info.ri_system_time,
        footprint: info.ri_phys_footprint,
        wakeups: info.ri_pkg_idle_wkups + info.ri_interrupt_wkups,
        diskBytes: info.ri_diskio_bytesread + info.ri_diskio_byteswritten)
}

func pids(named names: [String]) -> [pid_t] {
    guard !names.isEmpty else { return [] }
    var buffer = [pid_t](repeating: 0, count: Int(proc_listallpids(nil, 0)) + 256)
    let count = proc_listallpids(&buffer, Int32(buffer.count * MemoryLayout<pid_t>.size))
    return buffer.prefix(Int(max(count, 0))).filter { pid in
        var path = [UInt8](repeating: 0, count: 4096)
        let length = proc_pidpath(pid, &path, UInt32(path.count))
        guard length > 0 else { return false }
        let full = String(decoding: path.prefix(Int(length)), as: UTF8.self)
        return names.contains((full as NSString).lastPathComponent)
    }
}

func output(of path: String, _ arguments: String...) -> String? {
    let process = Process()
    let pipe = Pipe()
    process.executableURL = URL(fileURLWithPath: path)
    process.arguments = arguments
    process.standardOutput = pipe
    process.standardError = FileHandle.nullDevice
    guard (try? process.run()) != nil else { return nil }
    let data = pipe.fileHandleForReading.readDataToEndOfFile()
    process.waitUntilExit()
    guard process.terminationStatus == 0 else { return nil }
    return String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
}

func environment() -> [String: Any] {
    var ids = [CGDirectDisplayID](repeating: 0, count: 16)
    var count: UInt32 = 0
    CGGetActiveDisplayList(16, &ids, &count)
    let displays = ids.prefix(Int(count)).map { id -> [String: Any] in
        let mode = CGDisplayCopyDisplayMode(id)
        return [
            "width": mode?.pixelWidth ?? 0, "height": mode?.pixelHeight ?? 0,
            "refreshHz": mode?.refreshRate ?? 0, "builtIn": CGDisplayIsBuiltin(id) != 0,
        ]
    }
    let info = ProcessInfo.processInfo
    let thermal = ["nominal", "fair", "serious", "critical"]
    let power = output(of: "/usr/bin/pmset", "-g", "ps") ?? ""
    let source = power.contains("AC Power") ? "ac" : power.contains("Battery Power") ? "battery" : "unknown"
    let status = output(of: "/usr/bin/git", "status", "--porcelain")
    return [
        "revision": output(of: "/usr/bin/git", "rev-parse", "HEAD") ?? "unknown",
        "dirty": status.map { !$0.isEmpty as Any } ?? "unknown",
        "os": info.operatingSystemVersionString,
        "chip": output(of: "/usr/sbin/sysctl", "-n", "machdep.cpu.brand_string") ?? "unknown",
        "memoryMiB": info.physicalMemory / 1_048_576,
        "toolchain": output(of: "/usr/bin/xcodebuild", "-version")?
            .replacingOccurrences(of: "\n", with: ", ") ?? "unknown",
        "power": source,
        "lowPowerMode": info.isLowPowerModeEnabled,
        "thermal": thermal[min(info.thermalState.rawValue, 3)],
        "displays": displays,
    ]
}

/// Nearest rank, as docs/performance.md requires.
func percentile(_ sorted: [Double], _ rank: Double) -> Double {
    sorted[max(0, Int((rank * Double(sorted.count)).rounded(.up)) - 1)]
}

func run() throws -> Never {
    let options = parse(Array(CommandLine.arguments.dropFirst()))
    let before = environment()
    var timebase = mach_timebase_info_data_t()
    mach_timebase_info(&timebase)

    var first: [ProcessKey: Usage] = [:]
    var last: [ProcessKey: Usage] = [:]
    var footprints: [Double] = []
    var peakProcesses = 0
    var missing: Set<String> = []
    var began: UInt64 = 0
    var ended: UInt64 = 0
    var due: UInt64 = 0
    let length = UInt64(options.seconds * 1e9)
    let step = UInt64(options.interval * 1e9)

    while true {
        let now = clock_gettime_nsec_np(CLOCK_UPTIME_RAW)
        if began == 0 {
            began = now
            due = now
        }
        var total = 0.0
        var live = 0
        for pid in Set(options.pids + pids(named: options.names)) {
            guard let sample = usage(of: pid) else {
                // A named helper may exit between listing and reading. A given PID may not.
                if options.pids.contains(pid) {
                    missing.insert("pid \(pid) exited or is unreadable")
                }
                // EPERM means that the process lives but the counters are closed to this user.
                else if kill(pid, 0) != 0, errno == EPERM {
                    missing.insert("no permission to read pid \(pid)")
                }
                continue
            }
            let key = ProcessKey(pid: pid, start: sample.start)
            // A process that started during the run has its whole CPU time inside the run.
            if first[key] == nil {
                var origin = sample
                if now != began {
                    origin.cpuTicks = 0
                    origin.wakeups = 0
                    origin.diskBytes = 0
                }
                first[key] = origin
            }
            last[key] = sample
            total += Double(sample.footprint) / 1_048_576
            live += 1
        }
        for pid in options.pids where last.keys.filter({ $0.pid == pid }).count > 1 {
            missing.insert("pid \(pid) was reused")
        }
        // An app that quits early would otherwise lower the averages and pass.
        if live == 0 { missing.insert("a sample found no live process") }
        footprints.append(total)
        peakProcesses = max(peakProcesses, live)
        ended = now
        if now - began >= length { break }
        due = min(due + step, began + length)
        let current = clock_gettime_nsec_np(CLOCK_UPTIME_RAW)
        if due > current { usleep(useconds_t(min((due - current) / 1000, UInt64(UInt32.max)))) }
    }

    if last.isEmpty { missing.insert("no matching process") }

    let wall = Double(ended - began) / 1e9
    func delta(_ field: (Usage) -> UInt64) -> Double {
        last.reduce(0) { sum, entry in
            sum + Double(field(entry.value)) - Double(field(first[entry.key] ?? entry.value))
        }
    }
    let cpuSeconds = delta(\.cpuTicks) * Double(timebase.numer) / Double(timebase.denom) / 1e9
    let sorted = footprints.sorted()
    let cpu = cpuSeconds / wall * 100
    let steady = percentile(sorted, 0.5)
    let peak = sorted.last ?? 0

    var failures: [String] = []
    func limit(_ name: String, _ value: Double, _ maximum: Double?) {
        if let maximum, value > maximum { failures.append("\(name) \(value) exceeds \(maximum)") }
    }
    limit("cpuPercentOfOneCore", cpu, options.maxCPU)
    limit("steadyFootprintMiB", steady, options.maxSteady)
    limit("peakFootprintMiB", peak, options.maxPeak)

    let result = !missing.isEmpty ? "incomplete" : failures.isEmpty ? "within limits" : "over limit"
    let hasLimit = options.maxCPU != nil || options.maxSteady != nil || options.maxPeak != nil
    let report: [String: Any] = [
        "result": result == "within limits" && !hasLimit ? "measured" : result,
        "missing": missing.sorted(),
        "failures": failures,
        "environment": before,
        "wallSeconds": wall,
        "samples": footprints.count,
        "processesSeen": last.count,
        "peakProcesses": peakProcesses,
        "cpuSeconds": cpuSeconds,
        "cpuPercentOfOneCore": cpu,
        "steadyFootprintMiB": steady,
        "p95FootprintMiB": percentile(sorted, 0.95),
        "peakFootprintMiB": peak,
        "wakeups": delta(\.wakeups),
        "diskBytes": delta(\.diskBytes),
    ]
    let data = try JSONSerialization.data(withJSONObject: report, options: [.prettyPrinted, .sortedKeys])
    print(String(decoding: data, as: UTF8.self))
    exit(!missing.isEmpty ? 3 : failures.isEmpty ? 0 : 1)
}

try run()
