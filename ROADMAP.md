# Roadmap

## Cloud-first invitation-only workspace (selected December 2026)

The cloud platform is the current product direction; the terminal Ollama experiment is retained separately. Initial users are admitted by verified-email invitations. Member conversations will be private unless explicitly shared, while approved knowledge can be shared within a workspace.

- [x] **Foundation 001:** backend scaffold, OIDC verification boundary, workspace roles, hashed single-use invitations, revocation, audit metadata, baseline Alembic migration, and automated tests.
- [ ] **Production readiness:** choose identity provider and hosting, configure managed PostgreSQL, add rate limiting, secure credentials, lock dependencies, verify database backup/restore, complete live identity integration tests.
- [ ] **Cloud console:** authenticated web app with individual character consoles for Newton, Nova, Sol, Pip, and Thunderhead.
- [ ] **Conversation persistence:** private histories scoped to user/workspace, with export and deletion.
- [ ] **Shared canon:** explicit sharing permissions for Project Cosmos documents and research.
- [ ] **Private beta:** invitation-only end-to-end checks on desktop and mobile with operating-cost caps.

**Status:** Foundation is committed and tested, **not deployed**. No real invitations, cloud account, AI inference, character consoles, or sensitive data have been provisioned. See [cloud/README.md](cloud/README.md).

## Historical terminal prototype milestones

## v0.1.0: Genesis

- [x] Establish public repository
- [x] Publish project purpose and guiding principles
- [x] Draft conceptual architecture
- [x] Document privacy and security expectations
- [ ] Choose an open-source license

## v0.2.0: Minimal prototype

- [ ] Define a simple local text-chat interface
- [ ] Select a model backend through an explicit configuration file
- [ ] Create repeatable local setup instructions
- [ ] Add basic unit tests and CI

## v0.3.0: Memory controls

- [ ] Design opt-in local memory storage
- [ ] Support inspect, edit, export, and delete
- [ ] Separate fictional canon from personal facts
- [ ] Add privacy regression tests

## v0.4.0: Tools and safety

- [ ] Add permission-gated tools
- [ ] Define audit logging and secret-handling practices
- [ ] Evaluate grounded responses and refusal behavior

These are proposals, not claims of implemented functionality.
