# SwarmIsland

A Dynamic Island for the MacBook notch, designed for developers who run Claude Code and Codex side by side.

SwarmIsland will tell you which coding sessions need attention and take you back to the right terminal pane. A menu bar shortcut will work on displays without a notch.

**Design stage.** There is no app to install yet. The [first milestone](docs/feasibility.md) will test both CLIs and tmux on a Mac before we settle the event format.

## What the first release will do

- Group requests by session. Distinguish a possible wait from a request with proof from the provider.
- Keep your selection stable while other agents finish. Press Return to open a known pane. If the link is uncertain, read the instructions instead.
- Keep session metadata in memory. Leave permission decisions in the original tool.
- Stay idle between events. The app will use no background polling, continuous animation or model calls.

## Explore the design

| Start here | What to look for |
| --- | --- |
| [Product](docs/product.md) and [roadmap](docs/roadmap.md) | The first workflow and the conditions for adding controls |
| [Architecture](docs/architecture.md) and [integrations](docs/integrations.md) | How to connect a provider without granting it authority |
| [Resource budgets](docs/performance.md) | How to measure the app and its effect on the CLI |
| [Change 001](openspec/changes/001-resident-sessions/proposal.md) | Requirements, scenarios and planned work for M0 through M3 |
| [Contributing](CONTRIBUTING.md) | How to write, review and test a change |

## Check the design

Use Node 22 or later for these development tools. Run the commands from the repository root.

```sh
npx -y spec-ctx@0.8.0 next --json
npx -y spec-ctx@0.8.0 context 001/1.1
npx -y spec-ctx@0.8.0 gate --strict
npx -y @fission-ai/openspec@2.2.0 validate --all --strict
```

The [workflow](.github/workflows/specs.yml) checks Markdown, feedback drafts and the plan. Open tasks defer coverage. See [verification](docs/verification.md) for the evidence a release needs.

## License

[MIT](LICENSE)
