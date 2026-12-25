# Put the parts together and prove them on a Mac

## Context

The changes 009, 010 and 011 build the parts. This change tests them together and holds each step that needs the owner. The secrets stay in the keychain of the owner. No secret enters the repository, CI or a log.

## Goals / Non-Goals

**Goals:** one tested archive, and a record of the limits on real hardware.

**Non-Goals:** a release from CI, delta updates, support for Intel.

## Decisions

- D1 **Together.** The lead merges `main` after 009, 010 and 011 and runs all tests and the step "Checks of the epic" on that commit. Two green branches do not prove a green merge. The lead also moves the lessons from the three pull requests to `docs/lessons.md`, and updates `docs/roadmap.md` and `docs/parallel.md`. Refs: REQ-REL-001
- D2 **First real release.** The owner runs `scripts/release.sh` once with the certificate. A second Mac opens the downloaded archive without a network connection. The calendar permission stays after an update from an older build. Record the output without names and IDs. A rejection by Apple stops the release and returns to the owner. Refs: REQ-REL-001
- D3 **Five workdays.** The owner uses the build and notes each day: meetings joined, timers finished, files moved, and every surprise. One wrong meeting, late timer, changed original or stolen keyboard focus blocks the release. Refs: REQ-RES-003, REQ-REL-001

## Lanes

- **What must finish first?** The changes 009, 010 and 011.
- **Which groups are independent?** None. Group 2 needs the result of group 1.
- **Who owns a shared file?** The lead alone edits `docs/lessons.md`, `docs/roadmap.md`, `docs/parallel.md` and `README.md` in this epic.
- **Is one group enough?** No. Group 1 runs without the owner, and group 2 needs the Mac.

## Risks / Trade-offs

- Without an automatic updater some people stay on an old version. Review this after the first ten reports about a version that is already fixed.
- Change 005 adds a framework to the bundle later. Apple must accept that build again. If Apple rejects it, music leaves the build.
