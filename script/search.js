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
  ["Money terms explained", "money-terms.html", "meaning glossary interest reducing balance term fees working capital"],
  ["School fees planner", "fees.html", "school fees term children monthly plan"],
  ["What this website stores", "your-data.html", "privacy data cookies tracking clear"],
  ["Demo account", "dashboard.html", "dashboard balance transactions sample"],
];

const SEARCH_ITEMS = [
  ...EDFIN_PRODUCTS.map((p) => ({
    title: p.name,
    kind: "Product",
    url: `products/${p.id}.html`,
    note: p.lead,
    words: [p.name, p.best, p.lead, ...p.who, ...p.uses].join(" ").toLowerCase(),
  })),
  ...PAGES.map(([title, url, words]) => ({ title, url, kind: "Page", note: "", words: `${title} ${words}`.toLowerCase() })),
  ...EDFIN_QUESTIONS.map((q) => ({ title: q.question, kind: "Question", url: `help.html#${q.id}`, note: q.answer, words: `${q.question} ${q.answer}` })),
  ...EDFIN_TERMS.map((t) => ({ title: t.name, kind: "Money term", url: `money-terms.html#${t.id}`, note: t.meaning, words: `${t.name} meaning` })),
];

// How many single-letter changes turn one word into another. Swapped letters count once.
function lettersApart(a, b) {
  const rows = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const KNOWN_WORDS = [...new Set(SEARCH_ITEMS.flatMap((item) => plain(item.words).split(" ")))].filter((word) => word.length > 3);

// Replaces each unknown word with the closest known one, if one is close enough.
function fixSpelling(query) {
  return plain(query).trim().split(" ").map((word) => {
    if (word.length < 4 || KNOWN_WORDS.some((known) => known.includes(word))) return word;
    const limit = word.length > 6 ? 2 : 1;
    const [best] = KNOWN_WORDS.map((known) => [known, lettersApart(word, known)]).filter(([, apart]) => apart <= limit).sort((a, b) => a[1] - b[1]);
    return best ? best[0] : word;
  }).join(" ");
}

// Splits a title so the parts that match the query can be marked.
function markMatches(title, query) {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return [title];
  return title.split(new RegExp(`(${words.join("|")})`, "gi")).map((part, i) => (i % 2 ? el("mark", { textContent: part }) : part));
}

// "loan 500k" finds the printable table for the closest amount.
const TABLE_KINDS = [
  ["loan", /loan|borrow|repay/, (amount) => `Repaying a ${amount} loan`],
  ["savings", /sav|goal/, (amount) => `Saving ${amount}`],
  ["fees", /fee|school|term/, (amount) => `School fees of ${amount} a term`],
];

function findTables(query) {
  const [typed] = query.match(/\d[\d,.]*\s*(k|thousand|m|million)?\b/i) || [];
  const amount = typed ? parseMoney(typed) : 0;
  if (amount < 1000) return [];
  const named = TABLE_KINDS.filter(([, words]) => words.test(query.toLowerCase()));
  return (named.length ? named : TABLE_KINDS).map(([kind, , title]) => {
    const closest = EDFIN_TABLES[kind].reduce((best, n) => (Math.abs(n - amount) < Math.abs(best - amount) ? n : best));
    return { title: title(naira(closest)), url: `tables/${kind}-${closest}.html`, note: closest === amount ? "Printable table" : "Closest printable table" };
  });
}

function runSearch() {
  const typed = $("search-input").value.trim();
  const query = /\d/.test(typed) || SEARCH_ITEMS.some((item) => matchAll(item.words, typed)) ? typed : fixSpelling(typed);
  const tables = findTables(typed);
  const found = tables.length ? tables : SEARCH_ITEMS.filter((item) => matchAll(item.words, query))
    // Names that contain the query come before descriptions that do.
    .sort((a, b) => matchAll(b.title.toLowerCase(), query) - matchAll(a.title.toLowerCase(), query))
    .slice(0, query ? 8 : 5);
  $("search-count").textContent = !query
    ? "Popular products"
    : found.length
      ? `${found.length} ${found.length === 1 ? "result" : "results"}${query === typed ? "" : ` for “${query}”`}`
      : "No results. Try a shorter word, such as fees.";
  const help = [
    { title: "Ask the bank", url: "contact.html", note: "Call, message or visit" },
    { title: "Browse common questions", url: "help.html", note: "Savings, loans, study abroad and payments" },
  ];
  $("search-results").replaceChildren(
    ...(found.length ? found : help).map((item) =>
      el("li", {}, el("a", { href: ROOT + item.url }, el("strong", {}, ...markMatches(item.title, query)), ...(item.kind ? [el("small", { textContent: item.kind })] : []), el("span", { textContent: item.note })))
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
