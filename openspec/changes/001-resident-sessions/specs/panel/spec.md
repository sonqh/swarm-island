## Purpose

Display the next action without taking focus or drawing continuously.

## ADDED Requirements

### Requirement: REQ-UI-001 Presentation

The panel SHALL display only a static symbol and counts when collapsed. A 180 ms dwell opens a summary without taking key focus. Click or the configured shortcut opens the list. Escape closes it and restores prior focus.

#### Scenario: SCN-UI-001-1 Brief hover

- **WHEN** the pointer leaves after 179 ms
- **THEN** the hover task cancels and the panel stays collapsed

#### Scenario: SCN-UI-001-2 Keyboard path

- **WHEN** the user opens the list by shortcut, selects a row and presses Escape
- **THEN** the prior window has focus and no session action ran

### Requirement: REQ-UI-002 Safe selection

The panel SHALL keep the selected identity during new arrivals. Open a unique target only on explicit user action. Display resume instructions on an ambiguous match. Use text labels with status symbols.

#### Scenario: SCN-UI-002-1 New arrival

- **WHEN** a third session becomes urgent while the user highlights the second row
- **THEN** Return still targets the second row

#### Scenario: SCN-UI-002-2 Ambiguous match

- **WHEN** two windows match the selected provider without a unique session mapping
- **THEN** neither window receives a synthetic keystroke and the user sees instructions

### Requirement: REQ-UI-003 Display lifecycle

The app SHALL keep one active panel, fall back to the menu bar on missing geometry and cancel pending interaction on lock or display removal. Honor Reduce Motion, Reduce Transparency and a private display mode.

#### Scenario: SCN-UI-003-1 Disconnect

- **WHEN** the active display disconnects during a hover deadline
- **THEN** no orphan panel appears and the remaining screen offers the menu bar entry

#### Scenario: SCN-UI-003-2 Private presentation

- **WHEN** the user locks the screen with a detailed row open and later unlocks
- **THEN** the app returns collapsed and exposes no row details
