/* Checks for the calculators, planners, forms and demo account. */

const money = (text) => Number(text.replace(/[^\d]/g, ""));

/* ---------- Loan calculator ---------- */

test("loans.html", "works out a repayment", (t) => {
  t.set("loan-amount", "500,000");
  t.set("loan-months", "12");
  t.set("loan-rate", "24");
  t.equal(t.text("calc-month"), "₦47,280", "monthly");
  t.equal(t.text("calc-total"), "₦567,358", "total");
  t.equal(t.get("schedule-rows").rows.length, 12, "months listed");
  t.equal(t.all("#schedule-rows th[scope=row]").length, 12, "row headings");
  t.equal(t.get("schedule-rows").rows[11].lastElementChild.textContent, "₦0", "last balance");
});

test("loans.html", "handles a loan with no interest", (t) => {
  t.set("loan-amount", "120000");
  t.set("loan-months", "12");
  t.set("loan-rate", "0");
  t.equal(t.text("calc-month"), "₦10,000", "monthly");
  t.equal(t.text("calc-interest"), "₦0", "interest");
});

test("loans.html?amount=250000&months=6", "reads the amount and time from the address", (t) => {
  t.equal(t.text("calc-loan"), "₦250,000", "loan");
  t.equal(t.text("loan-months-out"), "6 months", "time");
});

/* ---------- Savings planner ---------- */

test("savings.html", "splits a goal into monthly savings", (t) => {
  t.set("goal", "1,000");
  t.set("saved", "0");
  t.set("goal-months", "10");
  t.equal(t.text("plan-month"), "₦100", "monthly");
  t.set("saved", "1,000");
  t.ok(t.text("plan-note").includes("already have enough"), "reached goal is not noticed");
});

/* ---------- School fees planner ---------- */

const balances = (t) => t.all(".fee-left").map((node) => Number(node.textContent.replace(/[^\d-]/g, "")));

test("fees.html", "covers every term and ends at zero", (t) => {
  t.equal(t.text("fees-month"), "₦50,000", "monthly");
  t.equal(balances(t).length, 12, "months");
  t.ok(balances(t).every((left) => left >= 0), "a balance fell below zero");
  t.equal(balances(t)[11], 0, "last balance");
});

/* ---------- Finder, compare and help ---------- */

test("index.html", "finder shows three products for each choice", (t) => {
  t.all("[data-audience]").forEach((choice) => {
    t.click(choice);
    t.equal(t.get("finder-results").querySelectorAll("a[href*='products/']").length, 3, choice.dataset.audience);
  });
});

test("compare.html", "filters, and compares up to three products", (t) => {
  t.click(t.one("[data-kind=savings]"));
  t.equal(t.text("compare-count"), "Showing 4 of 11 products", "count");
  const boxes = t.all("#compare-rows input");
  boxes.slice(0, 3).forEach((box) => t.click(box));
  t.equal(t.all("#compare-side article").length, 3, "products side by side");
  t.ok(boxes[4].disabled, "a fourth product can be picked");
  t.ok(t.text("compare-side").includes("What is the minimum opening amount?"), "questions to ask are missing");
});

test("help.html", "filters questions", (t) => {
  t.set("help-filter", "school fees");
  t.ok(t.all(".help-group details:not([hidden])").length > 0, "no questions found");
  t.set("help-filter", "qqqq");
  t.ok(!t.get("help-empty").hidden, "empty message is hidden");
});

/* ---------- Forms ---------- */

test("apply.html", "checks each step and prepares a message", (t) => {
  t.submit("apply-form");
  t.ok(t.text("apply-product-error"), "missing product is accepted");
  t.click(t.one("[value=wise]"));
  t.submit("apply-form");
  t.submit("apply-form");
  t.ok(t.text("apply-amount-error"), "missing amount is accepted");
  t.set("apply-amount", "250,000");
  t.submit("apply-form");
  t.set("apply-name", "Ada");
  t.submit("apply-form");
  t.ok(t.text("apply-preview").includes("₦250,000"), "amount missing from the message");
  t.submit("apply-form");
  t.ok(t.opened[0].includes("EdFin Wise"), "WhatsApp message is wrong");
});

