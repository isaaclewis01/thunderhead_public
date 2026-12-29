# Grotto 001 · Homecoming

A **free, entirely static 2D pixel-art game** for Pip, the fictional octopus from Project Cosmos.

- **Play:** [Pip's Grotto](https://isaaclewis01.github.io/thunderhead_public/pip-grotto/)
- **Source:** `index.html`, `style.css`, `main.js`, and `logic.js`.
- **Technical:** Native browser Canvas at **320 × 180**, scaled with nearest-neighbor pixel rendering. No frameworks, cookies, trackers, model calls, accounts, external assets, or paid services.
- **Controls:** Tap/click items in the scene or their buttons. Tap a free patch of floor to move Pip. Arrows/WASD or press-and-hold direction buttons move him manually. Press E/Space while the canvas has focus to inspect the nearest object, or use Inspect.
- **Discoveries:** Cozy nook, ocean window, science workbench. Each is visitable, with narrative reactions. Visiting all three reveals a one-time welcome message.
- **Art:** Original programmatically rendered pixels. The image from the early concept phase is inspiration, not a static background or a substitute for interactive sprites.
- **Motion:** Swimming fish, bubbles, light rays, and a wandering octopus. The browser's reduced-motion preference disables environmental animation.
- **Accessibility:** Semantic buttons, labeled canvas, accessible dialogue announcement, 44px-or-larger controls, keyboard navigation, high-contrast text.

## Testing

Node.js 20 or newer:

```sh
cd docs/pip-grotto
npm test
npm run check
```

Open `index.html` through a local HTTP server because ES modules may not load from `file://` URLs:

```sh
python -m http.server 8000 --directory docs
# Visit http://localhost:8000/pip-grotto/
```

## Scope

**Grotto 001 is a playable home, not an AI companion.** Pip's speech is scripted, and no private data is stored. There is no inventory, multiplayer, new character model, hosted backend, voice, or network sync. The existing Study 11 3D model remains independent.

Future design should grow from playtesting rather than building an entire reef at once.
