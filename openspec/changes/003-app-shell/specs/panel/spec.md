## Purpose

Show the next action at the top of the screen without taking focus or drawing continuously.

## ADDED Requirements

### Requirement: REQ-UI-001 Presentation

The island SHALL have exactly one state: closed, Peek or open. A pointer that rests on the closed island for 180 ms opens Peek. A click or the shortcut opens Home. Escape closes the island. Peek, messages and drop targets never take the keyboard.

#### Scenario: SCN-UI-001-1 Brief hover

- **WHEN** the pointer leaves after 179 ms
- **THEN** the hover deadline is cancelled and the island stays closed

#### Scenario: SCN-UI-001-4 Dwell

- **WHEN** the pointer rests on the closed island for 180 ms
- **THEN** Peek opens and the previous window still receives typing

#### Scenario: SCN-UI-001-5 Resting pointer

- **WHEN** the island closes while the pointer is on it
- **THEN** Peek does not open again until the pointer leaves and returns

### Requirement: REQ-UI-003 Screen changes

The app SHALL show the island on one screen only. It uses the screen with a camera housing. Without one, or when the geometry is unknown, it uses the menu bar. A screen change cancels pending hover work and recomputes the position once.

#### Scenario: SCN-UI-003-1 Disconnect

- **WHEN** the active screen disconnects during a hover deadline
- **THEN** no orphan panel appears and the remaining screen offers the menu bar entry

#### Scenario: SCN-UI-003-3 Reduced effects

- **WHEN** Reduce Motion and Increase Contrast are on
- **THEN** the island changes size without animation and every button has a visible border

#### Scenario: SCN-UI-003-5 Unknown geometry

- **WHEN** a screen reports a top inset but no areas beside the camera
- **THEN** the app uses the menu bar and draws nothing at the camera

### Requirement: REQ-UI-006 Keyboard path

Every action in the island SHALL work with the keyboard. After the island closes, the window that had the keyboard before has it again. The app never becomes the active application when the island opens or closes.

#### Scenario: SCN-UI-006-1 Open and close

- **WHEN** the user types in an editor, presses the shortcut, presses Escape and types again
- **THEN** the second text appears in the same editor field

#### Scenario: SCN-UI-006-2 Click outside

- **WHEN** the island is open and the user clicks another window
- **THEN** the island closes and that window keeps the keyboard

#### Scenario: SCN-UI-006-3 Shortcut in use

- **WHEN** macOS refuses the shortcut because another app owns it
- **THEN** Settings names the conflict and offers the other shortcut, and the menu bar entry still opens the island

### Requirement: REQ-UI-007 Private, Quiet and locked

Private mode SHALL replace personal text with a generic label on every surface and in VoiceOver. Quiet mode and a locked screen stop messages. Lock closes the island and hides its content. Unlock returns the closed island.

#### Scenario: SCN-UI-007-1 Lock while open

- **WHEN** the screen locks with the island open and later unlocks
- **THEN** the island is closed and no earlier content is visible

#### Scenario: SCN-UI-007-2 Private mode

- **WHEN** Private mode is on and a surface has a personal title
- **THEN** the title and its accessibility label contain only the generic label

### Requirement: REQ-UI-008 Menu bar entry

The app SHALL always keep one menu bar entry. A click opens the same content as the island. A right click opens a menu with Settings, Private mode, Quiet mode and Quit.

#### Scenario: SCN-UI-008-1 No camera housing

- **WHEN** the user clicks the entry on a screen without a camera housing
- **THEN** the panel opens below the entry with the same content and keyboard behavior

#### Scenario: SCN-UI-008-2 Quit

- **WHEN** the user selects Quit
- **THEN** the process ends within 1 second and leaves no child process

### Requirement: REQ-UI-009 Legibility

Text in the island SHALL have a contrast ratio of at least 4.5 to 1. A control is at least 28 points high. Every control has an accessibility label. Meaning never depends on color or hover alone.

#### Scenario: SCN-UI-009-1 Larger text

- **WHEN** Larger text is on and a title is longer than the row
- **THEN** the text wraps or ends with an ellipsis, and no text crosses the camera or covers a button

#### Scenario: SCN-UI-009-2 Token contrast

- **WHEN** the test computes the contrast of every text color on every background it is used on
- **THEN** each pair is at least 4.5 to 1

### Requirement: REQ-UI-010 Settings

Settings SHALL store only preferences. A change takes effect at once and survives a restart. Unreadable stored data falls back to the defaults without an alert.

#### Scenario: SCN-UI-010-1 Damaged data

- **WHEN** the stored settings contain invalid JSON
- **THEN** the app starts with the defaults and the next change replaces the damaged data

#### Scenario: SCN-UI-010-2 Login item

- **WHEN** the user turns on Open at login and macOS needs approval
- **THEN** Settings shows that state and a button that opens Login Items
