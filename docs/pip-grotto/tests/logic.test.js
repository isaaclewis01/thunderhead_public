import test from "node:test";
import assert from "node:assert/strict";
import { WORLD, PLACES, createGame, placeAt, hitPlace, closestPlace, walkTo, visit, moveManual, advance } from "../logic.js";

function finishWalk(state, maxSteps = 1000) {
  let result = null;
  for (let i = 0; i < maxSteps; i++) {
    result = advance(state, 1 / 60);
    if (!state.target) break;
  }
  return result;
}

test("world and exactly three distinct interactions match the MVP", () => {
  assert.deepEqual([WORLD.width, WORLD.height], [320, 180]);
  assert.deepEqual(PLACES.map(p => p.id), ["bed", "window", "workbench"]);
  assert.equal(new Set(PLACES.map(p => p.id)).size, 3);
  for (const p of PLACES) {
    assert.equal(hitPlace(p.bounds.x + 2, p.bounds.y + 2), p);
    assert.ok(p.stand.x >= WORLD.minX && p.stand.x <= WORLD.maxX);
    assert.ok(p.stand.y >= WORLD.minY && p.stand.y <= WORLD.maxY);
    assert.ok(p.lines.length > 0);
  }
});

test("spawn and tapping floor clamp movement to playable area", () => {
  const state = createGame();
  assert.equal(state.visited.length, 0);
  assert.deepEqual(placeAt(-1000, 900), { x: WORLD.minX, y: WORLD.maxY });
  walkTo(state, -1000, 900);
  finishWalk(state);
  assert.equal(state.x, WORLD.minX);
  assert.equal(state.y, WORLD.maxY);
  assert.equal(state.visited.length, 0);
  assert.equal(state.pending, null);
});

test("visiting the bed walks Pip over and discovers the object exactly once", () => {
  const state = createGame();
  assert.equal(visit(state, "bed"), true);
  const result = finishWalk(state);
  assert.equal(result.type, "visited");
  assert.equal(result.place.id, "bed");
  assert.equal(result.first, true);
  assert.equal(result.completed, false);
  assert.deepEqual(state.visited, ["bed"]);
  assert.deepEqual([state.x, state.y], [PLACES[0].stand.x, PLACES[0].stand.y]);
  visit(state, "bed");
  const second = finishWalk(state);
  assert.equal(second.first, false);
  assert.deepEqual(state.visited, ["bed"]);
  assert.equal(state.interactionCount, 2);
});

test("all three discoveries give one completion event, not repeated rewards", () => {
  const state = createGame();
  for (const id of ["bed", "window"]) {
    visit(state, id);
    assert.equal(finishWalk(state).completed, false);
  }
  visit(state, "workbench");
  const final = finishWalk(state);
  assert.equal(final.completed, true);
  assert.equal(state.visited.length, 3);
  visit(state, "workbench");
  assert.equal(finishWalk(state).completed, false);
});

test("manual keyboard movement cancels queued object interaction", () => {
  const state = createGame();
  visit(state, "bed");
  assert.equal(state.pending, "bed");
  moveManual(state, 1, 0, 1 / 60);
  assert.equal(state.pending, null);
  assert.equal(state.target, null);
  assert.equal(advance(state, 1 / 60), null);
  assert.deepEqual(state.visited, []);
});

test("diagonal movement is normalized and boundaries are respected", () => {
  const a = createGame(), b = createGame();
  const x = a.x, y = a.y;
  moveManual(a, 1, 0, 0.016);
  moveManual(b, 1, 1, 0.016);
  const horizontal = Math.hypot(a.x - x, a.y - y);
  const diagonal = Math.hypot(b.x - x, b.y - y);
  assert.ok(Math.abs(horizontal - diagonal) < 1e-8);
  for (let i = 0; i < 10000; i++) moveManual(b, 1, 1, 0.06);
  assert.equal(b.x, WORLD.maxX);
  assert.equal(b.y, WORLD.maxY);
});

test("nearest inspection is distance limited and unknown visits are ignored", () => {
  const state = createGame();
  assert.equal(closestPlace(state)?.id, "window");
  state.x = WORLD.minX;
  state.y = WORLD.minY;
  assert.equal(closestPlace(state, 5), null);
  assert.equal(visit(state, "nonsense"), false);
  assert.equal(state.pending, null);
});

test("game state is isolated between fresh visits", () => {
  const one = createGame(), two = createGame();
  visit(one, "window");
  finishWalk(one);
  assert.equal(one.visited.length, 1);
  assert.equal(two.visited.length, 0);
  assert.notEqual(one, two);
});

test("no movement on non-finite or negative delta time", () => {
  const state = createGame();
  const start = [state.x, state.y];
  moveManual(state, 1, 0, Number.NaN);
  moveManual(state, 1, 0, -5);
  assert.deepEqual([state.x, state.y], start);
  visit(state, "bed");
  assert.equal(advance(state, -3), null);
  assert.equal(state.pending, "bed");
});