test("contact.html", "asks for the fields it needs", (t) => {
  t.submit("contact-form");
  t.ok(t.text("email-error"), "missing email is accepted");
  t.ok(t.text("phone-error"), "missing phone is accepted");
  t.ok(t.text("message-error"), "missing message is accepted");
});

test("contact.html", "payment request needs an amount", (t) => {
  t.submit("pay-form");
  t.ok(t.text("pay-error"), "missing amount is accepted");
  t.set("pay-amount", "5000");
  t.submit("pay-form");
  t.ok(t.get("enquiry").open, "enquiry did not open");
  t.ok(t.get("enquiry-text").value.includes("₦5,000"), "amount missing");
});

/* ---------- Demo account ---------- */

test("dashboard.html", "totals agree with the transactions", async (t) => {
  for (const account of ["wealth", "kolo"]) {
    for (const month of ["all", "2026-09"]) {
      t.set("dash-account", account);
      t.set("dash-month", month);
      const rows = t.win.periodRows();
      const change = rows.reduce((sum, row) => sum + row.amount, 0);
      t.equal(rows[0].balance - rows[0].amount + change, rows.at(-1).balance, `${account} ${month} balance`);
      t.equal(Number(t.get("dash-in").dataset.value) - Number(t.get("dash-out").dataset.value), change, `${account} ${month} change`);
      t.equal(t.get("dash-rows").rows.length, rows.length, `${account} ${month} rows`);
    }
  }
});

/* ---------- Printable tables ---------- */

test("tables/loan-500000.html", "every schedule ends at zero", (t) => {
  t.all(".tab-panel").forEach((panel) => t.equal(panel.querySelector("tbody").lastElementChild.lastElementChild.textContent, "₦0", panel.dataset.tab));
});

test("tables/fees-100000.html", "each fees plan adds up", (t) => {
  t.all("tbody").forEach((body, i) => {
    let left = 0;
    [...body.rows].forEach((row) => {
      const [, saved, due, after] = [...row.cells].map((cell) => money(cell.textContent));
      left += saved - due;
      t.ok(Math.abs(left - after) <= 6, `plan ${i + 1}, ${row.cells[0].textContent}`);
    });
  });
});

/* ---------- Money fields ---------- */

test("loans.html", "understands the ways people write an amount", (t) => {
  const cases = { "500,000": 500000, "₦1,200,000": 1200000, "50k": 50000, "1.5m": 1500000, "2 million": 2000000, "NGN 75000": 75000, "1000.99": 1000, "2000.": 2000, abc: 0, "": 0 };
  Object.entries(cases).forEach(([typed, value]) => {
    t.get("loan-amount").value = typed;
    t.equal(t.win.readMoney(t.get("loan-amount")), value, typed);
  });
});

test("loans.html", "explains an interest rate it cannot use", (t) => {
  t.set("loan-rate", "250");
  t.ok(t.text("loan-rate-error").includes("0 to 200"), "no message for 250%");
  t.set("loan-rate", "");
  t.ok(t.text("loan-rate-error"), "no message for an empty rate");
  t.set("loan-rate", "18");
  t.equal(t.text("loan-rate-error"), "", "message after a good rate");
});

test("loans.html", "asks for an amount instead of listing empty repayments", (t) => {
  t.set("loan-amount", "");
  t.ok(t.text("calc-note").includes("Enter a loan amount"), "no prompt");
  t.ok(t.one(".schedule").hidden, "empty schedule is shown");
  t.set("loan-amount", "1000");
  t.ok(!t.one(".schedule").hidden, "schedule stays hidden");
});

test("savings.html", "slider is announced in months", (t) => {
  t.equal(t.get("goal-months").getAttribute("aria-valuetext"), "9 months", "at first");
  t.set("goal-months", "1");
  t.equal(t.get("goal-months").getAttribute("aria-valuetext"), "1 month", "after a change");
});

test("loans.html", "says when the last repayment falls", (t) => {
  const now = new Date();
  t.set("loan-months", "1");
  t.ok(t.text("calc-note").includes(String(now.getFullYear())), "a one-month loan ends this month");
  t.set("loan-months", "13");
  t.ok(t.text("calc-note").includes(String(now.getFullYear() + 1)), "a 13-month loan ends next year");
});

test("dashboard.html", "CSV cells are quoted and cannot run as formulas", (t) => {
  t.equal(t.win.csvText([["a,b", 'say "hi" now', "=1+1", -5]]), `"a,b","say ""hi"" now",'=1+1,-5`, "row");
});

