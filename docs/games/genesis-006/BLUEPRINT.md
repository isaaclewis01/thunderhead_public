# GENESIS 006: THE GRID — Engineering blueprint

**Status:** Design blueprint only. No simulation code has been implemented. **Leads:** Tron (experience and observation), Sol (engineering), Newton (rule validation), Einstein (environmental thought experiments). **Design authority:** Greyson.

## Mission

Create an original neon-ocean digital city that emerges from local cellular rules. Aesthetic: dark circuitry, cyan/green power lines, violet mutant districts, high-contrast instrumentation. Inspired by the feeling of digital sci-fi worlds; do not copy copyrighted visual assets, music, characters, or code.

## Preserve

Genesis 001–005 remain unchanged. Genesis 005's juvenile protection is retained as a baseline. Build Genesis 006 in a separate directory. Do not claim generated cells are biological life, sentient, or independently intelligent.

## World model (proposal)

- **Grid:** 100×60 toroidal, synchronous deterministic updates; optionally increase resolution only after performance profiling.
- **Population:** ordinary (cyan) and mutant (violet) cells with inherited type, age, and energy. Juvenile survival protection lasts two generations, as in 005.
- **Local illumination:** partition into 10×6 districts of 10×10 cells. Each district has a deterministic light intensity and slowly moving phase; no global light uniformity. Log actual illuminated fraction each tick.
- **Energy highways:** adjacent living cells may transfer at most 1 energy unit per tick from a higher-energy donor to a lower-energy receiver when the difference is at least 3. Resolve transfers synchronously using a stable, documented order; conserve energy during transfers.
- **Urban structures:** district brightness and skyline silhouettes derive from measured density and connected components, not decorative pre-scripted city growth. Visualize energy connections as thin luminous lines.
- **Resources:** illuminated cells harvest energy; darkness draws on stored reserves. Add a finite shared district nutrient pool only after baseline testing.
- **Inheritance:** retain mutant cost/benefit tradeoffs. Births retain parent lineage and juvenile protection.
- **Intervention:** pause, step, reseed, single mutant, light blackout in one district, energy pulse, reset.
- **Observability:** live population, juvenile count, mutant share, births, deaths, stored energy, transfers, district density, and a time-series chart.

## Milestones

1. **006-A Foundation:** Copy the 005 rules into an isolated 006 prototype. Add district illumination with clear tests and diagnostics. Compare 005 vs 006 at equal generation counts.
2. **006-B Power grid:** Add conservative local energy transfer; assert no negative energy and no energy creation from transfers.
3. **006-C Emergent city:** Render density-derived towers, connections, and district overlays with a toggle to see raw cells.
4. **006-D Laboratory:** Add time-series logging, CSV export, replayable seeded experiments, and controlled interventions.
5. **006-E Performance:** Profile 1,000+ generations and test desktop/mobile interaction and reduced-motion behavior.

## Test invariants

- Arrays are length 6,000; every energy value stays in [0,8].
- Parent mutation type and juvenile age are inherited/initialized correctly.
- Birth and death counts reconcile with population change when no manual edits occur.
- Energy transfers alone conserve total energy (harvest, metabolism, and birth are accounted separately).
- Same seed, settings, and inputs yield identical state after N ticks.
- No invented simulation outcome; results are measured in the browser.

## Google tooling research (December 2026)

- **Chrome DevTools Performance**: first choice to profile simulation and rendering cost. https://developer.chrome.com/docs/devtools/performance/overview
- **Chrome DevTools Performance Monitor**: live CPU/heap monitoring. https://developer.chrome.com/docs/devtools/performance-monitor
- **TensorFlow.js**: optional later, only if experimenting with learned agents; unnecessary for a deterministic cellular automaton. https://tensorflow.github.io/tfjs/
- **MediaPipe Tasks for Web**: optional much later for camera or gesture interactions; not a simulation engine. https://developers.google.com/edge/mediapipe/solutions/setup_web
- **Firebase Hosting**: optional deployment alternative with a no-cost quota; existing GitHub Pages is sufficient for the current static site. https://firebase.google.com/docs/hosting/

## Architecture decision

**Use vanilla JavaScript + Canvas 2D initially.** No dependency is justified yet. Consider OffscreenCanvas/Web Workers or WebGL only after profiling establishes a bottleneck. Keep local-first, public-source, deterministic and inspectable.

## First research question

Can locally varying light and conservative neighbor-to-neighbor energy transfer produce persistent, visually legible districts without hardcoding city shapes?
