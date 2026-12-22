---
paths:
  - "Sources/**/*.swift"
  - "Tests/**/*.swift"
  - "Benchmarks/**/*.swift"
---

# Swift rules

- Keep `SwarmIslandCore` free of AppKit, files, the clock and `async`. A reducer is a pure function.
- Get the time from `TimeSource` and wait with `WakeScheduler`. Do not use `Date()`, `Timer`, `DispatchQueue.asyncAfter`, `Task.sleep`, `CADisplayLink` or a repeating animation anywhere else. An adapter may use one cancellable `Task.sleep` as the limit of a running operation, if a decision names that limit.
- Put colors, sizes and durations in `Theme.swift` and layout numbers in `Layout.swift`.
- Put each macOS call behind a small protocol in System, with one real and one fake version. Do not add a protocol for a type that has only one version.
- Give each observer, process and file handle a `stop()` and test it.
- Mark a type with `// Implements: REQ-…` and a test with `// Covers: SCN-…`.
- Use Swift Testing. Name a suite as in the `--filter` of the task. Pass several inputs with `@Test(arguments:)`.
- Do not use `@unchecked Sendable`, `nonisolated(unsafe)`, `try!`, `as!` or a forced unwrap. If a macOS API leaves no other way, write the reason beside it.
- Write a comment only for a reason that the code cannot show, for example a macOS bug.
- Use the texts of the design exactly, with sentence case and typographic quotes. Build a personal text only through `PrivateText`.
