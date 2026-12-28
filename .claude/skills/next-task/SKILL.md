---
name: next-task
description: Do the next task of the SwarmIsland plan, from the context to the evidence. Use it when the user says next task, continue, or names a task such as 004/2.1.
argument-hint: "[task or change, for example 004/2.1 or 007-assistants]"
---

# Do one task

Requested task: $ARGUMENTS

Present state:

!`npx -y spec-ctx@0.9.0 next --json`

!`git status --short --branch`

Do these steps in order. Do one task only.

1. **Pick.** Take the requested task, or the one in the state above. For a requested change, run `npx -y spec-ctx@0.9.0 next --change <change> --json` and take its task. Stop in these cases:
   - The state asks for a human. Show its question in full.
   - The state is `lanes_busy` or `merge_first`. Show its reason. This is no failure: another agent has the rest, or waits for your work.
   - You got the task by name, and `npx -y spec-ctx@0.9.0 lanes` shows its section as `waiting`. `task start` does not check the order.
   - The working tree has changes of somebody else. Ask the owner.
2. **Read.** Run `npx -y spec-ctx@0.9.0 task start <task>` and read the whole output, then `docs/lessons.md`. If it exits with 1, another agent has this part. Go back to step 1 and never add `--here`. Open each file that the task or its decisions name. For a view, open `prototype/README.md` and the matching part of `prototype/app.js`.
3. **Plan.** Say the goal of the user in one sentence and the smallest change that reaches it. Name the types first, then the files and one test for each scenario. If two rules contradict each other, stop and ask with both lines.
4. **Fail first.** Write the tests with their `// Covers: <scenario ID>` tags. Run the `Verify` command. Without Swift on this machine, follow "Without a Mac" in `docs/agents.md` here and in each later step. Each new test must fail because the behavior is missing. A compile error counts only for a new type.
5. **Build.** Write the smallest code that satisfies every rule in the context, not only the tests. Do not add an option, a setting or an abstraction that no decision names. Do not touch other files.
6. **Test.** Run the `Verify` command, `bash scripts/test.sh` and `node scripts/lint-rules.mjs`.
   - For a view, open the new images in `.build/snapshots/` and name each difference from the prototype.
   - If a path of the user changed, drive the app with the skill `verify-app`. Update its feature file in this task.
   - If two fixes for the same failure did not work, write down what both assumed. Test that assumption directly before a third fix.
   - If the task needs a Mac that you cannot see and control, write the record with the exact steps and the result `Pending`. Then give the list to the owner and stop.
7. **Review.** Read `git diff` once as a stranger. Compare each rule of the named decisions with the code. Remove leftovers. Ask the `reviewer` agent if the task touches focus, privacy, files, processes or the network.
8. **Learn.** Answer these questions: did the owner have to step in, was an assumption wrong, did the reviewer prove a gap, did a tool surprise you? For each yes, find or add a row in `docs/lessons.md`. If the mistake is there already, add this task to `Seen in` and build its guard in a separate commit.
9. **Close.** Run `npx -y spec-ctx@0.9.0 task done <task>`, then `npx -y spec-ctx@0.9.0 gate --strict`. If the command fails three times for the same reason, leave the task open and ask.
10. **Report.** Use the last section of `AGENTS.md`. Do not start another task. Commit only if the user asked for it, or if you work without a Mac.
