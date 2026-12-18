# ADR-001 Event driven resident runtime

Status: accepted. Date: 2026-12-17.

A MacBook may run this app for an entire workday. No app feature may depend on polling or regular system access. Every subscription has a single owner, an explicit release event and a bounded amount of retained state. A hidden surface must stop drawing.

Polling detects missing events by spending energy while idle. We choose push events and explicit recovery. A disconnected producer may leave a session unknown. Show that state honestly. Revisit a provider when it offers a notification or request API with documented delivery guarantees. Verify changes with the device protocol.
