# What comes next, at the top of the screen

You are writing. A meeting starts in five minutes and music plays in a browser tab. A file has to go into a mail. An assistant waits for an answer in one of six terminal tabs. Each of these asks for a window. SwarmIsland shows the next one beside the camera and offers the one action that finishes it.

The first release runs on macOS 27 with Apple silicon. It needs no account, cloud service or AI model.

## Who uses it

| Person | Main use | Must work without |
| --- | --- | --- |
| Someone who writes, plans and meets | The next meeting, a focus timer, files between windows, pause music | Any AI tool, Terminal |
| Someone who works with Claude Code or Codex | Find out that a task waits and go to its tab | A change of the way they work in the tool |

A person without an assistant never sees an assistant feature outside Settings.

## What the first release does

1. **Next.** Home lists at most three items: the meeting that starts now, requests, failures, the next meeting and results.
2. **Meetings.** One Join button for the next event of the macOS calendar.
3. **Focus Timer.** 25 minutes, a break of 5, or a custom time.
4. **Shelf.** Hold up to four files at the notch and drag them out later.
5. **Music.** See the title and pause it, also for YouTube in Edge or Chrome.
6. **Assistants.** See which task needs you, read the question and open the right tab.

The [roadmap](roadmap.md) gives the order of the work.

## Principles

- **One next step.** A screen has at most one primary button. A row has at most one action.
- **Nothing moves under the pointer.** An open list keeps its order. News changes a count.
- **Honest text.** A button names what the click does. If the app is not sure, it says "may" or "How to find it".
- **Quiet by default.** The app takes the keyboard only after a click or the shortcut. It plays no sound and draws nothing between events.
- **The original tool decides.** Permissions, answers and files stay where they are.
- **Private when you share.** Private mode replaces each title, name and question with a general word.

## What each surface is for

| Surface | Opens with | Content |
| --- | --- | --- |
| Closed | Nothing to do | One activity in two small areas beside the camera, and the marker of the assistants |
| Peek | The pointer rests for 180 ms | What waits, the timer and the next meeting, in three lines |
| Message | A new request or result | The question or the result with one button, for a few seconds |
| Open | A click or ⌥Space | Home, and one screen for each feature |
| Menu bar | A click on the entry | The same content on a Mac without a camera housing |

## Not in the first release

- Weather, world clocks, notes, reminders and a camera check
- Messages about the charger or headphones
- An answer or an approval from the island
- Numbers for usage and cost
- Any call to an AI model

## How we decide that it works

The owner uses each step for five workdays. We count wrong meetings, late timers, changed files, missed requests, requests that were already answered, wrong tabs and lost keyboard focus. One of these stops the release until its cause is fixed. After the first release, ten other people try it with the [user trials](verification.md#trials-with-other-people).
