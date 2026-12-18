# ADR-003 Preserve the guarantees of each source

Status: proposed. Date: 2026-12-18.

Test real inputs before freezing the wire contract. A universal sequence would either exclude valid hook events or misrepresent receipt order as provider order. A per-provider UI would spread compatibility rules through the app.

Use versioned adapters in the existing Swift targets. Model execution, attention and confidence separately. Distinguish a signal, an authoritative snapshot and a live stream. Treat ordering, request identity and navigation as independent properties.

This choice adds fixtures and explicit uncertainty to the UI. It lets a developer use an incomplete source without granting it control. Revisit when a new provider cannot express its semantics through the [integration contract](../docs/integrations.md).
