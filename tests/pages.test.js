/* Checks that apply to every kind of page. */

const PAGES_TO_CHECK = [
  "index.html", "savings.html", "loans.html", "study-abroad.html", "compare.html", "help.html", "contact.html", "about.html",
  "apply.html", "money-terms.html", "your-data.html", "dashboard.html", "fees.html", "products/kolo.html", "products/wise.html", "products/prodigy.html",
  "tables/index.html", "tables/loan-500000.html", "tables/savings-600000.html", "tables/fees-100000.html",
];

PAGES_TO_CHECK.forEach((page) => {
  test(page, "has one main heading and no repeated ids", (t) => {
    t.equal(t.all("h1").length, 1, "h1 count");
    const ids = t.all("[id]").map((node) => node.id);
    t.equal(ids.filter((id, i) => ids.indexOf(id) !== i).join(), "", "repeated ids");
  });

  test(page, "names every control and image", (t) => {
    const unnamed = t.all("input, select, textarea").filter((field) => !field.labels.length && !field.getAttribute("aria-label"));
    t.equal(unnamed.map((field) => field.id || field.name).join(), "", "fields without a label");
    t.equal(t.all("img:not([alt])").length, 0, "images without alt");
    t.equal(t.all("a, button").filter((n) => !n.textContent.trim() && !n.getAttribute("aria-label") && !n.querySelector("img[alt]:not([alt=''])")).length, 0, "links or buttons without a name");
  });

  test(page, "fits a phone without sideways scrolling", (t) => {
    t.ok(t.doc.documentElement.scrollWidth <= 375, `page is ${t.doc.documentElement.scrollWidth}px wide`);
  }, { width: 375 });
});

test("index.html", "a saved theme beats the device setting", (t) => {
  t.equal(t.doc.documentElement.dataset.theme, "dark", "theme");
  t.equal(t.text("theme-toggle"), "Light mode", "button");
}, { storage: { "edfin-theme": "dark" } });

test("index.html", "dark mode switches and is remembered", (t) => {
  t.win.setTheme("light");
  t.click("theme-toggle");
  t.equal(t.doc.documentElement.dataset.theme, "dark", "theme");
  t.equal(t.win.localStorage.getItem("edfin-theme"), "dark", "saved theme");
  t.click("theme-toggle");
  t.equal(t.doc.documentElement.dataset.theme, "light", "theme");
});

test("index.html", "phone menu opens, and Escape closes it", (t) => {
  const button = t.one(".menu-button");
  t.click(button);
  t.ok(t.get("site-menu").classList.contains("is-open"), "menu did not open");
  t.key(t.doc.body, "Escape");
  t.equal(button.getAttribute("aria-expanded"), "false", "expanded");
}, { width: 390 });

test("index.html", "search finds products and pages", (t) => {
  t.click("search-open");
  t.set("search-input", "school fees");
  t.ok(t.text("search-results").includes("EdFin Wise"), "EdFin Wise missing");
  t.ok(t.text("search-results").includes("School fees planner"), "planner missing");
  t.set("search-input", "zzzz");
  t.equal(t.get("search-results").children.length, 2, "links to help and contact");
});

test("index.html", "phone menu closes when focus or a tap goes elsewhere", (t) => {
  t.click(t.one(".menu-button"));
  t.doc.querySelector("main").dispatchEvent(new t.win.PointerEvent("pointerdown", { bubbles: true }));
  t.ok(!t.get("site-menu").classList.contains("is-open"), "menu stays open after a tap");
}, { width: 390 });

test("index.html", "phone menu resets when the window widens", (t) => {
  t.click(t.one(".menu-button"));
  t.win.frameElement.style.width = "1280px";
  // Sent by hand, because a browser without a window may not draw a frame in time.
  t.win.dispatchEvent(new t.win.Event("resize"));
  t.equal(t.one(".menu-button").getAttribute("aria-expanded"), "false", "expanded");
}, { width: 390 });

test("products/kolo.html", "menu shows the section a product belongs to", (t) => {
  t.equal(t.one(".site-menu [aria-current]").textContent, "Savings", "section");
});

test("fees.html", "footer shows the current page", (t) => {
  t.equal(t.one(".footer-links [aria-current=page]").textContent, "School fees planner", "page");
});

["products/wise.html", "tables/loan-500000.html"].forEach((page) =>
  test(page, "breadcrumb leads home and names the page", (t) => {
    t.ok(t.one(".crumbs a").getAttribute("href").endsWith("index.html"), "first step is not the home page");
    t.equal(t.one(".crumbs [aria-current=page]").textContent, t.one("h1").textContent, "last step");
  })
);

test("index.html", "skip link can move focus to the content", (t) => {
  t.get("main").focus();
  t.equal(t.doc.activeElement.id, "main", "focus");
});

