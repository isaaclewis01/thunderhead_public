import { CUES, DEFAULT_CUE, getCue, nextCue } from "./lighting-cues.mjs";

const el = id => document.getElementById(id);
const stage = el("echo-stage");
const autoButton = el("auto-cues");
const blackoutButton = el("blackout-toggle");
const cueButtons = [...document.querySelectorAll("[data-cue-button]")];
const screenMode = el("screen-mode");
const progress = el("monitor-progress");
const progressRoot = document.querySelector(".cue-progress");
const clock = el("monitor-clock");
let activeCue = DEFAULT_CUE;
let autoplay = null;
let ticker = null;
let nextAt = 0;
let blackout = false;
const cadence = 7000;

function renderMonitor() {
  const cue = getCue(activeCue);
  el("monitor-current").textContent = cue.name;
  el("monitor-mood").textContent = cue.mood;
  el("monitor-next").textContent = getCue(nextCue(activeCue)).name;
  if (!autoplay) {
    clock.textContent = "READY";
    el("monitor-transport").textContent = "Manual cue control";
    progress.style.width = "0%";
    progressRoot.setAttribute("aria-valuenow", "0");
    screenMode.textContent = blackout ? "BLACKOUT" : "MANUAL";
  } else {
    const remaining = Math.max(0, nextAt - Date.now());
    const elapsed = Math.min(cadence, cadence - remaining);
    const percent = Math.round(100 * elapsed / cadence);
    clock.textContent = (remaining / 1000).toFixed(1) + "s";
    el("monitor-transport").textContent = "Automatic sequence";
    progress.style.width = percent + "%";
    progressRoot.setAttribute("aria-valuenow", String(percent));
    screenMode.textContent = blackout ? "BLACKOUT" : "AUTO RUNNING";
  }
}

function selectCue(id) {
  const cue = getCue(id);
  activeCue = cue.id;
  stage.dataset.cue = cue.id;
  el("cue-name").textContent = cue.name;
  el("cue-mood").textContent = cue.mood;
  el("cue-description").textContent = cue.description;
  el("light-status").textContent = "Echo selected " + cue.name + " / " + cue.mood + ".";
  for (const button of cueButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.cueButton === cue.id));
  }
  if (autoplay !== null) nextAt = Date.now() + cadence;
  renderMonitor();
}

function clearAuto() {
  if (autoplay !== null) window.clearInterval(autoplay);
  if (ticker !== null) window.clearInterval(ticker);
  autoplay = null;
  ticker = null;
}
function setAuto(enabled) {
  clearAuto();
  if (enabled) {
    nextAt = Date.now() + cadence;
    autoplay = window.setInterval(() => {
      nextAt = Date.now() + cadence;
      selectCue(nextCue(activeCue));
    }, cadence);
    ticker = window.setInterval(renderMonitor, 100);
  }
  autoButton.setAttribute("aria-pressed", String(enabled));
  autoButton.textContent = enabled ? "Pause sequence" : "Play sequence";
  el("light-status").textContent = enabled ? "Echo's four-cue sequence is playing." : "Sequence paused. Select any cue.";
  renderMonitor();
}

function setBrightness(value) {
  const numeric = Math.max(10, Math.min(100, Number(value) || 85));
  stage.style.filter = "brightness(" + (0.2 + numeric * 0.008).toFixed(2) + ")";
  el("brightness-value").textContent = numeric + "%";
}
function setBlackout(enabled) {
  blackout = enabled;
  stage.classList.toggle("is-blackout", enabled);
  blackoutButton.setAttribute("aria-pressed", String(enabled));
  blackoutButton.textContent = enabled ? "Restore stage" : "Blackout stage";
  renderMonitor();
}

for (const button of cueButtons) {
  button.addEventListener("click", () => selectCue(button.dataset.cueButton));
}
autoButton.addEventListener("click", () => setAuto(autoplay === null));
blackoutButton.addEventListener("click", () => setBlackout(!blackout));
el("master-brightness").addEventListener("input", event => setBrightness(event.target.value));
el("transition-speed").addEventListener("change", event => {
  const accepted = ["300", "900", "1800"];
  stage.style.setProperty("--fade-time", (accepted.includes(event.target.value) ? event.target.value : "900") + "ms");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && autoplay !== null) setAuto(false);
});
setBrightness(el("master-brightness").value);
selectCue(DEFAULT_CUE);
// Explicit user controls only: no autoplay, no camera, no microphone, no hardware bridge.