test("loans.html", "schedule downloads as numbers", (t) => {
  let saved;
  t.win.downloadCsv = (name, rows) => (saved = rows);
  t.click("schedule-download");
  t.equal(saved.length, 13, "rows");
  t.equal(saved[0].join(), "Month,Repayment (NGN),Interest (NGN),Left to repay (NGN)", "headings");
  t.equal(saved[1][1], 47280, "first repayment");
});

test("loans.html", "adds one-off fees to the total only", (t) => {
  t.set("loan-fees", "10,000");
  t.equal(t.text("calc-month"), "₦47,280", "monthly");
  t.equal(t.text("calc-interest"), "₦67,358", "interest");
  t.equal(t.text("calc-total"), "₦577,358", "total");
});

test("loans.html", "shows what an extra payment saves", (t) => {
  t.set("loan-extra", "47,280");
  t.ok(t.text("loan-extra-note").includes("finish in 6 months"), t.text("loan-extra-note"));
  t.set("loan-rate", "0");
  t.ok(t.text("loan-extra-note").includes("₦0 in interest"), "saves interest on an interest-free loan");
});

test("loans.html?amount=300000&months=10&rate=18&fees=2500", "opens a shared calculation", async (t) => {
  t.equal(t.text("calc-loan"), "₦300,000", "loan");
  t.equal(t.get("loan-rate").value, "18", "rate");
  t.equal(t.text("calc-fees"), "₦2,500", "fees");
  t.equal(t.get("loan-months").getAttribute("aria-valuetext"), "10 months", "slider");
  let copied;
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("calc-link");
  await t.wait(20);
  t.ok(copied.endsWith("?amount=300000&months=10&rate=18&fees=2500#calculator"), copied);
});

test("savings.html", "names the month a goal is reached", (t) => {
  t.set("goal-months", "13");
  t.ok(t.text("plan-note").includes(String(new Date().getFullYear() + 1)), t.text("plan-note"));
});

test("savings.html", "works out the time from a monthly amount", (t) => {
  t.set("goal", "600,000");
  t.set("saved", "60,000");
  t.set("goal-afford", "50,000");
  t.ok(t.text("goal-afford-note").includes("in 11 months"), t.text("goal-afford-note"));
  t.set("goal-afford", "1");
  t.ok(t.text("goal-afford-note").includes("more than 50 years"), "no limit on time");
});

test("savings.html?goal=900000&saved=0&time=18", "opens with a goal from the address", (t) => {
  t.equal(t.text("plan-month"), "₦50,000", "monthly");
  t.equal(t.text("goal-months-out"), "18 months", "time");
});

test("tables/savings-600000.html", "links to the planner with its goal", (t) => {
  t.ok(t.one("a[href*='savings.html?goal=600000']"), "link is missing");
});

test("savings.html", "copies a link to the goal", async (t) => {
  let copied;
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("plan-link");
  await t.wait(20);
  t.ok(copied.endsWith("?goal=600000&saved=60000&time=9#planner"), copied);
});

test("fees.html", "covers fees on time from any starting month", (t) => {
  for (let start = 0; start < 12; start++) {
    t.set("fees-start", String(start));
    t.equal(balances(t).length, 12 - start, `months from ${start}`);
    t.ok(balances(t).every((left) => left >= 0), `starting in month ${start} falls short`);
  }
  t.set("fees-start", "4");
  t.equal(t.text("fees-month"), "₦200,000", "starting when the first fees are due");
});

test("fees.html", "counts money already saved", (t) => {
  t.set("fees-saved", "120,000");
  t.equal(t.text("fees-month"), "₦40,000", "monthly");
  t.ok(balances(t).every((left) => left >= 0), "a balance fell below zero");
  t.set("fees-saved", "600,000");
  t.equal(t.text("fees-month"), "₦0", "monthly when fees are covered");
  t.ok(t.text("fees-note").includes("already have enough"), t.text("fees-note"));
});

test("fees.html", "adds books and uniform in September", (t) => {
  t.set("fees-extra", "25,000");
  t.ok(t.text("fees-note").includes("₦650,000"), t.text("fees-note"));
  t.ok(t.all(".fee-due")[4].textContent.includes("₦250,000"), "September payment");
  t.ok(balances(t).every((left) => left >= 0), "a balance fell below zero");
});

