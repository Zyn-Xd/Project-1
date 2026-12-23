/* Shared components: theme, toasts, tabs, carousel, reveal, help filter
   and table picker.
   Uses the helpers in app.js and the product list in data.js. */

const calm = matchMedia("(prefers-reduced-motion: reduce)");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Lower case, without accents or apostrophes, so "lenders" finds "lender’s".
const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").replace(/[^a-z0-9₦]+/g, " ");

// True when every word of the query appears in the text.
function matchAll(text, query) {
  const target = plain(text);
  return plain(query).split(" ").filter(Boolean).every((word) => target.includes(word));
}

/* ---------- Toasts ---------- */

function toast(message) {
  const note = el("p", { className: "toast", textContent: message });
  $("toasts").append(note);
  // Longer messages stay up longer.
  const time = Math.max(3200, message.length * 90);
  setTimeout(() => note.classList.add("is-leaving"), time);
  setTimeout(() => note.remove(), time + 400);
}

/* ---------- CSV files ---------- */

// Quotes cells that need it. Text that a spreadsheet would run as a formula gets a leading quote mark.
function csvText(rows) {
  const cell = (value) => {
    const text = typeof value === "string" && /^[=+\-@]/.test(value) ? "'" + value : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

function downloadCsv(name, rows) {
  // The byte order mark lets Excel read the text as UTF-8.
  const link = el("a", { href: URL.createObjectURL(new Blob(["\ufeff" + csvText(rows)], { type: "text/csv" })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ---------- Dark mode ---------- */

const themeButton = $("theme-toggle");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  document.querySelector("meta[name=theme-color]").content = theme === "dark" ? "#0c1611" : "#0d3b2a";
  // Colours the browser's own controls and scroll bars to match.
  document.querySelector("meta[name=color-scheme]").content = theme;
}
setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
// Keep other open tabs on the same theme.
addEventListener("storage", (e) => {
  if (e.key === "edfin-theme" && e.newValue) setTheme(e.newValue === "dark" ? "dark" : "light");
});
// Follow the device until the visitor makes their own choice.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  let saved = null;
  try {
    saved = localStorage.getItem("edfin-theme");
  } catch {
    // Storage is blocked, so there is no saved choice.
  }
  if (!saved) setTheme(e.matches ? "dark" : "light");
});
themeButton.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try {
    localStorage.setItem("edfin-theme", theme);
  } catch {
    // Storage is blocked: the choice lasts until the page changes.
  }
});

/* ---------- Header and back to top ---------- */

const toTop = $("to-top");

function onScroll() {
  document.querySelector(".site-header").classList.toggle("is-stuck", scrollY > 8);
  toTop.hidden = scrollY < innerHeight * 1.5;
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();
toTop.addEventListener("click", () => {
  scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
  document.querySelector(".wordmark").focus({ preventScroll: true });
});

// "page" marks the page itself, "true" marks the section a product page belongs to.
const section = document.querySelector(".crumbs li:nth-child(2) a")?.pathname;
document.querySelectorAll(".site-menu a, .footer-links a").forEach((link) => {
  if (link.hash) return;
  if (link.pathname === location.pathname) link.setAttribute("aria-current", "page");
  else if (link.pathname === section) link.setAttribute("aria-current", "true");
});

/* ---------- Tabs ----------
   Markup: <div data-tabs aria-label="…"> with children [data-tab="Label"].
   Without JavaScript every panel stays visible. */

document.querySelectorAll("[data-tabs]").forEach((group, groupIndex) => {
  const panels = [...group.querySelectorAll(":scope > [data-tab]")];
  const list = el("div", { className: "tab-list" });
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", group.getAttribute("aria-label"));
  group.removeAttribute("aria-label");

  const tabs = panels.map((panel, i) => {
    const id = `tab-${groupIndex}-${i}`;
    const tab = el("button", { type: "button", id, textContent: panel.dataset.tab });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", id + "-panel");
    panel.id = id + "-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", id);
    tab.addEventListener("click", () => select(i));
    return tab;
  });

  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
  }

  list.addEventListener("keydown", (e) => {
    const now = tabs.indexOf(document.activeElement);
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const index = (next + tabs.length) % tabs.length;
    select(index);
    tabs[index].focus();
  });

  list.append(...tabs);
  group.prepend(list);
  group.classList.add("has-tabs");
  // ?show=12 months opens that tab.
  const wanted = new URLSearchParams(location.search).get("show");
  select(Math.max(panels.findIndex((panel) => panel.dataset.tab === wanted), 0));
});

/* ---------- Carousel (native scrolling, plus buttons) ---------- */

document.querySelectorAll("[data-carousel]").forEach((carousel) => {
  const track = carousel.querySelector(".carousel-track");
  const back = el("button", { type: "button", className: "button button-ghost", textContent: "Previous" });
  const next = el("button", { type: "button", className: "button button-ghost", textContent: "Next" });

  const step = (direction) => {
    const card = track.firstElementChild.getBoundingClientRect().width;
    track.scrollBy({ left: direction * card, behavior: calm.matches ? "auto" : "smooth" });
  };
  const update = () => {
    back.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
  };
  back.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  track.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(track);
  // Several "Next" buttons would sound the same, so each one names its list.
  back.setAttribute("aria-label", `Previous: ${track.getAttribute("aria-label")}`);
  next.setAttribute("aria-label", `Next: ${track.getAttribute("aria-label")}`);
  carousel.append(el("div", { className: "carousel-buttons" }, back, next));
  update();
});

