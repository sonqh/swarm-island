// Uses the real app as a person does. Never ship it in the app.
//
// Usage: swift Benchmarks/drive.swift <command>
//   doctor         Print the process, the version, the windows and both permissions
//   tree           Print the accessibility elements of the app as JSON
//   hover          Move the pointer to the closed island
//   leave          Move the pointer 200 points below the island
//   click <label>  Click the center of the one element with this label
//   key <name>     Press escape, return, tab, up, down, back or shortcut
//   type <text>    Type letters and spaces into TextEdit, if it is the front app, and check that they arrived
//   shot <file>    Save an image of the panel window only
//
// Exit 0: done. 1: the app, a permission or the element is missing. 2: usage error.
//
// It acts only on dist/SwarmIsland.app of this checkout. Each step is a pointer or key event, never an
// accessibility action, because that would skip the path of the user.

import AppKit
import ApplicationServices

func stop(_ code: Int32, _ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(code)
}

let usage =
    "usage: drive.swift doctor | tree | hover | leave | click <label> | key <name> | type <text> | shot <file>"
let bundle = URL(filePath: #filePath).resolvingSymlinksInPath()
    .deletingLastPathComponent().deletingLastPathComponent().appending(path: "dist/SwarmIsland.app")
let step: useconds_t = 40_000

// MARK: The app

func findApp() -> NSRunningApplication? {
    let binary = bundle.appending(path: "Contents/MacOS/SwarmIsland").path
    return NSWorkspace.shared.runningApplications.first {
        $0.executableURL?.resolvingSymlinksInPath().path == binary
    }
}

func app() -> NSRunningApplication {
    guard let app = findApp() else { stop(1, "not running: \(bundle.path). Run bash scripts/app.sh --run") }
    return app
}

struct Window {
    var id: Int
    var layer: Int
    var name: String
    var frame: CGRect
}

func windows(of pid: pid_t) -> [Window] {
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as? [[CFString: Any]] ?? []
    return list.compactMap { info in
        guard info[kCGWindowOwnerPID] as? pid_t == pid, let id = info[kCGWindowNumber] as? Int,
            let layer = info[kCGWindowLayer] as? Int, let bounds = info[kCGWindowBounds] as? NSDictionary,
            let frame = CGRect(dictionaryRepresentation: bounds)
        else { return nil }
        return Window(id: id, layer: layer, name: info[kCGWindowName] as? String ?? "", frame: frame)
    }
}

func panels() -> [Window] {
    let layer = NSWindow.Level.mainMenu.rawValue + 1
    return windows(of: app().processIdentifier).filter { $0.layer == layer }
}

func panel() -> Window {
    let found = panels()
    guard found.count == 1 else { stop(1, "expected one panel on screen, found \(found.count)") }
    return found[0]
}

// MARK: Accessibility

struct Element {
    var role: String
    var label: String
    var value: String
    var frame: CGRect
    var isFocused: Bool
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

func label(of element: AXUIElement) -> String {
    for name in [kAXDescriptionAttribute, kAXTitleAttribute] {
        if let text = attribute(element, name) as? String, !text.isEmpty { return text }
    }
    if let title = attribute(element, kAXTitleUIElementAttribute),
        CFGetTypeID(title) == AXUIElementGetTypeID()
    {
        // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
        return attribute(title as! AXUIElement, kAXValueAttribute) as? String ?? ""
    }
    return ""
}

/// The windows and the menu bar entry. Not the menu bar of the app, because its Apple menu names the
/// recent files of the user.
func elements() -> [Element] {
    let root = AXUIElementCreateApplication(app().processIdentifier)
    var found: [Element] = []
    func add(_ element: AXUIElement) {
        found.append(
            Element(
                role: attribute(element, kAXRoleAttribute) as? String ?? "",
                label: label(of: element),
                value: attribute(element, kAXValueAttribute).map { "\($0)" } ?? "",
                frame: frame(of: element),
                isFocused: attribute(element, kAXFocusedAttribute) as? Bool ?? false))
        for child in attribute(element, kAXChildrenAttribute) as? [AXUIElement] ?? [] { add(child) }
    }
    for window in attribute(root, kAXWindowsAttribute) as? [AXUIElement] ?? [] { add(window) }
    if let entry = attribute(root, "AXExtrasMenuBar"), CFGetTypeID(entry) == AXUIElementGetTypeID() {
        // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
        add(entry as! AXUIElement)
    }
    return found
}

// MARK: Events

func send(_ event: CGEvent?) {
    guard let event else { stop(1, "macOS made no event") }
    event.post(tap: .cghidEventTap)
    usleep(step)
}

/// A hand on the mouse during the run would give a wrong result.
func movePointer(to point: CGPoint) {
    send(
        CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: point, mouseButton: .left)
    )
    guard let place = CGEvent(source: nil)?.location, hypot(place.x - point.x, place.y - point.y) < 2 else {
        stop(1, "somebody moved the pointer")
    }
}

func click(_ point: CGPoint) {
    movePointer(to: point)
    for type in [CGEventType.leftMouseDown, .leftMouseUp] {
        send(CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: point, mouseButton: .left))
    }
}

