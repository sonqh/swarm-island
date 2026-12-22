# Tasks

Start after change 005 is archived. If the owner has no developer account yet, do 1.1, 1.3 and 2.1, use the app with a local signature, and leave the rest open. Change 007 can start then.

## 1. Build

- [ ] 1.1 Write the entitlements and the release script with `--dry-run` from D1 and D2. Test the three early stops with a temporary Git repository in `scripts/release.test.mjs`. [REQ-REL-001] Verify: `node --test scripts/release.test.mjs`
- [ ] 1.2 Run the full script once with the certificate of the owner. The owner starts it. Record the output without names and IDs in `docs/verification/006-release.md`. [REQ-REL-001] Verify: `node scripts/check-record.mjs docs/verification/006-release.md signed notarized stapled second-mac-first-start calendar-permission-kept`
- [ ] 1.3 Write the version request from D3 with a fake URL protocol. Test the version order, a bad tag, a foreign URL, a timeout and an offline Mac. [REQ-REL-002] Verify: `bash scripts/test.sh --filter UpdateCheckTests`

## 2. Acceptance

- [ ] 2.1 Write the everyday suite from D4. It exits with an error when a measurement is missing. [REQ-RES-003] Verify: `bash Benchmarks/run.sh --suite everyday --self-test`
- [ ] 2.2 Run the suite on the Mac and record the results. [REQ-RES-003] Verify: `node scripts/check-record.mjs docs/verification/006-performance.md idle-cpu idle-memory open-click-p95 open-shortcut-p95 lifecycle-1000`
- [ ] 2.3 The owner uses the app for five workdays and records them as in D5. Update `README.md` with the download and the first steps. [REQ-RES-003] [REQ-REL-001] Verify: `node scripts/check-record.mjs docs/verification/006-daily-use.md day-1 day-2 day-3 day-4 day-5`
