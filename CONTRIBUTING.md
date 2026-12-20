# Contributing

[Set up your Mac](docs/development.md) first.

## Work from a scenario

Use a branch such as `feat/001-session-store` or `fix/001-duplicate-event`. Start with the smallest visible behavior and the failure that would change a user's decision. Link an issue when one exists.

The active plan lives in `openspec/changes/<number>-<slug>/`. The four artifacts are the proposal, capability deltas, design and tasks. Accepted behavior lives in `openspec/specs/` after archive. A proposal can add, revise, rename or remove a requirement. Keep each modified requirement complete. Document a breaking change and its migration path.

Use `npx -y spec-ctx@0.8.0` as the CLI for the following commands. Run from the repository root with a clean working tree. Start a fresh repository with an initial commit of the reviewed design. Configure `origin/main` for the merge base check in CI.

1. Run `next --json`. When planning, use `new change <number>-<slug>` and `id new`. Check for duplicate requirements with `query`.
2. Review the user journey, invariants, alternatives and acceptance tests. Log approval through the plan question after the owner decides.
3. Run `task start <key>/<number>` and read the bundle. Inspect `impact <path>` before editing shared code. Follow the task's `Verify` command.
4. Run `task done <key>/<number>` after the behavior passes. This project uses explicit Git commits. Review the diff and include the task record and evidence with its code. Commit each verified slice once.
5. Run `check --strict`, `gate --strict` and upstream validation. Reverify stale tasks after shared edits. A change to the `Verify` command requires review.
6. Archive after review, all task checks and the required hardware traces. Check again after archive. Preserve requirement and scenario IDs across moves.

## Code and Git

Use Swift API naming. Give each type a clear owner. File names match the primary type. Use four spaces, immutable values by default and explicit actor isolation. A UI type owns presentation only.

Model effects as values and inject external dependencies, including the clock. Provide a test for cancellation and failure at each asynchronous boundary.

Use subjects such as `feat(session): ignore a duplicate stop event`. Keep unrelated reformats separate. Use synthetic payloads in tests. The PR template lists the evidence for review. Keep proprietary logs, session IDs, private paths and raw system traces out of the repository.

## Review

Check the implementation against the scenario and the user's visible outcome. For a state change, try a duplicate, late or missing event. For a performance change, check that both runs did the same work. A quiet build that lost events fails.

Use [ste-humanize for Markdown](docs/writing.md). Follow the [verification guide](docs/verification.md) for tests and device measurements.

When a task exposes a better way to work, [propose the change](docs/feedback.md). Keep a local draft for each `spec-ctx` finding. Link the upstream issue in the PR when one exists.