func press(_ code: CGKeyCode, _ flags: CGEventFlags = []) {
    for isDown in [true, false] {
        let event = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: isDown)
        event?.flags = flags
        send(event)
    }
}

func type(_ text: String) {
    guard NSWorkspace.shared.frontmostApplication?.bundleIdentifier == "com.apple.TextEdit" else {
        stop(1, "the front app is not TextEdit, so nothing was typed")
    }
    let codes = text.map { letterKeys[$0] }
    guard !codes.isEmpty, codes.allSatisfy({ $0 != nil }) else {
        stop(2, "type takes the letters a to z and spaces")
    }
    // TextEdit stays in front while the island is open, but the keys go to the island.
    guard !panelHasKeyboard() else { stop(1, "the island has the keyboard, so nothing was typed") }
    guard let start = textBeforeCursor()?.count else { stop(1, "no text field of TextEdit has the keyboard") }
    for code in codes.compactMap({ $0 }) { press(code) }
    usleep(5 * step)
    guard let now = textBeforeCursor(), now.count == start + text.count, now.hasSuffix(text) else {
        stop(1, "the text did not arrive in TextEdit")
    }
    print("typed \"\(text)\" after \(start) characters")
}

/// Never print it, because the document can belong to the user.
func textBeforeCursor() -> String? {
    guard let pid = NSWorkspace.shared.frontmostApplication?.processIdentifier,
        let field = attribute(AXUIElementCreateApplication(pid), kAXFocusedUIElementAttribute),
        CFGetTypeID(field) == AXUIElementGetTypeID()
    else { return nil }
    // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
    let element = field as! AXUIElement
    var range = CFRange()
    guard let value = attribute(element, kAXValueAttribute) as? String,
        let selected = attribute(element, kAXSelectedTextRangeAttribute),
        CFGetTypeID(selected) == AXValueGetTypeID(),
        // rule-ok: unsafe D18, Swift has no conditional cast to a CF type and the type ID is checked above
        AXValueGetValue(selected as! AXValue, .cfRange, &range)
    else { return nil }
    return (value as NSString).substring(to: min(range.location, (value as NSString).length))
}

/// Real key codes of a US keyboard, because an input method reads the code and not the text of an event.
let letterKeys: [Character: CGKeyCode] = [
    "a": 0, "s": 1, "d": 2, "f": 3, "h": 4, "g": 5, "z": 6, "x": 7, "c": 8, "v": 9, "b": 11, "q": 12,
    "w": 13, "e": 14, "r": 15, "y": 16, "t": 17, "o": 31, "u": 32, "i": 34, "p": 35, "l": 37, "j": 38,
    "k": 40, "n": 45, "m": 46, " ": 49,
]

/// The choice that the app stored, because Settings offers two.
func shortcutFlags() -> CGEventFlags {
    let id = "io.github.sonqh.SwarmIsland" as CFString
    let data = CFPreferencesCopyAppValue("settings.v1" as CFString, id) as? Data
    let settings = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
    let usesControl = settings?["shortcut"] as? String == "controlOptionSpace"
    return usesControl ? [.maskControl, .maskAlternate] : .maskAlternate
}

/// The open island has the keyboard while another app stays in front. The settings make the app active.
func hasKeyboard() -> Bool {
    app().isActive || panelHasKeyboard()
}