test("index.html", "theme follows a change made in another tab", (t) => {
  t.win.setTheme("light");
  t.win.dispatchEvent(new t.win.StorageEvent("storage", { key: "edfin-theme", newValue: "dark" }));
  t.equal(t.doc.documentElement.dataset.theme, "dark", "theme");
});

test("help.html", "search ignores apostrophes, accents and punctuation", (t) => {
  t.ok(t.win.matchAll("Look on the lender’s list", "lenders LIST"), "apostrophe");
  t.ok(t.win.matchAll("Résumé, fees", "resume fees"), "accent");
  t.ok(!t.win.matchAll("Loans", "savings"), "matches everything");
});

test("index.html", "Ctrl+K and / open search", (t) => {
  t.key(t.doc.body, "k", { ctrlKey: true });
  t.ok(t.get("search").open, "Ctrl+K");
  t.click("search-close");
  t.key(t.doc.body, "/");
  t.ok(t.get("search").open, "/");
});

test("help.html#what-is-proof-of-funds", "a link opens its question", (t) => {
  t.ok(t.get("what-is-proof-of-funds").open, "question is closed");
});

test("index.html", "search answers a help question", (t) => {
  t.click("search-open");
  t.set("search-input", "saturday branch");
  const link = t.one("#search-results a");
  t.ok(link.getAttribute("href").endsWith("help.html#when-is-the-branch-open"), link.getAttribute("href"));
});

test("index.html", "search forgives a spelling mistake", (t) => {
  t.click("search-open");
  t.set("search-input", "shcool feees");
  t.ok(t.text("search-count").includes("school fees"), t.text("search-count"));
  t.ok(t.text("search-results").includes("EdFin Wise"), "EdFin Wise missing");
});

test("index.html", "search marks the matching words", (t) => {
  t.click("search-open");
  t.set("search-input", "planner");
  t.equal(t.one("#search-results mark").textContent, "planner", "marked text");
});

test("index.html", "search finds a printable table by amount", (t) => {
  t.click("search-open");
  t.set("search-input", "loan 500k");
  t.equal(t.all("#search-results a").length, 1, "results");
  t.ok(t.one("#search-results a").getAttribute("href").endsWith("tables/loan-500000.html"), "wrong table");
  t.set("search-input", "160,000");
  t.equal(t.all("#search-results a").length, 3, "one of each table");
});

test("contact.html", "links that open a new tab say so", (t) => {
  t.all("a[target=_blank]").forEach((link) => t.ok(link.textContent.includes("new tab"), link.href));
});

test("products/kolo.html", "carousel buttons name their list", (t) => {
  t.equal(t.all(".carousel-buttons button")[1].getAttribute("aria-label"), "Next: Other products", "name");
});

test("index.html", "without JavaScript the menu shows and script-only buttons hide", (t) => {
  t.doc.documentElement.classList.remove("js");
  t.equal(t.win.getComputedStyle(t.get("site-menu")).display, "flex", "menu");
  t.equal(t.win.getComputedStyle(t.get("search-open")).display, "none", "search button");
}, { width: 390 });

test("index.html", "buttons and footer links are big enough to tap", (t) => {
  const small = t.all("button, .button, .footer-links a").filter((node) => node.offsetParent && node.getBoundingClientRect().height < 43.5);
  t.equal(small.map((node) => node.textContent.trim()).join(), "", "too small");
}, { width: 375 });

["products/kolo.html", "index.html", "about.html"].forEach((page) =>
  test(page, "images reserve their space before they load", (t) => {
    t.equal(t.all("img:not([width]), img:not([height])").map((image) => image.src).join(), "", "images without a size");
  })
);

["index.html", "products/kolo.html"].forEach((page) =>
  test(page, "phones get a smaller photo", async (t) => {
    const photo = t.one("img[srcset]");
    t.ok(photo.currentSrc.includes("/small/"), photo.currentSrc);
    const copies = new Set(t.all("img[srcset]").flatMap((image) => image.srcset.split(", ").map((part) => new URL(part.split(" ")[0], t.doc.baseURI).href)));
    await Promise.all(
      [...copies].map(
        (address) =>
          new Promise((done, fail) => {
            const copy = document.createElement("img");
            copy.onload = done;
            copy.onerror = () => fail(new Error("missing photo " + address));
            copy.src = address;
          })
      )
    );
  }, { width: 375 })
);

test("savings.html", "account thumbnails use a small photo on a wide screen", async (t) => {
  const photo = t.one(".account img");
  photo.loading = "eager";
  await t.wait(50);
  // Chrome may use the 800 pixel copy instead when another page has already loaded it.
  t.ok(photo.currentSrc.includes("/small/"), photo.currentSrc);
  t.ok(photo.sizes.endsWith("15rem"), "sizes: " + photo.sizes);
});

["loans.html", "products/wise.html"].forEach((page) =>
  test(page, "the opening photo loads first", (t) => {
    t.equal(t.one("main img").getAttribute("fetchpriority"), "high", "priority");
    t.ok(t.all("img[loading=lazy]").every((image) => image.decoding === "async"), "a lazy image blocks drawing");
  })
);

