// =========================================================
// Visit page: the Google map + parking cards
// One Google Maps embed (no API key). The buttons above it fade the
// map between The Library and each parking spot. Everything it shows
// comes from js/parking-data.js.
// =========================================================

const gmapBox = document.querySelector("[data-gmap]");
const viewsBox = document.getElementById("map-views");
const listBox = document.getElementById("parking-list");

// Every place the map can show: The Library first, then the parking spots
const SPOTS = [LIBRARY_SPOT, ...PARKING];

// Google Maps links (they open the visitor's Google Maps app on phones)
const pubAddress = encodeURIComponent(LIBRARY_SPOT.address);
const embedUrl = (s) => s === LIBRARY_SPOT
  ? `https://maps.google.com/maps?q=${encodeURIComponent(s.search)}&z=16&output=embed`
  // zoom 16 keeps The Library's own label in view next to the parking pin
  : `https://maps.google.com/maps?q=${s.lat},${s.lng}&z=16&output=embed`;
const walkLink = (s) => `https://www.google.com/maps/dir/?api=1&origin=${s.lat},${s.lng}&destination=${pubAddress}&travelmode=walking`;
const driveLink = (s) => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=driving`;

// Rough walking time: straight-line distance, plus a third for street corners, at 80 m a minute
function walkMinutes(s) {
  const rad = Math.PI / 180, a = s, b = LIBRARY_SPOT;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  const meters = 2 * 6371000 * Math.asin(Math.sqrt(h));
  return Math.max(1, Math.round(meters * 1.3 / 80));
}

// ---------- Switching the map (a smooth cross-fade between two frames) ----------
let current = 0;
function showSpot(i) {
  if (!gmapBox) return;
  current = i;
  viewsBox?.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.view) === i)));

  const frames = gmapBox.querySelectorAll("iframe");
  const front = gmapBox.querySelector("iframe.is-front");
  const back = [...frames].find((f) => f !== front);
  const url = embedUrl(SPOTS[i]);
  if (front.getAttribute("src") === url) return;

  gmapBox.classList.add("is-switching");   // dims the old view a touch while the new one loads
  let done = false;
  const swap = () => {
    if (done) return;
    done = true;
    back.classList.add("is-front");
    front.classList.remove("is-front");
    gmapBox.classList.remove("is-switching");
  };
  back.onload = swap;
  setTimeout(swap, 2500);   // safety net: never leave the map waiting on a slow connection
  back.setAttribute("src", url);
  back.title = `Google map showing ${SPOTS[i].name}`;

  const open = document.getElementById("map-open");
  if (open) {
    open.href = i === 0 ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LIBRARY_SPOT.search)}` : walkLink(SPOTS[i]);
    open.textContent = i === 0 ? "Open in Google Maps" : `Walking route from ${SPOTS[i].short} →`;
  }
}

// ---------- The buttons above the map ----------
if (viewsBox) {
  viewsBox.innerHTML = SPOTS.map((s, i) => `
    <button class="map-view${i === 0 ? " map-view--home" : ""}" type="button" data-view="${i}" aria-pressed="${i === 0}">
      <span class="map-view-dot" aria-hidden="true">${i === 0 ? "★" : "P"}</span>${s.short}
    </button>`).join("");
  viewsBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (b) showSpot(Number(b.dataset.view));
  });
}

// ---------- The map itself: don't trap the page scroll ----------
// The map only moves after a click, so scrolling past it (mouse wheel or
// thumb) scrolls the page instead of zooming the map.
if (gmapBox) {
  gmapBox.querySelector(".gmap-shield")?.addEventListener("click", () => gmapBox.classList.add("is-active"));
  gmapBox.addEventListener("mouseleave", () => gmapBox.classList.remove("is-active"));
}

// ---------- Parking cards ----------
if (listBox) {
  listBox.innerHTML = PARKING.map((s, i) => `
    <li class="park-card">
      <span class="park-kind">${s.kind === "lot" ? "Lot" : "Street"} · ${walkMinutes(s)} min walk</span>
      <h3>${s.name}</h3>
      <p class="park-rate">${s.rate}</p>
      <div class="park-actions">
        <button class="link" type="button" data-show="${i + 1}">Show on map</button>
        <a class="park-drive" href="${driveLink(s)}" target="_blank" rel="noopener">Directions</a>
      </div>
    </li>`).join("");

  listBox.addEventListener("click", (e) => {
    const b = e.target.closest("[data-show]");
    if (!b) return;
    showSpot(Number(b.dataset.show));
    document.getElementById("map-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

const pay = document.getElementById("parking-pay");
if (pay && PARKING_PAY) { pay.textContent = PARKING_PAY; pay.hidden = false; }
const note = document.getElementById("parking-note");
if (note && PARKING_NOTE) { note.textContent = PARKING_NOTE; note.hidden = false; }
