# Thunderhead public prototype — v0.2.0-dev

This branch implements a small, independently testable foundation, not the private Thunderhead application. There is no automatic account access, cloud model fallback, tool execution, conversation logging, or claim of independent AI agency.

## Quick start

Requires Python 3.10+; no third-party Python packages are needed. Run from the repository root:

```sh
python -m thunderhead
python -m thunderhead --persona newton --prompt "How could we test a hypothesis about time?"
python -m thunderhead --council --prompt "What makes an experiment reproducible?"
python -m unittest discover -s tests -v
```

The **default demo** is deterministic and deliberately labels itself as not performing model inference. It exercises persona selection and orchestration without networking or a model installation.

## Explicit configuration

`config.example.json` demonstrates the defaults. Use `python -m thunderhead --config config.example.json`. CLI model and persona options override the file. Configuration is not auto-discovered, and memory still requires the explicit `--memory` flag.

## Real local model (explicit opt-in)

If Ollama is already running locally and a model is already installed, enable the adapter:

```sh
python -m thunderhead --backend ollama --model qwen3:4b --persona newton
```

The example model is optional; use the name shown by your local model manager. This prototype does not download models or start the service. HTTP is restricted to explicit loopback IP addresses; redirects and proxy use are disabled. The prototype cannot control whether a separately configured local service itself makes external calls. No live model installation or external service is required for tests.

## Architecture

```text
CLI → Council → Persona registry
              → bounded in-process history (per persona)
              → Backend protocol → DemoBackend (default, no networking)
                                 → OllamaBackend (explicit local opt-in)
CLI → explicit note commands → optional MemoryStore (SQLite)
```

The scientific council contains Newton, Turing, Jung, Spinoza, Sagan, and Noether. Nova and Sol are also selectable. Each role is a fictional AI collaboration configuration, not a simulated consciousness or separate running process. A roundtable issues independent requests to the six scientific roles; outputs are not fed into other roles and cannot execute tools. The prototype does not implement autonomous actions, external integrations, or an enforcement-grade moderation system.

## Memory and privacy

No note database is created unless requested.

```sh
python -m thunderhead --memory ./notes.sqlite
```

Use `/remember facts ...`, `/remember fiction ...`, or `/remember research ...`; `/notes` inspects stored notes, `/edit ID TEXT` corrects, `/forget ID` deletes, and `/export` prints JSON for review. Namespaces separate different kinds of material; the label is not proof of a claim. Notes are **not** automatically sent to a model or conversation. No conversations are automatically saved. SQLite notes are not encrypted; protect the user's OS account and backups, and do not store secrets. Deletion is logical and does not promise forensic erasure. Avoid committing databases or exports. New databases request private permissions on platforms that support them.

## Extension seams

- Add a backend by implementing the generation request protocol in `models.py`; keep the network default off.
- Extend persona profiles in `personas.py`; preserve the distinction between historical inspiration and fictional AI configuration.
- Add authorization and auditable permission-gated tools in a later version, never model-triggered execution by default.
- Add an explicit, inspectable memory retrieval policy before sending selected notes to a model.
- Future UI: a thin local frontend consuming a stable request/response interface. Keep UI, model, memory, and game simulation independent.

## Future C# game: Symmetry Relay

An original offline puzzle where players discover invariants and restore a network of nodes by applying reversible transformations. Each puzzle has a deterministic seed, legal moves, and a goal state. Implement the pure game rules as a C# library, then add a renderer or input adapter. Test move legality, undo, replay determinism, and victory detection. The scientific council can explain optional hints; it does not control game rules. No C# runtime is implemented in this branch yet.

## Test and release boundaries

The local unit suite exercises persona definitions, independent council requests, history limits, privacy defaults, and SQLite CRUD, with an offline demo. Its results do not establish safety or correctness of a live model. Model output is untrusted text, and no system prompt alone guarantees compliance. A public release still needs project licensing, packaging, and separate live-model validation.
