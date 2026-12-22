## Purpose

Bring the user into the next meeting with one click.

## ADDED Requirements

### Requirement: REQ-MEET-001 Consent

The app SHALL ask macOS for calendar access only after the user selects Show meetings. Without access every other feature works. The app never changes a calendar.

#### Scenario: SCN-MEET-001-1 Refused

- **WHEN** the user refuses access
- **THEN** Home names the place in System Settings and does not ask again

#### Scenario: SCN-MEET-001-2 First start

- **WHEN** the app starts for the first time
- **THEN** no permission prompt appears

### Requirement: REQ-MEET-002 Next meeting

The app SHALL pick the next meeting from the events of today and tomorrow. It ignores events that last all day, events that are cancelled and events that the user declined. The same event in two calendars counts once.

#### Scenario: SCN-MEET-002-1 Started meeting

- **WHEN** a meeting started 4 minutes ago and another one starts in 30 minutes
- **THEN** the started meeting is the next meeting until 5 minutes after its start

#### Scenario: SCN-MEET-002-2 Joined meeting

- **WHEN** the user joined a meeting that ends at 11:00
- **THEN** it stays the next meeting until 11:00 or until 2 minutes before another one starts

#### Scenario: SCN-MEET-002-3 Overlap

- **WHEN** two meetings start at the same time
- **THEN** the one with the smaller ID comes first and Today shows both

### Requirement: REQ-MEET-003 Join

Join SHALL open one https link from the event, and only when its host is on the list of known meeting services. An event without such a link offers View event. Nothing opens without a click.

#### Scenario: SCN-MEET-003-1 Unknown host

- **WHEN** the notes contain only a link to an unknown host
- **THEN** the row shows View event and no Join button

#### Scenario: SCN-MEET-003-2 Several links

- **WHEN** the URL field has a Zoom link and the notes have a Meet link
- **THEN** Join opens the Zoom link

#### Scenario: SCN-MEET-003-3 Look-alike host

- **WHEN** the link host is `zoom.us.example.com` or `notzoom.us`
- **THEN** the app treats it as an unknown host

### Requirement: REQ-MEET-004 Fresh without polling

The app SHALL read events only at the start, after a calendar change, after a wake, on a new day and after access changes. Between these moments it uses one deadline for the next start or end.

#### Scenario: SCN-MEET-004-1 Moved meeting

- **WHEN** a meeting moves from 10:30 to 11:00 in the calendar app
- **THEN** the app shows 11:00 after the change notification and shows no urgent state at 10:28

#### Scenario: SCN-MEET-004-2 Burst of changes

- **WHEN** 50 change notifications arrive within 1 second
- **THEN** the app reads the events at most twice

### Requirement: REQ-MEET-005 Private title

Private mode SHALL show "Meeting" in place of the title, the location and the notes.

#### Scenario: SCN-MEET-005-1 Shared screen

- **WHEN** Private mode is on
- **THEN** no title, location or note is present on screen or in VoiceOver, and Join still works
