## Purpose

Define the App Store edition without a change to the direct download.

## ADDED Requirements

### Requirement: REQ-DIST-001 Sandbox boundary

The App Store edition SHALL run in the App Sandbox with public APIs only. It SHALL leave provider settings, browser profiles and shared folders untouched.

#### Scenario: SCN-DIST-001-1 Connect a provider

- **WHEN** a user connects Claude Code from the setup screen
- **THEN** the app shows the plugin steps and no file outside its container changes

#### Scenario: SCN-DIST-001-2 Quit

- **WHEN** the user quits the app while a session runs
- **THEN** no SwarmIsland process remains and the provider keeps its normal prompts

### Requirement: REQ-DIST-002 Local listener

The listener SHALL accept loopback connections that present the token of an enabled source. It SHALL apply the frame and slot limits of the direct download.

#### Scenario: SCN-DIST-002-1 Missing token

- **WHEN** a local program connects without a valid token
- **THEN** the listener closes the connection before it reads the body and no row changes

#### Scenario: SCN-DIST-002-2 Revoked source

- **WHEN** the user disconnects a provider and its plugin still sends events
- **THEN** the listener refuses them and keeps every other source active

### Requirement: REQ-DIST-003 Available routes

The App Store edition SHALL offer only app activation and verified thread links. For a terminal session it SHALL name the project and the terminal app.

#### Scenario: SCN-DIST-003-1 Terminal session

- **WHEN** the user opens a request from a session in a terminal tab
- **THEN** the terminal app comes forward and the island names the project without a claim about the tab

### Requirement: REQ-DIST-004 Browser music

The App Store edition SHALL read web players only through a paired browser extension with access to named sites.

#### Scenario: SCN-DIST-004-1 No extension

- **WHEN** music plays in a browser without the extension
- **THEN** the island shows no music and Settings offers the install steps
