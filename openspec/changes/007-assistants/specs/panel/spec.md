## Purpose

Show the next action at the top of the screen without taking focus or drawing continuously.

## ADDED Requirements

### Requirement: REQ-UI-002 Safe selection

The list SHALL keep its order and the selected task while it is open. New tasks appear in a group at the end. Return acts only on the task that is selected on screen. If that task ends, Return does nothing until the user selects again.

#### Scenario: SCN-UI-002-1 New arrival

- **WHEN** a third session becomes urgent while the user highlights the second row
- **THEN** Return still targets the second row

#### Scenario: SCN-UI-002-3 Two ways to open

- **WHEN** the oldest wait has a unique verified destination
- **THEN** the user can reach it in at most two clicks or with the shortcut and Return

### Requirement: REQ-UI-004 Marker and counts

The marker beside the notch SHALL show the tasks in up to three groups: needs you, new results, working. Its number counts tasks, not requests. Without a connected provider or a task, no marker exists. The marker never moves under the pointer.

#### Scenario: SCN-UI-004-1 Counts

- **WHEN** one session has two open requests and another one has a possible request
- **THEN** the marker counts one task that needs you, and the list says "2 requests" and "May need you" in two rows

#### Scenario: SCN-UI-004-5 Read result

- **WHEN** a new result was fully in view in the open list for 1 second
- **THEN** it leaves the group of new results, and the marker follows

### Requirement: REQ-UI-005 First connection

The app SHALL work without any provider. Settings offers Connect for each installed provider and says what the app reads, what it stores and how to undo it. It asks separately for the short text. After setup it says "Waiting for the first event" until one arrives.

#### Scenario: SCN-UI-005-3 Unsupported version

- **WHEN** the installed version is older than the oldest tested one
- **THEN** Settings explains the limit and offers no Connect button

#### Scenario: SCN-UI-005-5 No provider

- **WHEN** neither tool is installed
- **THEN** no assistant text appears outside Settings

### Requirement: REQ-UI-011 Messages

A new request SHALL open a message for 7 seconds and a new result for 5.2 seconds. A resting pointer holds it. A request replaces a result, never the reverse. The message shows the question or the result, the provider, the project and one button. It never takes the keyboard.

#### Scenario: SCN-UI-011-1 Quiet moments

- **WHEN** a request arrives in Quiet mode, on a locked screen, during a drag, with the island open, or in a joined meeting
- **THEN** only the marker changes

#### Scenario: SCN-UI-011-2 Focus session

- **WHEN** a Focus timer runs and one task finishes and another one asks a question
- **THEN** a message appears for the question only

#### Scenario: SCN-UI-011-3 Answered elsewhere

- **WHEN** the request closes while its message is visible
- **THEN** the message closes without a click

#### Scenario: SCN-UI-011-4 Together

- **WHEN** two tasks finish within the same 5.2 seconds
- **THEN** one message says that two tasks finished and its button is Show
