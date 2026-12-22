## 1. Trial

- [ ] 1.1 Run the first trial in a sandboxed app and record the result in `docs/verification/090-app-store.md`. [REQ-DIST-001] [REQ-DIST-002] [REQ-DIST-004] Verify: `node scripts/check-record.mjs docs/verification/090-app-store.md claude-plugin codex-plugin panel-shortcut extension-edge extension-chrome open-apps`

## 2. Edition

- [ ] 2.1 Add a build configuration with the App Sandbox. Test that setup and quit leave no file or process behind. [REQ-DIST-001] Verify: `bash scripts/test.sh --filter SandboxTests`
- [ ] 2.2 Add the loopback listener. Test a missing token, a revoked source and the frame limits. [REQ-DIST-002] Verify: `bash scripts/test.sh --filter LoopbackTests`
- [ ] 2.3 Limit terminal routes and test the text that names the project. [REQ-DIST-003] Verify: `bash scripts/test.sh --filter StoreRouteTests`
- [ ] 2.4 Add the browser extension and test the state without it. [REQ-DIST-004] Verify: `bash scripts/test.sh --filter WebPlayerTests`
