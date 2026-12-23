/* School fees planner.
   Finds one monthly saving, from the starting month to April, that covers every
   payment on time. */

const FEE_MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr"];
const FEE_MONTH_NAMES = ["May", "June", "July", "August", "September", "October", "November", "December", "January", "February", "March", "April"];
const FEES_DUE = ["Sep", "Jan", "Apr"];

// due: what must be paid in each month. Returns the smallest equal saving that never falls short.
function smallestSaving(due, saved) {
  let total = -saved;
  return Math.ceil(due.reduce((most, amount, i) => Math.max(most, (total += amount) / (i + 1)), 0));
}

if ($("fees-form")) {
  const feePlan = () => {
    const fee = readMoney($("fees-amount"));
    const children = Number($("fees-children").value);
    const term = fee * children;
    const extra = readMoney($("fees-extra")) * children;
    const list = FEE_MONTHS.slice(Number($("fees-start").value));
    const due = list.map((month) => (FEES_DUE.includes(month) ? term : 0) + (month === "Sep" ? extra : 0));
    const saved = readMoney($("fees-saved"));
    return { fee, children, term, saved, list, due, total: due.reduce((sum, amount) => sum + amount, 0), monthly: smallestSaving(due, saved) };
  };

  const drawFees = () => {
    const p = feePlan();
    $("fees-month").textContent = naira(p.monthly);
    $("fees-note").textContent = p.fee && p.saved >= p.total ? "You already have enough for these fees." : p.fee ? `That covers ${naira(p.total)} of costs, from ${FEE_MONTH_NAMES[Number($("fees-start").value)]} to April.` : "Enter the fees for one term.";
    const first = p.due.findIndex((amount) => amount);
    $("fees-first").textContent = p.fee && first >= 0 ? `First payment: ${naira(p.due[first])} in ${FEE_MONTH_NAMES[Number($("fees-start").value) + first]}.` : "";
    $("fees-gap").hidden = !(p.due[0] > p.saved);
    $("fees-table").hidden = !EDFIN_TABLES.fees.includes(p.fee) || p.children > 4;
    $("fees-table").firstElementChild.href = `${ROOT}tables/fees-${p.fee}.html?show=${encodeURIComponent(p.children === 1 ? "1 child" : p.children + " children")}`;
    let balance = p.saved;
    const balances = p.due.map((due) => (balance += p.monthly - due));
    const highest = Math.max(...balances, p.monthly, 1);
    $("fee-year").replaceChildren(
      ...p.list.map((month, i) => {
        const bar = el("span", { className: "fee-bar" });
        bar.style.setProperty("--share", balances[i] / highest);
        return el(
          "li",
          { className: p.due[i] ? "is-due" : "" },
          el("span", { className: "fee-track" }, bar),
          el("strong", { textContent: month }),
          el("span", { className: "fee-left", textContent: naira(balances[i]) }),
          el("span", { className: "fee-due", textContent: p.due[i] ? `after paying ${naira(p.due[i])}` : "" })
        );
      })
    );
  };
  // Printable tables and copied links open this page with a plan already filled in.
  const fields = { fee: "fees-amount", children: "fees-children", extra: "fees-extra", saved: "fees-saved", start: "fees-start" };
  Object.entries(fields).forEach(([name, id]) => fillFromAddress(id, name));
  $("fees-link").addEventListener("click", () => {
    const value = (id) => ($(id).hasAttribute("data-money") ? readMoney($(id)) : Number($(id).value));
    copyLink(Object.fromEntries(Object.entries(fields).map(([name, id]) => [name, value(id)]).filter(([, number]) => number)), "fees-planner");
  });
  $("fees-form").addEventListener("input", drawFees);
  $("fees-download").addEventListener("click", () => {
    const p = feePlan();
    let left = p.saved;
    downloadCsv("school-fees-plan.csv", [["Month", "Save (NGN)", "Pay (NGN)", "Left (NGN)"], ...p.list.map((month, i) => [month, p.monthly, p.due[i], (left += p.monthly - p.due[i])])]);
    toast("School fees plan downloaded.");
  });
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
