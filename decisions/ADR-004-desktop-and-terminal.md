# ADR-004 One activity list across desktop and terminal

Status: proposed. Date: 2026-12-19.

Someone checking a report should not have to set up a terminal. Someone running ten agents needs exact keyboard navigation. Both need to know where a click leads.

Use one projection of the existing registry. Offer the strongest verified action the user permits. Put diagnostics behind Details. A separate expert mode would duplicate state, tests and onboarding. Requiring tmux would exclude desktop users. A second resident service would add idle work without proving a route.

Test the [daily workloads](../docs/performance.md) at 65 MiB for one to three active sessions and 100 ms p95 for opening the list. These new targets cover normal work between idle and heavy use. Retain every existing ceiling.

Cap enabled sources at 64 to match the row budget. Allow one pending snapshot per source. Avoid unbounded background subscriptions. Test each user group separately.

Revisit after M0 if no desktop app offers useful evidence without manual configuration. Review the targets with device traces before changing a limit. Keep unsupported actions off.
