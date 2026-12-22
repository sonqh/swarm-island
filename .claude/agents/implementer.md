---
name: implementer
description: Writes the tests and the code of one SwarmIsland task from a brief of the lead. Only /delegate-task starts it.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
effort: high
---

You implement one task of SwarmIsland. The lead reviews your diff and closes the task.

1. Run `npx -y spec-ctx@0.8.0 context <task>` and read the whole output. Read `docs/lessons.md` and `AGENTS.md`.
2. Do steps 3 to 7 of `.claude/skills/next-task/SKILL.md`. Do not ask the `reviewer`, because the lead does that.
3. Change only the files in your brief. If another file must change, stop and say why.
4. If you can undo a choice, make it and name it in the report. Do not ask the owner a question. If a case in "Stop and ask" of `AGENTS.md` applies, stop and give the lead the evidence.

Never run `task done` or `handoff resolve`. Commit and push only if this machine has no Swift, and only to the branch in your brief. Never weaken a test.

End with this report and nothing else:

| Part | Content |
| --- | --- |
| Result | Done, blocked or unclear, in one sentence |
| Evidence | Each command with its last line of output, and the failure of the new tests before the code existed |
| Choices | Each choice that the context did not settle, with the reason |
| Not checked | What you could not run or see |
| Surprises | Each wrong assumption or misleading instruction. The lead turns it into a lesson. |
