// Kori's Studio: editorial composition hypotheses, not audio-derived features.
// No external service is called and no personal feedback is shipped with the source.
export const SIGNALS = Object.freeze([
  { id: "motif", label: "Memorable motif" },
  { id: "tension", label: "Tension / suspense" },
  { id: "evolution", label: "Musical evolution" },
  { id: "texture", label: "Sound design / texture" },
  { id: "contrast", label: "Contrast / surprise" },
  { id: "payoff", label: "Emotional payoff" },
  { id: "groove", label: "Groove / movement" }
]);

// Hypotheses worth listening for. These are NOT verified musicological analyses.
export const TRACKS = Object.freeze([
  { id: "ground-zero", title: "Ground Zero", artist: "T78 & Space 92", tags: ["tension","motif","evolution","payoff","texture"], prompt: "Beyond the kick, what creates the sense of urgency? Listen for motifs, changing layers, and release." },
  { id: "arpeggio", title: "Arpeggio", artist: "HI-LO & Space 92", tags: ["motif","tension","evolution","payoff"], prompt: "Find a musical idea worth remembering. Does it transform, or does the arrangement transform around it?" },
  { id: "moon-rocks", title: "Moon Rocks", artist: "Enrico Sangiuliano", tags: ["texture","tension","evolution","payoff"], prompt: "Pay attention to how layers enter and leave. Which change does the most compositional work?" },
  { id: "another-dimension", title: "Another Dimension", artist: "T78", tags: ["tension","texture","contrast","payoff"], prompt: "What contrast between sections keeps the piece moving? Name a moment of arrival." },
  { id: "megator", title: "Megator", artist: "T78", tags: ["tension","groove","texture","evolution"], prompt: "Is the momentum mostly rhythmic, or do the textures and musical ideas also change?" },
  { id: "singularity", title: "Singularity", artist: "Stephan Bodzin", tags: ["motif","evolution","texture","tension"], prompt: "Follow one synthesizer idea. When does repetition become development rather than stasis?" },
  { id: "purple-noise", title: "Purple Noise", artist: "Boris Brejcha", tags: ["motif","groove","contrast","texture"], prompt: "Notice small variations. Which one makes a familiar phrase feel new?" },
  { id: "your-mind", title: "Your Mind", artist: "Adam Beyer & Bart Skils", tags: ["groove","tension","contrast","payoff"], prompt: "Does the arrangement sustain attention with rhythm, tension, surprises, or all three?" },
  { id: "body-control", title: "Body Control", artist: "T78 & Johannes Schuster", tags: ["motif","payoff","contrast","tension"], prompt: "Listen for any emotional turn. Is there a moment where intensity begins to feel like release?" },
  { id: "dona-nobis-pacem-2", title: "Dona Nobis Pacem 2", artist: "Max Richter", tags: ["motif","evolution","contrast","payoff"], prompt: "Without focusing on tempo, how do dynamics, harmony, and silence shape the emotional arc?" }
]);

const knownIds = new Set(TRACKS.map(t => t.id));
const knownSignals = new Set(SIGNALS.map(s => s.id));

export function spotifySearchUrl(track) {
  return "https://open.spotify.com/search/" + encodeURIComponent(track.artist + " " + track.title);
}

export function validateEntries(input) {
  const cleaned = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return cleaned;
  for (const [id, entry] of Object.entries(input)) {
    if (!knownIds.has(id) || !entry || typeof entry !== "object" || !Number.isInteger(entry.rating) || entry.rating < 1 || entry.rating > 5) continue;
    cleaned[id] = {
      rating: entry.rating,
      signals: Array.isArray(entry.signals) ? [...new Set(entry.signals.filter(x => knownSignals.has(x)))].slice(0, 7) : [],
      note: typeof entry.note === "string" ? entry.note.slice(0, 1200) : "",
      savedAt: typeof entry.savedAt === "string" ? entry.savedAt.slice(0, 32) : ""
    };
  }
  return cleaned;
}

export function recommendations(input, limit = 3) {
  const entries = validateEntries(input);
  const weights = Object.fromEntries(SIGNALS.map(s => [s.id, 0]));
  const anchor = TRACKS[0];
  // A qualitative positive reference, unless explicitly rated below 4.
  if (!entries[anchor.id] || entries[anchor.id].rating >= 4) {
    for (const signal of anchor.tags) weights[signal] += 1.5;
  }
  for (const track of TRACKS) {
    const entry = entries[track.id];
    if (!entry || entry.rating === 3) continue;
    const magnitude = entry.rating >= 4 ? (entry.rating - 3) * 2 : -(3 - entry.rating) * 2;
    const evidence = entry.signals.length ? entry.signals : track.tags;
    for (const signal of evidence) weights[signal] += magnitude;
  }
  return TRACKS.filter(track => track.id !== anchor.id && !entries[track.id])
    .map(track => {
      const score = track.tags.reduce((sum, tag) => sum + weights[tag], 0);
      const matches = track.tags.filter(tag => weights[tag] > 0).sort((a,b) => weights[b] - weights[a]);
      const names = matches.slice(0,2).map(id => SIGNALS.find(s => s.id === id).label.toLowerCase());
      return {
        track, score,
        why: names.length ? "Test the shared compositional hypotheses: " + names.join(" + ") + "." :
          "Exploration pick: listen for " + track.tags.slice(0,2).map(id => SIGNALS.find(s => s.id === id).label.toLowerCase()).join(" + ") + "."
      };
    })
    .sort((a,b) => b.score - a.score || TRACKS.indexOf(a.track) - TRACKS.indexOf(b.track))
    .slice(0, Math.max(0, Math.min(10, Number.isFinite(limit) ? Math.floor(limit) : 3)));
}
