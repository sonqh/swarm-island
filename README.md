# TurnPerch

TurnPerch is a native macOS app for people who run several coding sessions. See who needs an answer, return to the right window and get back to work. The panel stays quiet when nothing needs your attention.

**Design stage.** This repository defines the first release for Apple silicon on macOS 27. The first change covers a local event path, a small session list and a measurable idle state. The source folders mark planned targets. The application build starts with task 1.1.

## Read the plan

- [Product and interaction](docs/product.md) covers the path from an event to the next action.
- [Architecture](docs/architecture.md) defines module boundaries, event ordering and failure handling.
- [Resource budgets](docs/performance.md) defines the workloads and evidence required before release.
- [First change](openspec/changes/001-resident-sessions/proposal.md) links the requirements to the implementation plan.
- [Contributing](CONTRIBUTING.md) explains the branch, review and writing conventions.

## Check the design

Use Node 22 or later for the development tools. Run the commands in the repository root. The Mac app will have no dependency on these tools.

```sh
npx -y spec-ctx@0.8.0 context 001/1.1
npx -y spec-ctx@0.8.0 gate --strict
npx -y @fission-ai/openspec@2.2.0 validate --all --strict
```

The [design workflow](.github/workflows/specs.yml) runs the validators, [Markdown checks](docs/writing.md) and [feedback](docs/feedback.md) tests on pull requests and pushes to main. Open tasks defer the coverage check for their change. See [verification](docs/verification.md) for the distinction between a valid plan and evidence from a running build.

## License

[MIT](LICENSE)
