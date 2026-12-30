import { CUES, DEFAULT_CUE, getCue, nextCue } from "./lighting-cues.mjs";

const stage = document.querySelector("#echo-stage");
const name = document.querySelector("#cue-name");
const mood = document.querySelector("#cue-mood");
const description = document.querySelector("#cue-description");
const status = document.querySelector("#light-status");
const autoButton = document.querySelector("#auto-cues");
const cueButtons = [...document.querySelectorAll("[data-cue-button]")];
let activeCue = DEFAULT_CUE;
let autoplay = null;

function selectCue(id) {
  const cue = getCue(id);
  activeCue = cue.id;
  stage.dataset.cue = cue.id;
  name.textContent = cue.name;
  mood.textContent = cue.mood;
  description.textContent = cue.description;
  status.textContent = "Echo selected " + cue.name + " / " + cue.mood + ".";
  for (const button of cueButtons) {
    const selected = button.dataset.cueButton === cue.id;
    button.setAttribute("aria-pressed", String(selected));
  }
}

function setAuto(enabled) {
  if (autoplay !== null) {
    window.clearInterval(autoplay);
    autoplay = null;
  }
  if (enabled) {
    autoplay = window.setInterval(() => selectCue(nextCue(activeCue)), 7000);
  }
  autoButton.setAttribute("aria-pressed", String(enabled));
  autoButton.textContent = enabled ? "Pause sequence" : "Play sequence";
  status.textContent = enabled ? "Echo's four-cue sequence is playing." : "Sequence paused. Select any cue.";
}

for (const button of cueButtons) {
  button.addEventListener("click", () => selectCue(button.dataset.cueButton));
}
autoButton.addEventListener("click", () => setAuto(autoplay === null));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && autoplay !== null) setAuto(false);
});
selectCue(DEFAULT_CUE);
// Do not autoplay: people choose when the animated scene begins.
