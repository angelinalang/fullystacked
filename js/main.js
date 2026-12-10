// =========================================================
// The Library — shared scripts (every page loads this file)
// =========================================================

// ---- Opening hours (24-hour clock). Edit here and the
//      "Open now" stamp + "today" highlight update everywhere.
//      0 = Sunday ... 6 = Saturday. A close time smaller than the
//      open time means after midnight (2 = 2 am the next morning).
//      Source: TravelOK listing — confirm with the client.
const HOURS = {
  0: { open: 11, close: 2 },
  1: { open: 11, close: 2 },
  2: { open: 11, close: 2 },
  3: { open: 11, close: 2 },
  4: { open: 11, close: 2 },
  5: { open: 11, close: 2 },
  6: { open: 11, close: 2 }
};

// ---- Happy hour (24-hour clock, every day). Drives the live
//      "Happy hour now / starts in…" line on the Home page.
const HAPPY_HOUR = { start: 15, end: 18 };

// ---- Form inboxes (Formspree) ----
//      Our site is just files on GitHub Pages, so it has no server to
//      receive form answers. Formspree is a free service that catches
//      them for us and emails them to whoever owns the Formspree form.
//
//      To turn a form on (full steps are in the README):
//        1. Sign up at formspree.io with the email that should get the answers.
//        2. Create a form. Its address looks like https://formspree.io/f/xyzabcd
//        3. Copy only the ID at the end (xyzabcd) and paste it between the quotes below.
//      If an ID is left blank, that form still checks what people typed and
//      thanks them, but nothing is sent anywhere.
const FORMSPREE = {
  application: "mwloggwe",  // Careers page: "Application for teammates"
  // For now the reading list uses the same Formspree form; its emails have
  // the subject "New reading list signup" so they're easy to tell apart.
  // Later, swap in its own form ID (or move it to Mailchimp).
  readingList: "mwloggwe"   // Every footer: "Join the reading list"
};

