# Verification

A task has two kinds of evidence. An automated test proves logic. A check on a Mac proves focus, permission prompts, other apps, energy and what a person sees. One never replaces the other.

## Automated tests

1. Write the test from the scenario first and see it fail for the expected reason.
2. Use the fake clock, a temporary folder and made up data. A test never reads the real calendar, the real settings of a tool or the network.
3. Run the narrow command of the task. `scripts/test.sh` fails when the filter matches no test.
4. Before the last task of a section, run `bash scripts/test.sh` without a filter.
5. For a view, open the image in `.build/snapshots/` and look at it. A test that passes does not prove that the view looks right.

Do not weaken a test to make it pass. If a scenario is wrong, stop and say so.

For each new observer, process or deadline, test these moments: start twice, stop, stop twice, lock and quit. The work counters must return to their first value.

## Checks on a Mac

The last task of each change names the keys of its checks. Copy the [template](verification/template.md) to the path in the `Verify` command. Do each check on the commit that you name. Record what you saw and not what you expect.

An agent can do a check only if it can see and control the Mac. Without that, prepare the record with the steps, leave the results at `Pending` and give the owner the list. Never write `Pass` for a check that nobody did.

Test focus with real typing in another app. An activation call that returns success does not prove where the next key goes.

## Limits

[Resource budgets](performance.md) has the limits and the method. A run without a counter, a workload or an environment is incomplete and does not pass.

## Trials with other people

These trials follow the first release. They do not block it.

- Ten people who do not use Terminal: find the next meeting, start a timer and move a file without help. At least nine finish each task within 60 seconds.
- Five people who use Claude Code or Codex: connect, notice a request, open it and disconnect. Nobody lands in a wrong tab, and the settings are as before.
- Ask each person what "needs you" and "may need you" mean, and what the button will open. At least nine of ten answer correctly.

Keep each unfinished attempt in the result.
