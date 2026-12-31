"use strict";

const navigationLinks = Array.from(document.querySelectorAll(".site-nav a"));

function updateCurrentLocation() {
  const currentHash = window.location.hash || "#overview";

  for (const link of navigationLinks) {
    if (link.hash === currentHash) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

window.addEventListener("hashchange", updateCurrentLocation);
updateCurrentLocation();
