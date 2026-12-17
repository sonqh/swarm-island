# Propose an improvement

Raise a finding while the evidence is available. Tell the maintainer what you observed, who it affects, the smallest useful change and how to test it. Label a suspected cause as a hypothesis.

## Which findings should I keep?

Keep a correction if it changes what the next contributor should do. Check the relevant guide, open drafts and existing issues first. Add new evidence to an existing finding. Skip one-time setup mistakes unless they reveal a missing safeguard.

| Observation | Suggested action |
| --- | --- |
| A check passed even though the behavior failed. | Propose a failing fixture at the boundary that missed it. |
| Two tasks needed the same manual correction. | Propose one test, lint rule or script that prevents it. |
| A decision needs human judgment. | Propose one example in the guide where the reader makes that decision. |
| A `spec-ctx` command lost context, wasted tokens or gave misleading guidance. | Record the input, command, version and observed cost or failure. |

For example, a test filter might select zero tests and still exit with code 0. Propose a check that fails on an empty selection. Demonstrate that one matching test passes and an empty selection fails. This example describes a possible failure.

## Keep a local draft

Use Node 22 or later. From the repository root, list the drafts before you create one. These examples use synthetic names.

```sh
node scripts/feedback.mjs list
node scripts/feedback.mjs spec-ctx bug empty-context
node scripts/feedback.mjs spec-ctx improvement explain-missing-id
node scripts/feedback.mjs turn-perch improvement reject-empty-suite
```

Complete the [template](feedback-template.md) in the path the command prints. Use a short, descriptive slug with lowercase letters, digits and single hyphens. The same repository and slug always identify the same draft. A second attempt exits with code 1 and preserves your notes.

Git ignores `.ctx/local/feedback/`. Drafts stay in this checkout. The command reads the template and adds the date, OS, architecture and Node version. It never reads the run journal or contacts GitHub.

See the [sample proposal for a report filter](examples/spec-ctx-report.md). It separates what the CLI does today from the behavior the contributor wants.

## Isolate a spec-ctx issue

1. Record the failing command and the actual CLI version. Compare the result with the version in `spec-ctx.toml`.
2. Reproduce the symptom with a small synthetic project. Check the local configuration before assigning the cause to the CLI.
3. For a bug, cite the behavior you expected. For an improvement, give a concrete example of the desired output.
4. Keep the original failure visible. Continue independent TurnPerch work. If a required check fails, leave that task open.

Use these commands to inspect the project version and, if useful, the local run history.

```sh
npx -y spec-ctx@0.8.0 --version
npx -y spec-ctx@0.8.0 report
```

The report may include unrelated runs. Copy only the details needed to reproduce the finding. Exclude private paths, prompts, tokens, session IDs and raw logs. If the journal is empty, use the synthetic reproduction alone.

## Share the finding and test the fix

1. Search [spec-ctx issues](https://github.com/sonqh/spec-ctx/issues?q=is%3Aissue) or [TurnPerch issues](https://github.com/sonqh/turn-perch/issues?q=is%3Aissue), including closed issues. Link a match instead of filing a duplicate.
2. At handoff, include the sanitized finding, the next check and any issue link in the session summary or PR. Do this before discarding a checkout. Another contributor cannot access your local draft.
3. Show the proposed title, body and destination to the maintainer. Publish or comment only with authorization. Include the issue URL in the handoff after publication.
4. Record whether the maintainer accepted, deferred or declined the proposal. Give the reason or the next decision. Keep changes to shared rules or tooling in a separate review unless already in scope.
5. After a fix, rerun the original example and the affected TurnPerch check. Record both results and the version. Keep the finding open if TurnPerch still uses an affected version.

If there is no useful finding, omit the follow-up. Never add a timer or background process to collect feedback.
