/**
 * Pip's Grotto 001: pure, dependency-free game rules.
 * Coordinates are expressed in a 320 x 180 pixel world.
 * Rendering and input handling intentionally live in main.js.
 */
export const WORLD = Object.freeze({
  width: 320, height: 180,
  minX: 18, maxX: 302, minY: 123, maxY: 162,
  speed: 48
});

export const PLACES = Object.freeze([
  Object.freeze({
    id: "bed", label: "Pip's cozy nook",
    bounds: Object.freeze({ x: 6, y: 94, w: 97, h: 61 }),
    stand: Object.freeze({ x: 88, y: 146 }),
    lines: Object.freeze([
      "MY BED! Ada made the blanket. She says rest counts as important research.",
      "The lantern makes the shadows look like dancing jellyfish.",
    ])
  }),
  Object.freeze({
    id: "window", label: "Ocean window",
    bounds: Object.freeze({ x: 102, y: 13, w: 119, h: 98 }),
    stand: Object.freeze({ x: 158, y: 132 }),
    lines: Object.freeze([
      "THE WHOLE OCEAN! Triton promised to map the reef outside.",
      "Do you think the fish know we're watching them? I HOPE THEY WAVE.",
    ])
  }),
  Object.freeze({
    id: "workbench", label: "Science workbench",
    bounds: Object.freeze({ x: 228, y: 79, w: 89, h: 72 }),
    stand: Object.freeze({ x: 237, y: 149 }),
    lines: Object.freeze([
      "MY LAB! Sol says I shouldn't mix unknown chemicals without reading labels.",
      "One day I'll invent a machine that makes endless lemon gelato.",
    ])
  })
]);

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

export function createGame() {
  return {
    x: 164, y: 148, facing: 1, moving: false,
    target: null, pending: null, visited: [],
    interactionCount: 0
  };
}

export function placeAt(x, y) {
  return { x: clamp(x, WORLD.minX, WORLD.maxX), y: clamp(y, WORLD.minY, WORLD.maxY) };
}

export function hitPlace(x, y) {
  return PLACES.find(p => x >= p.bounds.x && x <= p.bounds.x + p.bounds.w &&
    y >= p.bounds.y && y <= p.bounds.y + p.bounds.h) || null;
}

export function closestPlace(state, maxDistance = 36) {
  let best = null, distance = maxDistance;
  for (const place of PLACES) {
    const d = Math.hypot(state.x - place.stand.x, state.y - place.stand.y);
    if (d < distance) { best = place; distance = d; }
  }
  return best;
}

export function walkTo(state, x, y, pending = null) {
  state.target = placeAt(x, y);
  state.pending = pending;
  if (Math.hypot(state.target.x - state.x, state.target.y - state.y) < 1) {
    state.moving = false;
  }
}

export function visit(state, id) {
  const place = PLACES.find(p => p.id === id);
  if (!place) return false;
  walkTo(state, place.stand.x, place.stand.y, id);
  return true;
}

export function moveManual(state, dx, dy, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  const distance = Math.hypot(dx, dy);
  if (!distance) return;
  // Manual navigation always cancels auto-walk, including pending interactions.
  state.target = null;
  state.pending = null;
  const speed = WORLD.speed * Math.min(dt, 0.06) / distance;
  state.x = clamp(state.x + dx * speed, WORLD.minX, WORLD.maxX);
  state.y = clamp(state.y + dy * speed, WORLD.minY, WORLD.maxY);
  state.facing = dx < 0 ? -1 : dx > 0 ? 1 : state.facing;
  state.moving = true;
}

export function advance(state, dt) {
  if (!state.target) { state.moving = false; return null; }
  if (!Number.isFinite(dt) || dt < 0) return null;
  const diffX = state.target.x - state.x, diffY = state.target.y - state.y;
  const distance = Math.hypot(diffX, diffY);
  const stride = WORLD.speed * Math.min(dt, 0.06);
  if (distance <= Math.max(stride, 0.8)) {
    state.x = state.target.x;
    state.y = state.target.y;
    state.target = null;
    state.moving = false;
    const id = state.pending;
    state.pending = null;
    if (!id) return null;
    const place = PLACES.find(p => p.id === id);
    if (!place) return null;
    const first = !state.visited.includes(id);
    if (first) state.visited.push(id);
    const interactionNumber = state.interactionCount++;
    return {
      type: "visited", place, first,
      line: place.lines[interactionNumber % place.lines.length],
      completed: first && state.visited.length === PLACES.length
    };
  }
  state.x += (diffX / distance) * stride;
  state.y += (diffY / distance) * stride;
  state.facing = diffX < -0.1 ? -1 : diffX > 0.1 ? 1 : state.facing;
  state.moving = true;
  return null;
}
