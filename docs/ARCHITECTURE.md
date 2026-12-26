# Architecture (Conceptual)

Thunderhead is planned as a modular, local-first AI companion. This document describes the **target design**. The architecture branch now implements a limited local CLI, persona orchestration, replaceable demo and loopback Ollama adapters, and opt-in SQLite notes. See [PROTOTYPE.md](PROTOTYPE.md) for actual implementation boundaries. Permission-gated tools and automated memory retrieval remain future work.

```text
User
  |
Conversation Interface
  |
Orchestrator ---- Permission / Safety Layer
  |                       |
Model Adapter         Tool Gate
  |
Local Model Backend
  |
Opt-in Memory Store (separate service)
```

## Components

**Conversation interface:** Handles user input and presents clear, accessible responses.

**Orchestrator:** Coordinates model requests, context selection, and tool permissions.

**Model adapter:** Keeps model-specific APIs behind a replaceable interface.

**Memory store:** Opt-in, local by default, with review, correction, and deletion controls. Fictional worldbuilding and user facts should be separate namespaces.

**Permission and safety layer:** Requires explicit authorization for consequential actions, restricts access to sensitive data, and logs actions without exposing secrets.

## Non-goals for the first release

Autonomous control of external accounts, silent collection of personal information, and claims of sentience or independent authority.
