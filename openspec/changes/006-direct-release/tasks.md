# Tasks

The lead does group 1 after 009, 010 and 011 are in `main`. Group 2 needs the owner's Mac. If the owner has no developer account yet, do 2.2 and leave the rest open.

## 1. Together

After: 009, 010, 011

- [ ] 1.1 Prove the merged code as D1 says. Move the lessons and update `docs/lessons.md`, `docs/roadmap.md` and `docs/parallel.md`. [REQ-REL-001] [REQ-RES-003] Verify: `node scripts/hosted-mac.mjs step "Checks of the epic"`

## 2. On the Mac

After: 1

- [ ] 2.1 Run the full script once with the certificate of the owner, as D2 says. The owner starts it. Record the output in `docs/verification/006-release.md`. [REQ-REL-001] Verify: `node scripts/check-record.mjs docs/verification/006-release.md signed notarized stapled second-mac-first-start calendar-permission-kept`

- [ ] 2.2 Run the suite of 011 on the Mac and record the results in `docs/verification/006-performance.md`. [REQ-RES-003] Verify: `node scripts/check-record.mjs docs/verification/006-performance.md idle-cpu idle-memory open-click-p95 open-shortcut-p95 lifecycle-1000`

- [ ] 2.3 The owner uses the app for five workdays and records them in `docs/verification/006-daily-use.md`, as D3 says. Update `README.md` with the download and the first steps. [REQ-RES-003] [REQ-REL-001] Verify: `node scripts/check-record.mjs docs/verification/006-daily-use.md day-1 day-2 day-3 day-4 day-5`
