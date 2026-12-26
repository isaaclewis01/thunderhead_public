# Architecture (Conceptual)

Thunderhead is planned as a modular, local-first AI companion. This document describes a **target design**, not existing public code.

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
