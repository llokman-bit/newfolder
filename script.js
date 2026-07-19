const EMAILJS_PUBLIC_KEY = "P0N1mVYMaYicQ25OA";
const EMAILJS_SERVICE_ID = "service_vjf3fza";
const EMAILJS_TEMPLATE_ID = "template_44f26g4";

emailjs.init(EMAILJS_PUBLIC_KEY);

// ---------- reveal slides on scroll ----------
const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        setActiveDot(entry.target.id);
      }
    });
  },
  { threshold: 0.5 }
);

slides.forEach((slide) => observer.observe(slide));

function setActiveDot(slideId) {
  dots.forEach((dot) => {
    dot.classList.toggle("is-active", dot.dataset.target === slideId);
  });
}

// ---------- dot nav click-to-scroll ----------
let isLocked = false;

dots.forEach((dot) => {
  dot.addEventListener("click", () => {
    if (isLocked) return;
    const target = document.getElementById(dot.dataset.target);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  });
});

// ---------- confirmation bloom + scroll lock ----------
const track = document.getElementById("track");
const confirmOverlay = document.getElementById("confirm-overlay");
const confirmLine = document.getElementById("confirm-line");
const gcalLink = document.getElementById("gcal-link");
const icsLink = document.getElementById("ics-link");

function pad(n) {
  return String(n).padStart(2, "0");
}

function parseTimeString(timeStr) {
  const [time, meridiem] = timeStr.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return { hours, minutes };
}

function buildEventWindow(dateValue, timeValue) {
  const { hours, minutes } = parseTimeString(timeValue);
  const start = new Date(dateValue + "T00:00:00");
  start.setHours(hours, minutes, 0, 0);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000); // 2-hour dinner
  return { start, end };
}

function formatICSDate(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function formatGCalDate(date) {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function buildGoogleCalendarLink(start, end) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Dinner",
    dates: `${formatGCalDate(start)}/${formatGCalDate(end)}`,
    details: "See you there.",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildICSObjectURL(start, end) {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@dinner-invite`,
    `DTSTAMP:${formatICSDate(new Date())}Z`,
    `DTSTART:${formatICSDate(start)}`,
    `DTEND:${formatICSDate(end)}`,
    "SUMMARY:Dinner",
    "DESCRIPTION:See you there.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  return URL.createObjectURL(blob);
}

function celebrateAndLock(formattedDate, timeValue, dateValue) {
  isLocked = true;
  track.style.overflowY = "hidden";
  confirmLine.textContent = `${formattedDate} at ${timeValue}. I'll see you then.`;
  confirmOverlay.classList.add("is-active");
  confirmOverlay.setAttribute("aria-hidden", "false");

  const { start, end } = buildEventWindow(dateValue, timeValue);
  gcalLink.href = buildGoogleCalendarLink(start, end);
  icsLink.href = buildICSObjectURL(start, end);
}

// ---------- RSVP form ----------
const form = document.getElementById("rsvp-form");
const statusEl = document.getElementById("rsvp-status");
const submitBtn = document.getElementById("rsvp-submit");

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const dateValue = document.getElementById("rsvp-date").value;
  const timeValue = document.getElementById("rsvp-time").value;

  if (!dateValue || !timeValue) {
    statusEl.textContent = "Pick a date and a time first.";
    return;
  }

  if (dateValue < "2026-08-05") {
    statusEl.textContent = "Pick a date on or after August 5, 2026.";
    return;
  }

  const formattedDate = new Date(dateValue + "T00:00:00").toLocaleDateString(
    "en-US",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" }
  );

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";
  statusEl.textContent = "";

  emailjs
    .send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      chosen_date: formattedDate,
      chosen_time: timeValue,
    })
    .then(() => {
      submitBtn.textContent = "Saved";
      statusEl.textContent = `${formattedDate} at ${timeValue}. I'll see you then.`;
      celebrateAndLock(formattedDate, timeValue, dateValue);
    })
    .catch((error) => {
      console.error("EmailJS error:", error);
      submitBtn.disabled = false;
      submitBtn.textContent = "Save the date";
      statusEl.textContent = "That didn't send — mind trying again?";
    });
});