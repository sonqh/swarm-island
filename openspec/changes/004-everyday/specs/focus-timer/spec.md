## Purpose

Time one focus session or break without a window.

## ADDED Requirements

### Requirement: REQ-TIMER-001 One timer

The app SHALL run at most one timer. The user can start, pause, resume and end it, undo the end, and dismiss a finished timer. A finished Focus timer offers a break of 5 minutes. The timer ends once.

#### Scenario: SCN-TIMER-001-1 Pause and resume

- **WHEN** a timer with 10 minutes left is paused for an hour and then resumed
- **THEN** it ends 10 minutes after the resume

#### Scenario: SCN-TIMER-001-2 Undo

- **WHEN** the user ends a running timer and selects Undo before its original end time
- **THEN** the timer continues to the same end time

#### Scenario: SCN-TIMER-001-3 Late undo

- **WHEN** the user selects Undo after the original end time
- **THEN** no timer starts and the screen says that the end time has passed

### Requirement: REQ-TIMER-002 Correct end

A running timer SHALL end within 1 second of its end time, or at the first wake after that time. It uses one deadline and no repeating timer. The visible countdown updates only while the Timer screen is open.

#### Scenario: SCN-TIMER-002-1 Sleep

- **WHEN** the Mac sleeps before the end time and wakes 20 minutes after it
- **THEN** the timer is finished at the wake, with the original end time on screen

#### Scenario: SCN-TIMER-002-2 Closed island

- **WHEN** a 25 minute timer runs with the island closed
- **THEN** the store changes its state only at the start and at the end

### Requirement: REQ-TIMER-003 Custom time

A custom timer SHALL accept whole minutes from 1 to 180. Any other input keeps the Start button disabled and names the range.

#### Scenario: SCN-TIMER-003-1 Limits

- **WHEN** the user enters 0, 181, 1.5 or a letter
- **THEN** Start is disabled and the text "From 1 to 180 minutes" is visible
