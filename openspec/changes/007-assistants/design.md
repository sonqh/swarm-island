# Observe two tools and return to the right tab

## Context

Claude Code and Codex start a command for each hook event and pass JSON on standard input. That command is our helper. It filters the event, sends one frame through a private Unix socket and exits. The app adds one more fact that the event cannot fake by accident: the process that sent it.

[ADR-003](../../../decisions/ADR-003-source-evidence.md) defines the evidence levels and [ADR-005](../../../decisions/ADR-005-assistant-excerpt.md) the text limits. The [trial](../../../docs/feasibility.md) runs first and can change D1, D3 and D8. All other decisions stand without it. Keep names and behavior of the code blocks, and change a detail that does not compile.

## Goals / Non-Goals

**Goals:** a request that is visible within one second, honest text, and the exact tab in Terminal, iTerm2 and tmux.

**Non-Goals:** a second state store, a queue on disk, a reader for transcripts, control of a tool.

## Decisions

- D1 **Provider process.** `Sources/SwarmIslandAgents/ProviderProcessReader.swift` has the lookup, and the value below is in Core (D19). Read the peer of the socket with `getpeereid` and refuse another user. Read its process ID with `getsockopt(SOL_LOCAL, LOCAL_PEERPID)`. Follow at most 10 parents with `sysctl(KERN_PROC, KERN_PROC_PID)`, which gives the parent, the start time, the terminal device and the two process groups that D10 compares. Do this before the reply, because the helper lives only until then. A parent matches a provider if its code signature has the team and the identifier from the trial, checked with `SecCodeCopyGuestWithAttributes` and `SecCodeCheckValidity`. If the trial finds an unsigned install through Node, match the path of the script argument from `KERN_PROCARGS2`. The process ID and the start time together identify the process. Any program of the same user can still copy this, so a match never allows control. Refs: REQ-SES-004, REQ-INT-003
  ```swift
  public struct ProviderProcess: Equatable, Sendable {
      public var pid: pid_t
      public var startedAt: TimeInterval
      public var ttyPath: String?      // "/dev/ttys003"
      public var tmuxServerPID: pid_t?
      public var hostAppPID: pid_t?    // nearest parent that is a running GUI app
  }
  ```
- D2 **Frame.** `Sources/SwarmIslandAgents/HookFrameCoder.swift` reads and writes the bytes, and the value below is in Core (D19). The helper sends four bytes with the length in network order, then one JSON object of at most 16384 bytes. The reply is one byte: `0` accepted, `1` refused, `2` busy, `3` invalid. Reject an unknown version, a missing field, a field that is too long and extra bytes. Ignore an unknown key. Project is the last component of `cwd`. The full path never leaves the helper. Refs: REQ-SES-003, REQ-RES-002
  ```swift
  public struct HookFrame: Codable, Equatable, Sendable {
      public enum Kind: String, Codable, Sendable {
          case sessionStarted, promptSubmitted, needsApproval, needsInput, reminder
          case toolFinished, turnFinished, turnFailed, interrupted, childFinished, sessionEnded
      }
      public var version = 1
      public var provider: Provider       // "claude", "codex"
      public var kind: Kind
      public var session: String          // 1 to 128 bytes
      public var agent: String?           // nil for the main agent
      public var project: String?         // at most 128 bytes
      public var title: String?           // at most 256 bytes
      public var excerpt: String?         // at most 1536 bytes
      public var excerptCut: Bool?
      public var command: String?         // at most 4096 bytes, never cut
      public var commandDropped: Bool?
  }
  ```
- D3 **Mapping.** `Sources/SwarmIslandAgents/HookMapping.swift` is a pure function from the provider, the event name and the JSON of the hook to a frame or nil. Never read a key that the table does not name. The trial tests the names and the keys of each row. A test runs one fixture per row. Refs: REQ-SES-003, REQ-INT-002
  | Event | Kind | Text with consent |
  | --- | --- | --- |
  | `SessionStart` | `sessionStarted` | `session_title` as title |
  | `UserPromptSubmit` | `promptSubmitted` | none, the prompt is never read |
  | `PermissionRequest` | `needsApproval` | `tool_input.command` as command, else "Wants to use <tool_name>" |
  | `PreToolUse` for `AskUserQuestion` (Claude) | `needsInput` | the first question |
  | `PreToolUse` for `ExitPlanMode` (Claude) | `needsInput` | "A plan is ready for your review" |
  | `Notification` with `permission_prompt` (Claude) | `reminder` | none |
  | `PostToolUse`, `PostToolUseFailure` | `toolFinished` | none |
  | `SubagentStop` | `childFinished` | none |
  | `Stop` | `turnFinished` | `last_assistant_message` |
  | `StopFailure` (Claude) | `turnFailed` | "Rate limit", "Sign in again" or "The task stopped with an error" |
  | `Interrupt` | `interrupted` | none |
  | `SessionEnd` | `sessionEnded` | none |
  `PostToolUse` starts one helper for each tool call. Without it, a request that the user allowed stays open until the end of the turn. Register it with `"async": true`, so that the tool does not wait. If the trial measures more than 50 ms of delay, stop and ask the owner.