test("fees.html?fee=60000&children=3&start=2", "opens a shared fees plan", async (t) => {
  t.equal(t.get("fees-children").value, "3", "children");
  t.equal(balances(t).length, 10, "months");
  let copied;
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("fees-link");
  await t.wait(20);
  t.ok(copied.endsWith("?fee=60000&children=3&start=2#fees-planner"), copied);
});

test("fees.html?children=99", "ignores a choice the menu does not have", (t) => {
  t.equal(t.get("fees-children").value, "2", "children");
});

test("compare.html", "explains the limit of three and clears the choices", (t) => {
  const boxes = t.all("#compare-rows input");
  boxes.slice(0, 3).forEach((box) => t.click(box));
  t.ok(t.text("compare-picked").includes("Untick one"), t.text("compare-picked"));
  t.click("compare-clear");
  t.equal(t.all("#compare-side article").length, 0, "products left");
  t.ok(!boxes[4].disabled, "boxes stay disabled");
});

test("compare.html?pick=wise,asset", "opens with the products in the address", (t) => {
  t.equal(t.all("#compare-side article").length, 2, "products side by side");
  t.click(t.one("#compare-rows [value=wise]"));
  t.ok(t.win.location.search.endsWith("pick=asset"), t.win.location.search);
});

test("products/asset.html", "links to a comparison", (t) => {
  t.ok(t.one("a[href$='compare.html?pick=asset']"), "link is missing");
});

test("products/kolo.html", "leads to an application with the product chosen", (t) => {
  t.ok(t.one("a[href$='apply.html?product=kolo']"), "link is missing");
});

test("apply.html?product=kolo", "starts with the chosen product", (t) => {
  t.equal(t.one("[name=apply-product]:checked").value, "kolo", "product");
});

test("compare.html", "table fits a phone without scrolling inside itself", (t) => {
  const box = t.one(".table-scroll");
  t.ok(box.scrollWidth <= box.clientWidth + 1, `${box.scrollWidth}px of table in ${box.clientWidth}px`);
}, { width: 375 });

test("index.html", "finder results can be compared", (t) => {
  t.click(t.one("[data-audience=school]"));
  t.ok(t.get("finder-compare").href.endsWith("?pick=asset,flow,wealth-plus"), t.get("finder-compare").href);
});

test("index.html", "finder keeps its choice when the visitor returns", async (t) => {
  t.click(t.one("[data-audience=teacher]"));
  const frame = t.win.frameElement;
  await new Promise((done) => {
    frame.addEventListener("load", done, { once: true });
    t.win.location.reload();
  });
  t.equal(frame.contentDocument.querySelector("[data-audience][aria-pressed=true]").dataset.audience, "teacher", "choice");
});

test("dashboard.html", "lists money in or money out only", (t) => {
  t.set("dash-type", "in");
  t.ok(t.win.listedRows().every((row) => row.amount > 0), "money out is listed");
  t.set("dash-type", "out");
  t.ok(t.win.listedRows().length && t.win.listedRows().every((row) => row.amount < 0), "money in is listed");
});

test("dashboard.html", "one button clears the filters", (t) => {
  t.ok(t.get("dash-clear").hidden, "shown with nothing to clear");
  t.set("dash-search", "zzz");
  t.set("dash-type", "in");
  t.click("dash-clear");
  t.equal(t.win.listedRows().length, t.win.periodRows().length, "rows listed");
});

test("dashboard.html", "names the download after the account and period", (t) => {
  let name;
  t.win.downloadCsv = (file) => (name = file);
  t.set("dash-account", "kolo");
  t.set("dash-month", "2026-09");
  t.click("dash-export");
  t.equal(name, "demo-kolo-2026-09.csv", "file name");
});

test("dashboard.html", "spending shares are shown and add up", (t) => {
  const shares = t.all(".bar-value small").map((node) => parseInt(node.textContent, 10));
  const total = shares.reduce((sum, share) => sum + share, 0);
  t.ok(shares.length && Math.abs(total - 100) <= shares.length, `shares add up to ${total}%`);
});

