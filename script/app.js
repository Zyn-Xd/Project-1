/* EdFin site behaviour. Plain JavaScript, no libraries. */

/* ---------- Settings you may want to change ---------- */

const WHATSAPP = "2348098866334";
const EMAIL = "contactus@edfinmfb.com";

// Paste the full profile address between the quotes. Empty ones stay hidden.
const SOCIAL_LINKS = {
  facebook: "",
  instagram: "",
  linkedin: "",
  twitter: "",
  youtube: "",
};

/* ---------- Helpers ---------- */

const ROOT = document.documentElement.dataset.root;
const $ = (id) => document.getElementById(id);
const naira = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const months = (n) => (n === 1 ? "1 month" : n + " months");
// The month and year a number of months from now, such as "September 2027".
function monthFromNow(count) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + count, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
// Money fields accept commas, a naira sign and short forms such as 50k or 1.5m.
function readMoney(input) {
  return parseMoney(input.value);
}
function parseMoney(typed) {
  const text = typed.toLowerCase().replace(/[^\d.a-z]/g, "").replace(/^(ngn|n)/, "");
  const [, digits = "0", unit = ""] = text.match(/^(\d*\.?\d+|\d+)\.?([a-z]?)/) || [];
  const scale = { k: 1e3, t: 1e3, m: 1e6, b: 1e9 }[unit] || 1;
  return Math.min(Math.floor(Number(digits) * scale + 1e-6), 999999999999);
}

document.querySelectorAll("[data-money]").forEach((input) => {
  input.addEventListener("blur", () => {
    const value = readMoney(input);
    input.value = value ? value.toLocaleString("en-NG") : input.value.trim() ? "0" : "";
  });
});

// Screen readers announce sliders as "9 months" instead of "9".
function describeSlider(slider) {
  slider.setAttribute("aria-valuetext", months(Number(slider.value)));
  if (!slider.closest(".stepper")) return;
  slider.previousElementSibling.disabled = slider.value === slider.min;
  slider.nextElementSibling.disabled = slider.value === slider.max;
}
document.querySelectorAll("input[type=range]").forEach((slider) => {
  // Buttons on each side move it by one month, which is hard to do with a finger.
  const box = document.createElement("div");
  box.className = "stepper";
  slider.replaceWith(box);
  box.append(slider);
  [["\u2212", "One month less", -1], ["+", "One month more", 1]].forEach(([sign, name, change]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = sign;
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => {
      slider.value = Number(slider.value) + change;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    });
    change < 0 ? box.prepend(button) : box.append(button);
  });
  slider.addEventListener("input", () => describeSlider(slider));
  describeSlider(slider);
});

// Copies text. If the browser refuses, selects it on the page instead.
async function copyText(text, message, node) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    node.select ? node.select() : getSelection().selectAllChildren(node);
    toast("Text selected. Copy it from here.");
  }
}

// Copies a link that opens this page with the same numbers filled in.
async function copyLink(values, id) {
  const link = new URL(location.href);
  link.search = new URLSearchParams(values);
  link.hash = id;
  try {
    await navigator.clipboard.writeText(link.href);
    toast("Link copied.");
  } catch {
    prompt("Copy this link:", link.href);
  }
}
// Fills a field from the page address, such as ?amount=500000.
function fillFromAddress(id, name) {
  const text = new URLSearchParams(location.search).get(name);
  const value = text ? Number(text) : NaN;
  if (!(value >= 0)) return;
  // A menu keeps its choice when the address asks for one it does not have.
  if ($(id).tagName === "SELECT" && ![...$(id).options].some((option) => option.value === text)) return;
  $(id).value = $(id).hasAttribute("data-money") ? Math.floor(value).toLocaleString("en-NG") : value;
  if ($(id).type === "range") describeSlider($(id));
}

// "Start again" puts a tool back to its first example. The fields change just after this event.
document.addEventListener("reset", (e) =>
  setTimeout(() => {
    e.target.querySelectorAll("input[type=range]").forEach(describeSlider);
    e.target.dispatchEvent(new Event("input", { bubbles: true }));
  })
);

/* ---------- Phone menu ---------- */

const menuButton = document.querySelector(".menu-button");
const menu = $("site-menu");
// Matches the width in components.css where the menu becomes a button.
const narrow = matchMedia("(max-width: 72rem)");
addEventListener("resize", () => !narrow.matches && setMenu(false));

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.textContent = open ? "Close" : "Menu";
  menu.classList.toggle("is-open", open);
}
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
// Close when the visitor taps elsewhere or tabs past the end of the menu.
["pointerdown", "focusin"].forEach((type) =>
  document.addEventListener(type, (e) => {
    if (menu.classList.contains("is-open") && !menu.contains(e.target) && !menuButton.contains(e.target)) setMenu(false);
  })
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Enquiry dialog, sent through WhatsApp ---------- */

function openWhatsApp(text) {
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  // A browser may block the new tab without telling the page, so always say what to do.
  toast(`If WhatsApp did not open, message 0${WHATSAPP.slice(3, 6)} ${WHATSAPP.slice(6, 9)} ${WHATSAPP.slice(9)}.`);
}

const dialog = $("enquiry");

function openEnquiry(title, message) {
  $("enquiry-title").textContent = title;
  $("enquiry-text").value = message;
  fillName();
  showError("enquiry-name", "enquiry-error", "");
  showError("enquiry-text", "enquiry-text-error", "");
  dialog.showModal();
}

document.querySelectorAll("[data-enquire]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const product = link.dataset.enquire;
    openEnquiry(product, `I would like to know more about ${product}. What do I need to get started?`);
  });
});

