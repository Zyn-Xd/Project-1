/* Shared components: theme, toasts, search, tabs, carousel, reveal,
   comparison, application form, help filter and table picker.
   Uses the helpers in app.js and the product list in data.js. */

const calm = matchMedia("(prefers-reduced-motion: reduce)");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/* ---------- Toasts ---------- */

function toast(message) {
  const note = el("p", { className: "toast", textContent: message });
  $("toasts").append(note);
  setTimeout(() => note.classList.add("is-leaving"), 3200);
  setTimeout(() => note.remove(), 3600);
}

/* ---------- Dark mode ---------- */

const themeButton = $("theme-toggle");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}
setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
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

document.querySelectorAll(".site-menu a").forEach((link) => {
  if (!link.hash && link.pathname === location.pathname) link.setAttribute("aria-current", "page");
});

/* ---------- Search ---------- */

const PAGES = [
  ["Savings accounts", "savings.html", "save goal planner target"],
  ["Loans", "loans.html", "borrow calculator repayment interest"],
  ["Study abroad", "study-abroad.html", "canada us europe prodigy mpower student"],
  ["Compare products", "compare.html", "difference choose"],
  ["Prepare an application", "apply.html", "apply open account form"],
  ["Make a payment", "contact.html#pay", "pay repay loan repayment"],
  ["Contact, branch and hours", "contact.html", "phone call email whatsapp address map open"],
  ["Help and common questions", "help.html", "faq support question"],
  ["About EdFin", "about.html", "mission vision people partners"],
  ["Loan and savings tables", "tables/index.html", "print schedule monthly"],
  ["School fees planner", "fees.html", "school fees term children monthly plan"],
  ["Demo account", "dashboard.html", "dashboard balance transactions sample"],
];

const SEARCH_ITEMS = [
  ...EDFIN_PRODUCTS.map((p) => ({
    title: p.name,
    url: `products/${p.id}.html`,
    note: p.lead,
    words: [p.name, p.best, p.lead, ...p.who, ...p.uses].join(" ").toLowerCase(),
  })),
  ...PAGES.map(([title, url, words]) => ({ title, url, note: "", words: `${title} ${words}`.toLowerCase() })),
];

function matchAll(text, query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

function runSearch() {
  const query = $("search-input").value.trim();
  const found = SEARCH_ITEMS.filter((item) => matchAll(item.words, query))
    // Names that contain the query come before descriptions that do.
    .sort((a, b) => matchAll(b.title.toLowerCase(), query) - matchAll(a.title.toLowerCase(), query))
    .slice(0, query ? 8 : 5);
  $("search-count").textContent = !query
    ? "Popular products"
    : found.length
      ? `${found.length} ${found.length === 1 ? "result" : "results"}`
      : "No results. Try a shorter word, such as fees.";
  $("search-results").replaceChildren(
    ...found.map((item) =>
      el("li", {}, el("a", { href: ROOT + item.url }, el("strong", { textContent: item.title }), el("span", { textContent: item.note })))
    )
  );
}

function openSearch() {
  if (document.querySelector("dialog[open]")) return;
  $("search-input").value = "";
  runSearch();
  $("search").showModal();
}
$("search-open").addEventListener("click", openSearch);
$("search-close").addEventListener("click", () => $("search").close());
$("search").addEventListener("click", (e) => (e.target === $("search") || e.target.closest("a")) && $("search").close());
$("search-input").addEventListener("input", runSearch);
$("search-input").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "Enter") {
    const first = $("search-results").querySelector("a");
    if (!first) return;
    e.preventDefault();
    e.key === "Enter" ? first.click() : first.focus();
  }
});
$("search-results").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const links = [...$("search-results").querySelectorAll("a")];
  const next = links.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
  (next < 0 ? $("search-input") : links[Math.min(next, links.length - 1)]).focus();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.target.closest("input, textarea, select")) {
    e.preventDefault();
    openSearch();
  }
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
  select(0);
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

/* ---------- Compare page ---------- */

if ($("compare-rows")) {
  const rows = [...$("compare-rows").rows];
  const filters = [...$("compare-filters").children];
  const boxes = rows.map((row) => row.querySelector("input"));

  const filter = (kind) => {
    filters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.kind === kind)));
    rows.forEach((row) => (row.hidden = kind !== "all" && row.dataset.kind !== kind));
    const shown = rows.filter((row) => !row.hidden).length;
    $("compare-count").textContent = `Showing ${shown} of ${rows.length} products`;
  };

  const showSide = () => {
    const picked = boxes.filter((box) => box.checked).map((box) => EDFIN_PRODUCTS.find((p) => p.id === box.value));
    boxes.forEach((box) => (box.disabled = picked.length === 3 && !box.checked));
    if (!picked.length) {
      $("compare-side").replaceChildren(el("p", { textContent: "Tick up to three products to compare them here." }));
      return;
    }
    const list = (items) => el("ul", {}, ...items.map((item) => el("li", { textContent: item })));
    $("compare-side").replaceChildren(
      ...picked.map((p) =>
        el(
          "article",
          {},
          el("h2", { textContent: p.name }),
          el("p", { textContent: p.lead }),
          el("h3", { textContent: "Use it for" }),
          list(p.uses),
          el("h3", { textContent: "Who it is for" }),
          list(p.who),
          el("a", { className: "button", href: `${ROOT}products/${p.id}.html`, textContent: "See details", ariaLabel: `See details of ${p.name}` })
        )
      )
    );
  };

  filters.forEach((button) => button.addEventListener("click", () => filter(button.dataset.kind)));
  boxes.forEach((box) => box.addEventListener("change", showSide));
  filter("all");
  showSide();
}

