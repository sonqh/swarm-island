# Parallel work

Up to three agents can work on the changes 004, 005 and 007 at the same time. This page says which tasks fit together, who may edit the screen, and what waits for the Mac. [Work with agents](agents.md#the-exception-of-2026-12-23) has the decision of the owner and its limits.

## Read the labels

Each open task of 005 and 007 names three things in its line in `tasks.md`. The tasks 007/1.1 and 007/1.2 are older and have no labels. They run one after the other, and 007/1.2 needs the Mac.

| Label | Meaning |
| --- | --- |
| `Files` | The only files of the product that the task may edit |
| `After` | The tasks that must be closed and merged first |
| `Needs` | `mac`: the owner's Mac. `screen`: the one place for screen work. `nothing`: any cloud session |

Every task may also add a row to `docs/lessons.md`, its own evidence and its own checkbox. If a view changed, it may update the feature file of `verify-app`.

Start a task only if all of this is true:

1. Each task in `After` is closed, and your branch contains it.
2. No running task has one of its `Files`.
3. No running task holds the same `mac` or `screen`.
4. Fewer than three agents work.

If you need a file that `Files` does not name, stop and check who has it. Then add it to the line of the task in the same commit. `spec-ctx` prints the labels but does not check them.

## What can run together

The columns show a good use of three agents. The labels decide, so a task may start earlier when they allow it.

| Step | Starts when | Agent 1 | Agent 2 | Agent 3 |
| --- | --- | --- | --- | --- |
| 1 | Now | Rest of 004 | 007/1.1 (closed) | |
| 2 | The Mac is open | The queue below, one item at a time | | |
| 3 | The trials passed | 005/2.1 | 007/1.4 | 005/1.2, after 004 is in `main` |
| 4 | 005/2.1 and 007/1.4 are closed | 005/2.2 | 005/2.3 | 007/2.1 |
| 5 | 007/2.1 is closed | 005/2.4, then 3.1 and 3.2 | 007/2.2, then 2.6 | 007/2.3, then 2.4 |
| 6 | 005/3.2 is merged | 007/2.7, then 3.4 | 007/2.5, then 5.1 | 007/3.1, then 3.2 and 3.3 |
| 7 | 007/3.4 is closed | 007/4.2, 4.3, 4.5, 4.6 and 5.2 | 007/4.1, then 4.4 | 007/6.1 |

In step 6, 007/3.4 waits for 007/3.3. In step 7, 007/4.2 waits for 007/4.1.

If the music trial fails, 005 stops and the owner decides. Change 007 then goes on without it.

## Split a feature into changes

The release epic was the first one with a whole change for each agent. Use this way before you give two tasks of one change to two agents.

1. One agent plans. It answers the questions of the user, of the requirements and of the architecture together.
2. Look for a file that two parts need. Put it into a small first change. Look also at `spec-ctx.toml`, the workflows and `docs/`.
3. Each part is a change that works alone, with its own branch, checkout and pull request.
4. The owner approves the page of the epic once. In the epic of 006 it is the proposal.
5. Another agent reviews each part before its merge. Lessons stay in the pull request, and the last change moves them to `docs/lessons.md`.

## Who edits the screen

Most screen tasks edit the same few files: `IslandState.swift`, `IslandReducer.swift`, `Layout.swift`, `AppMain.swift`, `PanelPresenter.swift`, `IslandView.swift`, `HomeView.swift`, `SettingsView.swift` and `Scenes.swift`. So only one task with `Needs: screen` runs at a time, over all changes. They merge in this order:

1. Change 004, with its PR in `main`
2. 005/2.4, 005/3.1, 005/3.2
3. 007/2.7, 007/3.4
4. 007/4.2, 007/4.3, 007/4.5, 007/4.6
5. 007/5.2

The next task starts from a branch that contains the one before. If the next task in the list is blocked, the one after it may go first when its `After` allows that.

Logic tasks stay away from these files. They write a nested value in a new file, and one screen task connects it. 005/D10 and 007/D19 have the names and types that both sides use. If one of them must change, change the design first and tell the other agents.

`scripts/app.sh` is the only other shared file: 005/1.2 goes first, then 007/2.5. `Benchmarks/run.sh` belongs to 011/1.2 first, then 007/6.1. The plan of 011 is part of the [release epic](../openspec/changes/006-direct-release/proposal.md).

## Branches and merges

- Each change has one branch, for example `feat/007-assistants`. A parallel task has its own, for example `feat/007-2.3-process`, and merges into the branch of its change after the review.
- The owner merges the branch of a change into `main`. 005/3.2 must be in `main` before 007/2.7 starts.
- Two branches can each close a task of the same change. The blank line between two tasks keeps their checkboxes apart.
- In `docs/lessons.md` keep the rows of both branches.
- `.ctx/handoff.md` can conflict when two branches ask or resolve a question. Merge `.ctx/questions.json` first, then run `npx -y spec-ctx@0.8.0 handoff write`.
- Two branches that each ask a new question give it the same number. Ask and resolve questions on one branch at a time, and merge that branch before the next question.
- After a merge, run the full tests on the result. Two green branches do not prove a green merge.

## What waits for the Mac

There is one Mac, and the tests of a window take its keyboard. While a trial runs, every other agent uses the hosted Mac. The order is:

1. 005/1.1, the music trial
2. 007/1.2, the trial of Claude Code, after 007/1.1
3. 007/1.3, the trial of Codex, only if 007/1.2 passed
4. 004/5.2, the rest of the check of the everyday features
5. 005/3.3, after 005/3.2
6. 007/6.2, then the five workdays of 007/6.3

The trials come first, because all Swift code of 005 and 007 waits for them. 004/5.2 comes next, because the screen waits for change 004.

These checks can wait and hold up no feature:

- The 30 idle minutes of change 004, which the owner deferred
- Open at login, and a shortcut that another app uses. Nobody has tried them since change 003.
