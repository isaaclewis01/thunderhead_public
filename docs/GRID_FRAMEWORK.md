# Thunderhead Grid Framework (v0.3 design proposal)

> Status: design blueprint. The Grid visual chassis is committed; the architecture below is not yet implemented.

## Purpose
Thunderhead is a local-first AI companion. The Grid is its original visual and organizational metaphor: a clear chassis around replaceable software components. No claim of sentience or autonomy is implied.

## Layered architecture
1. **Interface / Console:** terminal first, web UI later. Shows model status, explicit actions, and errors.
2. **Orchestrator / Engine:** routes messages, enforces permissions, manages session state, and records tool outcomes.
3. **Model adapter:** interchangeable Ollama-backed model configuration; model output is untrusted.
4. **Identity / Policy:** editable communication principles separated from code and secrets.
5. **Memory / Storage (planned):** opt-in local records with inspect, export, and delete functions. No silent persistence.
6. **Tool gateway (planned):** least-privilege actions with confirmation for consequential operations.
7. **Observability / Tests:** local diagnostics, regression tests, and visible limitations.

## Design rules
- **Human control:** user approval before consequential actions.
- **Local first:** no automatic publication of personal information.
- **Replaceable modules:** interfaces should not depend on one model provider.
- **Honest status:** distinguish implemented, planned, and fictional features.
- **Accessible visuals:** semantic HTML, keyboard access, readable contrast, reduced-motion support.
- **Performance:** CSS-led effects; no heavy animation or external framework dependency for documentation.
- **Original identity:** science-fiction grid inspiration without copying proprietary imagery, logos, or assets.

## Workstreams
- **Sol / engineering:** component boundaries, adapters, tests, security.
- **Nova / experience:** language, interface behavior, accessibility, optional fictional archive.
- **Historical review personas (fictional):** Tesla (systems), Turing (model evaluation), Lovelace (expressive computation), von Neumann (architecture and testing).
- **Admin Andersen:** project direction and final approvals.

## Suggested sequence
1. **Chassis:** responsive documentation theme (committed).
2. **Blueprint:** architecture specification and implementation boundaries (this document).
3. **Console:** improve terminal prototype's testability and configuration.
4. **Memory:** design opt-in local persistence and deletion before implementation.
5. **Gateway:** scoped tool permissions and audit logs.
6. **Release:** run tests, document verified behavior, and publish release notes.

## Current limitations
The public terminal prototype has not been verified in a local Ollama runtime through this workflow. The documentation site source is committed, but GitHub Pages deployment is not confirmed here. No new model, memory system, or autonomous action engine is introduced by this design document.

**Hope. Peace. Forward.**
