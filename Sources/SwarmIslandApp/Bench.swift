// Implements: REQ-RES-003
// Only a build with `-D BENCH` has this code, so the released app has no measurement code (011/D3).
#if BENCH
    import AppKit
    import SwarmIslandCore

    /// Opens and closes Home inside the running app, prints the raw values for `Benchmarks/report.mjs` and quits.
    ///
    /// The time of one opening starts when the event goes to the store. It ends after Core Animation committed the
    /// first drawing that shows Home. So it has no delivery of the click or the key by macOS before the store, and no
    /// time of the display after the commit. The motion of the shape goes on after that first frame.
    @MainActor
    enum Bench {
        private struct Report: Encodable {
            let bench = "swarmisland-bench-report"
            var clickMs: [Double] = []
            var shortcutMs: [Double] = []
            var cycles = 0
            var waitSeconds = 0
            var footprintBeforeMiB: Double?
            var footprintAfterMiB: Double?
            // No number of observers: macOS has no public count, so the report keeps that value pending.
        }

        /// Runs after each commit.
        private static var committed: () -> Void = {}

        static func start(store: IslandStore, presenter: PanelPresenter) {
            Task { await run(store, presenter) }
        }

        private static func run(_ store: IslandStore, _ presenter: PanelPresenter) async {
            let environment = ProcessInfo.processInfo.environment
            func setting(_ name: String, _ standard: Int) -> Int { environment[name].flatMap(Int.init) ?? standard }
            let openings = setting("BENCH_OPENINGS", 100)
            let cycles = setting("BENCH_CYCLES", 1000)
            var report = Report()
            report.waitSeconds = setting("BENCH_WAIT", 60)

            // Core Animation commits in an observer of the run loop. The last order runs after it.
            let observer = CFRunLoopObserverCreateWithHandler(
                nil, CFRunLoopActivity.beforeWaiting.rawValue | CFRunLoopActivity.exit.rawValue, true, CFIndex.max
            ) { _, _ in MainActor.assumeIsolated { committed() } }
            CFRunLoopAddObserver(CFRunLoopGetMain(), observer, .commonModes)
            defer { CFRunLoopObserverInvalidate(observer) }

            /// Milliseconds until the commit of the first drawing that shows `wanted`. Nil is a missing value: no such
            /// drawing in 2 seconds, or the island showed it before the event.
            func frame(_ event: IslandEvent, shows wanted: Presentation) async -> Double? {
                guard presenter.island.state.presentation != wanted else { return nil }
                // Its end wakes the run loop, so that the observer also sees the end of the limit.
                let limit = Task { await pause(2.1) }
                defer { limit.cancel() }
                let clock = ContinuousClock()
                return await withCheckedContinuation { continuation in
                    let start = clock.now
                    committed = {
                        let time = clock.now - start
                        let isDrawn = presenter.island.state.presentation == wanted
                        guard isDrawn || time > .seconds(2) else { return }
                        committed = {}
                        probe("commit, wanted \(wanted), drawn \(isDrawn)")
                        continuation.resume(returning: isDrawn ? time / .milliseconds(1) : nil)
                    }
                    store.send(event)
                }
            }

            /// One opening and one closing. The waits let each motion end.
            func visit(_ event: IslandEvent) async -> (opened: Double?, closed: Double?) {
                let opened = await frame(event, shows: .open(.home))
                await pause(0.25)
                probe("after the motion")
                let closed = await frame(.escape, shows: .closed)
                await pause(0.25)
                return (opened, closed)
            }

            // The app finishes its start. The first opening warms the panel up and does not count.
            await pause(2)
            _ = await visit(.clicked)
            for _ in 0..<openings {
                if let time = await visit(.clicked).opened { report.clickMs.append(time) }
                if let time = await visit(.shortcut).opened { report.shortcutMs.append(time) }
            }

            await pause(Double(report.waitSeconds))
            report.footprintBeforeMiB = footprint()
            for _ in 0..<cycles {
                let times = await visit(.clicked)
                if times.opened != nil, times.closed != nil { report.cycles += 1 }
            }
            await pause(Double(report.waitSeconds))
            report.footprintAfterMiB = footprint()

            if let data = try? JSONEncoder().encode(report), let line = String(data: data, encoding: .utf8) {
                // rule-ok: log 011/D3 prints the numbers of the measurement, never a title or a file name
                print(line)
            }
            NSApplication.shared.terminate(nil)
        }

        private static var probes = 0

        private static func probe(_ label: String) {
            probes += 1
            guard probes < 16, let view = NSApp.windows.first(where: { $0 is IslandPanel })?.contentView,
                let layer = view.layer
            else { return }
            let width = Int(view.bounds.width)
            let height = Int(view.bounds.height)
            guard
                let context = CGContext(
                    data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
                let data = context.data
            else { return }
            layer.render(in: context)
            let row = context.bytesPerRow
            let bytes = data.bindMemory(to: UInt8.self, capacity: row * height)
            var bright = 0
            for y in 0..<height { for x in 0..<width where bytes[y * row + x * 4] > 128 { bright += 1 } }
            FileHandle.standardError.write(Data("PROBE \(label): \(width)x\(height), bright pixels \(bright)\n".utf8))
        }

        private static func pause(_ seconds: Double) async {
            // rule-ok: timer 011/D3 the measurement waits for the app, and only a BENCH build has this code
            try? await Task.sleep(for: .seconds(seconds))
        }

        /// The footprint of this process, as `Benchmarks/measure.swift` reads it.
        private static func footprint() -> Double? {
            var info = rusage_info_v4()
            let result = withUnsafeMutablePointer(to: &info) { pointer in
                pointer.withMemoryRebound(to: rusage_info_t?.self, capacity: 1) {
                    proc_pid_rusage(getpid(), RUSAGE_INFO_V4, $0)
                }
            }
            return result == 0 ? Double(info.ri_phys_footprint) / 1_048_576 : nil
        }
    }
#endif
