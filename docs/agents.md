# Work with agents

The goal is that an agent finishes a task and proves it, and that no mistake returns. The owner decides what to build and how much freedom an agent has.

Several ideas come from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT license): trust the result and not the report, correct the environment, and guard each repeated mistake. We wrote our own text and checks for this project.

## Two ways to run a task

| Way | Start | Use it when |
| --- | --- | --- |
| One agent | `claude --model sonnet`, then `/next-task` | The task is small, or you want to follow each step |
| Lead and implementer | `claude --model opus`, then `/delegate-task` | The task has several rules, or it touches focus, files, processes or privacy |

With a lead, the implementer writes code and never closes the task. The lead reads the diff and runs the checks again. A report of an implementer is a claim. The diff, the test output and the images are the evidence.

Both ways use `spec-ctx context <task>`. It has at most about 6000 tokens and contains the requirements, the scenarios and the decisions. Approve the plan of the change first, because `next` stops there. Type `/clear` between two tasks.

## Without a Mac

A cloud session builds on a hosted Mac of GitHub. The workflow `swift.yml` runs for each push to a `feat/` or `fix/` branch. It has macOS 27 and Xcode 27, and needs one to two minutes for a small package.

1. Commit and push. `scripts/test.sh` refuses a checkout that differs from the pushed commit.
2. Run the `Verify` command as usual. Without Swift, `scripts/test.sh` waits for the run of this commit and gives its result. All tests must pass, and the filter must match at least one.
3. If the wait ends after nine minutes, run the same command again. It does not build twice.
4. Run `node scripts/hosted-mac.mjs format` before the last commit. It applies the changes of `swift-format`.
5. The images are in the artifact `snapshots` of the run. If the network of the session blocks the download, ask the owner to look at them. Do not say that a view looks right without that.

A failing test before the code needs its own commit, because the hosted Mac sees only commits. Start its subject with `red: `, for example `red: test the focus timer (004/2.1)`. Use the same prefix when you correct such a test before the code exists. The run is then green only if a test or the compiler fails, and GitHub sends the owner no email. `scripts/test.sh` still prints the failures and exits with 1, so a red commit cannot close a task. Never use the prefix for a commit that should pass.

A project thread does not run the hooks of this repository, so run `node scripts/lint-rules.mjs` and the Markdown linter by hand.

The hosted Mac has a virtual screen of 1024 by 768 points and no camera housing. It cannot prove the look at the notch, a real lock, VoiceOver or energy use. The tests there also cannot prove that another app keeps the keyboard, or run a trial with a provider. If a task needs a real Mac, stop there. Never start a later change to fill the time.

### Use the app without a Mac

The workflow `app-trial.yml` starts the real app on a hosted Mac. It uses the pointer and the keyboard, made-up files and a made-up calendar. It runs only when somebody starts it, and needs five to seven minutes.

1. Commit and push the branch.
2. Run `node scripts/trial.mjs`. It starts the workflow and prints one line for each check.
3. Open the images in `Benchmarks/local/trial/` and say what you see.

To try the app of another commit, add `app=<full commit>`. To repeat only the calendar question, add `rounds=10`. Compare a defect that comes and goes with the same number of rounds on the old commit.

The owner can also start it on GitHub: Actions, Try the app on a hosted Mac, Run workflow.

A pass is evidence from a virtual Mac. It does not close a task that needs the Mac of the owner, for these reasons:

- The island hangs below the menu bar there, so nothing shows how it looks or opens at the notch.
- A file that rests on the island never made the app active there. The checks `hold-3s` and `shelf-drag` passed even without `FrontApp.swift` at work, so they prove nothing about it.
- Sleep, AirDrop to another device, Mail and accounts are not part of the trial.

Before you trust a new check, remove the code that it covers once and see the check fail.

## How much freedom

More agents help only when one agent already works well. These levels and their numbers are a first proposal. The owner changes the level.

| Level | The agent may | Go up when |
| --- | --- | --- |
| 1 | Do one task. The owner reads each diff. | Five tasks in a row needed no correction |
| 2 | Do one section of `tasks.md`. The owner reads the PR. | A whole change passed its check on the Mac without a defect from a closed task |
| 3 (now, as an exception) | Do independent tasks at the same time, one checkout for each. The owner reads samples. | |

Go back to level 1 when the owner finds a defect in a closed task. Stay there until its guard exists.

### The exception of 2026-12-23

By these rules we would be at level 1. On 2026-12-23 a run on the Mac found three defects in closed tasks of change 004. The owner knew this and still chose parallel work, because one task at a time was too slow. This is a decision of the owner and not a level that the agents earned. It has these limits:

- At most three agents work at the same time, each on its own branch and in its own checkout.
- Two tasks run together only if [`spec-ctx lanes`](parallel.md) allows it.
- Another agent reviews the work before each merge.
- The Swift code of a change waits for its trial on the Mac.
- A defect in a closed task still needs its guard before the agent of that task starts another one.

The exception changes nothing in the list below. A merge into `main` also stays with the owner.

Some decisions stay with the owner at each level: a plan, an archive, a release, a permission and a live trial. A change in the settings of a tool belongs to them too.

Two tasks can run at the same time only if no file is in both. If they share a file, split the file first or run them in order. [Parallel work](parallel.md) has the commands, the order and the rules for a merge.

## Prove it

- Write the finish condition before the code. The scenarios and the `Verify` command are that condition.
- Look at the real thing: run the app, read the value, open the image. "It compiles" proves nothing about behavior.
- Report an unclear result as unclear. Do not count it as a pass.
- The skill `verify-app` drives the real app on a Mac. Its feature map says how a user reaches each feature and what proves that it works.

## Learn from each mistake

A correction in a chat helps one agent once. A guard in the repository helps every later agent. For this reason, each task ends with a look at its mistakes.

```mermaid
flowchart LR
    M[Mistake or correction] --> R[Row in lessons.md]
    R --> Q{Seen twice?}
    Q -- no --> N[Next task reads it]
    Q -- yes --> F[CI fails without a guard]
    F --> C["/correct"]
    C --> G[Guard that fails on the old mistake]
    G --> D[Delete the sentence it replaces]
```

1. **Record.** The agent adds a row to [lessons](lessons.md). The reason can be a correction by the owner, a wrong assumption, a proven gap from the reviewer, or a surprise that cost time.
2. **Guard.** Use the highest level that works: architecture, then a type, a lint, a test, and a sentence last. Prove that the guard fails on the old mistake.
3. **Clean.** Remove the sentence that the guard replaces. The instructions stay short.

`/correct` does steps 2 and 3 for the whole repository. Run it before the archive of each change, and when you correct the same thing again. It reads the history too, because an agent can forget to write a row.

An agent may add a row and propose a guard. It may not weaken a test, a permission, a stop condition or an approval as an improvement. `.claude/settings.json` asks before an edit of these files.

## What we left out

- Several agents that build the same task and a panel of reviewers. The cost is high, and one reviewer with proof is enough at this size.
- Unattended runs over night. The agents must earn level 3 first.
- A private memory for each agent. It would be a second place for the same lessons, and other tools could not read it.
