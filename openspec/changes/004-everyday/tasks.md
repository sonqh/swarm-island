# Tasks

Start after change 003 is archived. Each feature has a logic task, then a system task, then a screen. Add a scene to `Scenes.swift` for every new screen state and look at its image. Tag tests and types as in change 003.

## 1. Home

- [x] 1.1 Write the next list and the pinned list from D1 and D2. Test the order with made up candidates of every rank, the place of the meeting, ties and the append rule. [REQ-HOME-001] [REQ-HOME-002] Verify: `bash scripts/test.sh --filter NextListTests`
- [x] 1.2 Write the short message and the new mode order from D5 and D6. Test both scenarios and the frame of each new mode. [REQ-HOME-004] Verify: `bash scripts/test.sh --filter "HudTests|LayoutTests"`

## 2. Focus Timer

- [x] 2.1 Write the timer and its reducer from D7. Test pause, undo, a late undo, sleep past the end and one single finish. The work counter must show one deadline for a running timer. [REQ-TIMER-001] [REQ-TIMER-002] Verify: `bash scripts/test.sh --filter FocusTimerTests`
- [x] 2.2 Write the Timer screen from D8. Test the custom range, the keyboard path of the form and the text of each state in a 12 hour and a 24 hour locale. [REQ-TIMER-001] [REQ-TIMER-003] Verify: `bash scripts/test.sh --filter TimerViewTests`
- [x] 2.3 Write the activity and its closed and Peek views from D4, with the choice in Settings. Test the 10:28 to 10:35 example with a made up meeting. Extend Home with the tiles and the finished row from D3. [REQ-HOME-003] [REQ-TIMER-001] Verify: `bash scripts/test.sh --filter ActivityTests`

## 3. Shelf

- [x] 3.1 Write the Shelf state from D9 and the messages from D12. Test the limit, duplicates, a rejected drop, remove and undo at each position. [REQ-SHELF-001] [REQ-SHELF-004] Verify: `bash scripts/test.sh --filter ShelfTests`
- [x] 3.2 Write the file references from D9 with real files in a temporary folder. Test a rename, a move, a deletion, a folder without read permission and two hard links. [REQ-SHELF-001] [REQ-SHELF-003] Verify: `bash scripts/test.sh --filter FileReferencesTests`
- [x] 3.3 Write the drop target from D10. Test the pasteboard rules with a private `NSPasteboard`. [REQ-SHELF-002] [REQ-SHELF-001] Verify: `bash scripts/test.sh --filter DropTargetTests`
- [x] 3.4 Write the Shelf screen, the drag out, Copy, Share, Show in Finder and Remove from D11. Test the enabled state of each button and the pasteboard content after Copy. [REQ-SHELF-003] [REQ-SHELF-004] Verify: `bash scripts/test.sh --filter ShelfViewTests`

## 4. Meetings

- [x] 4.1 Write the choice of the meeting and the deadlines from D15. Test each limit and both scenarios for started and joined meetings. Test SCN-RES-001-3 with a hover, a timer and a meeting that wait together. [REQ-MEET-002] [REQ-MEET-004] [REQ-RES-001] Verify: `bash scripts/test.sh --filter MeetingsTests`
- [ ] 4.2 Write the join link rules from D16. Test each service, both look-alike hosts, `http`, a link with a password parameter and a note of 100 KB. [REQ-MEET-003] Verify: `bash scripts/test.sh --filter JoinLinksTests`
- [ ] 4.3 Write the calendar reader from D13 and D14 behind a protocol. Test the filters, the duplicate rule and 50 changes in a burst with a fake source. The real `EKEventStore` runs only in task 5.2. [REQ-MEET-001] [REQ-MEET-002] [REQ-MEET-004] Verify: `bash scripts/test.sh --filter CalendarReaderTests`
- [ ] 4.4 Write the meeting row, the access row and Today from D3 and D17. Test each row state, including Ended, Rejoin and access off. [REQ-MEET-001] [REQ-MEET-003] [REQ-HOME-002] Verify: `bash scripts/test.sh --filter MeetingViewTests`

## 5. Together

- [ ] 5.1 Write the private texts from D18 and use them in every view. [REQ-MEET-005] [REQ-UI-007] Verify: `bash scripts/test.sh --filter PrivacyTests`
- [ ] 5.2 Try the features on the Mac and record one row per key in `docs/verification/004-everyday.md`. Use a test calendar for the meetings. [REQ-HOME-001] [REQ-HOME-003] [REQ-TIMER-002] [REQ-SHELF-002] [REQ-SHELF-004] [REQ-MEET-001] [REQ-MEET-003] [REQ-MEET-004] [REQ-RES-001] Verify: `node scripts/check-record.mjs docs/verification/004-everyday.md timer-ends timer-over-sleep drop-from-finder drag-to-mail paste-in-finder airdrop-picker calendar-allow calendar-refuse join-zoom-or-meet moved-meeting private-mode idle-30-min-all-on`
