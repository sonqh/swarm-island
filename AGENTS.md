# Working on SwarmIsland

Read [the contributor guide](CONTRIBUTING.md) once. Use `npx -y spec-ctx@0.8.0 next --json` to find the active step. A request for design ends at the plan. Respect the recorded approval state.

1. State the user outcome, failure case and observable pass condition. Load the current task with `context <task>`. Read only the linked decisions and relevant symbols. If a block is missing, request that ID.
2. Work in one checkout per independent change. Give a shared file one writer. Keep each task small enough to test in isolation.
3. For a behavior change, reproduce the failure first. Keep the fixture. Run the narrow check after the edit and inspect the behavior at its real boundary.
4. Use `task start` and `task done` for the active task. Never tick checkboxes by hand. Keep a failing check visible. Record the cause, the next check and any missing machine evidence.
5. Review the actual diff. Run `handoff write` at a session boundary. Report observed results, assumptions and remaining gaps.

Read the [roadmap](docs/roadmap.md) for milestone boundaries. The first planned work is [provider feasibility](docs/feasibility.md). Leave the plan question open until the owner authorizes implementation. Use real evidence before freezing the wire contract. Never turn a hook hint into a permission grant.

## Writing and improvements

Use `ste-humanize` for every Markdown draft, edit and review. Follow the [writing guide](docs/writing.md) before you write.

Propose a [workflow improvement](docs/feedback.md) when a correction, missing check or repeated step reveals a better way. Give the evidence, effect, smallest change and pass condition. Keep unrelated work separate.

Record a suspected `spec-ctx` bug or improvement in a local draft when you observe it. Use `node scripts/feedback.mjs list` to find prior drafts. At handoff, report open findings and the next check. Get approval before publishing an issue or changing shared rules.

## Resident app rules

- Idle means no app polling, repeating timers, display links, redraw loops, file scans, heartbeats or routine system probes. Subscribe once and cancel on teardown.
- For every resource, identify an owner, a cap, a release event and a test. Enforce the [budgets](docs/performance.md).
- Keep device profiling outside the shipped app. Measure the helper as well as the application.
- Preserve keyboard focus and private content. Never grant permission as a side effect of observing an event.
- Write original implementation and UI. Record the license and required notices for any dependency.
- Keep runtime code in Swift. Add a dependency or change a budget through a decision record.
