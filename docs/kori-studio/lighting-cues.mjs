// Echo's four editorial lighting cues. Visual simulation only; no audio or DMX integration.
export const CUES = Object.freeze([
  Object.freeze({ id: "toll", name: "The Toll", mood: "Emerald Surge", description: "Emerald beams meet violet haze. Slow, deliberate pressure before the drop." }),
  Object.freeze({ id: "dream", name: "Tidal Dream", mood: "Ocean Light", description: "Cyan rays drift into lavender. The room breathes between phrases." }),
  Object.freeze({ id: "reaper", name: "Wrath", mood: "Crimson Ascent", description: "Crimson and amber cut across the stage, building theatrical tension." }),
  Object.freeze({ id: "drop", name: "The Drop", mood: "Whiteout Finale", description: "A bright, sustained release. No rapid strobing or simulated flashing." })
]);
export const DEFAULT_CUE = CUES[0].id;
export function getCue(id) {
  return CUES.find(cue => cue.id === id) ?? CUES[0];
}
export function nextCue(id) {
  const index = CUES.findIndex(cue => cue.id === id);
  return CUES[(index + 1) % CUES.length].id;
}