test("dashboard.html", "compares a month with the one before", (t) => {
  t.equal(t.text("dash-change"), "On average, ₦324,333 came in and ₦203,033 went out each month.", "average");
  t.set("dash-month", "2026-07");
  t.ok(t.get("dash-change").hidden, "shown for the first month");
  t.set("dash-month", "2026-08");
  const spent = (month) => (t.set("dash-month", month), Number(t.get("dash-out").dataset.value));
  const change = Math.abs(spent("2026-08") - spent("2026-07"));
  t.set("dash-month", "2026-08");
  t.equal(money(t.text("dash-change").split(" than")[0]), change, t.text("dash-change"));
});

test("dashboard.html", "sorts by date or amount", (t) => {
  const amounts = () => [...t.get("dash-rows").rows].map((row) => money(row.cells[2].textContent) * (row.cells[2].textContent.startsWith("+") ? 1 : -1));
  const button = t.one("[data-sort=amount]");
  t.click(button);
  t.equal(amounts()[0], Math.max(...amounts()), "largest first");
  t.click(button);
  t.equal(amounts()[0], Math.min(...amounts()), "smallest first");
  t.equal(button.closest("th").getAttribute("aria-sort"), "ascending", "announced order");
});

test("contact.html", "an error clears once the visitor starts to fix it", (t) => {
  t.submit("contact-form");
  t.set("email", "a");
  t.equal(t.text("email-error"), "", "email error");
  t.ok(t.text("message-error"), "other errors are cleared too");
});

test("contact.html", "warns before a message gets too long", (t) => {
  t.set("message", "a".repeat(1400));
  t.equal(t.text("message-left"), "100 characters left.", "count");
});

test("apply.html", "answers survive a reload", async (t) => {
  t.click(t.one("[value=flow]"));
  t.set("apply-amount", "250,000");
  t.set("apply-months", "18");
  const frame = t.win.frameElement;
  await new Promise((done) => {
    frame.addEventListener("load", done, { once: true });
    t.win.location.reload();
  });
  const doc = frame.contentDocument;
  t.equal(doc.querySelector("[name=apply-product]:checked").value, "flow", "product");
  t.equal(doc.getElementById("apply-amount").value, "250,000", "amount");
  t.equal(doc.getElementById("apply-months-out").textContent, "18 months", "time");
});

test("apply.html?product=wise", "message can be copied instead of sent", async (t) => {
  let copied;
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.submit("apply-form");
  t.set("apply-amount", "90k");
  t.submit("apply-form");
  t.set("apply-name", "Ada");
  t.submit("apply-form");
  t.click("apply-copy");
  await t.wait(20);
  t.ok(copied.includes("Ada") && copied.includes("₦90,000"), copied);
});

test("index.html", "says what to do if WhatsApp does not open", (t) => {
  t.click(t.one("[data-enquire]"));
  t.set("enquiry-name", "Ada");
  t.submit("enquiry-form");
  t.ok(t.opened[0].startsWith("https://wa.me/2348098866334"), t.opened[0]);
  t.ok(t.text("toasts").includes("0809 886 6334"), t.text("toasts"));
});

test("apply.html?product=kolo", "asks savers about saving, not borrowing", (t) => {
  t.submit("apply-form");
  t.ok(t.text("apply-amount-label").includes("save"), t.text("apply-amount-label"));
  t.equal(t.text("apply-months-label"), "Save over", "time label");
});

test("loans.html", "links to the printable table only when it matches", (t) => {
  t.ok(!t.get("schedule-print").hidden, "no link for a loan that has a table");
  t.ok(t.one("#schedule-print a").href.endsWith("tables/loan-500000.html?show=12%20months"), t.one("#schedule-print a").href);
  t.set("loan-rate", "18");
  t.ok(t.get("schedule-print").hidden, "linked at a different rate");
});

test("tables/loan-500000.html?show=12 months", "opens the tab in the address", (t) => {
  t.equal(t.one("[role=tab][aria-selected=true]").textContent, "12 months", "tab");
});

test("loans.html", "accepts a rate quoted by the month", (t) => {
  const yearly = t.text("calc-month");
  t.set("loan-rate", "2");
  t.set("loan-per", "month");
  t.equal(t.text("calc-month"), yearly, "2% a month against 24% a year");
  t.set("loan-rate", "17");
  t.equal(t.text("loan-rate-error"), "Enter a rate from 0 to 16.", "error");
});