$("enquiry-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());

$("enquiry-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("enquiry-name").value.trim();
  // Checked last to first, so focus lands on the first field with a problem.
  const written = showError("enquiry-text", "enquiry-text-error", $("enquiry-text").value.trim() ? "" : "Write a short message.");
  if (!showError("enquiry-name", "enquiry-error", name ? "" : "Enter your name.") || !written) return;
  const text = `Hello EdFin, my name is ${name}. ${$("enquiry-text").value.trim()}`;
  openWhatsApp(text);
  dialog.close();
});

// Shows or clears an error. Returns true when the field is fine.
// Pass focus = false for checks that run while someone is still typing.
function showError(inputId, errorId, message, focus = true) {
  $(errorId).textContent = message;
  if (message) {
    $(inputId).setAttribute("aria-invalid", "true");
    if (focus) {
      $(inputId).focus();
      $(inputId).addEventListener("input", () => showError(inputId, errorId, ""), { once: true });
    }
  } else {
    $(inputId).removeAttribute("aria-invalid");
  }
  return !message;
}

// Very long messages can be cut off on their way to WhatsApp or an email app.
function countLeft(inputId, noteId) {
  const input = $(inputId);
  const start = $(noteId).textContent;
  input.addEventListener("input", () => {
    const left = input.maxLength - input.value.length;
    $(noteId).textContent = left <= 200 ? `${left} ${left === 1 ? "character" : "characters"} left.` : start;
  });
}
countLeft("enquiry-text", "enquiry-left");

/* ---------- The visitor's name ---------- */

// A name typed in one form fills the others. It is kept in this tab only.
const nameFields = ["enquiry-name", "apply-name", "name"].map($).filter(Boolean);
function fillName() {
  try {
    const name = sessionStorage.getItem("edfin-name") || "";
    nameFields.forEach((field) => (field.value = field.value || name));
  } catch {
    // Storage is blocked, so each form asks again.
  }
}
nameFields.forEach((field) =>
  field.addEventListener("input", () => {
    try {
      sessionStorage.setItem("edfin-name", field.value.trim());
    } catch {
      // Storage is blocked.
    }
  })
);
fillName();

/* ---------- Referral code ---------- */

if ($("copy-code")) {
  $("copy-code").addEventListener("click", async () => {
    const button = $("copy-code");
    try {
      await navigator.clipboard.writeText($("referral-code").textContent);
      button.textContent = "Copied";
    } catch {
      // Clipboard blocked: select the code so it can be copied by hand.
      getSelection().selectAllChildren($("referral-code"));
      button.textContent = "Code selected";
    }
    setTimeout(() => (button.textContent = "Copy code"), 2500);
  });
}

/* ---------- Opening hours, always in Lagos time ---------- */

function updateHours() {
  const lagos = new Date(Date.now() + 60 * 60 * 1000); // Lagos is UTC+1 all year
  const day = lagos.getUTCDay();
  const hour = lagos.getUTCHours();
  const weekday = day >= 1 && day <= 5;
  const open = weekday && hour >= 8 && hour < 16;
  const nextDay = weekday && hour < 8 ? "today" : day >= 5 || day === 0 ? (day === 0 ? "tomorrow" : "on Monday") : "tomorrow";
  $("open-status").textContent = open
    ? "Usually open now, until 4pm"
    : day === 6
      ? "Saturday visits are by appointment"
      : `Closed now. Usually opens ${nextDay} at 8am`;
  $("open-status").classList.toggle("is-open", open);
}

/* ---------- Social icons ---------- */

const social = Object.entries(SOCIAL_LINKS).filter(([, url]) => url);
social.forEach(([name, url]) => {
  const item = document.createElement("li");
  const link = document.createElement("a");
  const icon = document.createElement("img");
  link.href = url;
  icon.src = `${ROOT}assets/image/${name}.png`;
  icon.alt = name === "twitter" ? "X" : name[0].toUpperCase() + name.slice(1);
  icon.width = icon.height = 40;
  link.append(icon);
  item.append(link);
  $("social").append(item);
});
$("social").hidden = !social.length;

if ($("open-status")) {
  updateHours();
  setInterval(updateHours, 60 * 1000);
}