/* ---------- Reveal on scroll ----------
   Only hides things that start below the screen, so nothing flashes. */

if (!calm.matches && "IntersectionObserver" in window) {
  const targets = document.querySelectorAll(
    ".section-head, .account, .loan, .partner, .tool-link, .funds-grid > *, .about-statement, .about-photo, .people li, .pay-grid > *, .contact-grid > *, .steps li, .split > *, .help-group, .calc-grid > *, .planner-grid > *"
  );
  const watcher = new IntersectionObserver(
    (entries) =>
      entries.filter((entry) => entry.isIntersecting).forEach((entry, i) => {
        entry.target.style.transitionDelay = Math.min(i * 80, 320) + "ms";
        entry.target.classList.add("is-in");
        watcher.unobserve(entry.target);
        // Hand the element back to its own hover styles once it has arrived.
        setTimeout(() => {
          entry.target.classList.remove("reveal", "is-in");
          entry.target.style.transitionDelay = "";
        }, 1200);
      }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  targets.forEach((target) => {
    if (target.getBoundingClientRect().top < innerHeight) return;
    target.classList.add("reveal");
    watcher.observe(target);
  });
}

/* ---------- Count up ---------- */

function countTo(node, value) {
  const from = Number(node.dataset.value) || 0;
  node.dataset.value = value;
  cancelAnimationFrame(node.frame);
  if (calm.matches) {
    node.textContent = naira(value);
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 600, 1);
    node.textContent = naira(from + (value - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) node.frame = requestAnimationFrame(tick);
  };
  node.frame = requestAnimationFrame(tick);
}

/* ---------- Help filter ---------- */

if ($("help-filter")) {
  const items = [...document.querySelectorAll(".help-group details")];
  // Opens every answer that is showing, or closes them once all are open.
  const shownItems = () => items.filter((item) => !item.hidden);
  const nameButton = () => ($("help-all").textContent = shownItems().every((item) => item.open) ? "Close every answer" : "Open every answer");
  $("help-all").addEventListener("click", () => {
    const open = !shownItems().every((item) => item.open);
    shownItems().forEach((item) => (item.open = open));
    nameButton();
  });
  items.forEach((item) => item.addEventListener("toggle", nameButton));
  const filterHelp = () => {
    const query = $("help-filter").value.trim();
    // Keep the search in the address, so the page can be shared or reloaded.
    const address = new URL(location.href);
    query ? address.searchParams.set("q", query) : address.searchParams.delete("q");
    if (address.href !== location.href) history.replaceState(null, "", address.href);
    items.forEach((item) => {
      item.hidden = !matchAll(item.textContent.toLowerCase(), query);
      item.open = Boolean(query) && !item.hidden;
    });
    document.querySelectorAll(".help-group").forEach((group) => (group.hidden = !group.querySelector("details:not([hidden])")));
    const shown = items.filter((item) => !item.hidden).length;
    $("help-count").textContent = query ? `${shown} of ${items.length} questions` : "";
    $("help-empty").hidden = shown > 0;
  };
  $("help-filter").addEventListener("input", filterHelp);
  $("help-filter").value = new URLSearchParams(location.search).get("q") || "";
  if ($("help-filter").value) filterHelp();
}

/* ---------- Printable tables ---------- */

// A print button inside a tool prints that tool. One in the page heading prints the whole page.
document.querySelectorAll("[data-print]").forEach((button) =>
  button.addEventListener("click", () => {
    const tool = button.closest(".planner, .calculator, #fees-planner");
    tool?.classList.add("print-this");
    document.body.classList.toggle("print-one", Boolean(tool));
    print();
  })
);
addEventListener("afterprint", () => {
  document.body.classList.remove("print-one");
  document.querySelector(".print-this")?.classList.remove("print-this");
});

// Downloads the tables on show. Amounts become plain numbers, so a spreadsheet can add them up.
document.querySelector("[data-table-csv]")?.addEventListener("click", () => {
  const value = (text) => (/^(₦[\d,]+|\d+)$/.test(text) ? Number(text.replace(/\D/g, "")) : text);
  const tables = [...document.querySelectorAll("main table")].filter((table) => !table.closest("[hidden]"));
  const rows = tables.flatMap((table) => [[table.caption.textContent.trim()], ...[...table.rows].map((row) => [...row.cells].map((cell) => value(cell.textContent.trim()))), []]);
  downloadCsv(location.pathname.split("/").pop().replace(".html", ".csv"), rows);
  toast("Table downloaded.");
});

document.querySelectorAll("[data-picker]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    location.href = form.querySelector("select").value;
  });
});

/* ---------- Links to one question ---------- */

function openQuestion() {
  const question = location.hash && document.getElementById(location.hash.slice(1));
  if (question?.tagName !== "DETAILS") return;
  question.open = true;
  question.scrollIntoView();
}
addEventListener("hashchange", openQuestion);
openQuestion();

/* ---------- Clearing stored data ---------- */

if ($("clear-data")) {
  $("clear-data").addEventListener("click", () => {
    try {
      [localStorage, sessionStorage].forEach((store) => Object.keys(store).filter((key) => key.startsWith("edfin-")).forEach((key) => store.removeItem(key)));
      toast("Cleared.");
    } catch {
      toast("Your browser blocks storage, so there is nothing to clear.");
    }
  });
}