test("loans.html?amount=500000&months=12&rate=2&per=month", "opens a shared monthly rate", (t) => {
  t.equal(t.text("calc-month"), "₦47,280", "repayment");
});

test("loans.html?extra=20000", "keeps the extra payment in a shared link", async (t) => {
  t.ok(t.text("loan-extra-note").includes("You would finish in"), t.text("loan-extra-note"));
  let copied = "";
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("calc-link");
  await t.wait(20);
  t.ok(copied.includes("extra=20000"), copied);
});

test("loans.html", "says how much borrowing adds to the amount", (t) => {
  t.equal(t.text("calc-share"), "Interest adds 13% to the amount you borrow.", "interest");
  t.set("loan-fees", "10000");
  t.equal(t.text("calc-share"), "Interest and fees add 15% to the amount you borrow.", "with fees");
  t.set("loan-fees", "");
  t.set("loan-rate", "0");
  t.equal(t.text("calc-share"), "", "no interest");
});

test("loans.html", "schedule totals agree with the result", (t) => {
  t.equal(t.text("schedule-paid"), t.text("calc-total"), "repaid");
  t.equal(t.text("schedule-interest"), t.text("calc-interest"), "interest");
});

test("loans.html", "compares common repayment times", (t) => {
  const buttons = t.all("#calc-terms button");
  t.equal(buttons.filter((button) => button.getAttribute("aria-pressed") === "true").map((button) => button.querySelector("strong").textContent).join(), "12 months", "chosen");
  t.click(buttons[2]);
  t.equal(t.text("loan-months-out"), "24 months", "time");
  t.ok(buttons[2].textContent.includes(t.text("calc-month")), "button and result differ");
  t.ok(buttons[2].textContent.includes(t.text("calc-interest")), "interest differs");
});

test("savings.html", "slider buttons move one month at a time", (t) => {
  const [less, more] = t.all("#planner-form .stepper button");
  t.click(more);
  t.equal(t.text("goal-months-out"), "10 months", "one more");
  t.set("goal-months", "1");
  t.ok(less.disabled, "can go below one month");
  t.set("goal-months", "60");
  t.ok(more.disabled && !less.disabled, "can go past the end");
});

[["loans.html", "calc-form", "loan-amount", "calc-month"], ["savings.html", "planner-form", "goal", "plan-month"], ["fees.html", "fees-form", "fees-amount", "fees-month"]].forEach(([page, form, field, result]) =>
  test(page, "can start again from the example", async (t) => {
    const first = t.text(result);
    t.set(field, "900000");
    t.ok(t.text(result) !== first, "result did not change");
    t.click(t.one(`#${form} [type=reset]`));
    await t.wait(20);
    t.equal(t.text(result), first, "result");
  })
);

test("loans.html", "prints every repayment", (t) => {
  const schedule = t.one(".schedule");
  t.win.dispatchEvent(new t.win.Event("beforeprint"));
  t.ok(schedule.open, "schedule stays closed on paper");
  t.win.dispatchEvent(new t.win.Event("afterprint"));
  t.ok(!schedule.open, "schedule stays open after printing");
});

test("savings.html", "names the halfway month", (t) => {
  t.set("goal", "600000");
  t.set("saved", "0");
  t.set("goal-months", "10");
  t.equal(t.text("plan-half"), `You would be halfway in ${t.win.eval("monthFromNow(4)")}.`, "halfway");
  t.set("saved", "400000");
  t.equal(t.text("plan-half"), "", "already past halfway");
});

test("savings.html", "links to a printable table for the amount left", (t) => {
  t.ok(t.get("plan-table").hidden, "links to a table that does not exist");
  t.set("saved", "100000");
  t.ok(!t.get("plan-table").hidden && t.one("#plan-table a").href.endsWith("tables/savings-500000.html"), t.one("#plan-table a").href);
});

test("fees.html", "names the first payment", (t) => {
  t.set("fees-extra", "15000");
  t.equal(t.text("fees-first"), "First payment: ₦230,000 in September.", "September");
  t.set("fees-start", "5");
  t.equal(t.text("fees-first"), "First payment: ₦200,000 in January.", "January");
});

test("fees.html", "warns when fees are due straight away", (t) => {
  t.ok(t.get("fees-gap").hidden, "warns too early");
  t.set("fees-start", "4");
  t.ok(!t.get("fees-gap").hidden, "no warning in September");
  t.set("fees-saved", "200000");
  t.ok(t.get("fees-gap").hidden, "warns although the money is there");
});

