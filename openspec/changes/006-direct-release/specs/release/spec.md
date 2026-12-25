## Purpose

Give people a download that macOS trusts and an update check that they control.

## ADDED Requirements

### Requirement: REQ-REL-001 Trusted download

A public build SHALL have a Developer ID signature, the hardened runtime and a stapled notarization ticket.

#### Scenario: SCN-REL-001-1 First start

- **WHEN** a person downloads the archive with a browser on another Mac without a network connection after the download
- **THEN** the app opens after the normal question for downloaded apps and shows no malware warning