- D4 **Helper.** `Sources/SwarmIslandHook/main.swift` gets the provider and the event as arguments. Read at most 1 MiB from standard input. Use one deadline of 250 ms from the start for the whole run. Map, cut the excerpt at a character boundary, connect, send, wait for the reply and exit with code 0. Print nothing in any case. The consent is one file, `consent.json`, beside the socket. If it is missing, send no text. Link only Foundation, SwarmIslandAgents and the Core that it imports. Refs: REQ-SES-003
- D5 **Socket.** `Sources/SwarmIslandAgents/HookServer.swift` listens on `~/Library/Application Support/SwarmIsland/run/hook.sock`. The folder has the mode 0700 and the socket 0600. Refuse to start if the folder is a link or belongs to another user. Remove a socket file only after a connection to it fails, because another copy of the app may run. Accept with a `DispatchSource`. Hold at most 16 connections, each with its deadline of 250 ms from the acceptance. Send the frames to the store through an `AsyncStream` with `.bufferingOldest(128)`. A dropped element gives the reply `2`. Start the server only while at least one provider is connected. Refs: REQ-RES-004, REQ-RES-002
- D6 **Tasks in the store.** `Sources/SwarmIslandCore/Sessions.swift` adds `state.sessions` to the one store of change 003. There is no second actor, because one human makes a few events per second and [ADR-008](../../../decisions/ADR-008-everyday-first.md) keeps one state owner. Refs: REQ-SES-001, REQ-SES-002, REQ-RES-002
  ```swift
  public struct SessionKey: Hashable, Sendable { public var provider: Provider; public var id: String }
  public struct Session: Equatable, Sendable, Identifiable {
      public enum Phase: Equatable, Sendable { case working, finished(Date), failed(Date), interrupted(Date), ended(Date) }
      public var id: SessionKey
      public var project: String
      public var title: String?
      public var startedAt: Date
      public var phase: Phase
      public var requests: [Request]      // at most one for each agent
      public var result: Excerpt?
      public var isUnread: Bool
      public var process: ProviderProcess?
      public var lastEventAt: Date
  }
  public struct Request: Equatable, Sendable {
      public enum Level: Equatable, Sendable { case possible, reported }
      public var agent: String?
      public var askedAt: Date
      public var level: Level
      public var text: Excerpt?
      public var command: String?
      public var commandDropped: Bool
  }
  ```
- D7 **Rules for events.** Apply this table for the session and the agent of the frame. A frame for an unknown session creates it first. A frame without a provider process may add a possible request, and it changes nothing else in a session that has a process. Refs: REQ-SES-001, REQ-SES-004, REQ-SES-005
  | Kind | Effect |
  | --- | --- |
  | `sessionStarted` | create or keep the row, take the title |
  | `promptSubmitted` | close all requests of the session, phase `working`, clear the result and the unread mark |
  | `needsApproval`, `needsInput` | replace the request of this agent. Keep `askedAt` if the text and the command are the same |
  | `reminder` | if no request is open, add one without text. Otherwise nothing |
  | `toolFinished` | close the request of this agent, phase `working` |
  | `childFinished` | close the request of this agent only |
  | `turnFinished` | main agent only: close all requests, phase `finished`, keep the excerpt, set unread |
  | `turnFailed`, `interrupted` | close all requests, set the phase. Only a failure sets unread |
  | `sessionEnded` | close all requests, phase `ended`. Remove the row unless its result is unread |
  A second `turnFinished` in the phase `finished` changes nothing. A `DispatchSource` of the type process exit watches each provider process and sends `sessionEnded` for its sessions. If the host app of the session is the active app, show no message for a result, because the user probably sees it. The marker still changes.
- D8 **Closing by connection.** The trial tests if a waiting `PermissionRequest` helper gets a signal when the user answers in the terminal. If it does, a later change can close the request at that moment. Do not build it here, because the helper would have to live longer than 250 ms and REQ-SES-003 forbids that. Refs: REQ-SES-005
- D9 **Route.** `Sources/SwarmIslandCore/Route.swift` picks the first row that applies. The label comes from the route. Refs: REQ-INT-003, REQ-INT-005
  | Condition | Route | Button |
  | --- | --- | --- |
  | a parent is a tmux server | `tmux(pane tty)` | Open terminal |
  | host app is Terminal or iTerm2, and a tty exists | `tab(app, tty)` | Open terminal |
  | host app is any other running app | `app(pid)` | Open <app name> |
  | nothing of this | `none` | How to find it |
  "How to find it" shows the project, the start time and the name of the tool. A test covers each row with made up process chains.
