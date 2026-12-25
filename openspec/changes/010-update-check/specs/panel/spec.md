## MODIFIED Requirements

### Requirement: REQ-UI-008 Menu bar entry

The app SHALL always keep one menu bar entry. A click opens the same content as the island. A right click opens a menu with Settings, Check for Updates, Private mode, Quiet mode and Quit.

#### Scenario: SCN-UI-008-1 No camera housing

- **WHEN** the user clicks the entry on a screen without a camera housing
- **THEN** the panel opens below the entry with the same content and keyboard behavior

#### Scenario: SCN-UI-008-2 Quit

- **WHEN** the user selects Quit
- **THEN** the process ends within 1 second and leaves no child process
