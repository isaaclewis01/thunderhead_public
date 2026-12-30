import { SIGNALS, TRACKS, spotifySearchUrl, validateEntries, recommendations } from "./model.mjs";

const key = "thunderhead.kori-studio.001";
const el = id => document.getElementById(id);
const list = el("track-list");
const signals = el("signals");
const form = el("assessment-form");
const status = el("feedback-status");
let selected = "ground-zero";
let feedback = {};

try {
  const raw = localStorage.getItem(key);
  if (raw) {
    const stored = JSON.parse(raw);
    feedback = validateEntries(stored && stored.entries);
  }
} catch {
  // Browsing in private mode, blocked storage, or malformed data must not break the studio.
  status.textContent = "Browser storage is unavailable; assessments will remain in this tab.";
}

function element(tag, className, textValue) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textValue !== undefined) node.textContent = textValue;
  return node;
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, entries: feedback }));
    return true;
  } catch {
    status.textContent = "Saved in this tab only. Export to keep a copy.";
    return false;
  }
}
function renderSignals() {
  for (const signal of SIGNALS) {
    const label = element("label");
    const input = element("input");
    input.type = "checkbox";
    input.name = "signal";
    input.value = signal.id;
    const span = element("span", "", signal.label);
    label.append(input, span);
    signals.append(label);
  }
}
function readForm() {
  const selectedRating = form.querySelector('input[name="rating"]:checked');
  return {
    rating: selectedRating ? Number(selectedRating.value) : null,
    signals: [...form.querySelectorAll('input[name="signal"]:checked')].map(node => node.value),
    note: el("track-note").value.trim().slice(0,1200),
    savedAt: new Date().toISOString()
  };
}
function fillForm() {
  const entry = feedback[selected];
  for (const radio of form.querySelectorAll('input[name="rating"]')) radio.checked = !!entry && Number(radio.value) === entry.rating;
  for (const check of form.querySelectorAll('input[name="signal"]')) check.checked = !!entry && entry.signals.includes(check.value);
  el("track-note").value = entry ? entry.note : "";
  status.textContent = entry ? "Saved assessment loaded. Update it any time." : "";
}
function renderRack() {
  list.replaceChildren();
  for (const [index, track] of TRACKS.entries()) {
    const button = element("button", "track-item");
    button.type = "button";
    button.setAttribute("aria-current", String(selected === track.id));
    const num = element("span","track-index",String(index+1).padStart(2,"0"));
    const info = element("span","track-info");
    info.append(element("strong","",track.title),element("small","",track.artist));
    const mark = element("span","track-mark",feedback[track.id] ? feedback[track.id].rating + "/5" : track.id === "ground-zero" ? "REF" : "↗");
    button.append(num,info,mark);
    button.addEventListener("click",() => choose(track.id));
    list.append(button);
  }
}
function choose(id) {
  const track = TRACKS.find(t => t.id === id);
  if (!track) return;
  selected = id;
  el("current-title").textContent = track.title;
  el("current-artist").textContent = track.artist;
  el("listening-prompt").textContent = track.prompt;
  el("spotify-link").href = spotifySearchUrl(track);
  fillForm();
  renderRack();
}
function renderRecommendations() {
  const root = el("recommendations");
  root.replaceChildren();
  const picks = recommendations(feedback);
  if (!picks.length) {
    root.append(element("p","empty-state","All candidates have an assessment. Clear the journal to start a new experiment."));
    return;
  }
  for (const [index, item] of picks.entries()) {
    const card = element("article","rec-card");
    card.append(element("span","rec-num","EXPERIMENT " + String(index+1).padStart(2,"0")));
    card.append(element("h3","",item.track.title));
    card.append(element("p","artist",item.track.artist));
    card.append(element("p","reason",item.why));
    const action = element("button","", "Study in booth");
    action.type = "button";
    action.addEventListener("click",() => {
      choose(item.track.id);
      el("booth").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      el("current-title").setAttribute("tabindex","-1");
      el("current-title").focus({preventScroll:true});
    });
    card.append(action);
    root.append(card);
  }
}
function renderJournal() {
  const entries = TRACKS.filter(t => feedback[t.id]).map(t => ({ track:t, entry: feedback[t.id] }));
  el("assessed-count").textContent = entries.length;
  el("signal-count").textContent = new Set(entries.flatMap(({entry}) => entry.signals)).size;
  const root = el("journal-items");
  root.replaceChildren();
  if (!entries.length) {
    root.append(element("p","empty-state","No assessments yet. Begin with Ground Zero, then let your ears shape the next three picks."));
    return;
  }
  for (const {track,entry} of entries) {
    const item = element("article","journal-entry");
    const head = element("div","journal-entry-head");
    const title = element("div");
    title.append(element("strong","",track.title + " · " + track.artist));
    if (entry.savedAt && !Number.isNaN(Date.parse(entry.savedAt))) title.append(element("small","", " · " + new Date(entry.savedAt).toLocaleDateString()));
    head.append(title,element("span","entry-score",entry.rating + "/5"));
    item.append(head);
    if (entry.signals.length) item.append(element("p","entry-signals",entry.signals.map(id => SIGNALS.find(s => s.id === id).label).join(" · ")));
    if (entry.note) item.append(element("p","entry-notes",entry.note));
    root.append(item);
  }
}
function refresh() {
  renderRack();
  renderRecommendations();
  renderJournal();
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const entry = readForm();
  if (!entry.rating) {
    status.textContent = "Choose a composition rating from 1 to 5.";
    return;
  }
  feedback[selected] = entry;
  const saved = persist();
  refresh();
  status.textContent = saved ? "Assessment saved on this device." : "Assessment recorded in this tab. Use Export JSON to keep it.";
});
el("export-button").addEventListener("click", () => {
  const payload = { format: "kori-studio-session", version: 1, exportedAt: new Date().toISOString(), entries: feedback };
  const file = new Blob([JSON.stringify(payload,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(file);
  const anchor = element("a");
  anchor.href = url;
  anchor.download = "kori-studio-session.json";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
});
el("clear-button").addEventListener("click", () => {
  if (!Object.keys(feedback).length) {
    status.textContent = "The journal is already empty.";
    return;
  }
  if (!confirm("Delete all Kori's Studio assessments stored in this browser? Export first if you want a copy.")) return;
  feedback = {};
  persist();
  choose(selected);
  refresh();
  status.textContent = "Journal cleared.";
});
renderSignals();
choose(selected);
refresh();
