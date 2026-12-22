# SwarmIsland

SwarmIsland is a planned Mac app that lives beside the camera of a MacBook. It shows what comes next and offers the one action that finishes it. Join the meeting, pause the video, drop the file, or open the assistant that waits for you.

**There is no app to install yet.** The [prototype](prototype/README.md) runs in a browser and shows the approved design. The plans for the first release wait for the approval of the owner.

![Before and after views of a message, Home and Peek in the prototype](prototype/media/v5-before-after.jpg)

## What the first release will do

- List at most three next items, with the meeting that starts now at the top.
- Join the next meeting of the macOS calendar with one click.
- Time a focus session of 25 minutes, a break, or a custom time.
- Hold up to four files at the notch and drag them out later.
- Pause what plays, also YouTube in Edge or Chrome.
- Tell you when Claude Code or Codex needs you, and open the right tab. The decision stays in the original tool.

The app needs macOS 27 and Apple silicon. It has no account and calls no AI model. It does no work between events.

## Read the plan

| Page | What it answers |
| --- | --- |
| [Product](docs/product.md) | Who uses it and what is not included |
| [Roadmap](docs/roadmap.md) | The order of the work and when a step is done |
| [Architecture](docs/architecture.md) | The parts that every change shares |
| [Changes](openspec/changes/) | The requirements, the design and the tasks of each step |
| [Resource budgets](docs/performance.md) | The limits for CPU, memory and time |
| [Contributing](CONTRIBUTING.md) | How to write, review and test a change |

## Work on it

Set up a Mac with the [development guide](docs/development.md). These commands also run without a Mac. They need Node 22 or later.

```sh
npx -y spec-ctx@0.8.0 next --json
npx -y spec-ctx@0.8.0 context 003/1.1
npx -y spec-ctx@0.8.0 gate --strict
npx -y @fission-ai/openspec@2.2.0 validate --all --strict
```

## License

[MIT](LICENSE)