func panelHasKeyboard() -> Bool {
    let panels = panels()
    return elements().contains { element in
        element.isFocused && element.role != kAXWindowRole
            && panels.contains { $0.frame.contains(element.frame) }
    }
}

func key(_ name: String) {
    if name == "shortcut" {
        _ = app()  // Without the app, the keys would reach the app of the user.
        return press(49, shortcutFlags())
    }
    let keys: [String: (CGKeyCode, CGEventFlags)] = [
        "escape": (53, []), "return": (36, []), "tab": (48, []), "up": (126, []), "down": (125, []),
        "back": (33, .maskCommand),
    ]
    guard let (code, flags) = keys[name] else { stop(2, usage) }
    guard hasKeyboard() else {
        stop(1, "SwarmIsland does not have the keyboard, so another app would get the key")
    }
    press(code, flags)
}

// MARK: Commands

func doctor() -> Never {
    let accessibility = AXIsProcessTrusted()
    let recording = CGPreflightScreenCaptureAccess()
    let running = findApp()
    print("process: \(running.map { "\($0.processIdentifier)" } ?? "not running")")
    let version = Bundle(url: bundle)?.infoDictionary?["CFBundleShortVersionString"] as? String
    print("version: \(version ?? "no bundle at dist/SwarmIsland.app")")
    for window in running.map({ windows(of: $0.processIdentifier) }) ?? [] {
        print("window: \(window.id) \(window.name.isEmpty ? "panel" : window.name) \(window.frame)")
    }
    print("Accessibility: \(accessibility ? "yes" : "missing")")
    print("Screen Recording: \(recording ? "yes" : "missing")")
    exit(running != nil && version != nil && accessibility && recording ? 0 : 1)
}

func tree() throws {
    let list = elements().map { element -> [String: Any] in
        [
            "role": element.role, "label": element.label, "value": element.value,
            "frame": [element.frame.minX, element.frame.minY, element.frame.width, element.frame.height],
            "focused": element.isFocused,
        ]
    }
    let data = try JSONSerialization.data(withJSONObject: list, options: [.prettyPrinted, .sortedKeys])
    print(String(decoding: data, as: UTF8.self))
}

func click(label: String) {
    let found = elements().filter { $0.label == label && !$0.frame.isEmpty }
    guard found.count == 1 else { stop(1, "expected one element \"\(label)\", found \(found.count)") }
    let point = CGPoint(x: found[0].frame.midX, y: found[0].frame.midY)
    guard owner(at: point) == app().processIdentifier else {
        stop(1, "another app covers \"\(label)\", so nothing was clicked")
    }
    click(point)
}

/// The process that would get a click at this point.
func owner(at point: CGPoint) -> pid_t? {
    var element: AXUIElement?
    var pid: pid_t = 0
    let all = AXUIElementCreateSystemWide()
    guard AXUIElementCopyElementAtPosition(all, Float(point.x), Float(point.y), &element) == .success,
        let element, AXUIElementGetPid(element, &pid) == .success
    else { return nil }
    return pid
}

func shot(_ file: String) throws {
    let process = Process()
    process.executableURL = URL(filePath: "/usr/sbin/screencapture")
    process.arguments = ["-x", "-o", "-l\(panel().id)", file]
    try process.run()
    process.waitUntilExit()
    guard process.terminationStatus == 0, FileManager.default.fileExists(atPath: file) else {
        stop(1, "no image. Give Screen Recording to the terminal")
    }
}

let arguments = Array(CommandLine.arguments.dropFirst())
switch (arguments.first, arguments.count) {
case ("doctor", 1): doctor()
case ("tree", 1): try tree()
case ("hover", 1):
    let frame = panel().frame
    movePointer(to: CGPoint(x: frame.midX, y: frame.midY))
case ("leave", 1):
    let frame = panel().frame
    movePointer(to: CGPoint(x: frame.midX, y: frame.maxY + 200))
case ("click", 2): click(label: arguments[1])
case ("key", 2): key(arguments[1])
case ("type", 2): type(arguments[1])
case ("shot", 2): try shot(arguments[1])
default: stop(2, usage)
}
