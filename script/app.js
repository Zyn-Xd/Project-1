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

// Suggestions shown under "Who is the money for?"
const SUGGESTIONS = {
  parent: [
    ["wise", "EdFin Wise", "Cover school fees when they fall due before your income does."],
    ["kolo", "EdFin Kolo", "Start a saving habit early, with a target to reach."],
    ["wealth-plus", "EdFin Wealth Plus", "Save towards a larger financial goal."],
  ],
  student: [
    ["prodigy", "Prodigy loan", "Borrow for a degree abroad, with an EdFin referral code."],
    ["mpower", "MPOWER loan", "Apply through EdFin on the MPOWER platform."],
    ["proof-of-funds", "Proof of funds", "Show that you can pay for your studies abroad."],
  ],
  teacher: [
    ["empower", "EdFin Empower", "A personal loan to help you build your skills."],
    ["wealth", "EdFin Wealth", "Save and make transactions from one account."],
    ["invest", "EdFin Invest", "Set aside a fixed amount over a period of time."],
  ],
  school: [
    ["asset", "EdFin Asset", "Build classrooms or buy teaching aids and software."],
    ["flow", "EdFin Flow", "Cover salaries, rent or uniforms between terms."],
    ["wealth-plus", "EdFin Wealth Plus", "Save towards the school’s next goal."],
  ],
};

/* ---------- Helpers ---------- */

const ROOT = document.documentElement.dataset.root;
const $ = (id) => document.getElementById(id);
const naira = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const months = (n) => (n === 1 ? "1 month" : n + " months");
// Money fields accept digits and commas; anything after a decimal point is dropped.
const readMoney = (input) => Number(input.value.split(".")[0].replace(/\D/g, "").slice(0, 12));

document.querySelectorAll("[data-money]").forEach((input) => {
  input.addEventListener("blur", () => {
    const value = readMoney(input);
    input.value = value ? value.toLocaleString("en-NG") : input.value.trim() ? "0" : "";
  });
});

/* ---------- Phone menu ---------- */

const menuButton = document.querySelector(".menu-button");
const menu = $("site-menu");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.textContent = open ? "Close" : "Menu";
  menu.classList.toggle("is-open", open);
}
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Product finder ---------- */

if ($("finder-results")) {
  const choices = document.querySelectorAll("[data-audience]");
  choices.forEach((choice) => {
    choice.addEventListener("click", () => {
      choices.forEach((c) => c.setAttribute("aria-pressed", String(c === choice)));
      $("finder-results").replaceChildren(
        ...SUGGESTIONS[choice.dataset.audience].map(([id, name, reason]) => {
          const link = document.createElement("a");
          const title = document.createElement("strong");
          const text = document.createElement("span");
          link.href = `${ROOT}products/${id}.html`;
          title.textContent = name;
          text.textContent = reason;
          link.append(title, text);
          return link;
        })
      );
    });
  });
}

/* ---------- Enquiry dialog, sent through WhatsApp ---------- */

const dialog = $("enquiry");

function openEnquiry(title, message) {
  $("enquiry-title").textContent = title;
  $("enquiry-text").value = message;
  showError("enquiry-name", "enquiry-error", "");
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
  if (!showError("enquiry-name", "enquiry-error", name ? "" : "Enter your name.")) return;
  const text = `Hello EdFin, my name is ${name}. ${$("enquiry-text").value.trim()}`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  dialog.close();
});

// Shows or clears an error. Returns true when the field is fine.
function showError(inputId, errorId, message) {
  $(errorId).textContent = message;
  if (message) {
    $(inputId).setAttribute("aria-invalid", "true");
    $(inputId).focus();
  } else {
    $(inputId).removeAttribute("aria-invalid");
  }
  return !message;
}

/* ---------- Savings planner ---------- */

if ($("planner-form")) {
  function plan() {
    const goal = readMoney($("goal"));
    const saved = readMoney($("saved"));
    const time = Number($("goal-months").value);
    const left = Math.max(goal - saved, 0);
    const percent = goal ? Math.min(Math.floor((saved / goal) * 100), 100) : 0;
    return { goal, saved, time, left, percent, monthly: Math.ceil(left / time), weekly: Math.ceil((left * 12) / (time * 52)) };
  }

  function updatePlan() {
    const p = plan();
    $("goal-months-out").textContent = months(p.time);
    $("plan-month").textContent = naira(p.monthly);
    $("plan-note").textContent = !p.goal
      ? "Enter the amount you want to save."
      : p.left
        ? `That is about ${naira(p.weekly)} a week.`
        : "You already have enough for this goal.";
    $("plan-bar").style.width = p.percent + "%";
    $("plan-progress").textContent = `You have ${p.percent}% of your goal so far.`;
  }
  $("planner-form").addEventListener("input", updatePlan);
  updatePlan();
  $("planner-form").addEventListener("submit", (e) => e.preventDefault());
  $("plan-ask").addEventListener("click", (e) => {
    e.preventDefault();
    const p = plan();
    openEnquiry(
      "Ask about a savings goal",
      p.goal
        ? `I want to save ${naira(p.goal)} in ${months(p.time)}. I already have ${naira(p.saved)}. Which account suits this goal?`
        : "I want to start saving. Which account would suit me?"
    );
  });
}

