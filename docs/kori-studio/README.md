# Kori's Studio · Music Laboratory 001

A small, standalone composition-first music discovery prototype for **Project Cosmos**. Kori is the creative supervisor. Greyson remains the human decision-maker; this interface collects reactions without pretending to hear or infer feelings from audio.

## Open the studio

After the changes merge into the repository's configured GitHub Pages branch, visit:

https://isaaclewis01.github.io/thunderhead_public/kori-studio/

For local development, run a simple static HTTP server from the repository root:

    python -m http.server 8000 --directory docs

Then open http://localhost:8000/kori-studio/.

## Milestone 001

- Responsive, accessible listening desk with a hand-curated reference shelf.
- Starting **qualitative** preference: T78 & Space 92's *Ground Zero*. No invented numeric rating.
- Listen using Spotify **search links**, not embedded or automated playback.
- Record composition ratings (1 to 5), perceived musical signals, and notes.
- Get three transparent next-track suggestions using editorial hypothesis tags and explicit ratings.
- Review, export (JSON), or clear assessments.
- Feedback is saved in browser localStorage, with an in-memory fallback if storage is blocked.

The seven listening signals are motif, tension, evolution, texture, contrast, payoff, and groove. They are questions for humans, **not extracted audio features**. Curated tags on tracks are hypotheses to check by listening, not claims of formal audio analysis.

## Lighting Lab 001: Echo's console

Open [Echo's Lighting Console](./lighting.html) from the studio home or directly at `kori-studio/lighting.html`. The standalone responsive visual stage supports four manual cues: The Toll / Emerald Surge, Tidal Dream / Ocean Light, Wrath / Crimson Ascent, and The Drop / Whiteout Finale. "Play sequence" advances the cues every seven seconds and pauses when the page is hidden. Reduced-motion settings disable CSS animations.

This is a **fictional lighting design simulation**, not a DMX controller, beat detector, audio player, or real-time lighting bridge. It does not access the microphone, upload listening data, or strobe rapidly.

## Director Monitor 001

Echo's Lighting Console also includes a dedicated director monitor showing the current cue, the next scene, and an opt-in countdown/progress bar. Controls expose master brightness, transition speed, and an instant blackout/restore action. These features operate only on CSS visuals in the browser and never control real fixtures or microphone input.

## Data boundaries

This static page has no cookies, trackers, accounts, remote APIs, model inference, or uploads. Only opening a Spotify link navigates off-site. User ratings and notes are **never committed to GitHub** or uploaded to Thunderhead. Local browser storage is per browser/device and can be lost when it is cleared. Exported files remain under the user's control.

No imported recordings, copyrighted assets, user conversations, or private project memories are bundled.

## Verification

Requires Node.js 20+; no packages to install:

    node --test docs/kori-studio/model.test.mjs
    node --check docs/kori-studio/studio.mjs
    node --check docs/kori-studio/model.mjs
    node --check docs/kori-studio/lighting.mjs
    node --check docs/kori-studio/lighting-cues.mjs
    node --test docs/kori-studio/lighting.test.mjs

Check manual behavior on a desktop and narrow mobile viewport: select tracks, score, change signals, reload, export, clear, keyboard-navigate, and test blocked storage. The automated tests cover the pure recommendation and input-validation engine; they do not replace browser testing.

## Next decisions (not built)

- Audition and refine the starting musical hypotheses with real listening.
- Improve discovery diversity and calibrate weights through real user ratings.
- Consider opt-in track-analysis tools, Spotify authorization, and a proper playback pipeline **only** after privacy, licensing, and integration research.
- Integrate with the future Thunderhead cloud console only with explicit consent and clear separation between fictional lore and personal music data.

**Scope:** static prototype, not a deployed AI DJ, audio-recognition system, or cloud service.
