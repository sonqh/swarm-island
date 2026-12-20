# SwarmIsland HTML prototype (v3)

Open `index.html` in a browser. No build step or server is needed. React and htm are bundled in `vendor/`, so the prototype works offline. The Inter font loads from Google Fonts when online and falls back to the system font.

This is a design prototype. It grants no implementation authority and is not part of the Swift app.

## Keyboard

| Key | Effect |
| --- | --- |
| ⌥Space | Open or close the island (configurable in Scenarios) |
| Escape | Close the island from any screen, including Timer, More, sheets and details. Focus returns to the previous app. |
| Back button or ⌘[ | Return to Home (or to More from a More sub-screen) |
| ⌥⇧P | Show prototype controls |

Escape still cancels an in-progress drag first, and it closes Settings or onboarding windows, which are separate from the island.

Some browsers reserve ⌘[ for history back. The page intercepts it only while the island is open.

## Third-party notices

- React 18.3.1 and ReactDOM 18.3.1, MIT License, Copyright (c) Meta Platforms, Inc. and affiliates.
- htm 3.1.1, Apache License 2.0, Copyright 2018 Google Inc.
