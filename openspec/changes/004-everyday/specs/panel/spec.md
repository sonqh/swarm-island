## Purpose

Hide personal text on every surface while Private mode is on.

## MODIFIED Requirements

### Requirement: REQ-UI-007 Private, Quiet and locked

Private mode SHALL replace personal text with a generic label on every surface and in VoiceOver. Quiet mode and a locked screen stop messages. Lock closes the island and hides its content. Unlock returns the closed island.

#### Scenario: SCN-UI-007-1 Lock while open

- **WHEN** the screen locks with the island open and later unlocks
- **THEN** the island is closed and no earlier content is visible

#### Scenario: SCN-UI-007-2 Private mode

- **WHEN** Private mode is on and a surface has a personal title
- **THEN** the title and its accessibility label contain only the generic label
