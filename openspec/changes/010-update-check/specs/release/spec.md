## Purpose

Give people a download that macOS trusts and an update check that they control.

## ADDED Requirements

### Requirement: REQ-REL-002 Update check on request

The app SHALL contact GitHub only after the user selects Check for Updates. The request contains no identifier. A newer version opens its release page in the browser. The app never downloads or installs a file.

#### Scenario: SCN-REL-002-1 No connection

- **WHEN** the request fails or takes longer than 10 seconds
- **THEN** the app says that it could not check and does not try again

#### Scenario: SCN-REL-002-2 Version order

- **WHEN** the installed version is 0.9.0 and the latest one is 0.10.0
- **THEN** the app reports a new version

#### Scenario: SCN-REL-002-3 Normal use

- **WHEN** the app runs for a day without a click on Check for Updates
- **THEN** the app opens no network connection
