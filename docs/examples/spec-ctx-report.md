# Filter a spec-ctx report by command

| Repository | Kind | Draft date (UTC) | Draft environment |
| --- | --- | --- | --- |
| sonqh/spec-ctx | improvement | 2026-12-17 | linux/x64, Node v24.24.0 |

## Impact

When I report a problem with one command, I have to inspect unrelated runs before I can share the report.

## Reproduction

Use an empty temporary directory with the run journal enabled. The empty `openspec` directory is the entire fixture.

```sh
git init -q
mkdir openspec
npx -y spec-ctx@0.8.0 next --json
npx -y spec-ctx@0.8.0 check --strict
npx -y spec-ctx@0.8.0 report
npx -y spec-ctx@0.8.0 report --command next
```

## Expected result

I propose an optional filter. With `--command next`, the report should count one run and include only data from `next`. Without the flag, it should still count both runs.

## Observed result

In one trial, `report` exited with code 0 and listed one run each for `next` and `check`. The last command exited with code 2 and printed `specctx: unknown flag: --command`. Version 0.8.0 does not advertise this flag.

## Proposed change

Filter journal entries before computing any totals or selecting examples. Test the two commands above. Include an unrelated error in a separate test to ensure it stays out of the filtered report. Until then, copy only the relevant rows by hand.

## Follow-up

This is a proposal for the spec-ctx maintainers. No upstream issue accompanies this example. If a release adds the filter, repeat the trial before updating the [reporting guide](../feedback.md).
