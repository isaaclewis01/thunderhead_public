import test from "node:test";
import assert from "node:assert/strict";
import { CUES, DEFAULT_CUE, getCue, nextCue } from "./lighting-cues.mjs";

test("Echo has four unique, fully described lighting cues", () => {
  assert.equal(CUES.length, 4);
  assert.equal(new Set(CUES.map(cue => cue.id)).size, 4);
  assert.ok(CUES.every(cue => cue.name && cue.mood && cue.description));
});
test("Unknown cues fail safely to the default", () => {
  assert.equal(getCue("not-a-cue").id, DEFAULT_CUE);
  assert.equal(getCue(undefined).id, DEFAULT_CUE);
});
test("The automatic sequence traverses all cues and loops", () => {
  let id = DEFAULT_CUE;
  const seen = [];
  for (let index = 0; index < CUES.length; index += 1) {
    seen.push(id);
    id = nextCue(id);
  }
  assert.deepEqual(seen, CUES.map(cue => cue.id));
  assert.equal(id, DEFAULT_CUE);
});
