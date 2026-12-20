# SwarmIsland V4 review

The next preview should answer one question. Can someone keep writing in Pages, notice that an assistant finished and return to the right result?

Reviewed [V4 at fb6fbe4](https://github.com/sonqh/swarm-island/commit/fb6fbe40291b0405cfe08789db377a7d99862138) on 2026-12-20. The observations below come from the offline prototype with simulated assistants.

## What the user sees today

V4 records completion and updates a hidden live region. A person looking at the closed island gets no visible indication that work finished.

- When Claude finishes alone, the notch stays idle. Home says “Quiet”. The result sits inside the collapsed Recent section.
- When Claude needs an answer and Codex finishes, the island keeps the Claude request visible. There is no sign of the Codex result.
- When both finish during playback, the island returns to the song.

Keep the music and meeting controls on Home. People who never connect an assistant should see the same everyday experience.

## What to try in V4.1

| Moment | Proposed interaction |
| --- | --- |
| One task finishes | Briefly show the provider icon, a checkmark and “Codex finished”. Keep a small unread count after the message fades. |
| Several tasks finish together | Combine them into “3 tasks finished”. Count each completed turn once. |
| A task fails | Use a distinct warning symbol and “Claude task failed”. Offer a way to inspect the task. Silence or a lost connection alone cannot establish failure. |
| A meeting or request already needs attention | Keep its controls in place. Update the unread count without interrupting typing, dragging or sharing. |
| The user clicks the result indicator | Open Recent with the relevant results visible. Mark only viewed items as read. Keep the normal Home target separate. |

Keep the same path on screens without a notch. Quiet mode suppresses the brief message. Private mode hides names. Lock hides all details. A notification must never move focus, open a conversation by itself or approve a request.

## Small interaction fixes

- After Escape, a stationary pointer reopened Peek in about 185 ms. Wait for the pointer to leave and return.
- At 360 px with larger text, Back overlapped the camera by about one pixel. Use a labeled arrow when space is tight.
- A selected task could say “Done” under “Needs you”. Keep the row in place until the user moves on. Retire the old action so Return cannot open it by accident.

## Keep for implementation

At the session limit, a new session displaced an unanswered request. Child sessions could exceed the limit. Preserve pending work when capacity runs out.

A delayed Send action used a newly selected recipient in the same share sheet. Bind confirmation to the recipient and the files the user saw. Require a new confirmation if either changes.

The six earlier V3 defects passed their original scenarios. The V4 review also found timing differences in the browser harness and a Mac keyboard behavior that Linux could not verify. Keep those findings for engineering follow-up.

For this design round, demonstrate a single completion, a failure and competing activities. A short visual walkthrough is enough. Leave native performance measurements and M0 for a separate decision.
