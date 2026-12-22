## Purpose

Answer one question first: what comes next?

## ADDED Requirements

### Requirement: REQ-HOME-001 Next order

Next SHALL show at most three items. The order is: a meeting that starts within 2 minutes, requests with the oldest first, possible requests, failed tasks, the next meeting, new results. The next meeting always has a place. A tie uses the item ID.

#### Scenario: SCN-HOME-001-1 Busy moment

- **WHEN** four requests wait and the next meeting starts in 40 minutes
- **THEN** Next shows the two oldest requests and the meeting

#### Scenario: SCN-HOME-001-2 Meeting about to start

- **WHEN** a request waits and a meeting starts in 119 seconds
- **THEN** the meeting is the first item

#### Scenario: SCN-HOME-001-3 Nothing

- **WHEN** no item exists
- **THEN** Next shows "Nothing needs you" and no empty row

### Requirement: REQ-HOME-002 Stable list

The app SHALL choose the items of Next when Home opens and keep the same rows in the same order until Home closes. An item that is no longer valid keeps its row, says why and loses its button.

#### Scenario: SCN-HOME-002-1 New item

- **WHEN** a new item with a higher rank arrives while Home is open
- **THEN** no row moves and the new item appears at the next opening of Home

#### Scenario: SCN-HOME-002-2 Ended item

- **WHEN** the meeting in the list ends while Home is open
- **THEN** its row says "Ended" and has no button

#### Scenario: SCN-HOME-002-3 Calendar arrives

- **WHEN** the user allows the calendar while Home is open and the list has fewer than three items
- **THEN** the next meeting is added at the end

### Requirement: REQ-HOME-003 Closed island and Peek

The closed island SHALL show one activity. The order is: a finished timer, a meeting within 2 minutes of its start, a running timer, music. A choice in Settings wins while its activity exists. The activity never rotates. Peek names the activity and the next meeting.

#### Scenario: SCN-HOME-003-1 Timer and meeting

- **WHEN** a timer runs until 10:50 and a meeting starts at 10:30
- **THEN** the island shows the timer until 10:28, the meeting until it is joined or 10:35, and then the timer

#### Scenario: SCN-HOME-003-2 No activity

- **WHEN** no activity exists
- **THEN** the island has the size of the camera housing and draws nothing beside it

### Requirement: REQ-HOME-004 Short messages

A short message SHALL confirm an action of the user for 2400 ms without taking the keyboard. A second message replaces the first. No message covers an open island.

#### Scenario: SCN-HOME-004-1 Two actions

- **WHEN** the user drops a file and 1000 ms later drops another one
- **THEN** the second message stays for 2400 ms from the second drop

#### Scenario: SCN-HOME-004-2 Locked

- **WHEN** the screen locks while a message is visible
- **THEN** the message ends and does not return after unlock
