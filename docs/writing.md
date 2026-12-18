# Writing conventions

Use [ste-humanize](https://github.com/sonqh/ste-humanize-skill/blob/16e30f7831ce2b14b702e59cc6bfebf02f83c035/SKILL.md) whenever you write, edit or review Markdown. This includes agent instructions, PR templates and OpenSpec files. Regenerate files that tools own, such as `.ctx/handoff.md`.

1. Read the linked rules and the references for your page. Use the linked revision if your agent lacks the skill.
2. Identify the reader and their next action. Open with the answer they need.
3. Use Human mode for guides, decisions and PRs. Use Strict mode for procedures and instructions to agents.
4. Compare the result with the source. Preserve conditions, uncertainty, units and exceptions. Keep commands, IDs, link targets, front matter and OpenSpec keywords intact.
5. Run the linter on the draft and again after edits. Review advisory findings. Check the meaning yourself.

Use Python 3 and a separate checkout of the skill. Run these commands from the SwarmIsland root. Replace the example path with the files you edited.

```sh
git clone https://github.com/sonqh/ste-humanize-skill.git ../ste-humanize-skill
git -C ../ste-humanize-skill checkout --detach 16e30f7831ce2b14b702e59cc6bfebf02f83c035
python3 ../ste-humanize-skill/scripts/lint.py docs/writing.md
```

CI checks the prose on each PR. A hard finding fails the check. A passing result cannot tell you whether the text kept a safety condition.

## Markdown format

Use English for shared project documents, identifiers and code comments. Use Markdown with LF endings and one final newline. Use one H1 for standalone pages. Keep the required headings in templates and OpenSpec deltas. Use sentence case and short paragraphs. Leave a blank line around lists, tables and fenced blocks.

Use relative links, explicit code fence languages and dates in YYYY-MM-DD form. Prefer one observable claim per sentence. Explain a tradeoff where a future maintainer will need it.

## Source of truth

| Artifact | Question | Rule |
| --- | --- | --- |
| `README.md` | What can I try today? | Label planned behavior and link to its owner. |
| `proposal.md` | Why change this? | Describe the user problem, scope, success metric and exclusions. |
| `specs/<capability>/spec.md` | What must happen? | One SHALL statement per requirement. Include a failure or boundary scenario. |
| `design.md` | How does it work? | Name the state owner, inputs, limits, cancellation and recovery. Link decisions. |
| `tasks.md` | How do we prove it? | One outcome, one or more requirement IDs and an executable `Verify` command per line. |
| `decisions/ADR-NNN-<slug>.md` | Why this choice? | Record status, date, alternatives, consequences and a trigger to revisit. |
| `docs/verification/` | What happened? | Record revision, environment, command, sample count, result and unresolved gaps. |

## IDs and examples

Get the next IDs from the CLI. Capability codes are `RES` for resident work, `SES` for sessions, `UI` for interaction and `INT` for integrations. Add a new code to `spec-ctx.toml` with the change that introduces it. Use `REQ-CAP-001` and `SCN-CAP-001-1` as patterns. Use `Refs:` for explicit links. Link code with `// Implements: REQ-CAP-001` and tests with `// Covers: REQ-CAP-001` and their scenario IDs.

Write `WHEN` for the trigger and `THEN` for a result a test can observe. Include quantity, unit, workload, percentile and scope when specifying a bound. Replace words like “fast” with a measurable threshold. Use the [session delta](../openspec/changes/001-resident-sessions/specs/sessions/spec.md) and [tasks](../openspec/changes/001-resident-sessions/tasks.md) as working examples.

Run a consistency pass before implementation. Find contradictory terms, orphan scenarios, unspecified failure states and thresholds that differ between documents. Use the requirement as the authority for the number. Move repeated explanation to the relevant guide and link it.
