---
name: next-task
description: Do the next task of the SwarmIsland plan, from the context to the evidence. Use it when the user says next task, continue, or names a task such as 004/2.1.
argument-hint: "[task, for example 004/2.1]"
---

# Do one task

Requested task: $ARGUMENTS

Present state:

!`npx -y spec-ctx@0.8.0 next --json`

!`git status --short --branch`

Do these steps in order. Do one task only.

1. **Pick.** Take the requested task, or the one in the state above. If the state asks for a human, show its question in full and stop. If the working tree has changes of somebody else, stop and ask.
2. **Read.** Run `npx -y spec-ctx@0.8.0 task start <task>` and read the whole output. Then open each file that the task or its decisions name. For a view, open `prototype/README.md` and the matching part of `prototype/app.js`.
3. **Plan.** Write down the files you will change and one test for each scenario. If a rule of the design contradicts another one, stop and ask with both lines.
4. **Fail first.** Write the tests with their `// Covers: <scenario ID>` tags. Run the `Verify` command. Each new test must fail because the behavior is missing. A compile error counts only for a new type.
5. **Build.** Write the smallest code that satisfies every rule in the context, not only the tests. Do not add an option, a setting or an abstraction that no decision names. Do not touch other files.
6. **Test.** Run the `Verify` command, then `bash scripts/test.sh`. For a view, open the new images in `.build/snapshots/` and name each difference from the prototype. If the task needs a Mac that you cannot see and control, write the record with the exact steps and the result `Pending`. Then give the list to the owner and stop.
7. **Review.** Read `git diff` once as a stranger. Compare each rule of the named decisions with the code. Remove leftovers. Ask the `reviewer` agent if the task touches focus, privacy, files, processes or the network.
8. **Close.** Run `npx -y spec-ctx@0.8.0 task done <task>`, then `npx -y spec-ctx@0.8.0 gate --strict`. If the command fails three times for the same reason, leave the task open and ask.
9. **Report.** Use the last section of `AGENTS.md`. Do not start another task. Commit only if the user asked for it.