test("fees.html", "links to the matching three-year plan", (t) => {
  t.ok(t.one("#fees-table a").href.endsWith("tables/fees-100000.html?show=2%20children"), t.one("#fees-table a").href);
  t.set("fees-children", "6");
  t.ok(t.get("fees-table").hidden, "tables stop at four children");
});

test("fees.html", "downloads the plan as numbers", (t) => {
  let rows;
  t.win.downloadCsv = (name, list) => (rows = list);
  t.click("fees-download");
  t.equal(rows.length, 13, "rows");
  t.equal(rows[5].join(), "Sep,50000,200000,50000", "September");
  t.equal(rows[12][3], 0, "left in April");
});

test("apply.html?product=kolo", "each step says how far along it is", (t) => {
  t.submit("apply-form");
  t.ok(t.doc.activeElement.textContent.startsWith("Step 2 of 4"), t.doc.activeElement.textContent);
});

test("apply.html?product=kolo", "a finished step can be opened again", (t) => {
  t.submit("apply-form");
  t.set("apply-amount", "50000");
  t.submit("apply-form");
  const done = t.all("#apply-progress button");
  t.equal(done.map((button) => button.textContent).join(), "Product,Amount", "finished steps");
  t.click(done[0]);
  t.ok(!t.one("[data-step]").hidden, "first step did not open");
  t.equal(t.get("apply-amount").value, "50000", "amount");
});

test("apply.html?product=kolo", "can start again with empty answers", async (t) => {
  t.submit("apply-form");
  t.set("apply-amount", "50000");
  t.click("apply-restart");
  await t.wait(20);
  t.equal(t.get("apply-amount").value, "", "amount");
  t.equal(t.all("[name=apply-product]:checked").length, 0, "product");
  t.equal(JSON.parse(t.win.sessionStorage.getItem("edfin-apply")).values[0], "", "kept amount");
});

test("apply.html", "warns before a note gets too long", (t) => {
  t.set("apply-note", "x".repeat(499));
  t.equal(t.text("apply-note-left"), "1 character left.", "near the limit");
  t.set("apply-note", "short");
  t.equal(t.text("apply-note-left"), "Up to 500 characters.", "well under");
});

test("index.html", "does not send an empty WhatsApp message", (t) => {
  t.click(t.one("[data-enquire]"));
  t.set("enquiry-name", "Ada");
  t.set("enquiry-text", "  ");
  t.submit("enquiry-form");
  t.equal(t.opened.length, 0, "messages");
  t.equal(t.text("enquiry-text-error"), "Write a short message.", "error");
});

test("contact.html", "a name typed once fills the other forms", (t) => {
  t.set("name", "Ada Obi");
  t.set("pay-amount", "5000");
  t.submit("pay-form");
  t.equal(t.get("enquiry-name").value, "Ada Obi", "name in the WhatsApp form");
});

test("contact.html", "an unfinished email survives a reload", async (t) => {
  t.set("message", "When can I visit?");
  const frame = document.querySelector("#stage iframe");
  await new Promise((done) => {
    frame.addEventListener("load", done, { once: true });
    frame.contentWindow.location.reload();
  });
  t.equal(frame.contentDocument.getElementById("message").value, "When can I visit?", "message");
});

test("contact.html", "spots a common email spelling mistake", (t) => {
  t.set("email", "ada@gmial.com");
  t.click(t.one("#email-hint button"));
  t.equal(t.get("email").value, "ada@gmail.com", "address");
  ["ada@gmail.com", "ada@ymail.com", "ada@school.edu.ng", "ada"].forEach((address) => {
    t.set("email", address);
    t.equal(t.text("email-hint"), "", address);
  });
});

test("contact.html", "message can be copied if no email app opens", async (t) => {
  t.ok(t.get("contact-copy").hidden, "copy button shows too early");
  t.set("message", "When can I visit?");
  t.set("email", "ada@example.com");
  let copied = "";
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("contact-copy");
  await t.wait(20);
  t.ok(copied.startsWith("When can I visit?") && copied.includes("ada@example.com"), copied);
});

