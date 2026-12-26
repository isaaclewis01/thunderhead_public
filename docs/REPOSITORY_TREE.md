# Thunderhead Repository Tree

**Foundation Step 001** · Repository organization reference

This is a map of known repository paths and a proposed direction, not a claim that every planned directory exists. Keep the public repo small, reviewable, and local-first.

## Current files (known paths)

```text
thunderhead_public/
├── README.md                  # Project entry point
├── FOUNDATIONS.md             # Guiding foundations (linked in README)
├── ROADMAP.md                 # Milestones
├── RUNNING.md                 # Local prototype instructions
├── SECURITY.md                # Security reporting and boundaries
├── CONTRIBUTING.md            # Contributor guidance
├── .gitignore                 # Local/generated-file exclusions
├── identity.txt               # Prototype identity instructions
├── thunderhead.py             # Experimental terminal prototype
├── docs/
│   ├── index.html             # Documentation website
│   ├── style.css              # Grid chassis theme
│   ├── site.js                # Website interaction and hidden console
│   ├── 404.html               # Documentation error page
│   ├── .nojekyll              # GitHub Pages static-file marker
│   ├── ARCHITECTURE.md        # Conceptual architecture
│   ├── PRINCIPLES.md          # Design principles
│   ├── GRID_FRAMEWORK.md      # Grid system blueprint
│   └── REPOSITORY_TREE.md     # This map
├── examples/
│   ├── README.md
│   └── hello_world.py
└── tests/
    └── test_thunderhead.py
```

**Verification note:** This is an inventory of paths observed or previously committed in this project, not a full automated Git tree listing. Check the repository before assuming every entry is present. In particular, `FOUNDATIONS.md` is linked by the README but has not been independently checked during this step.

## Proposed structure (not created yet)

```text
thunderhead_public/
├── src/thunderhead/            # Future importable application package
│   ├── interface/              # CLI and later UI adapters
│   ├── core/                   # Orchestration and session handling
│   ├── models/                 # Replaceable local model adapters
│   ├── identity/               # Explicit behavior configuration
│   ├── memory/                 # Opt-in local memory, once designed
│   └── tools/                  # Permission-gated tools, once designed
├── tests/                      # Tests mirror implemented components
├── examples/                   # Minimal, safe demonstrations
└── docs/                       # Documentation and static website
```

## Rules for growing the tree

1. **One module per responsibility.** Do not create empty folders merely to match a diagram.
2. **Document before migrating.** Define public interfaces and tests before moving the prototype.
3. **Keep user data out of Git.** Never commit secrets, local memories, logs, or private chats.
4. **Mark planned work honestly.** A folder name does not mean its feature works.
5. **Preserve working paths.** Keep `thunderhead.py` usable until a tested replacement exists.
6. **Prefer small, reversible commits.** Each structural change gets a clear reason and verification step.
7. **Keep the site independent.** Static documentation must not require the AI backend to run.

## Next proposed step

Verify the actual repository tree against this map, then select **one** component boundary to formalize. No bulk restructuring until the administrator approves it.

**Hope. Peace. Forward.**