PAGES_TO_CHECK.forEach((page) =>
  test(page, "has a title and description for search and sharing", (t) => {
    const read = (selector) => t.one(selector)?.content || "";
    t.ok(t.doc.title.length > 5 && t.doc.title.length <= 70, `title has ${t.doc.title.length} characters`);
    t.ok(read("meta[name=description]").length > 30, "description is too short");
    t.equal(read("meta[property='og:title']"), t.doc.title, "shared title");
  })
);

test("dashboard.html", "sample account stays out of search engines", (t) => {
  t.equal(t.one("meta[name=robots]")?.content, "noindex", "robots");
});

test("loans.html", "explains reducing balance through a link", (t) => {
  t.ok(t.one("a[href$='money-terms.html#reducing-balance']"), "link is missing");
});

test("loans.html", "buttons that need JavaScript hide without it", (t) => {
  t.doc.documentElement.classList.remove("js");
  ["calc-link", "schedule-download", "theme-toggle"].forEach((id) => t.equal(t.win.getComputedStyle(t.get(id)).display, "none", id));
});

test("index.html", "the phone's address bar follows the theme", (t) => {
  const bar = t.one("meta[name=theme-color]");
  t.equal(bar.content, "#0d3b2a", "light");
  t.click("theme-toggle");
  t.equal(bar.content, "#0c1611", "dark");
}, { storage: { "edfin-theme": "light" } });

test("savings.html", "paper shows sections that have not scrolled into view", (t) => {
  const section = t.one(".planner-grid > *");
  section.classList.add("reveal");
  t.one("link[media=print]").media = "all";
  t.equal(t.win.getComputedStyle(section).opacity, "1", "opacity");
});

test("savings.html", "a tool's print button prints only that tool", (t) => {
  t.one("link[media=print]").media = "all";
  let shown;
  t.win.print = () => (shown = t.all("main > *").filter((node) => t.win.getComputedStyle(node).display !== "none").map((node) => node.id));
  t.click(t.one("#planner [data-print]"));
  t.equal(shown.join(), "planner", "printed sections");
  t.win.dispatchEvent(new t.win.Event("afterprint"));
  t.ok(t.all("main > *").every((node) => t.win.getComputedStyle(node).display !== "none"), "sections stay hidden");
});

test("money-terms.html", "lists terms in alphabetical order", (t) => {
  const names = t.all(".terms dt").map((term) => term.textContent);
  t.ok(names.length >= 16, `${names.length} terms`);
  t.equal(names.join(), [...names].sort().join(), "order");
});

test("index.html", "search explains a money term", (t) => {
  t.click("search-open");
  t.set("search-input", "guarantor");
  t.ok(t.one("#search-results a").href.endsWith("money-terms.html#guarantor"), t.text("search-results"));
});

test("money-terms.html#collateral", "highlights the linked term", (t) => {
  const linked = t.get("collateral").parentNode;
  t.ok(t.win.getComputedStyle(linked).backgroundColor !== t.win.getComputedStyle(linked.previousElementSibling).backgroundColor, "no highlight");
});

test("your-data.html", "clears everything the site stored", (t) => {
  t.win.sessionStorage.setItem("edfin-name", "Ada");
  t.click("clear-data");
  t.equal(t.win.localStorage.length + t.win.sessionStorage.length, 0, "stored items");
}, { storage: { "edfin-theme": "dark" } });

test("index.html", "a search with no results still offers a way forward", (t) => {
  t.click("search-open");
  t.set("search-input", "zzzzqqqq");
  t.ok(t.text("search-count").startsWith("No results"), t.text("search-count"));
  t.equal(t.all("#search-results a").map((link) => link.pathname.split("/").pop()).join(), "contact.html,help.html", "links");
});

test("index.html", "search results say what they are", (t) => {
  t.click("search-open");
  t.set("search-input", "collateral");
  t.equal(t.one("#search-results small").textContent, "Money term", "label");
});

test("index.html", "details for search engines match the contact section", (t) => {
  const bank = JSON.parse(t.one("script[type='application/ld+json']").textContent);
  const contact = t.one(".contact-info");
  t.ok(contact.querySelector(`a[href="tel:${bank.telephone}"]`), "phone");
  t.ok(contact.querySelector(`a[href="mailto:${bank.email}"]`), "email");
  t.ok(contact.textContent.includes(`${bank.address.streetAddress}, ${bank.address.addressLocality}, ${bank.address.addressRegion}`), "address");
});

test("help.html", "gives search engines every question", (t) => {
  const listed = JSON.parse(t.one("script[type='application/ld+json']").textContent).mainEntity.map((item) => item.name);
  t.equal(listed.join("|"), t.all(".help-group summary").map((summary) => summary.textContent).join("|"), "questions");
});