// Sends one form's answers to Formspree. Both forms use this helper.
//   formId  = an ID from FORMSPREE above
//   answers = an object like { email: "a@b.com" }; each key becomes a
//             labeled line in the email the client receives
// Returns "sent", "failed", or "skipped" (no form ID filled in yet).
// It's "async" because sending takes a moment; callers "await" the result.
async function sendForm(formId, answers) {
  if (!formId) return "skipped"; // form not set up yet, so don't send
  try {
    // fetch() sends the answers to Formspree in the background,
    // so the page never reloads or jumps to another site
    const response = await fetch(`https://formspree.io/f/${formId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(answers) // turn the object into text to send
    });
    return response.ok ? "sent" : "failed"; // ok = Formspree accepted it
  } catch (error) {
    return "failed"; // offline, blocked, or Formspree is down
  }
}

// ---- Mobile navigation ----
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
navToggle?.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
});

// ---- Lamp toggle: light mode / "lamps low" dark mode ----
// The page starts in the saved choice, or dark after 6 pm (see <head>).
const root = document.documentElement;
const lamp = document.querySelector(".lamp");

function labelLamp() {
  const low = root.getAttribute("data-mode") === "dark";
  lamp?.setAttribute("aria-label", low ? "Brighten the lamps (light mode)" : "Dim the lamps (dark mode)");
  lamp?.setAttribute("title", low ? "Brighten the lamps" : "Dim the lamps");
}
lamp?.addEventListener("click", () => {
  const next = root.getAttribute("data-mode") === "dark" ? "light" : "dark";
  root.setAttribute("data-mode", next);
  try { localStorage.setItem("gl-mode", next); } catch (e) { /* storage blocked — still works on this page */ }
  labelLamp();
});
labelLamp();

// ---- Photo slideshow (client asked for moving photos on every page) ----
document.querySelectorAll("[data-slideshow]").forEach((box) => {
  const slides = box.querySelectorAll(".slide");
  const dots = box.querySelectorAll(".slide-dot");
  if (slides.length < 2) return;
  let current = 0;
  let timer;

  function show(i) {
    slides[current].classList.remove("is-active");
    dots[current]?.classList.remove("is-active");
    current = (i + slides.length) % slides.length;
    slides[current].classList.add("is-active");
    dots[current]?.classList.add("is-active");
  }
  const start = () => (timer = setInterval(() => show(current + 1), 5000));

  dots.forEach((dot, i) => dot.addEventListener("click", () => { clearInterval(timer); show(i); start(); }));
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
});

// ---- Time helpers ----
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const now = new Date();

// 13.5 -> "1:30 pm", 2 -> "2 am", 0 or 24 -> "midnight"
function fmtHour(h) {
  if (h % 24 === 0) return "midnight";
  const hh = Math.floor(h) % 12 || 12;
  const mm = h % 1 ? `:${String(Math.round((h % 1) * 60)).padStart(2, "0")}` : "";
  return `${hh}${mm} ${h % 24 >= 12 ? "pm" : "am"}`;
}

// 72 minutes -> "1 h 12 min"
function fmtWait(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h ? `${h} h` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ");
}

// Are we open right now? Late-night hours count toward the day before.
function openState(date = new Date()) {
  const day = date.getDay();
  const hour = date.getHours() + date.getMinutes() / 60;
  const today = HOURS[day];
  const yesterday = HOURS[(day + 6) % 7];
  const lateNight = yesterday && yesterday.close < yesterday.open && hour < yesterday.close;
  const overnight = today && today.close < today.open;
  const openToday = today && hour >= today.open && (overnight || hour < today.close);
  return {
    isOpen: Boolean(lateNight || openToday),
    closesAt: lateNight ? yesterday.close : today?.close,
    opensAt: today?.open ?? 11
  };
}

// ---- Hours card: group days that share the same hours ----
// Seven identical rows become one line: "Every day · 11 am – 2 am".
document.querySelectorAll("[data-hours]").forEach((box) => {
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  const label = (d) => (HOURS[d] ? `${fmtHour(HOURS[d].open)} – ${fmtHour(HOURS[d].close)}` : "Closed");
  const groups = [];
  order.forEach((d) => {
    const last = groups[groups.length - 1];
    if (last && last.hours === label(d)) last.days.push(d);
    else groups.push({ hours: label(d), days: [d] });
  });
  const name = (g) => g.days.length === 7 ? "Every day"
    : g.days.length === 1 ? DAY_NAMES[g.days[0]]
    : `${DAY_NAMES[g.days[0]]} – ${DAY_NAMES[g.days[g.days.length - 1]]}`;

  box.innerHTML = groups.map((g) => `
    <div class="due-row${g.days.includes(now.getDay()) && groups.length > 1 ? " is-today" : ""}">
      <span>${name(g)}</span><strong>${g.hours}</strong>
    </div>`).join("");
});

// ---- Live status: rubber stamp, "Open now" line, happy hour ----
function updateLive() {
  const date = new Date();
  const state = openState(date);

  document.querySelectorAll(".stamp").forEach((stamp) => {
    stamp.classList.toggle("is-closed", !state.isOpen);
    stamp.innerHTML = state.isOpen
      ? `<span>Open now<small>until ${fmtHour(state.closesAt)}</small></span>`
      : `<span>Closed<small>opens at ${fmtHour(state.opensAt)}</small></span>`;
  });

  document.querySelectorAll("[data-open-status]").forEach((el) => {
    el.classList.toggle("is-closed", !state.isOpen);
    el.textContent = state.isOpen ? `Open now · until ${fmtHour(state.closesAt)}` : `Closed · opens ${fmtHour(state.opensAt)}`;
  });

  const minute = date.getHours() * 60 + date.getMinutes();
  const hhStart = HAPPY_HOUR.start * 60;
  const hhEnd = HAPPY_HOUR.end * 60;
  document.querySelectorAll("[data-happy-hour]").forEach((el) => {
    el.hidden = false;
    el.classList.toggle("is-on", minute >= hhStart && minute < hhEnd);
    el.textContent = minute < hhStart - 180 ? `Today at ${fmtHour(HAPPY_HOUR.start)}`
      : minute < hhStart ? `Starts in ${fmtWait(hhStart - minute)}`
      : minute < hhEnd ? `Happening now · ${fmtWait(hhEnd - minute)} left`
      : `Back tomorrow at ${fmtHour(HAPPY_HOUR.start)}`;
  });
}
updateLive();
setInterval(updateLive, 30 * 1000);

// ---- "Join the reading list" email signup (footer, every page) ----
// Sends to the Formspree form in FORMSPREE.readingList (top of this file).
document.querySelectorAll(".signup").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // stop the browser's normal page reload
    const input = form.querySelector("input[type=email]");
    const button = form.querySelector("button[type=submit]");
    const msg = form.querySelector(".signup-msg"); // the line under the button

    // 1. Check the email looks real before sending anything
    if (!input.value.trim() || !input.checkValidity()) {
      msg.textContent = "Please enter a valid email address.";
      input.focus();
      return;
    }

    // 2. Send it. Disabling the button stops double sign-ups from double clicks.
    button.disabled = true;
    msg.textContent = "Adding you to the list…";
    const result = await sendForm(FORMSPREE.readingList, {
      email: input.value.trim(),
      _subject: "New reading list signup"
    });
    button.disabled = false;

    // 3. Tell the guest how it went
    if (result === "failed") {
      msg.textContent = "That didn't go through. Please try again, or call us at (405) 366-7465.";
      return;
    }
    msg.textContent = "You're on the reading list. Thanks!";
    form.reset();
  });
});

// ---- Photo wall lightbox: click a framed photo to see it bigger ----
// Arrow keys (or the arrow buttons) move between photos; Esc closes.
document.querySelectorAll("[data-lightbox]").forEach((wall) => {
  const frames = [...wall.querySelectorAll("button.frame")];
  if (!frames.length) return;
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", "Photo viewer");
  box.innerHTML = `
    <figure><div class="frame"><img alt=""></div><figcaption></figcaption></figure>
    <button class="lightbox-btn lightbox-prev" type="button" aria-label="Previous photo">${icon("m15 18-6-6 6-6")}</button>
    <button class="lightbox-btn lightbox-next" type="button" aria-label="Next photo">${icon("m9 18 6-6-6-6")}</button>
    <button class="lightbox-btn lightbox-close" type="button" aria-label="Close" autofocus>${icon("M18 6 6 18M6 6l12 12")}</button>`;
  document.body.append(box);

  const img = box.querySelector("img");
  const caption = box.querySelector("figcaption");
  let current = 0;

  function show(i) {
    current = (i + frames.length) % frames.length;
    const source = frames[current].querySelector("img");
    const text = frames[current].getAttribute("aria-label").replace(/^Enlarge photo: /, "");
    img.src = source.currentSrc || source.src;
    img.alt = text;
    caption.textContent = text;
  }

  frames.forEach((frame, i) => frame.addEventListener("click", () => { show(i); box.showModal(); }));
  box.querySelector(".lightbox-prev").addEventListener("click", () => show(current - 1));
  box.querySelector(".lightbox-next").addEventListener("click", () => show(current + 1));
  box.querySelector(".lightbox-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); }); // click the dark backdrop
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  });
  box.addEventListener("close", () => frames[current].focus());
});

// ---- Renovation slideshow: scrolls left and right ----
// The photos sit in one sideways-scrolling row (CSS "scroll-snap" lines each
// photo up). On phones people just swipe. The arrow buttons scroll one photo
// at a time and fade out at the ends of the row.
document.querySelectorAll("[data-carousel]").forEach((box) => {
  const track = box.querySelector(".reno-track");
  const prev = box.querySelector('[data-dir="-1"]');
  const next = box.querySelector('[data-dir="1"]');
  if (!track) return;

  // How far one "step" is: the width of a slide plus the gap after it
  const step = () => {
    const slide = track.querySelector(".reno-slide");
    return slide ? slide.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
  };
  const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const move = (dir) => track.scrollBy({ left: dir * step(), behavior: smooth });

  // Turn the arrows off at the start and end of the row
  function updateButtons() {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max;
  }

  prev?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  // Keyboard: click or tab into the row, then use the left/right arrow keys
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); move(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
  });
  track.addEventListener("scroll", updateButtons, { passive: true });
  window.addEventListener("resize", updateButtons);
  updateButtons();
});

// ---- Scroll reveal: sections fade and rise in as you reach them ----
// Only things below the fold are hidden, so nothing flickers on load.
// Skipped entirely when the visitor prefers reduced motion.
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const targets = document.querySelectorAll([
    "main .heading", ".story-text", ".story .frame", ".due-card", ".today-grid .bookmark", ".today-grid .note-card",
    ".cover", ".salon-grid .frame", ".rules", ".visit-grid > *", ".catalog-card", ".services > *",
    ".perks > *", ".application", ".footer-top",
    ".corkboard", ".first-visit", ".parking-grid > *"
  ].join(","));
  const targetSet = new Set(targets);

  const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("is-visible");
      seen.unobserve(el);
      // Hand the element back to its own hover transitions once it has landed
      const wait = 900 + parseFloat(el.style.getPropertyValue("--delay") || 0) * 1000;
      setTimeout(() => el.classList.remove("reveal", "is-visible"), wait);
    });
  }, { rootMargin: "0px 0px -10% 0px" });

  targets.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    // Stagger siblings: cards in a row arrive one after another
    const peers = [...el.parentElement.children].filter((c) => targetSet.has(c));
    el.style.setProperty("--delay", `${Math.min(peers.indexOf(el), 4) * 0.12}s`);
    el.classList.add("reveal");
    seen.observe(el);
  });
}

// ---- Footer year ----
const year = document.getElementById("year");
if (year) year.textContent = now.getFullYear();
