---
name: delegate-task
description: Lead one SwarmIsland task while an implementer agent writes the code. The lead reads the diff, repeats the checks and closes the task. Runs only when the user types /delegate-task.
argument-hint: "[task, for example 004/2.1]"
disable-model-invocation: true
---

# Lead one task

Requested task: $ARGUMENTS

!`npx -y spec-ctx@0.8.0 next --json`

!`git status --short --branch`

You own the result. The implementer writes the code. You do not write it, and the implementer does not close the task.

1. **Pick and read.** Do steps 1 to 3 of `.claude/skills/next-task/SKILL.md` yourself. If the task is a check on a Mac, a trial or a record, do not delegate it.
2. **Brief.** Start one `implementer` agent. Give it only this:
   - the goal of the user in one sentence
   - the task ID and the path of the checkout
   - the files that it owns, and the types that you named
   - each fact that the context of the task does not contain

   Do not copy the context. The agent reads it with the same command. The finish condition is the `Verify` command plus every rule of the named decisions. Do not add another one.
3. **Look at the result.** Read the whole diff. Run `Verify`, `bash scripts/test.sh` and `node scripts/lint-rules.mjs` yourself. Open the images of a view. Look for a changed or weakened old test, a file outside the brief and a rule that no line implements.
4. **Review.** Ask the `reviewer` agent if the task touches focus, privacy, files, processes or the network. Act on a proven gap. Settle an unproven one with a short run, or drop it.
5. **Fix.** Start a new `implementer` with the first brief, the location of the diff and the proven gaps. Do not continue with the old one, because it repeats its own assumptions. After two rounds without success, test the assumption that both rounds shared. Then ask the owner if it is still open.
6. **Learn and close.** Do steps 8 to 10 of `next-task`. Include what the implementer reported wrongly, if that happened. A brief that was unclear is a lesson too.

Start two implementers at the same time only at level 3 of `docs/agents.md`. Then each one has its own worktree and no file is in both briefs.
