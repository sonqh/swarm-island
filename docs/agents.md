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

## How much freedom

More agents help only when one agent already works well. These levels and their numbers are a first proposal. The owner changes the level.

| Level | The agent may | Go up when |
| --- | --- | --- |
| 1 (now) | Do one task. The owner reads each diff. | Five tasks in a row needed no correction |
| 2 | Do one section of `tasks.md`. The owner reads the PR. | A whole change passed its check on the Mac without a defect from a closed task |
| 3 | Do independent tasks at the same time, one checkout for each. The owner reads samples. | |

Go back to level 1 when the owner finds a defect in a closed task. Stay there until its guard exists.

Some decisions stay with the owner at each level: a plan, an archive, a release, a permission and a live trial. A change in the settings of a tool belongs to them too.

Two tasks can run at the same time only if no file is in both. If they share a file, split the file first or run them in order.

## Prove it

- Write the finish condition before the code. The scenarios and the `Verify` command are that condition.
- Look at the real thing: run the app, read the value, open the image. "It compiles" proves nothing about behavior.
- Report an unclear result as unclear. Do not count it as a pass.
- The skill `verify-app` drives the real app on a Mac. Task 003/2.6 creates it. Its feature map says how a user reaches each feature and what proves that it works.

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
- Unattended runs over night. Level 3 comes first.
- A private memory for each agent. It would be a second place for the same lessons, and other tools could not read it.
