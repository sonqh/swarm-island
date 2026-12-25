#!/bin/bash
# Temporary probe: where macOS lists observers that a process registered.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cat > "$dir/probe.swift" <<'SWIFT'
import AppKit
import ObjectiveC

final class Probe: NSObject { @objc func hear(_ n: Notification) {} }
func count(_ text: String, _ part: String) -> Int { text.components(separatedBy: part).count - 1 }
func describe(_ label: String) {
    let cf = CFCopyDescription(CFNotificationCenterGetLocalCenter()) as String
    let loop = CFCopyDescription(CFRunLoopGetMain()) as String
    let d = CFCopyDescription(NotificationCenter.default) as String
    print("\(label): localCF chars \(cf.count) mine \(count(cf, "swarmisland")) | nsDefault chars \(d.count) mine \(count(d, "swarmisland")) | runloop observers \(count(loop, "CFRunLoopObserver 0x"))")
    for line in cf.split(separator: "\n").prefix(4) { print("CFHEAD \(line.prefix(200))") }
    for line in cf.split(separator: "\n") where line.contains("swarmisland") { print("CFMINE \(line.prefix(200))") }
}
_ = NSApplication.shared
describe("before")
let probe = Probe()
let name = Notification.Name("swarmisland-probe-name")
NotificationCenter.default.addObserver(probe, selector: #selector(Probe.hear), name: name, object: nil)
let token = NotificationCenter.default.addObserver(forName: name, object: nil, queue: nil) { _ in }
let loopObserver = CFRunLoopObserverCreateWithHandler(nil, CFRunLoopActivity.beforeWaiting.rawValue, true, 0) { _, _ in }
CFRunLoopAddObserver(CFRunLoopGetMain(), loopObserver, .commonModes)
describe("after")
NotificationCenter.default.removeObserver(probe)
NotificationCenter.default.removeObserver(token)
CFRunLoopObserverInvalidate(loopObserver)
describe("removed")
for cls in [NotificationCenter.self, object_getClass(NotificationCenter.default)!] as [AnyClass] {
    var n: UInt32 = 0
    if let list = class_copyMethodList(cls, &n) {
        let names = (0..<Int(n)).map { NSStringFromSelector(method_getName(list[$0])) }
        print("METHODS \(cls): \(names.sorted().joined(separator: " "))")
        free(list)
    }
}
SWIFT
swift "$dir/probe.swift"
exit 1
