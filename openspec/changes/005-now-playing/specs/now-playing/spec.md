## Purpose

Control the current player without a search for its window.

## ADDED Requirements

### Requirement: REQ-MEDIA-001 Current player

While the music feature is on, Home SHALL show the title, the artist or channel and the app of the current player. It shows no line when no player reports a title. Private mode shows "Playing in Edge" in place of the text of a browser.

#### Scenario: SCN-MEDIA-001-1 Browser video

- **WHEN** a video plays in Edge
- **THEN** the line shows the title, the channel and "Edge" and never the name of a helper process

#### Scenario: SCN-MEDIA-001-2 Player ends

- **WHEN** the player quits
- **THEN** the line and the music symbol disappear with the next update

#### Scenario: SCN-MEDIA-001-3 Private mode

- **WHEN** Private mode is on and a video plays in Chrome
- **THEN** neither the title nor the channel is on screen, in VoiceOver or in a log

### Requirement: REQ-MEDIA-002 Controls

The app SHALL offer only the controls that the player reports as enabled. A click sends one command. The state on screen changes only with the next update from the player. Without an update within 1500 ms the line says that the player did not respond.

#### Scenario: SCN-MEDIA-002-1 No Previous

- **WHEN** a player reports Play, Pause and Next only
- **THEN** no Previous button exists

#### Scenario: SCN-MEDIA-002-2 No response

- **WHEN** the user presses Pause and no update arrives
- **THEN** after 1500 ms the line says "Edge did not respond", offers Open Edge and sends no second command

#### Scenario: SCN-MEDIA-002-3 Fast clicks

- **WHEN** the user presses Pause twice within 200 ms
- **THEN** one command runs and the second click has no effect until an update or the time limit

### Requirement: REQ-MEDIA-003 One helper process

The app SHALL run at most one adapter process, and only while the feature is on and the screen is unlocked. It reads changes and never polls. The process ends when the feature goes off, the screen locks or the app quits.

#### Scenario: SCN-MEDIA-003-1 Switch off

- **WHEN** the user turns music off
- **THEN** the process ends within 1 second and no music text stays in memory

#### Scenario: SCN-MEDIA-003-2 App crash

- **WHEN** the app is killed while a video plays
- **THEN** the adapter process ends at the latest with the next player update

#### Scenario: SCN-MEDIA-003-3 Large output

- **WHEN** one line of output is longer than 256 KiB
- **THEN** the app drops the line, stops the process and handles this as a failure

### Requirement: REQ-MEDIA-004 Failure

After a failure the app SHALL start the process again after 3 seconds and then after 7 seconds. After the third failure in a row it hides music and explains this in Settings. Every other feature continues.

#### Scenario: SCN-MEDIA-004-1 Third failure

- **WHEN** the process ends three times before its first valid line
- **THEN** no further start happens until the user selects Try again or restarts the app

#### Scenario: SCN-MEDIA-004-2 Recovery

- **WHEN** a restarted process delivers a valid line
- **THEN** the count of failures returns to zero
