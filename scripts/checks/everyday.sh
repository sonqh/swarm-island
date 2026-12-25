#!/bin/bash
# Temporary probe: what a NotificationCenter lists about its registrations.
set -euo pipefail
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cat > "$dir/probe.swift" <<'SWIFT'
import AppKit

final class Probe: NSObject { @objc func hear(_ n: Notification) {} }
for (label, center) in [("default", NotificationCenter.default), ("workspace", NSWorkspace.shared.notificationCenter)] {
    let before = center.debugDescription.split(separator: "\n")
    let probe = Probe()
    let name = Notification.Name("swarmisland-probe-name")
    center.addObserver(probe, selector: #selector(Probe.hear), name: name, object: nil)
    let token = center.addObserver(forName: name, object: nil, queue: nil) { _ in }
    let after = center.debugDescription.split(separator: "\n")
    print("== \(label) \(type(of: center)) lines \(before.count) -> \(after.count)")
    for line in after.prefix(8) { print("HEAD \(line.prefix(250))") }
    for line in after where line.contains("swarmisland") { print("MINE \(line.prefix(250))") }
    center.removeObserver(probe)
    center.removeObserver(token)
    let end = center.debugDescription.split(separator: "\n")
    print("== \(label) after removal \(end.count), mine \(end.filter { $0.contains("swarmisland") }.count)")
}
SWIFT
swift "$dir/probe.swift"
command -v node && node --version
exit 1
