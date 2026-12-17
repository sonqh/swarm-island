# Writing conventions

Use English for shared project documents, identifiers and code comments. Use Markdown with LF endings and one final newline. Write a single H1, sentence case headings and short paragraphs. Leave a blank line around lists, tables and fenced blocks. Use relative links, explicit code fence languages and dates in YYYY-MM-DD form. Prefer one observable claim per sentence. Explain a tradeoff where a future maintainer will need it.

## Source of truth

| Artifact | Question | Rule |
| --- | --- | --- |
| `README.md` | What can I try today? | Label planned behavior and link to its owner. |
| `proposal.md` | Why change this? | Describe the user problem, scope, success metric and exclusions. |
| `specs/<capability>/spec.md` | What must happen? | One SHALL statement per requirement. Include a failure or boundary scenario. |
| `design.md` | How does it work? | Name the state owner, inputs, limits, cancellation and recovery. Link decisions. |
| `tasks.md` | How do we prove it? | One outcome, one or more requirement IDs and an executable Verify command per line. |
| `decisions/ADR-NNN-<slug>.md` | Why this choice? | Record status, date, alternatives, consequences and a trigger to revisit. |
| `docs/verification/` | What happened? | Record revision, environment, command, sample count, result and unresolved gaps. |

## IDs and examples

Get the next IDs from the CLI. Capability codes are `RES` for resident work, `SES` for sessions and `UI` for interaction. Add a new code to `spec-ctx.toml` with the change that introduces it. Use `REQ-CAP-001` and `SCN-CAP-001-1` as patterns. Use `Refs:` for explicit links. Link code with `// Implements: REQ-CAP-001` and tests with `// Covers: REQ-CAP-001` and their scenario IDs.

Write `WHEN` for the trigger and `THEN` for a result a test can observe. Include quantity, unit, workload, percentile and scope when specifying a bound. Replace words like “fast” with a measurable threshold. Use the [session delta](../openspec/changes/001-resident-sessions/specs/sessions/spec.md) and [tasks](../openspec/changes/001-resident-sessions/tasks.md) as working examples.

Run a consistency pass before implementation. Find contradictory terms, orphan scenarios, unspecified failure states and thresholds that differ between documents. Use the requirement as the authority for the number. Move repeated explanation to the relevant guide and link it.
