/* Site search. Products come from data.js, other pages from the list below. */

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
  ...EDFIN_QUESTIONS.map((q) => ({ title: q.question, url: `help.html#${q.id}`, note: q.answer, words: `${q.question} ${q.answer}` })),
];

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
  const typing = e.target.closest?.("input, textarea, select");
  if ((e.key === "/" && !e.ctrlKey && !e.metaKey && !typing) || (e.key === "k" && (e.ctrlKey || e.metaKey))) {
    e.preventDefault();
    openSearch();
  }
});
