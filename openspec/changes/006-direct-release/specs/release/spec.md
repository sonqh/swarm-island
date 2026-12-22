## Purpose

Give people a download that macOS trusts and an update check that they control.

## ADDED Requirements

### Requirement: REQ-REL-001 Trusted download

A public build SHALL have a Developer ID signature, the hardened runtime and a stapled notarization ticket. The release script stops at the first failed check and publishes nothing by itself.

#### Scenario: SCN-REL-001-1 First start

- **WHEN** a person downloads the archive with a browser on another Mac without a network connection after the download
- **THEN** the app opens after the normal question for downloaded apps and shows no malware warning

#### Scenario: SCN-REL-001-2 Unsigned part

- **WHEN** one nested binary has no valid signature
- **THEN** the script exits with an error that names the file and creates no archive

#### Scenario: SCN-REL-001-3 Uncommitted change

- **WHEN** the working tree has a change or the tag does not match the version in the plist
- **THEN** the script stops before the build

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
