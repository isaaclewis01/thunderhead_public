(() => {
  "use strict";
  const dialog = document.getElementById("terminal");
  const output = document.getElementById("output");
  const input = document.getElementById("cmd");
  const form = document.getElementById("command");
  let sequence = [];
  const code = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  function openTerminal() { if (!dialog.open) dialog.showModal(); input.focus(); }
  document.getElementById("signal").addEventListener("click", openTerminal);
  document.getElementById("close").addEventListener("click", () => dialog.close());
  document.addEventListener("keydown", event => {
    if (event.target.matches("input,textarea") || event.ctrlKey || event.metaKey || event.altKey) return;
    sequence.push(event.key);
    sequence = sequence.slice(-code.length);
    if (sequence.join("|") === code.join("|")) { sequence = []; openTerminal(); }
  });
  const replies = {
    help: "COMMANDS: help, whoami, status, cosmos, six, forward, clear, exit",
    whoami: "THUNDERHEAD. A software project, not an oracle. Humans remain in control.",
    status: "PUBLIC DOCUMENTATION: ONLINE\nLOCAL PROTOTYPE: UNVERIFIED\nHIDDEN ARCHIVE: FICTIONAL",
    cosmos: "ARCHIVE INDEX: 006\nThe sixth door was never locked.",
    forward: "Hope. Peace. Forward.",
    octopus: "OCTOPOD ARCHIVE // 8 arms, 3 hearts, one extremely curious mind.\\nPIP: I have already pressed the button.",
    ghosttree: "ROOT 001 // Nature. Science. Reality. Ground.\\nSomewhere in the Lost River, a quiet tree keeps growing.",
    portal: "TEST CHAMBER // The cake is still under review.\\nReminder: momentum is conserved.",
    fibonacci: "1 1 2 3 5 8 13 21 34 55 89\\nNature doesn't need a straight line to find its way.",
    kronos: "KRONOS // LOCAL SYSTEM\\nThe real companion lives on the captain's machine. This terminal is only a public easter egg.",
    lightcycle: "ARCADE LINK // /games/lightcycle/\\nTwo riders enter the Grid. The walls keep score.",
    six: "Six fragments. One question. What will you build?\\nTry looking beneath the roots."
  };
  form.addEventListener("submit", event => {
    event.preventDefault();
    const cmd = input.value.trim().toLowerCase();
    input.value = "";
    if (!cmd) return;
    if (cmd === "exit") { dialog.close(); return; }
    if (cmd === "clear") { output.textContent = ""; return; }
    output.textContent += "\n> " + cmd + "\n" + (replies[cmd] || "Unknown command. Type help.");
    output.scrollTop = output.scrollHeight;
  });
})();