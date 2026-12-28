# SwarmIsland

A native macOS 27 app at the MacBook notch: next meeting, focus timer, file shelf, music and AI assistants. Swift 6, SwiftUI in an AppKit panel. The work follows approved plans in `openspec/changes/`.

## Commands

Run all commands from the repository root.

| Purpose | Command |
| --- | --- |
| See the next task | `npx -y spec-ctx@0.9.0 next --json` |
| Read everything a task needs | `npx -y spec-ctx@0.9.0 context 003/1.1` |
| Run one test suite | `bash scripts/test.sh --filter ReducerTests` |
| Run all tests | `bash scripts/test.sh` |
| Build and check the app | `bash scripts/app.sh --check` |
| Format Swift in a cloud session | `node scripts/hosted-mac.mjs format` |
| Use the real app on a hosted Mac | `node scripts/trial.mjs` |
| Test the project rules | `node scripts/lint-rules.mjs` |
| Test the plan and the links | `npx -y spec-ctx@0.9.0 gate --strict` |
| Test the grammar of the specs | `npx -y @fission-ai/openspec@2.2.0 validate --all --strict` |
| Check Markdown | `python3 ../ste-humanize-skill/scripts/lint.py <files>` |
| Test the Mac setup | `node scripts/doctor.mjs` |

Use `scripts/test.sh` and not `swift test`, because `swift test --filter` succeeds when the filter matches no test.

## Work on a task

Do one task per session. The full procedure is in `.claude/skills/next-task/SKILL.md`. In short: start the task, read its context and write the failing test. Change only the files that the task needs. Run its `Verify` command and close the task.

- The context has the requirements, the scenarios and the design decisions. These win over any other document. The prototype wins only for the look of a view.
- Keep the names and the behavior of a code block in a design. Change a detail of it if the compiler needs that.
- Close a task only with `task done`. Never edit a checkbox or a file in `.ctx/` by hand.
- `handoff resolve` records a decision of the owner. Run it only after the owner said so in this conversation.

## Decide alone

Private names, helper functions, the split of a view, extra tests, a fix inside the files of the task, and a new row in `docs/lessons.md`. If a short run can settle a question, run it and do not ask. Name each such choice in the report.

## Stop and ask

- A requirement, scenario or design rule is wrong or cannot work on macOS. Show the evidence.
- The task needs a new dependency, permission, entitlement, network request, background process or file on disk.
- The task needs a hook or a change in the real settings of Claude Code or Codex, or a paid turn outside the scope in `docs/feasibility.md`.
- A test must become weaker to pass.
- The third attempt at the same failure did not work.

## Rules with a reason

- One store and one deadline. Do not add a second state owner, a timer, a poll or a repeating animation. The app runs all day on battery.
- An event from outside can never approve, answer, type, run a command or choose a target. Any program can send one.
- The island takes the keyboard only after a click or the shortcut. People type in another app at that moment.
- Titles, file names, questions and commands stay in memory. Do not log them, also not in a debug build.
- Write our own code and drawings. Do not copy code, images or logos from another app. Record the license of each dependency.

## Things that surprise

- A cloud session has no Swift. Commit and push to a `feat/` or `fix/` branch. Then `scripts/test.sh` waits for the hosted Mac and gives its result for that commit. `docs/agents.md` has the steps and the limits.
- `spec-ctx next` offers the changes in the order of their numbers and does not know which task needs the Mac. Name your change, as in `next --change 007-assistants`. If several agents work, read `docs/parallel.md`. Change 090 is deferred. Do not start it.
- Most code of a provider hook is untested until the trial 007/1.2. Treat event names as assumptions before that.
- Every `.md` file goes through a prose linter in CI. A hard finding fails the build. See `docs/writing.md`.

## Learn

Read `docs/lessons.md` before a task. After a correction, a wrong assumption or a surprise, add a row there before you close the task. A mistake that happens twice needs a guard that fails without a reader, and CI enforces this. Put a guard in its own commit. `docs/agents.md` explains the loop.

Never weaken a test, a permission, a stop condition or an approval as an improvement.

## Report

Say what works now, which command proved it with its result, what you did not check, and the next step. Name the lesson of the task, or say that there was none. A problem of `spec-ctx` goes to a draft, as in `docs/feedback.md`.