/* ---------- Loan calculator ---------- */

if ($("calc-form")) {
  function loan() {
    const amount = readMoney($("loan-amount"));
    const time = Number($("loan-months").value);
    const yearly = Math.min(Math.max(Number($("loan-rate").value) || 0, 0), 200);
    const rate = yearly / 100 / 12;
    const monthly = rate ? (amount * rate) / (1 - Math.pow(1 + rate, -time)) : amount / time;
    return { amount, time, yearly, rate, monthly, total: monthly * time };
  }

  function updateLoan() {
    const l = loan();
    const interest = Math.round(l.total) - l.amount;
    $("loan-months-out").textContent = months(l.time);
    $("calc-month").textContent = naira(l.monthly);
    $("calc-loan").textContent = naira(l.amount);
    $("calc-interest").textContent = naira(interest);
    $("calc-total").textContent = naira(l.total);
    $("split-loan").style.flexGrow = l.amount || 1;
    $("split-interest").style.flexGrow = interest;

    let balance = l.amount;
    const rows = [];
    for (let month = 1; month <= l.time; month++) {
      const charged = balance * l.rate;
      balance = Math.max(balance + charged - l.monthly, 0);
      const row = document.createElement("tr");
      [month, naira(l.monthly), naira(charged), naira(balance)].forEach((value) => {
        row.insertCell().textContent = value;
      });
      rows.push(row);
    }
    $("schedule-rows").replaceChildren(...rows);
  }
  // Printable tables link here with ?amount= and ?months= already chosen.
  const linked = new URLSearchParams(location.search);
  if (Number(linked.get("amount")) > 0) $("loan-amount").value = Math.floor(Number(linked.get("amount"))).toLocaleString("en-NG");
  if (Number(linked.get("months")) > 0) $("loan-months").value = linked.get("months");
  $("calc-form").addEventListener("input", updateLoan);
  updateLoan();
  $("calc-form").addEventListener("submit", (e) => e.preventDefault());
  $("calc-ask").addEventListener("click", (e) => {
    e.preventDefault();
    const l = loan();
    openEnquiry(
      "Ask about a loan",
      l.amount
        ? `I would like to borrow ${naira(l.amount)} and repay it over ${months(l.time)}. What interest rate and fees would apply?`
        : "I would like to ask about a loan. What interest rate and fees apply?"
    );
  });
}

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

/* ---------- Payment request ---------- */

if ($("pay-form")) {
  $("pay-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const amount = readMoney($("pay-amount"));
    if (!showError("pay-amount", "pay-error", amount ? "" : "Enter an amount above zero.")) return;
    const type = document.querySelector("[name=pay-type]:checked").value;
    openEnquiry("Ask for payment details", `I would like to pay ${naira(amount)}. Payment type: ${type}. Please send me the payment details.`);
  });
}

/* ---------- Contact form, sent through the visitor's email app ---------- */

if ($("contact-form")) {
  $("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const phoneDigits = $("phone").value.replace(/\D/g, "").length;
    // Checked last to first, so focus lands on the first field with a problem.
    const ok = [
      showError("message", "message-error", $("message").value.trim() ? "" : "Write a short message."),
      showError("phone", "phone-error", phoneDigits >= 7 && phoneDigits <= 15 ? "" : "Enter a phone number with 7 to 15 digits."),
      showError("email", "email-error", $("email").value && $("email").validity.valid ? "" : "Enter an email address, such as name@example.com."),
    ].every(Boolean);
    if (!ok) return;

    const name = $("name").value.trim();
    const body = [$("message").value.trim(), "", name, $("email").value, $("phone").value.trim()].join("\n");
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Website enquiry" + (name ? " from " + name : ""))}&body=${encodeURIComponent(body)}`;
    $("contact-status").textContent = `If no email app opened, write to ${EMAIL}. Your message is still here to copy.`;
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
