# ADR-005 Keep a short assistant excerpt in memory

Status: accepted. Date: 2026-12-22.

"Claude needs your input" does not tell you if the answer takes five seconds or five minutes. The island must contain the question, the command or the result. The earlier rule kept all provider text out of the app, so the approved prototype could not become a native app.

The owner accepted this change on the condition that it costs little. The limits below hold about 0.6 MiB at worst, against an idle budget of 50 MiB. This is a calculation. Measure it in the idle and daily workloads.

## Decision

1. Accept two text fields from a hook. `excerpt` holds the question or the final answer, up to 1536 bytes of UTF-8. `command` holds one command that waits for permission, up to 4096 bytes.
2. Ask once per provider during setup. Without consent, the helper sends neither field and the island uses the generic wording.
3. The helper cuts a long excerpt at a character boundary and marks it as cut. It never cuts a command. It drops a command that is too long and reports that fact. The island then offers only the button that opens the original app.
4. Keep at most one excerpt per session and one command per live request. Replace the old text on a new event. Release it when the request closes, the session leaves the list, the provider disconnects, the user clears data or the app quits.
5. Never write either field to disk, logs, diagnostics, reports or evidence.
6. Hide both fields in Private mode and on the lock screen, including accessible labels.
7. Treat the text as plain text. It cannot select a destination, run, become a link or count as proof of a request.

User prompts, transcripts, file contents, command output and raw paths stay out. The app reads the two fields from the hook input. It never opens a transcript.

## Consequences

A command or an answer can contain a secret or a path. The app does not detect secrets. The user sees the same text in the original tool, and setup must state this risk.

We rejected a transcript reader because the provider writes that file late and the app would have to scan it. We also rejected a model that rewrites the text, because it would add work for each event.

Review this decision if the measured cost passes 1 MiB or if a provider removes the field from its hook. Approval from the island still needs ADR-002.
