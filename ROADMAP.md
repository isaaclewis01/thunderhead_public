# Roadmap

## v0.1.0: Genesis

- [x] Establish public repository
- [x] Publish project purpose and guiding principles
- [x] Draft conceptual architecture
- [x] Document privacy and security expectations
- [ ] Choose an open-source license

## v0.2.0: Minimal prototype

- [x] Define a simple local text-chat interface (architecture branch)
- [x] Select a model backend through an explicit configuration file (demo default; optional loopback Ollama)
- [x] Create repeatable local setup instructions
- [x] Add basic offline unit tests
- [ ] Configure CI and validate a live local model

## v0.3.0: Memory controls

- [x] Design opt-in local memory storage (prototype)
- [x] Support inspect, edit, export, and delete (explicit commands)
- [x] Separate fiction, facts, and research notes into namespaces
- [ ] Expand privacy regression tests and add an explicit retrieval approval flow

## v0.4.0: Tools and safety

- [ ] Add permission-gated tools
- [ ] Define audit logging and secret-handling practices
- [ ] Evaluate grounded responses and refusal behavior

Completed items in the architecture branch are prototype-level implementations; pending items are proposals. Live-model evaluation, CI, packaging, and licensing are still pending.
