// =========================================================
// Careers page — availability grid + teammate application
// =========================================================

const form = document.getElementById("apply-form");
const cells = document.querySelectorAll(".avail-cell");
const availHelper = document.getElementById("avail-helper");
const success = document.getElementById("form-success");
const failure = document.getElementById("form-error");             // "didn't go through" message
const submitButton = form.querySelector("button[type=submit]");
const positionsHelper = document.getElementById("positions-helper"); // "pick at least one"
const adultHelper = document.getElementById("adult-helper");         // "Required" under 18+

// The start date can't be in the past: set the date picker's minimum to today
const startInput = document.getElementById("start");
const today = new Date();
startInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

// Clear a group's red "Required" note as soon as someone answers it
form.querySelectorAll('input[name="positions"]').forEach((box) =>
  box.addEventListener("change", () => positionsHelper.classList.remove("error")));
form.querySelectorAll('input[name="adult"]').forEach((radio) =>
  radio.addEventListener("change", () => adultHelper.classList.remove("error")));

// Click a box to stamp a time you CAN work
cells.forEach((cell) => {
  cell.addEventListener("click", () => {
    const on = cell.getAttribute("aria-pressed") === "true";
    cell.setAttribute("aria-pressed", String(!on));
    availHelper.classList.remove("error");
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the browser's normal page reload
  // Clear any message left over from an earlier try
  success.classList.remove("show");
  failure.classList.remove("show");
  let valid = true;

  // Text boxes, the date and the hours dropdown marked "required" in the HTML
  form.querySelectorAll("[required]").forEach((input) => {
    const ok = input.value.trim() !== "" && input.checkValidity();
    input.setAttribute("aria-invalid", String(!ok));
    if (!ok) valid = false;
  });

  // Checkbox and yes/no groups: check that at least one answer is ticked
  const positions = [...form.querySelectorAll('input[name="positions"]:checked')].map((box) => box.value);
  if (positions.length === 0) {
    positionsHelper.classList.add("error");
    valid = false;
  }
  const adult = form.querySelector('input[name="adult"]:checked');
  if (!adult) {
    adultHelper.classList.add("error");
    valid = false;
  }

  // Availability grid: at least one time slot stamped
  const picked = [...cells].filter((c) => c.getAttribute("aria-pressed") === "true");
  if (picked.length === 0) {
    availHelper.classList.add("error");
    valid = false;
  }

  if (!valid) {
    form.querySelector('[aria-invalid="true"], .helper.error')?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const f = form.elements;
  const application = {
    name: f["name"].value.trim(),
    phone: f["phone"].value.trim(),
    email: f["email"].value.trim(),
    positions: positions,
    adult: adult.value,
    start: f["start"].value,
    hours: f["hours"].value,
    heard: f["heard"].value,
    certs: f["certs"].value.trim(),
    available: picked.map((c) => c.dataset.slot),
    notAvailable: f["unavailable"].value.trim(),
    experience: f["experience"].value.trim()
  };

  // Send to the Formspree form in FORMSPREE.application (top of main.js).
  // Disable the button while sending so one click can't send it twice.
  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  // Each line below becomes a labeled line in the email to the client.
  // Keys starting with "_" are Formspree settings, not answers:
  //   _subject = the email's subject line
  //   _replyto = hitting "Reply" in the email writes back to the applicant
  const result = await sendForm(FORMSPREE.application, {
    _subject: `Teammate application: ${application.name}`,
    _replyto: application.email,
    name: application.name,
    phone: application.phone,
    email: application.email,
    "position(s)": application.positions.join(", "),
    "18 or older": application.adult,
    "can start": application.start,
    "hours wanted": application.hours,
    available: application.available.join(", "),
    "other schedule notes": application.notAvailable || "None",
    "about them": application.experience || "None",
    certifications: application.certs || "None",
    "heard about us": application.heard || "Not answered"
  });
  submitButton.disabled = false;
  submitButton.removeAttribute("aria-busy");

  if (result === "failed") {
    // Keep everything they typed so they can try again
    failure.classList.add("show");
    failure.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  // Sent (or the form isn't set up yet): clear the form and say thanks
  form.reset();
  cells.forEach((c) => c.setAttribute("aria-pressed", "false"));
  success.classList.add("show");
  success.scrollIntoView({ behavior: "smooth", block: "center" });
});
