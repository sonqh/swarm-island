// The pointer, the keys and the eyes of scripts/app-trial.sh in every app of a throwaway Mac. Never ship it
// in the app. It clicks anywhere, so it refuses to run outside a hosted Mac. On the Mac of a person, use
// drive.swift.
//
// Usage: swift Benchmarks/hand.swift <command>
//   tree <app>             Print role, frame, label and value of each element
//   at <app> <text>        Print the center of the first element with this label or value. "name*" fits a start
//   click <x> <y>          Click there
//   menu <x> <y>           Click there with the right button
//   down <x> <y>           Press the button and keep it
//   move <x> <y>           Drag to this point in small steps, with the button still down
//   up <x> <y>             Release the button
//   key <code> [flags]     Press one key. Flags are any of: command option shift control
//   front                  Print the bundle ID of the front app
//
// <app> is a bundle ID, or "any" for each app with a window on the screen, for example a question of macOS.
// Exit 0: done. 1: nothing found or no permission. 2: usage error or not a hosted Mac.

import AppKit
import ApplicationServices

func stop(_ code: Int32, _ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(code)
}

// Not only GITHUB_ACTIONS, because the Mac of a person can be a runner too.
let environment = ProcessInfo.processInfo.environment
guard environment["GITHUB_ACTIONS"] == "true", environment["RUNNER_ENVIRONMENT"] == "github-hosted" else {
    stop(2, "only for a hosted Mac")
}

struct Element {
    var role: String
    var label: String
    var value: String
    var frame: CGRect
}

func attribute(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyAttributeValue(element, name as CFString, &value) == .success ? value : nil
}

func frame(of element: AXUIElement) -> CGRect {
    var frame = CGRect.zero
    if let value = attribute(element, "AXFrame"), CFGetTypeID(value) == AXValueGetTypeID() {
        // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
        AXValueGetValue(value as! AXValue, .cgRect, &frame)
    }
    return frame
}

func processes(of app: String) -> [pid_t] {
    guard app == "any" else {
        return NSRunningApplication.runningApplications(withBundleIdentifier: app).map(\.processIdentifier)
    }
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as? [[CFString: Any]] ?? []
    return Array(Set(list.compactMap { $0[kCGWindowOwnerPID] as? pid_t }))
}

func elements(of app: String) -> [Element] {
    var found: [Element] = []
    func add(_ element: AXUIElement, _ depth: Int) {
        guard depth < 40, found.count < 3000 else { return }
        let texts = [kAXDescriptionAttribute, kAXTitleAttribute].compactMap {
            attribute(element, $0) as? String
        }
        found.append(
            Element(
                role: attribute(element, kAXRoleAttribute) as? String ?? "",
                label: texts.first { !$0.isEmpty } ?? "",
                value: attribute(element, kAXValueAttribute).map { "\($0)" } ?? "",
                frame: frame(of: element)))
        for child in attribute(element, kAXChildrenAttribute) as? [AXUIElement] ?? [] { add(child, depth + 1) }
    }
    for pid in processes(of: app) {
        let root = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(root, 2)
        for window in attribute(root, kAXWindowsAttribute) as? [AXUIElement] ?? [] { add(window, 0) }
        if app != "any", let entry = attribute(root, "AXExtrasMenuBar"),
            CFGetTypeID(entry) == AXUIElementGetTypeID()
        {
            // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
            add(entry as! AXUIElement, 0)
        }
    }
    return found
}

func send(_ event: CGEvent?) {
    guard let event else { stop(1, "macOS made no event") }
    event.post(tap: .cghidEventTap)
    usleep(40_000)
}

func mouse(_ type: CGEventType, _ point: CGPoint, _ button: CGMouseButton = .left) {
    send(CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: point, mouseButton: button))
}

func drag(to end: CGPoint) {
    guard let start = CGEvent(source: nil)?.location else { stop(1, "no place of the pointer") }
    let steps = 20
    for step in 1...steps {
        let part = CGFloat(step) / CGFloat(steps)
        mouse(
            .leftMouseDragged,
            CGPoint(x: start.x + (end.x - start.x) * part, y: start.y + (end.y - start.y) * part))
    }
}

func press(_ code: CGKeyCode, _ names: [String]) {
    let known: [String: CGEventFlags] = [
        "command": .maskCommand, "option": .maskAlternate, "shift": .maskShift, "control": .maskControl,
    ]
    var flags: CGEventFlags = []
    for name in names {
        guard let flag = known[name] else { stop(2, "unknown flag \(name)") }
        flags.insert(flag)
    }
    for isDown in [true, false] {
        let event = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: isDown)
        event?.flags = flags
        send(event)
    }
}

let arguments = Array(CommandLine.arguments.dropFirst())
let numbers = arguments.dropFirst().compactMap(Double.init)
let point = numbers.count == 2 ? CGPoint(x: numbers[0], y: numbers[1]) : nil

switch (arguments.first, arguments.count, point) {
case ("tree", 2, _):
    for element in elements(of: arguments[1]) where !(element.label + element.value).isEmpty {
        let frame = element.frame.integral
        print(
            element.role, "[\(Int(frame.minX)) \(Int(frame.minY)) \(Int(frame.width)) \(Int(frame.height))]",
            element.label, "|", element.value.prefix(120))
    }
case ("at", 3, _):
    let text = arguments[2]
    let fits: (String) -> Bool = text.hasSuffix("*") ? { $0.hasPrefix(text.dropLast()) } : { $0 == text }
    guard
        let found = elements(of: arguments[1]).first(where: {
            (fits($0.label) || fits($0.value)) && !$0.frame.isEmpty
        })
    else { stop(1, "no element \"\(text)\" in \(arguments[1])") }
    print(Int(found.frame.midX), Int(found.frame.midY))
case ("click", 3, let point?):
    mouse(.mouseMoved, point)
    mouse(.leftMouseDown, point)
    mouse(.leftMouseUp, point)
case ("menu", 3, let point?):
    mouse(.mouseMoved, point, .right)
    mouse(.rightMouseDown, point, .right)
    mouse(.rightMouseUp, point, .right)
case ("down", 3, let point?):
    mouse(.mouseMoved, point)
    mouse(.leftMouseDown, point)
case ("move", 3, let point?): drag(to: point)
case ("up", 3, let point?): mouse(.leftMouseUp, point)
case ("key", 2..., _):
    guard let code = CGKeyCode(arguments[1]) else { stop(2, "the key needs a code") }
    press(code, Array(arguments.dropFirst(2)))
case ("front", 1, _): print(NSWorkspace.shared.frontmostApplication?.bundleIdentifier ?? "none")
default: stop(2, "usage: hand.swift tree | at | click | menu | down | move | up | key | front")
}
