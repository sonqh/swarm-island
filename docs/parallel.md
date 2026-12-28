# Parallel work

Several agents can work on the changes 005 and 007 at the same time. `spec-ctx` shows which part of a plan is free and what must come first. This page has the commands, and the rules that the tool does not know. [Work with agents](agents.md#the-exception-of-2026-12-23) has the decision of the owner and its limits.

## How agents share a plan

A section of `tasks.md` is the work of one agent at a time. `spec-ctx` calls it a lane. A section waits for all sections before it. The line `After:` below its heading replaces that order. For example, `After: 2, 005/1` waits for section 2 of the same change and for section 1 of change 005.

The owner gives each agent one change, with its own branch and its own checkout. The agent repeats these steps:

1. Run `git fetch`, because `spec-ctx` never does it.
2. Run `npx -y spec-ctx@0.9.0 next --change 007-assistants --json` with the name of your change. It gives a task of a free section. Take no other task, because `task start` does not check the order.
3. Run `task start` for that task. If it exits with 1, another agent has the section or one of its files. Then go back to step 1. Only the owner uses `--here`.
4. After `task done`, commit and push. An agent on another machine sees only pushed commits.

The state `lanes_busy` is no failure. The rest of the change waits for another agent, so show the reason to the owner and stop. The reason can tell you to merge the branch of another change. Do not do that. The owner merges it into `main` first, and then you merge `origin/main` into your branch.

`npx -y spec-ctx@0.9.0 lanes` shows each section and who has it. Its last lines name each file that keeps two sections apart. When you write a plan, put such tasks into one section or add an `After:` line.

`spec-ctx` sees a running task only in the worktrees of one clone. If two agents share a change from two machines, name the section of each agent yourself. `lanes` must show it as `ready`.

## Read a task line

- `Files` names the only files of the product that the task may edit. `spec-ctx` compares them, so two sections with a common file do not run at the same time.
- `Needs: mac` means that only the owner's Mac can do the task. `spec-ctx` does not know this label.

Every task may also add a row to `docs/lessons.md`, its own evidence and its own checkbox. If a view changed, it may update the feature file of `verify-app`.

If you need a file that `Files` does not name, stop and look with `lanes` who has it. Then add it to the line of the task in the same commit. Each path in a code span counts, also in a sentence that forbids an edit. Write such a name without a code span.

## Split a feature into changes

The release epic was the first one with a whole change for each agent. Use this way before you give two sections of one change to two agents.

1. One agent plans. It answers the questions of the user, of the requirements and of the architecture together.
2. Look for a file that two parts need. Put it into a small first change. Look also at `spec-ctx.toml`, the workflows and `docs/`.
3. Each part is a change that works alone, with its own branch, checkout and pull request.
4. The owner approves the page of the epic once. In the epic of 006 it is the proposal.
5. Another agent reviews each part before its merge. Lessons stay in the pull request, and the last change moves them to `docs/lessons.md`.

## Who edits the screen

Most screen tasks edit the same few files: `IslandState.swift`, `IslandReducer.swift`, `Layout.swift`, `AppMain.swift`, `PanelPresenter.swift`, `IslandView.swift`, `HomeView.swift`, `SettingsView.swift` and `Scenes.swift`. So only one agent at a time works on the screen, over all changes:

1. 005/2.4, 005/3.1 and 005/3.2
2. Section 8 of 007, after the owner merged 005 into `main`

Logic tasks stay away from these files. They write a nested value in a new file, and one screen task connects it. 005/D10 and 007/D19 have the names and types that both sides use. If one of them must change, change the design first and tell the other agents.

`scripts/app.sh` is the only other file that both changes edit: 005/1.2 goes first, then 007/7.1. The other sections of 007 need nothing from 005.

If the music trial fails, 005 stops and the owner decides. Then remove `005/1` and `005/3` from the `After:` lines of 007. Otherwise those sections wait forever.

## Branches and merges

- Each change has one branch, for example `feat/007-assistants`. A second agent in the same change has its own, for example `feat/007-3-routes`. It merges into the branch of the change after the review.
- The owner merges the branch of a change into `main`.
- Two branches can each close a task of the same change. The blank line between two tasks keeps their checkboxes apart.
- In `docs/lessons.md` keep the rows of both branches.
- After a merge, run the full tests on the result. Two green branches do not prove a green merge.

## What waits for the Mac

There is one Mac, and the tests of a window take its keyboard. While a trial runs, every other agent uses the hosted Mac. The order is:

1. 005/1.1, the music trial
2. 007/1.2, the trial of Claude Code
3. 007/1.3, the trial of Codex, only if 007/1.2 passed
4. 004/5.2, the rest of the check of the everyday features
5. 005/4.1, after 005/3.2
6. 007/6.2, then the five workdays of 007/6.3

The trials come first, because all Swift code of 005 and 007 waits for them.

These checks can wait and hold up no feature:

- The 30 idle minutes of change 004, which the owner deferred
- Open at login, and a shortcut that another app uses. Nobody has tried them since change 003.
