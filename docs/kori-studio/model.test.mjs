import test from "node:test";
import assert from "node:assert/strict";
import { TRACKS, SIGNALS, spotifySearchUrl, validateEntries, recommendations } from "./model.mjs";

test("starting recommendations are distinct and exclude the anchor", () => {
  const picks = recommendations({});
  assert.equal(picks.length,3);
  assert.equal(new Set(picks.map(x => x.track.id)).size,3);
  assert.ok(picks.every(x => x.track.id !== "ground-zero"));
  assert.ok(picks.every(x => x.why.includes("hypotheses")));
});

test("rating excludes that track from the remaining suggestions", () => {
  const scored = { "arpeggio": { rating: 5, signals: ["motif"], note: "" } };
  const picks = recommendations(scored,10);
  assert.ok(picks.every(x => x.track.id !== "arpeggio"));
});

test("positive motif feedback raises candidates featuring the same signal", () => {
  const original = recommendations({},10);
  const ranked = recommendations({ "arpeggio": { rating:5, signals:["motif"] } },10);
  const sing = ranked.find(x => x.track.id === "singularity");
  const purple = ranked.find(x => x.track.id === "purple-noise");
  assert.ok(sing.score > original.find(x => x.track.id === "singularity").score);
  assert.ok(purple.score > original.find(x => x.track.id === "purple-noise").score);
});

test("negative feedback reduces aligned candidate scores", () => {
  const original = recommendations({},10);
  const changed = recommendations({ "your-mind": { rating:1, signals:["groove"] } },10);
  const before = original.find(x => x.track.id === "megator");
  const after = changed.find(x => x.track.id === "megator");
  assert.ok(after.score < before.score);
});

test("negative anchor rating removes its built-in influence", () => {
  const baseline = recommendations({},10);
  const changed = recommendations({ "ground-zero": { rating:1, signals:[] } },10);
  assert.ok(changed.find(x => x.track.id === "moon-rocks").score < baseline.find(x => x.track.id === "moon-rocks").score);
});

test("input validation discards malformed data and limits notes", () => {
  const clean = validateEntries({
    "ground-zero": {rating:5,signals:["motif","motif","not-known"],note:"x".repeat(2000),savedAt:"2026-12-29"},
    "made-up": {rating:3},
    "arpeggio": {rating:99},
    "moon-rocks": {rating:"5"}
  });
  assert.deepEqual(Object.keys(clean),["ground-zero"]);
  assert.deepEqual(clean["ground-zero"].signals,["motif"]);
  assert.equal(clean["ground-zero"].note.length,1200);
});

test("all curated track features and IDs are internally consistent", () => {
  const ids = TRACKS.map(t => t.id);
  const signalIds = new Set(SIGNALS.map(s => s.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(TRACKS.every(t => t.title && t.artist && t.tags.length && t.tags.every(s => signalIds.has(s))));
});

test("Spotify navigations are searches and do not invent specific track IDs", () => {
  const link = spotifySearchUrl(TRACKS[0]);
  assert.ok(link.startsWith("https://open.spotify.com/search/"));
  assert.ok(decodeURIComponent(link).includes("Ground Zero"));
});