/* ---------- Application form ---------- */

if ($("apply-form")) {
  const steps = [...document.querySelectorAll("[data-step]")];
  const marks = [...$("apply-progress").children];
  let current = 0;

  const wanted = new URLSearchParams(location.search).get("product");
  $("apply-products").append(
    ...EDFIN_PRODUCTS.map((p) =>
      el(
        "label",
        {},
        el("input", { type: "radio", name: "apply-product", value: p.id, checked: p.id === wanted }),
        el("span", {}, el("strong", { textContent: p.name }), el("small", { textContent: p.best }))
      )
    )
  );

  const chosen = () => EDFIN_PRODUCTS.find((p) => p.id === document.querySelector("[name=apply-product]:checked")?.value);

  const message = () => {
    const note = $("apply-note").value.trim();
    return [
      `Hello EdFin, my name is ${$("apply-name").value.trim()}.`,
      `I am interested in ${chosen().name}.`,
      `Amount: ${naira(readMoney($("apply-amount")))}. Time: ${months(Number($("apply-months").value))}.`,
      note,
      "What do I need to do next?",
    ].filter(Boolean).join("\n");
  };

  const checks = [
    () => {
      $("apply-product-error").textContent = chosen() ? "" : "Choose a product.";
      return Boolean(chosen());
    },
    () => showError("apply-amount", "apply-amount-error", readMoney($("apply-amount")) ? "" : "Enter an amount above zero."),
    () => showError("apply-name", "apply-name-error", $("apply-name").value.trim() ? "" : "Enter your name."),
    () => true,
  ];

  const show = (index) => {
    current = index;
    steps.forEach((step, i) => (step.hidden = i !== index));
    marks.forEach((mark, i) => {
      mark.classList.toggle("is-done", i < index);
      i === index ? mark.setAttribute("aria-current", "step") : mark.removeAttribute("aria-current");
    });
    $("apply-back").hidden = index === 0;
    $("apply-next").textContent = index === steps.length - 1 ? "Continue in WhatsApp" : "Continue";
    if (index === steps.length - 1) $("apply-preview").textContent = message();
    steps[index].querySelector("legend").focus();
  };

  $("apply-months").addEventListener("input", () => ($("apply-months-out").textContent = months(Number($("apply-months").value))));
  $("apply-back").addEventListener("click", () => show(current - 1));
  $("apply-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checks[current]()) return;
    if (current < steps.length - 1) return show(current + 1);
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
    toast("Your message is ready to send in WhatsApp.");
  });
}

/* ---------- Help filter ---------- */

if ($("help-filter")) {
  const items = [...document.querySelectorAll(".help-group details")];
  $("help-filter").addEventListener("input", () => {
    const query = $("help-filter").value.trim();
    items.forEach((item) => {
      item.hidden = !matchAll(item.textContent.toLowerCase(), query);
      item.open = Boolean(query) && !item.hidden;
    });
    document.querySelectorAll(".help-group").forEach((group) => (group.hidden = !group.querySelector("details:not([hidden])")));
    const shown = items.filter((item) => !item.hidden).length;
    $("help-count").textContent = query ? `${shown} of ${items.length} questions` : "";
    $("help-empty").hidden = shown > 0;
  });
}

/* ---------- Printable tables ---------- */

document.querySelectorAll("[data-print]").forEach((button) => button.addEventListener("click", () => print()));

document.querySelectorAll("[data-picker]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    location.href = form.querySelector("select").value;
  });
});

/* ---------- School fees planner ----------
   Twelve equal savings from May to April cover three terms of fees.
   Saving starts in May, so the balance never drops below zero. */

const FEE_MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
const FEES_DUE = ["Sep", "Jan", "Apr"];

if ($("fees-form")) {
  const feePlan = () => {
    const fee = readMoney($("fees-amount"));
    const children = Number($("fees-children").value);
    const term = fee * children;
    return { fee, children, term, monthly: Math.ceil(term / 4) };
  };

  const drawFees = () => {
    const p = feePlan();
    $("fees-month").textContent = naira(p.monthly);
    $("fees-note").textContent = p.fee ? `That covers ${naira(p.term * 3)} of fees over the year.` : "Enter the fees for one term.";
    let balance = 0;
    $("fee-year").replaceChildren(
      ...FEE_MONTHS.map((month) => {
        const due = FEES_DUE.includes(month);
        balance += p.monthly - (due ? p.term : 0);
        const bar = el("span", { className: "fee-bar" });
        bar.style.setProperty("--share", p.term ? balance / (p.term * 1.25) : 0);
        const item = el(
          "li",
          { className: due ? "is-due" : "" },
          el("span", { className: "fee-track" }, bar),
          el("strong", { textContent: month }),
          el("span", { className: "fee-left", textContent: naira(balance) }),
          el("span", { className: "fee-due", textContent: due ? `after ${naira(p.term)} fees` : "" })
        );
        return item;
      })
    );
  };
  $("fees-form").addEventListener("input", drawFees);
  $("fees-form").addEventListener("submit", (e) => e.preventDefault());
  $("fees-ask").addEventListener("click", (e) => {
    e.preventDefault();
    const p = feePlan();
    openEnquiry(
      "Ask about a school fees plan",
      p.fee
        ? `I want to save ${naira(p.monthly)} a month for school fees of ${naira(p.fee)} a term for ${p.children === 1 ? "1 child" : p.children + " children"}. Which account suits this plan?`
        : "I want to save for school fees. Which account would suit me?"
    );
  });
  drawFees();
}
