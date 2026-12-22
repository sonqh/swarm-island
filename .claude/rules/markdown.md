---
paths:
  - "**/*.md"
---

# Markdown rules

- Write in English with short sentences and common words. Answer the question of the reader first. `docs/writing.md` has the full rules.
- Run `python3 ../ste-humanize-skill/scripts/lint.py <files>` after each edit. CI fails on a hard finding.
- In `spec.md`, a requirement has at most 500 characters, one SHALL sentence and at least one scenario that a test can observe.
- In `design.md`, a decision is one bullet `- D1 **Name.** …` without a blank line inside, also in its code block. `scripts/lint-rules.mjs` finds one.
- In `tasks.md`, a task is one line with its files, its decisions, its requirement IDs and one `Verify` command.
- Run each command once before you write it in a document.
- Do not repeat a rule in a second document. Link to its owner.
- Do not name a competing app in this repository.
