# Tasks

Give each lesson in the text of the pull request. The lead adds it to `docs/lessons.md`.

## 1. Script

After: 008

- [x] 1.1 Write the steps of D1 and D2 in `scripts/release.sh`, and the tests of D4 in `scripts/release.test.mjs`. Test a dirty tree, a wrong tag, a wrong version, an unsigned nested binary, and a rejection by Apple. No case may leave an archive. [REQ-REL-003] Verify: `node --test scripts/release.test.mjs`

- [ ] 1.2 Add the dry run of D3 to `scripts/release.sh` and write `scripts/checks/release.sh`. [REQ-REL-003] Verify: `node scripts/hosted-mac.mjs step "Checks of the epic"`