- D10 **Open a tab.** `Sources/SwarmIslandSystem/TerminalTabs.swift`. After the click, check that the process still has the same start time and tty. Also read `e_pgid` and `e_tpgid` with the `sysctl` call of D1. Both must be the same positive number, because then the process group of the assistant is in the foreground of its terminal. After Ctrl-Z the start time and the tty stay the same, but the shell has the keyboard and would run what the user types. Read the groups at each click and never store them. If a check fails, run no script. Keep the focus and show "How to find it". Accept only a tty that matches `^/dev/ttys[0-9]{1,4}$`. Run one AppleScript that first counts the tabs with this tty in `application id "com.apple.Terminal"` or `"com.googlecode.iterm2"`. Continue only if the count is one: select the tab, bring its window to the front and activate the app. Use `with timeout of 2 seconds`. Never start the terminal app, so check first that it runs. Never use `do script` or `write text`. Add `NSAppleEventsUsageDescription` and the entitlement `com.apple.security.automation.apple-events`. macOS asks at the first click. Error −1743 means that the user refused. Refs: REQ-INT-003
- D11 **Open a pane.** `Sources/SwarmIslandSystem/TmuxPanes.swift` runs the `tmux` binary of the server process with the socket `/private/tmp/tmux-<uid>/default` and a limit of 1 second for each call. Find the pane with `list-panes -a -F '#{pane_tty} #{session_id} #{window_id} #{pane_id}'`. Continue only if one pane has the tty and `list-clients -t <session_id> -F '#{client_tty} #{client_pid}'` returns exactly one client. Before the first `select-` command, do the foreground check of D10 for the assistant on the pane tty and for the client on its own tty. tmux still lists a suspended client, so the count alone does not prove that the tab shows tmux. If a check fails, change nothing in tmux. Then run `select-window` and `select-pane`, and open the tab of the client with D10. Another socket gives the route `none`. Pass every value as its own argument, never through a shell. Refs: REQ-INT-003
- D12 **Groups and texts.** `Sources/SwarmIslandCore/SessionGroups.swift` gives the groups in this order: Needs you, May need you, New results, Working, Stopped, Earlier. One session is in one group. The title of a row is the question, the result or the session title, in this order, else the project. The second line has the state and the project: "Claude needs you · website", "Asked at 10:15", "Codex finished · api", "Claude is working". Private mode replaces question, command, result, title and project. Refs: REQ-UI-004, REQ-SES-002, REQ-SES-005
- D13 **Marker.** A black capsule beside the island, 26 points high, 3 points below the top edge. It starts 12 points after the right side of the compact island. It shows at most three groups with 8 points between them: Needs you (`exclamationmark` in `attention`), New results (`checkmark` in `done`, or a triangle in `failed`), Working. One task shows the letter tile of its provider, 18 points, with the symbol in its corner. Several tasks show the symbol and the number. Draw plain tiles: "C" and "X" on `raised`. Do not use a logo. While the pointer is on the marker, keep its position. A click opens the list. VoiceOver reads "2 tasks need you, 1 new result". Refs: REQ-UI-004
- D14 **Message.** `IslandState.message` holds the kind (`request` or `result`), the session keys, `until` and `isHeld`. The width is 430, or 480 with Larger text, and it comes after `hud` in the mode order. A request sets `until` to now + 7.0 s, a result to now + 5.2 s. The pointer on the message sets `isHeld`. When it leaves, `until` becomes at least now + 1.5 s. A message of the same kind adds its session. A result does not replace a request. Do not open one in the cases of SCN-UI-011-1 and SCN-UI-011-2, or while the pointer is on the island. The content starts with the question or the result in at most three lines. The command follows in a monospaced block of at most six lines. Then come "Claude needs you · website", one button and a close button. A click beside the button opens the list. Refs: REQ-UI-011
- D15 **Next, Peek and Home.** Each session with a request gives one `NextItem` with the rank `request` or `possibleRequest` and `order` = the oldest `askedAt`. An unread failure gives `failedTask` and an unread result gives `result`. The row has the title and the second line of D12 and the button of D9. Peek shows the first request before the activity, unless that is a finished timer or an urgent meeting. The tile Assistants shows "2 need you", "1 new", "3 working" or "Quiet". When a request is open, the shortcut opens the list with the first request selected, so that Return opens it. Refs: REQ-UI-002, REQ-UI-004
- D16 **List.** `AssistantsView.swift` freezes the groups and the order at opening, as D2 of change 004 does for Next. Arrows move the selection, Return runs the button of the row. A session that arrived later is in the group "New since you opened this list" at the end. A row that changed its group stays in its place with the new text. "How to find it" opens a notice below the row. A result becomes read after 1 second fully in view. Use one deadline for this, set when the row appears. Refs: REQ-UI-002, REQ-UI-004
- D17 **Settings file.** `Sources/SwarmIslandAgents/HookSettings.swift` edits `~/.claude/settings.json` and `~/.codex/hooks.json`. Parse the file with a small JSON reader that keeps the byte range of each value. Insert our entries at the end of the list of each event, or add the missing keys. Never print the rest of the file again, so that order, spaces and unknown keys stay. An entry of ours is an object whose `command` starts with the quoted path of our helper. Take the SHA-256 of the file at the preview and compare it before the write. Write to a temporary file in the same folder, keep the mode and rename it. Follow a symbolic link to the real file. Keep a copy named `settings.json.swarmisland-backup` before the first write. Refs: REQ-INT-004
- D18 **Setup screen.** The tab Assistants in Settings has one row for each provider. Its states are: Not installed, Version too old, Not connected, Waiting for the first event, Connected, Managed by your organization, Settings changed by hand. Connect shows the path of the file, the exact lines and the button Add these lines. A separate switch "Show short text" is off, with the sentence "An answer or a command can contain a secret". For Codex it adds that Codex asks to trust the hook. Disconnect removes the lines, the consent and the rows. Find the version with `<tool> --version` only when the tab opens, with a limit of 2 seconds. Refuse setup while the app runs from a disk image or from a translocated path, because the helper path would break. Refs: REQ-UI-005, REQ-INT-004, REQ-INT-002
- D19 **Parts for parallel work.** Task 2.1 writes the values below first. After that, each part is a new file and only the tasks with `Needs: screen` touch a shared one. Core imports no other target, and a view does not import Agents. So every value that the store or a view reads is in Core. `HookFrame.swift` has `Provider` and D2. `ProviderProcess.swift` has D1 and the protocol. `Session.swift` has D6 and the events. `Sessions` in `Sessions.swift` is the nested state `state.sessions`, and `SessionNews` tells the message what is new. `Message` in `Message.swift` is a value too. It gets the mode, the lock, the timer and the meeting as arguments and never reads `IslandState`. `foreground` in the protocol is the check of D10, also for the tmux client of D11. System gets it as a value of this protocol. Task 2.7 adds `IslandState.sessions`, `IslandEvent.session(SessionEvent)` and the settings key `connectedProviders`, an empty set by default. `AppMain` runs the server while that set is not empty. The server refuses a frame of a provider outside it. Task 5.2 changes the set. Task 3.4 adds `IslandEvent.openSession(SessionKey)` and its effect. `SessionOpener` checks again, opens the route and sends back only a success or the reason for "How to find it". Refs: REQ-SES-001, REQ-INT-002
  ```swift
  public enum Provider: String, Codable, Sendable { case claude, codex }
  public struct Excerpt: Equatable, Sendable { public var text: String; public var isCut: Bool }
  public protocol ProviderProcessReading: Sendable {
      func process(above peer: pid_t, of provider: Provider) -> ProviderProcess?
      /// `startedAt` is nil for a tmux client, whose start time nobody stored.
      func foreground(_ pid: pid_t, startedAt: TimeInterval?, ttyPath: String) -> Bool
  }
  public enum SessionEvent: Equatable, Sendable {
      case received(HookFrame, ProviderProcess?)
      case processEnded(ProviderProcess)
      case disconnected(Provider)
      case read(SessionKey)
  }
  public enum SessionNews: Equatable, Sendable { case request(SessionKey), result(SessionKey), full }
  public struct Sessions: Equatable, Sendable {
      public private(set) var all: [Session]
      public mutating func handle(_ event: SessionEvent, now: Date) -> [SessionNews]
  }
  ```

## Risks / Trade-offs

- A request that the user denied in the terminal can stay open until the next event of the task. The row shows when it was asked.
- Two tool calls at the same time: the end of the first can close the request of the second for a moment. The trial checks if the tool shows a prompt in that case. If it does, add a hash of the tool input to both events.
- The process lookup uses calls that Apple documents poorly. If one fails, the signal is possible instead of reported, and the route is `none`.
- The user can suspend the assistant between the check and the opening of the tab. The app checks directly before it acts, but it cannot lock the terminal.
- A provider could give the terminal to a tool while the tool runs. Then the foreground check would refuse a valid tab. The key `foreground-tool` of the trial tests this. If it happens, stop and ask the owner. Do not remove the check.
- A provider can change its hooks. A fixture for each version shows which key is missing.
