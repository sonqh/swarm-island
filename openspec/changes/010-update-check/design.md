# One request after a click

## Context

The app has no network code today. The menu is in `Sources/SwarmIslandApp/MenuBarItem.swift`.

## Decisions

- D1 **Request.** `Sources/SwarmIslandSystem/UpdateCheck.swift` sends one GET to `https://api.github.com/repos/sonqh/swarm-island/releases/latest` with an ephemeral `URLSession`, a limit of 10 seconds and the user agent `SwarmIsland`. It does not try again. Compare the three numbers of the version as integers. Ignore a tag that is not `v` plus three numbers. Accept only an `html_url` that starts with `https://github.com/sonqh/swarm-island/releases/`. Refs: REQ-REL-002
  ```swift
  public enum UpdateResult: Equatable, Sendable {
      case latest
      case available(version: String, page: URL)
      case failed
  }
  ```
- D2 **Menu and alert.** The menu has "Check for Updates…" after "Settings…". The alert says "You have the latest version", "Version 0.10.0 is available" with the button Open Page, or "Could not check for updates". A second click during a request does nothing. Quit cancels the request. The state stays in `AppMain.swift` and does not enter `IslandState`. Refs: REQ-REL-002
- D3 **No request without a click.** Only the action of the menu item starts the request. A test replaces the check and counts its calls after start, lock, unlock and quit. Refs: REQ-REL-002

## Lanes

- **What must finish first?** Nothing. It can start together with change 008.
- **Which groups are independent?** There is one group.
- **Who owns a shared file?** This change alone edits `MenuBarItem.swift` and `AppMain.swift` in the epic.
- **Is one group enough?** Yes. The menu needs the type of the request.

## Risks / Trade-offs

- GitHub limits requests without a login. The alert then says that the check failed.
