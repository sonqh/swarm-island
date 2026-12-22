## Purpose

Hold a few files at the notch while the user changes windows.

## ADDED Requirements

### Requirement: REQ-SHELF-001 References only

Shelf SHALL hold at most four references to local files or folders, in memory only. It never copies, moves, renames, changes or uploads an original. A file that is already on Shelf is not added twice.

#### Scenario: SCN-SHELF-001-1 Too many files

- **WHEN** Shelf has three files and the user drops two new ones
- **THEN** nothing is added and the message says that Shelf holds four files

#### Scenario: SCN-SHELF-001-2 Same file again

- **WHEN** the user drops one new file and one that is already on Shelf
- **THEN** one file is added and the message names one that was already there

#### Scenario: SCN-SHELF-001-3 Not a local file

- **WHEN** the user drops an image from a web page, which is only a file promise
- **THEN** nothing is added, no file is written and the message says that Shelf takes only files on this Mac

### Requirement: REQ-SHELF-002 Drop target

A file drag over the island SHALL open one drop target without taking the keyboard. The target closes when the drag leaves or ends. A drag that Shelf started never opens the target.

#### Scenario: SCN-SHELF-002-1 Drag passes

- **WHEN** a file drag enters and leaves the island without a drop
- **THEN** the island returns to its previous state and Shelf is unchanged

### Requirement: REQ-SHELF-003 Unavailable file

The app SHALL check a file only when Shelf opens and just before use. A missing file keeps its row with the reason and a Remove button. No action runs with an unavailable file in the selection.

#### Scenario: SCN-SHELF-003-1 Renamed file

- **WHEN** the original was renamed in the same folder
- **THEN** Shelf shows the new name and the file still works

#### Scenario: SCN-SHELF-003-2 Missing original

- **WHEN** the original no longer exists and the user opens Shelf
- **THEN** the row says that the file was moved or is gone, and Copy and Share are disabled while it is selected

### Requirement: REQ-SHELF-004 Use and removal

The user SHALL be able to drag files out, copy them, share them and show them in Finder. A use keeps the reference on Shelf. Remove affects only the reference and offers Undo until Shelf changes or closes.

#### Scenario: SCN-SHELF-004-1 Paste in Finder

- **WHEN** the user selects two files, presses Copy and pastes in a Finder folder
- **THEN** Finder copies both files and the originals are unchanged

#### Scenario: SCN-SHELF-004-2 Remove and undo

- **WHEN** the user removes the second of three files and selects Undo
- **THEN** the file returns to the second position
