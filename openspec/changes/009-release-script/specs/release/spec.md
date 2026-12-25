## Purpose

Give people a download that macOS trusts and an update check that they control.

## ADDED Requirements

### Requirement: REQ-REL-003 Release script

The release script SHALL stop at the first failed check. It publishes nothing by itself.

#### Scenario: SCN-REL-003-1 Unsigned part

- **WHEN** one nested binary has no valid signature
- **THEN** the script exits with an error that names the file and creates no archive

#### Scenario: SCN-REL-003-2 Uncommitted change

- **WHEN** the working tree has a change or the tag does not match the version in the plist
- **THEN** the script stops before the build
