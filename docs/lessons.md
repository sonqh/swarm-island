# Lessons

This table is the memory of the project for mistakes. An agent reads it before a task and adds to it after a mistake. [Work with agents](agents.md#learn-from-each-mistake) explains the loop.

| Mistake | Seen in | Level | Guard |
| --- | --- | --- | --- |
| A test command passed although its filter matched no test | PR 2 | test | `scripts/test.sh` |
| The plan took the same process and terminal device as proof that the assistant has the keyboard, but Ctrl-Z gives it to the shell | 007/D10 | judgment | Before a design sends the user to another program, check who gets the next key in each state of that program |
| A Markdown file with a hard finding reached CI | PR 4 | lint | `.claude/hooks/after-edit.sh` runs the linter after each edit |
| A guide contained a command that does not run | PR 5 | judgment | Run each command once before you write it in a document |
| A stacked PR showed a false conflict after its base was merged | PR 5 | judgment | Merge `main` into the stacked branch as soon as its base is merged |
| A log filter lost the compiler error, because the compiler prints colors | PR 7 | test | `scripts/hosted-mac.test.mjs` |

## How to read a row

- `Seen in` lists each task or PR where it happened, with commas. Add to an old row before you write a new one.
- `Level` is `architecture`, `type`, `lint`, `test`, `judgment` or `open`. The first four stop the mistake without a reader. `open` means that nobody has chosen a guard yet.
- `Guard` names the file that stops it, in backticks. For `judgment` it has one short instruction.

`node scripts/lint-rules.mjs` fails when a mistake happened twice and its level is still `judgment` or `open`. It also fails when a guard does not exist. Delete a row when its mistake can no longer happen.
