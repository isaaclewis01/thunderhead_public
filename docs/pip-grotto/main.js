/**
 * Grotto 001 / Homecoming
 * A 320x180 hand-drawn pixel world; rendered by Canvas with no network calls.
 * Game rules are in logic.js so gameplay can be unit tested independently.
 */
import { WORLD, PLACES, createGame, hitPlace, closestPlace, walkTo, visit, moveManual, advance } from "./logic.js";

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d", { alpha: false });
const speech = document.getElementById("speech");
const count = document.getElementById("count");
const inspectButton = document.getElementById("inspect");
const buttons = [...document.querySelectorAll("[data-visit]")];
const held = new Set();
const state = createGame();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let hovered = null;
let clock = 0;
let lastFrame = 0;
let discoveredAll = false;

const P = {
  ink: "#071727", wall: "#14263d", wallMid: "#1b3450", wallLight: "#30526b",
  grout: "#0b1b31", floor: "#29435b", floorLight: "#426581", ocean: "#0076a0",
  aqua: "#66e4dc", mint: "#9efce9", gold: "#ffe18b", orange: "#e9a84f",
  purple: "#9562e0", violet: "#bb7cf1", highlight: "#edb7ff",
  coral: "#f17acb", coralDark: "#a5529f", deep: "#071e43"
};

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}
function ellipse(cx, cy, rx, ry, color, stride = 2) {
  for (let yy = -ry; yy <= ry; yy += stride) {
    const width = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry))));
    rect(cx - width, cy + yy, width * 2, stride, color);
  }
}
function linePixels(x1, y1, x2, y2, color, width = 2) {
  const steps = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)));
  for (let i = 0; i <= steps; i++) {
    const f = steps ? i / steps : 0;
    rect(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, width, width, color);
  }
}
function polygon(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (let i = 1; i < points.length; i++) ctx.lineTo(Math.round(points[i][0]), Math.round(points[i][1]));
  ctx.closePath();
  ctx.fill();
}
function stoneWall() {
  rect(0, 0, 320, 114, P.wall);
  // Offset masonry; deterministic decorative chips, never random flicker.
  for (let row = 0; row < 9; row++) {
    const y = row * 14 - 3;
    const offset = row % 2 ? -12 : 0;
    for (let x = offset; x < 330; x += 34) {
      rect(x, y, 33, 1, P.grout);
      rect(x, y, 1, 13, P.grout);
      if (((x + 300) * 7 + row * 11) % 5 === 0) rect(x + 7, y + 5, 9, 1, P.wallMid);
      if (((x + 100) * 3 + row) % 7 === 0) rect(x + 25, y + 9, 4, 2, P.wallLight);
    }
  }
  rect(0, 101, 320, 9, "#11263e");
  rect(0, 109, 320, 3, "#345574");
  rect(0, 112, 320, 2, P.grout);
}
function stoneFloor() {
  rect(0, 114, 320, 66, "#1c344a");
  for (let y = 116, row = 0; y < 180; y += 12, row++) {
    rect(0, y, 320, 1, "#38526a");
    for (let x = (row % 2 ? 22 : 0); x < 320; x += 42) {
      rect(x, y + 2, 1, 10, "#153047");
      if ((x + row * 13) % 4 === 0) rect(x + 6, y + 7, 8, 1, "#45617a");
    }
  }
  // A faint patch of reflected blue light, stepped for true pixel silhouettes.
  ellipse(164, 124, 64, 10, "#26536b", 3);
  ellipse(164, 125, 49, 6, "#2a6474", 2);
  rect(0, 177, 320, 3, "#081a2b");
}
function windowOcean(t) {
  // Chunky stone arch, then row-based pixel window fills.
  ellipse(161, 56, 74, 55, "#0b1a32");
  ellipse(161, 55, 71, 53, "#4a6479");
  ellipse(161, 56, 67, 49, "#142a46");
  for (let y = 9; y < 101; y += 2) {
    const centered = (y - 55) / 47;
    const half = Math.floor(63 * Math.sqrt(Math.max(0, 1 - centered * centered)));
    const width = half * 2;
    const color = y < 32 ? "#078fae" : y < 49 ? "#077f9d" : y < 70 ? "#086d98" : "#095679";
    rect(161 - half, y, width, 2, color);
  }
  // Clip dynamic scenery to the inner pixel ellipse.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(161, 55, 63, 47, 0, 0, Math.PI * 2);
  ctx.clip();
  // Soft sunlight bands from the upper sea.
  polygon([[119, 8], [132, 8], [153, 101], [131, 101]], "#46d7e435");
  polygon([[147, 8], [158, 8], [195, 101], [181, 101]], "#b2fff02d");
  polygon([[180, 8], [191, 8], [226, 101], [210, 101]], "#2cd4d02f");
  rect(97, 91, 130, 10, "#08445f");
  // Sunken ruins outside.
  for (const [x, y, w] of [[117, 63, 7], [129, 77, 8], [186, 72, 8], [204, 61, 8]]) {
    rect(x, y, w, 34, "#123f66");
    rect(x - 2, y - 2, w + 4, 3, "#1a4e72");
    rect(x + 1, y + 7, w - 2, 2, "#246185");
  }
  rect(114, 86, 26, 3, "#194767");
  rect(183, 82, 32, 4, "#174564");
  for (const [x, y, color] of [[107, 91, "#aa59ad"], [135, 95, "#e983cd"], [202, 93, "#d26abe"], [213, 91, "#f9a1d4"]]) {
    coral(x, y, color, t);
  }
  // Pixel manta ray drifts across the far water.
  const mx = 187 + Math.sin(t * 0.28) * 15, my = 37 + Math.sin(t * 0.45) * 3;
  polygon([[mx - 20, my - 5], [mx - 8, my - 2], [mx, my - 6], [mx + 8, my - 2],
    [mx + 21, my - 6], [mx + 14, my + 3], [mx + 4, my + 4],
    [mx, my + 13], [mx - 3, my + 3], [mx - 13, my + 2]], "#0b426b");
  rect(mx - 1, my + 12, 1, 9, "#0b426b");
  for (const fish of [
    { x: 113, y: 55, speed: 8, size: 1, phase: 3 },
    { x: 175, y: 72, speed: -6, size: 1.2, phase: 12 },
    { x: 148, y: 64, speed: 6, size: 0.8, phase: 17 }
  ]) {
    const swim = Math.sin(t * 0.8 + fish.phase) * 14;
    drawFish(fish.x + swim, fish.y + Math.sin(t * 1.1 + fish.phase) * 2, fish.speed < 0 ? -1 : 1, fish.size);
  }
  // Bubble strings; discrete rings, no particle library.
  for (let i = 0; i < 7; i++) {
    const y = 96 - ((t * (5 + i % 3) + i * 14) % 83);
    const x = 160 + Math.sin(i * 3.1 + t * 1.2) * 5;
    rect(x, y, i % 3 ? 2 : 3, 2, "#b9fff2");
    rect(x + 1, y + 2, 1, 1, "#63dbde");
  }
  ctx.restore();
  // Frame stones and rivets.
  for (const [x, y] of [[98, 48], [108, 22], [144, 3], [195, 8], [223, 37], [224, 79], [102, 80]]) {
    rect(x, y, 5, 4, "#566e80");
    rect(x + 1, y + 1, 2, 1, "#7c92a4");
  }
  rect(99, 100, 125, 5, "#15344d");
  rect(103, 102, 117, 2, "#4f7189");
}
function coral(x, y, color, t) {
  const sway = Math.round(Math.sin(t * 1.2 + x * 0.3) * 2);
  linePixels(x, y + 7, x + sway, y - 9, color, 2);
  linePixels(x + sway, y - 2, x + sway - 8, y - 12, color, 2);
  linePixels(x + sway, y - 5, x + sway + 7, y - 15, color, 2);
  linePixels(x, y + 2, x - 8, y - 5, color, 2);
}
function drawFish(x, y, direction, size) {
  const w = Math.max(5, Math.floor(7 * size));
  const xx = Math.round(x), yy = Math.round(y);
  ellipse(xx, yy, w / 2 + 1, 3, "#ffd37f", 1);
  polygon([[xx - direction * (w / 2), yy],
    [xx - direction * (w / 2 + 4), yy - 3],
    [xx - direction * (w / 2 + 4), yy + 3]], "#ed9850");
  rect(xx + direction * 2, yy - 1, 1, 1, "#1e3b51");
  rect(xx - 1, yy + 1, 2, 1, "#fff1aa");
}
function seaweed(x, y, t, height = 21) {
  const color = "#257f76", light = "#3bafa0";
  for (let i = 0; i < height; i += 3) {
    const wave = Math.round(Math.sin(t * 1.2 + i * 0.28 + x) * 2 + i * 0.1);
    rect(x + wave, y - i, 2, 5, i % 2 ? color : light);
    if (i % 6 === 0) rect(x + wave - 3, y - i, 5, 2, color);
  }
}
function lamps() {
  for (const [x, y] of [[105, 65], [215, 65], [297, 36], [30, 112], [74, 108]]) {
    ellipse(x + 2, y + 7, 12, 13, "#9c653526", 3);
    rect(x, y, 8, 13, "#694a39");
    rect(x + 1, y + 2, 6, 8, "#d58b49");
    rect(x + 2, y + 3, 4, 6, "#ffe7a0");
    rect(x + 3, y + 4, 2, 3, "#fff9ce");
    rect(x + 1, y + 11, 6, 2, "#3e3b40");
  }
}
function leftBookshelf(t) {
  rect(10, 45, 83, 56, "#0b2037");
  rect(14, 48, 78, 3, "#895c57");
  rect(16, 71, 73, 4, "#895c57");
  rect(13, 97, 81, 4, "#895c57");
  rect(18, 75, 3, 19, "#4b7c9c");
  rect(23, 79, 4, 15, "#b16bd3");
  rect(30, 76, 4, 18, "#f5bc6d");
  rect(37, 81, 3, 13, "#469aa8");
  rect(44, 74, 5, 20, "#715dcb");
  rect(53, 79, 3, 15, "#d07a86");
  rect(59, 76, 4, 18, "#60c6b8");
  rect(66, 79, 3, 15, "#e5b86d");
  // Shell, terrarium jar, and coral.
  ellipse(30, 62, 9, 6, "#bca494", 2);
  rect(25, 63, 12, 1, "#806f72");
  rect(72, 55, 12, 14, "#447497");
  rect(74, 58, 9, 10, "#9259bf");
  rect(76, 60, 4, 5, "#e89be7");
  rect(69, 52, 16, 3, "#f0c17a");
  rect(69, 68, 16, 2, "#113047");
  for (let i = 0; i < 3; i++) {
    rect(84 - i * 4, 85 - i * 3, 2, 4, ["#68e1bc", "#f795d2", "#95e7ef"][i]);
  }
  seaweed(3, 88, t, 31);
  seaweed(93, 101, t, 16);
}
function bed() {
  // Pillow cave and patchwork duvet.
  ellipse(48, 123, 47, 34, "#151a3e", 3);
  ellipse(48, 119, 40, 28, "#635a94", 3);
  ellipse(48, 122, 35, 22, "#333456", 3);
  for (const [x, y] of [[20, 112], [29, 101], [52, 95], [72, 104]]) {
    rect(x, y, 4, 4, "#8476a7");
  }
  rect(17, 137, 73, 16, "#9672aa");
  ellipse(55, 139, 38, 11, "#17677d", 2);
  ellipse(54, 143, 40, 12, "#1a526f", 2);
  rect(27, 128, 28, 7, "#a9b8d0");
  rect(30, 130, 26, 4, "#dbe5e0");
  polygon([[30, 139], [62, 135], [88, 143], [81, 150], [20, 149]], "#2697a1");
  rect(15, 151, 79, 4, "#a9859e");
  rect(24, 154, 63, 3, "#432f60");
  rect(6, 149, 5, 5, "#ec8cef");
  rect(9, 145, 4, 10, "#a95cda");
  rect(12, 151, 4, 7, "#c28fea");
}
function banner() {
  rect(255, 16, 43, 4, "#d5aa68");
  rect(259, 19, 35, 35, "#c9a76a");
  rect(262, 20, 29, 31, "#063852");
  polygon([[259, 51], [294, 51], [276, 65]], "#cca873");
  polygon([[263, 49], [290, 49], [276, 60]], "#075575");
  // Simplified pixel octopus family crest.
  ellipse(276, 32, 6, 5, "#55e4cf", 2);
  rect(269, 36, 3, 9, "#55e4cf");
  rect(280, 36, 3, 9, "#55e4cf");
  rect(274, 35, 5, 12, "#55e4cf");
  rect(269, 46, 3, 2, "#55e4cf");
  rect(281, 46, 3, 2, "#55e4cf");
  rect(273, 32, 1, 1, "#063852");
  rect(278, 32, 1, 1, "#063852");
  rect(302, 12, 2, 18, "#355f6e");
  rect(300, 30, 6, 8, "#4fbac5");
  rect(301, 33, 4, 4, "#b7ffff");
}
function workbench(t) {
  rect(232, 107, 84, 29, "#202f52");
  rect(225, 104, 95, 7, "#976b71");
  rect(227, 105, 91, 2, "#f3b784");
  rect(228, 109, 31, 35, "#543b58");
  rect(260, 109, 29, 35, "#473651");
  rect(291, 109, 26, 35, "#56415d");
  for (const x of [231, 294]) {
    rect(x, 118, 24, 2, "#826375");
    rect(x + 10, 121, 3, 4, "#b59272");
  }
  // Monitor triptych, waveform and planets.
  rect(236, 80, 24, 23, "#07243c");
  rect(239, 83, 18, 16, "#0f6b86");
  for (let i = 0; i < 12; i++) rect(241 + i, 92 + Math.floor(Math.sin(t * 2 + i * 1.2) * 3), 1, 1, "#8efde2");
  rect(262, 68, 29, 35, "#071c39");
  rect(265, 71, 23, 29, "#0c5579");
  // Pixel squiggle denoting microscope specimen / helix.
  for (let i = 0; i < 17; i += 2) {
    rect(274 + Math.round(Math.sin(i / 3) * 5), 76 + i, 2, 2, "#8af4e1");
    rect(279 - Math.round(Math.sin(i / 3) * 5), 76 + i, 2, 2, "#92b1ee");
  }
  rect(294, 80, 22, 23, "#091b35");
  rect(296, 83, 17, 16, "#105a81");
  ellipse(304, 91, 6, 4, "#67d6d0", 1);
  ellipse(304, 91, 3, 2, "#105a81", 1);
  rect(250, 102, 10, 2, "#617a86");
  rect(269, 102, 20, 3, "#5b6b8a");
  rect(297, 102, 17, 2, "#5a759a");
  rect(238, 99, 7, 6, "#577fb2");
  rect(240, 96, 3, 5, "#d4eaf1");
  rect(308, 100, 4, 5, "#78e8e4");
  rect(312, 100, 3, 5, "#dc8de5");
  rect(245, 143, 2, 5, "#172639");
  rect(305, 143, 2, 5, "#172639");
}
function carpet() {
  ellipse(164, 156, 53, 17, "#102b41", 2);
  ellipse(164, 155, 50, 15, "#2394a0", 2);
  ellipse(164, 155, 45, 12, "#116d7f", 2);
  // Deliberately chunky octopus emblem.
  ellipse(164, 152, 7, 5, "#69d5c4", 2);
  for (const [dx, dy] of [[-12, 3], [-8, 8], [0, 10], [8, 8], [12, 3]]) {
    rect(164 + dx, 155 + dy * 0.5, 5, 2, "#69d5c4");
  }
  rect(162, 151, 1, 1, "#146b79");
  rect(166, 151, 1, 1, "#146b79");
}
function crystal(x, y) {
  polygon([[x, y - 15], [x + 5, y - 9], [x + 4, y], [x, y + 3], [x - 4, y]], "#b978f2");
  polygon([[x, y - 13], [x + 2, y - 8], [x, y], [x - 2, y - 6]], "#f0c4ff");
  polygon([[x - 7, y - 8], [x - 4, y - 4], [x - 3, y + 4], [x - 8, y + 2]], "#9a79e7");
  polygon([[x + 8, y - 10], [x + 11, y - 3], [x + 6, y + 4], [x + 5, y - 1]], "#d58bff");
}
function foregroundTable() {
  // Low coffee table intentionally appears in front of Pip at the far right.
  rect(245, 156, 69, 15, "#513650");
  rect(247, 151, 69, 7, "#a66e69");
  rect(246, 150, 70, 2, "#e3a67e");
  rect(252, 169, 7, 10, "#3d2b4b");
  rect(299, 169, 7, 10, "#3d2b4b");
  crystal(264, 148);
  rect(280, 140, 10, 14, "#3e95ad");
  rect(281, 140, 8, 2, "#e7c389");
  rect(284, 144, 2, 7, "#fff0e0");
  rect(295, 145, 9, 2, "#f1ba69");
  rect(298, 141, 3, 12, "#eead5d");
  rect(296, 148, 10, 3, "#f1ba69");
}
function foregroundFlora(t) {
  seaweed(8, 175, t, 17);
  seaweed(18, 178, t, 21);
  seaweed(95, 174, t, 10);
  seaweed(315, 171, t, 22);
  for (const [x, y] of [[8, 169], [23, 164], [94, 174], [312, 173]]) {
    rect(x, y, 6, 3, "#a95bba");
    rect(x + 2, y - 6, 2, 9, "#d67cc9");
  }
}
function vine(x, t) {
  const y0 = -3;
  for (let i = 0; i < 11; i++) {
    const y = y0 + i * 5;
    const shift = Math.round(Math.sin(t * 0.55 + i * 0.4 + x) * 1.5);
    rect(x + shift, y, 2, 6, "#327b65");
    if (i % 2) rect(x + shift - 4, y + 2, 6, 2, "#55af73");
    else rect(x + shift + 1, y + 2, 5, 2, "#3a9b75");
  }
}
function drawPip(t) {
  const x = Math.round(state.x);
  const bob = Math.round(Math.sin(t * (state.moving ? 8 : 2.5)) * (state.moving ? 1.5 : 0.6));
  const y = Math.round(state.y - 3 + bob);
  ellipse(x, Math.round(state.y + 1), 17, 3, "#0d2d43", 1);
  // Eight curled arms, four pairs, each with a bright outer edge.
  const arms = [
    [-17, -8, -19, -16], [-15, -5, -20, -3], [-10, -3, -13, 1], [-4, -2, -4, 2],
    [17, -8, 19, -16], [15, -5, 20, -3], [10, -3, 13, 1], [4, -2, 4, 2]
  ];
  for (const [sx, sy, ex, ey] of arms) {
    linePixels(x + sx * 0.7, y + sy, x + ex, y + ey, P.purple, 3);
    rect(x + ex, y + ey, 3, 3, P.highlight);
  }
  // Body made of thick stepped scan lines, not a smoothed vector.
  ellipse(x, y - 13, 15, 12, "#6e45ad", 2);
  ellipse(x, y - 14, 13, 12, P.violet, 2);
  rect(x - 11, y - 21, 20, 5, "#c793ef");
  rect(x - 11, y - 16, 22, 7, P.violet);
  rect(x - 12, y - 10, 24, 5, P.purple);
  rect(x - 9, y - 6, 18, 4, "#9e5dcf");
  rect(x - 11, y - 22, 9, 2, "#e0adff");
  // Aviator goggles sit on Pip's crown.
  rect(x - 10, y - 26, 8, 4, "#926845");
  rect(x + 2, y - 26, 8, 4, "#926845");
  rect(x - 9, y - 26, 6, 3, "#e7af59");
  rect(x + 3, y - 26, 6, 3, "#e7af59");
  rect(x - 8, y - 25, 4, 2, "#93f5f7");
  rect(x + 4, y - 25, 4, 2, "#93f5f7");
  rect(x - 2, y - 25, 4, 1, "#d19b56");
  // Large bright eyes and tiny smiling mouth.
  const blink = (t % 5.4) > 5.24 && !reducedMotion;
  if (blink) {
    rect(x - 7, y - 14, 6, 2, "#322447");
    rect(x + 3, y - 14, 6, 2, "#322447");
  } else {
    rect(x - 8, y - 17, 7, 8, "#f8fbff");
    rect(x + 3, y - 17, 7, 8, "#f8fbff");
    rect(x + (state.facing < 0 ? -7 : -4), y - 14, 3, 4, "#202238");
    rect(x + (state.facing < 0 ? 4 : 7), y - 14, 3, 4, "#202238");
    rect(x - 6, y - 16, 1, 2, "#ffffff");
    rect(x + 5, y - 16, 1, 2, "#ffffff");
  }
  rect(x, y - 7, 3, 1, "#593278");
  rect(x + 1, y - 6, 1, 1, "#593278");
  rect(x - 10, y - 9, 3, 2, "#ea8ece");
  rect(x + 8, y - 9, 3, 2, "#ea8ece");
}
function selectionHighlight() {
  const p = hovered || PLACES.find(o => o.id === state.pending);
  if (!p) return;
  ctx.strokeStyle = "#c6fff4";
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  ctx.strokeRect(p.bounds.x + 1.5, p.bounds.y + 1.5, p.bounds.w - 2, p.bounds.h - 2);
  ctx.setLineDash([]);
  const labelWidth = Math.min(p.label.length * 4 + 6, 107);
  let tx = p.bounds.x + 2;
  if (tx + labelWidth > 318) tx = 318 - labelWidth;
  const ty = Math.max(15, p.bounds.y - 8);
  rect(tx, ty - 6, labelWidth, 8, "#061d30");
  ctx.fillStyle = "#d5ffee";
  ctx.font = "bold 5px monospace";
  ctx.fillText(p.label.toUpperCase(), tx + 3, ty, labelWidth - 5);
}
function render(t) {
  ctx.imageSmoothingEnabled = false;
  stoneWall();
  windowOcean(t);
  stoneFloor();
  vine(63, t);
  vine(81, t);
  vine(244, t);
  leftBookshelf(t);
  banner();
  bed();
  workbench(t);
  lamps();
  carpet();
  drawPip(t);
  foregroundTable();
  foregroundFlora(t);
  selectionHighlight();
}
function say(message, speaker = "PIP") {
  document.getElementById("speaker").textContent = speaker;
  speech.textContent = message;
}
function highlightButton(id = null) {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.visit === id));
}
function go(id) {
  const place = PLACES.find(p => p.id === id);
  if (!place) return;
  visit(state, place.id);
  highlightButton(id);
  say("ON MY WAY TO THE " + place.label.toUpperCase() + "!");
}
function inspect() {
  const place = closestPlace(state);
  if (place) go(place.id);
  else say("LET'S GET A LITTLE CLOSER! Tap something you'd like to explore.");
}
function frame(time) {
  const dt = lastFrame ? Math.min((time - lastFrame) / 1000, 0.05) : 0;
  lastFrame = time;
  if (!document.hidden) {
    if (!reducedMotion) clock += dt;
    const x = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    const y = (held.has("down") ? 1 : 0) - (held.has("up") ? 1 : 0);
    if (x || y) moveManual(state, x, y, dt);
    else {
      const result = advance(state, dt);
      if (result) {
        highlightButton(result.place.id);
        count.textContent = state.visited.length + " / " + PLACES.length;
        say(result.line);
        if (result.completed && !discoveredAll) {
          discoveredAll = true;
          window.setTimeout(() => say("WE FOUND EVERYTHING! THIS REALLY FEELS LIKE HOME NOW. THANK YOU, CAPTAIN!"), 2600);
        }
      }
    }
    render(clock);
  }
  window.requestAnimationFrame(frame);
}
function pixelPoint(event) {
  const b = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - b.left) * WORLD.width / b.width,
    y: (event.clientY - b.top) * WORLD.height / b.height
  };
}
canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0 && event.pointerType === "mouse") return;
  const { x, y } = pixelPoint(event);
  const place = hitPlace(x, y);
  if (place) go(place.id);
  else {
    walkTo(state, x, y);
    highlightButton();
    say("EXPLORING! There's so much room for an octopus.");
  }
  canvas.focus({ preventScroll: true });
});
canvas.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse") return;
  const { x, y } = pixelPoint(event);
  hovered = hitPlace(x, y);
  canvas.style.cursor = hovered ? "pointer" : "crosshair";
});
canvas.addEventListener("pointerleave", () => { hovered = null; });
buttons.forEach(button => button.addEventListener("click", () => go(button.dataset.visit)));
inspectButton.addEventListener("click", inspect);
const keyMap = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  a: "left", d: "right", w: "up", s: "down"
};
window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const tag = event.target.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || event.target.isContentEditable;
  if (typing) return;
  const key = keyMap[event.key] || keyMap[event.key.toLowerCase()];
  if (key) {
    if (event.key.startsWith("Arrow")) event.preventDefault();
    held.add(key);
  } else if ((event.key.toLowerCase() === "e" || event.code === "Space") &&
      (event.target === canvas || event.target === document.body)) {
    event.preventDefault();
    if (!event.repeat) inspect();
  }
});
window.addEventListener("keyup", event => {
  const key = keyMap[event.key] || keyMap[event.key.toLowerCase()];
  if (key) held.delete(key);
});
window.addEventListener("blur", () => held.clear());
document.querySelectorAll("[data-dir]").forEach(button => {
  const direction = button.dataset.dir;
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    held.add(direction);
    button.setPointerCapture(event.pointerId);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, () => held.delete(direction));
  }
});
render(0);
window.requestAnimationFrame(frame);