test("contact.html", "payment request can carry a reference", (t) => {
  t.set("pay-amount", "20000");
  t.submit("pay-form");
  t.ok(!t.get("enquiry-text").value.includes("Reference"), "mentions an empty reference");
  t.click("enquiry-close");
  t.set("pay-reference", "LN-204");
  t.submit("pay-form");
  t.ok(t.get("enquiry-text").value.includes("Reference: LN-204. Please"), t.get("enquiry-text").value);
});

test("help.html", "opens and closes every answer", (t) => {
  t.click("help-all");
  t.ok(t.all(".help-group details").every((item) => item.open), "some answers stay closed");
  t.equal(t.text("help-all"), "Close every answer", "button");
  t.click("help-all");
  t.ok(t.all(".help-group details").every((item) => !item.open), "some answers stay open");
});

test("help.html?q=referral", "opens with the search in the address", (t) => {
  t.equal(t.get("help-filter").value, "referral", "search box");
  t.equal(t.all(".help-group details:not([hidden])").length, 1, "questions");
  t.set("help-filter", "");
  t.ok(!t.win.location.search, "address keeps an empty search");
});

test("index.html", "search answers questions about the website", (t) => {
  t.click("search-open");
  t.set("search-input", "share a calculation");
  t.ok(t.text("search-results").includes("Can I share or print a calculation?"), t.text("search-results"));
});

test("compare.html?pick=wise,asset", "copies a link to the comparison", async (t) => {
  let copied = "";
  Object.defineProperty(t.win.navigator, "clipboard", { value: { writeText: async (text) => (copied = text) } });
  t.click("compare-link");
  await t.wait(20);
  t.equal(new URL(copied).searchParams.get("pick"), "wise,asset", "products");
});

test("compare.html?pick=wise,asset,flow", "asks about the compared products", (t) => {
  t.click("compare-ask");
  t.equal(t.get("enquiry-text").value, "I am choosing between EdFin Wise, EdFin Asset and EdFin Flow. Which would suit me?", "message");
});

test("dashboard.html?account=kolo&month=2026-10", "opens the account and period in the address", (t) => {
  t.equal(t.get("dash-account").value, "kolo", "account");
  t.equal(t.get("dash-month").value, "2026-10", "period");
  t.set("dash-month", "2026-11");
  t.ok(t.win.location.search.includes("month=2026-11"), t.win.location.search);
});

test("dashboard.html", "sorts by description from A to Z first", (t) => {
  t.click(t.one("[data-sort=text]"));
  t.equal(t.one("[aria-sort]").getAttribute("aria-sort"), "ascending", "order");
  t.ok(t.get("dash-rows").rows[0].cells[1].textContent.startsWith("Airtime and data"), t.get("dash-rows").rows[0].textContent);
});

test("dashboard.html", "chart keys jump to the ends and close the label", (t) => {
  const chart = t.one("#dash-line svg");
  t.key(chart, "Home");
  t.ok(t.one(".chart-tip").textContent.includes("1 Jul"), t.one(".chart-tip").textContent);
  t.key(chart, "End");
  t.ok(t.one(".chart-tip").textContent.includes("27 Dec"), t.one(".chart-tip").textContent);
  t.key(chart, "Escape");
  t.ok(t.one(".chart-tip").hidden, "label stays open");
});

test("dashboard.html", "six months add up to the totals", (t) => {
  const column = (i) => [...t.get("dash-month-rows").rows].reduce((sum, row) => sum + money(row.cells[i].textContent), 0);
  t.equal(t.get("dash-month-rows").rows.length, 6, "months");
  t.equal(column(1), Number(t.get("dash-in").dataset.value), "money in");
  t.equal(column(2), Number(t.get("dash-out").dataset.value), "money out");
});

test("tables/loan-500000.html?show=6 months", "downloads the tables on show as numbers", (t) => {
  let name, rows;
  t.win.downloadCsv = (file, list) => ([name, rows] = [file, list]);
  t.click(t.one("[data-table-csv]"));
  t.equal(name, "loan-500000.csv", "file name");
  t.ok(rows[0][0].startsWith("6 months"), rows[0][0]);
  t.equal(rows[1].join(), "Month,Repayment,Interest,Loan repaid,Left to repay", "headings");
  t.equal(rows[2].slice(0, 3).join(), "1,89263,10000", "first month");
  t.equal(rows.length, 9 + 39, "rows for the chosen tab and the rates table");
});
