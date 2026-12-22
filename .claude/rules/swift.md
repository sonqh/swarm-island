---
paths:
  - "Sources/**/*.swift"
  - "Tests/**/*.swift"
  - "Benchmarks/**/*.swift"
---

# Swift rules

- `node scripts/lint-rules.mjs` enforces the clock, timers, a pure Core, one store, tokens, logs, focus, input and unsafe casts. Its message names the replacement. An exception needs `// rule-ok: <rule> <reason with the decision>`.
- Get the time from `TimeSource` and wait with `WakeScheduler`. An adapter may limit one running operation with one cancellable `Task.sleep`, if a decision names that limit.
- Put layout numbers in `Layout.swift`.
- Put each macOS call behind a small protocol in System, with one real and one fake version. Do not add a protocol for a type that has only one version.
- Give each observer, process and file handle a `stop()` and test it.
- Mark a type with `// Implements: REQ-…` and a test with `// Covers: SCN-…`.
- Use Swift Testing. Name a suite as in the `--filter` of the task. Pass several inputs with `@Test(arguments:)`.
- Do not use a forced unwrap.
- Test what a user of the type can observe. A test must fail when the behavior breaks and pass when only the internals change. Take the expected value from the scenario and not from the code.
- Write a comment only for a reason that the code cannot show, for example a macOS bug.
- Use the texts of the design exactly, with sentence case and typographic quotes. Build a personal text only through `PrivateText`.
