# Architecture

## Current product direction: cloud-first, invitation-only

Thunderhead's original terminal experiment remains local-first. The evolving workspace platform is **cloud-first** and **invitation-only**. The initial backend foundation is implemented under [cloud/](../cloud/README.md), not deployed. The authenticated web interface, separate character consoles, conversation histories, AI model gateway, and shared canon remain subsequent milestones.

```text
Phone / desktop web interface          [planned]
            |
   HTTPS + trusted OIDC issuer         [provider not selected]
            |
     FastAPI cloud backend             [foundation implemented]
     | identity verification
     | membership authorization
     | invitation & revocation
     | audit metadata
            |
      PostgreSQL schema                [baseline migration implemented]
            |
     Managed cloud database            [not provisioned]
```

**Authorization:** Membership is checked by the API, not assumed from the UI. Each member's future conversation history should be private by default. Workspace-shared knowledge is a separate explicit permission domain. Historically inspired characters (such as Newton) are model personas, not the actual historical individuals.

## Historical conceptual model (local-first prototype)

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
