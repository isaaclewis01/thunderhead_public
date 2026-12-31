# TRON | Codex Project Brief

**Project:** TRON, the Project Cosmos web interface  
**Owner:** Greyson (final approval)  
**Engineering:** SOL; coordination: NOVA  
**Target:** GitHub Pages, repository `isaaclewis01/thunderhead_public`  
**Proposed path:** `docs/tron/`  
**Status:** Planning brief, not a deployed release  
**Target:** Playable/usable public interface tonight, December 30, 2026

## Mission

Build a polished, responsive, TRON-inspired **interface**, not a TRON game. It is a public-facing gateway to Project Cosmos projects, with a distinct neon-grid aesthetic. A GitHub Pages static site cannot itself establish privileged access to the local KRONOS machine.

## MVP: ship this first

1. Create `docs/tron/index.html`, `style.css`, and `app.js` using static HTML/CSS/JS. No build system unless necessary.
2. Landing screen: Project Cosmos / TRON identity, clear navigation, readable status panel.
3. Project launch tiles linking to existing verified destinations in this repository. Do not invent links or claim services are online.
4. KRONOS connection panel: explicitly label **Not connected** until a real authenticated remote integration is available. No fake handshake or synthetic online indicator.
5. Keyboard-accessible controls, responsive mobile/desktop layout, reduced-motion support, and safe external links.
6. Distinct visual design: dark graphite, electric cyan, restrained amber accents, luminous lines, legible typography. Original assets only.

## Security boundaries

- GitHub Pages is **public static hosting**. Never place credentials, tokens, bridge URLs with secrets, or privileged command execution in client-side files.
- Existing KRONOS local approval workflow is mandatory. Never bypass local human approval.
- Do not expose localhost ports 8765/8766 or the private `kronos-plugin` repository as part of the static site.
- Remote status and handshake controls remain disabled or explicitly demonstrative until a secure, authenticated backend is separately deployed and verified.

## Implementation sequence for Codex

1. Inspect `docs/index.html`, `docs/style.css`, `docs/site.js`, and existing project directories before coding.
2. Implement the smallest standalone TRON page in `docs/tron/`. Avoid changing unrelated pages.
3. Verify all navigation links against existing files and routes. Use relative URLs appropriate for `/thunderhead_public/tron/`.
4. Run local static checks and smoke-test desktop/mobile behavior, keyboard navigation, and missing assets. Report what was actually tested.
5. Open a focused PR or provide a clear diff for review. **Do not merge or publish without Greyson's approval.**
6. After approval, verify GitHub Pages settings and the actual live URL `https://isaaclewis01.github.io/thunderhead_public/tron/`; report any deployment delay or 404.

## Definition of done

- TRON loads over GitHub Pages without console errors or broken assets.
- Interface is recognizably Project Cosmos, navigable, and responsive.
- Project links work.
- KRONOS status is truthful, with no unsafe public controls.
- Greyson approves the final deployment.

## Non-goals for tonight

- TRON light-cycle game
- Public remote command shell
- Unauthenticated KRONOS access
- New databases, frameworks, accounts, or paid infrastructure
- Full remote MCP transport and OAuth implementation

## Codex kickoff prompt

> Read `docs/TRON_CODEX_PROJECT.md` and inspect the current `docs/` website. Implement the TRON interface MVP in `docs/tron/` on a dedicated branch. Keep the static site secure and KRONOS status truthful. Test what you can, then present the diff and blockers for Greyson's approval. Do not deploy or merge autonomously.
