# One step runs a folder of checks

## Context

The workflow has a fixed list of steps, and `scripts/hosted-mac.mjs` reads a step by its name.

## Decisions

- D1 **The step.** Add the step "Checks of the epic" after "Check the app" in `.github/workflows/swift.yml`. It runs `bash scripts/checks.sh`. The runner starts each `scripts/checks/*.sh` in the order of the names, prints the name first, and goes on after a failure. At the end it exits with 1 if one check failed, and names each failed check. An empty folder prints "no check" and exits with 0. Refs: REQ-REL-003, REQ-RES-003
- D2 **Contract of a check.** A check takes no argument, starts in the root of the repository, leaves the working tree as it was, and ends within three minutes. It reads no secret. Exit code 0 is the only pass. Refs: REQ-REL-003, REQ-RES-003

## Lanes

- **What must finish first?** This change, before 009 and 011.
- **Which groups are independent?** There is one group.
- **Who owns a shared file?** This change alone edits `.github/workflows/swift.yml`.
- **Is one group enough?** Yes.

## Risks / Trade-offs

- Each push now runs these checks too. If they add more than three minutes, stop and ask the owner.
