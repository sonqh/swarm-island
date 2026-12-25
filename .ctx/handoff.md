# Handoff
change: 004-everyday
current: none
base: none
as_of: 2026-12-23T01:19:21.637Z
done:
- 004/1.1
- 004/1.2
- 004/2.1
- 004/2.2
- 004/2.3
- 004/3.1
- 004/3.2
- 004/3.3
- 004/3.4
- 004/4.1
- 004/4.2
- 004/4.3
- 004/4.4
- 004/5.1
- 007/1.1
reopened:
open_questions:
- Q5 Plan for the signed download: a release script, an update check on request, measurements and five workdays of use. Two tasks need a paid Apple Developer account. Approve to start? (task 006-direct-release, 2026-12-22)
- Q8 Deferred by the owner on 2026-12-23, not a blocker: measure 30 idle minutes with the features of change 004 on, with the limits of docs/performance.md. Task 006/2.2 can do it. When? (task none, 2026-12-23)
- Q9 One step on the hosted Mac runs each check in scripts/checks. Part of the release epic in 006. Approve to start? (task 008-hosted-checks, 2026-12-25)
- Q10 A script turns a tag into a checked archive. Part of the release epic in 006. Approve to start? (task 009-release-script, 2026-12-25)
- Q11 The menu gets Check for Updates, with one request to GitHub after a click. Part of the release epic in 006. Approve to start? (task 010-update-check, 2026-12-25)
- Q12 A suite measures the release build and fails for a missing value. Part of the release epic in 006. Approve to start? (task 011-everyday-suite, 2026-12-25)
resolved:
- Q1 Review the resident session path and budgets before starting implementation. (task 001-resident-sessions, 2026-12-17) answer: Owner approved the resident session path and budgets on 2026-12-20. Provider versions, hook changes and usage budget for the M0 trial still need separate approval.
- Q2 Plan for the app shell: a SwiftPM package, one store with one deadline, the notch panel, the shortcut, the menu bar, Settings and a local app bundle. It has 12 tasks and adds no dependency. This also accepts points 2 and 3 of ADR-008. Approve to start? (task 003-app-shell, 2026-12-22) answer: Owner approved the plan for change 003 on 2026-12-22, with points 2 and 3 of ADR-008. The plans for 004 to 007 stay open.
- Q3 Plan for the everyday features: Next, Focus Timer, Shelf with 4 files in memory, and Meetings with a Join button. It asks for calendar access on a click. Weather, clocks, notes, the camera check and charger messages stay out. Approve to start? (task 004-everyday, 2026-12-22) answer: The owner approved plan 004 in the project chat on 2026-12-22: "duyệt".
- Q4 Plan for music: first a trial with YouTube in Edge and Chrome on the Mac of the owner, then one adapter process from vendored BSD code. The trial stops the change if Pause does not work. Approve to start? (task 005-now-playing, 2026-12-22) answer: Owner approved the plan for change 005 on 2026-12-23 in the project chat with "Ok đồng ý", in answer to the question about three points: no limit of one Swift thread, at most three agents, and plan 005. The Swift code still waits for the trial 005/1.1. The plan for 006 stays open.
- Q6 New plan for the assistants, last in the first release: the trial with the scope approved on 2026-12-22, then the hook helper, the marker, messages, the exact terminal tab and setup. Snapshots, streams and reserved slots left the earlier plan. Approve to start? (task 007-assistants, 2026-12-22) answer: Owner approved the plan for change 007 on 2026-12-22, with the foreground check of PR 9. The plans for 004, 005 and 006 stay open.
- Q7 Add task 2.6 to the approved plan: a tool that drives the real app, with Accessibility and Screen Recording for the terminal of the owner? (task 003-app-shell, 2026-12-22) answer: Owner agreed on 2026-12-22. The app itself never asks for these permissions.
next: 004/5.2  Try the features on the Mac and record one row per key in `docs/verification/004-everyday.md`. Use a test calendar for the meetings.
evidence: 15 task(s), 15 command, 0 manual
