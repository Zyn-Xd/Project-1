/* Loan calculator. Uses the helpers in app.js. */

if ($("calc-form")) {
  function loan() {
    const amount = readMoney($("loan-amount"));
    const time = Number($("loan-months").value);
    // Some lenders quote interest by the month. Twelve of those make the yearly rate.
    const scale = $("loan-per").value === "month" ? 12 : 1;
    const yearly = Math.min(Math.max((Number($("loan-rate").value) || 0) * scale, 0), 200);
    const rate = yearly / 100 / 12;
    const monthly = rate ? (amount * rate) / (1 - Math.pow(1 + rate, -time)) : amount / time;
    const fees = readMoney($("loan-fees"));
    return { amount, time, yearly, rate, monthly, fees, repaid: monthly * time, total: monthly * time + fees };
  }

  // Repays the same loan with a larger monthly amount.
  function withExtra(l, extra) {
    let balance = l.amount;
    let interest = 0;
    let time = 0;
    while (balance > 0.5 && time < l.time) {
      const charged = balance * l.rate;
      interest += charged;
      balance += charged - l.monthly - extra;
      time++;
    }
    return { time, saved: Math.max(l.repaid - l.amount - interest, 0) };
  }

  function updateExtra(l) {
    const extra = readMoney($("loan-extra"));
    const result = withExtra(l, extra);
    $("loan-extra-note").textContent = !extra || !l.amount
      ? "See how paying more would shorten the loan."
      : result.time < l.time
        ? `You would finish in ${months(result.time)} and save ${naira(result.saved)} in interest. Ask whether early repayment has a charge.`
        : `You would still need ${months(l.time)}, but save ${naira(result.saved)} in interest.`;
  }

  // One button for each common repayment time, so the cost of a longer loan is easy to see.
  const termButtons = [6, 12, 24, 36].map((time) => {
    const button = el("button", { type: "button" });
    button.addEventListener("click", () => {
      $("loan-months").value = time;
      $("loan-months").dispatchEvent(new Event("input", { bubbles: true }));
    });
    $("calc-terms").append(button);
    return { time, button };
  });

  function updateTerms(l) {
    $("calc-terms").hidden = !l.amount;
    termButtons.forEach(({ time, button }) => {
      const monthly = l.rate ? (l.amount * l.rate) / (1 - Math.pow(1 + l.rate, -time)) : l.amount / time;
      button.replaceChildren(el("strong", { textContent: months(time) }), el("span", { textContent: `${naira(monthly)} a month` }), el("span", { textContent: `${naira(monthly * time - l.amount)} interest` }));
      button.setAttribute("aria-pressed", String(time === l.time));
    });
  }

  function updateLoan() {
    const l = loan();
    const typed = $("loan-rate").valueAsNumber;
    const highest = $("loan-per").value === "month" ? 16 : 200;
    showError("loan-rate", "loan-rate-error", typed >= 0 && typed <= highest ? "" : `Enter a rate from 0 to ${highest}.`, false);
    const interest = Math.round(l.repaid) - l.amount;
    $("loan-months-out").textContent = months(l.time);
    $("calc-month").textContent = naira(l.monthly);
    $("calc-loan").textContent = naira(l.amount);
    $("calc-interest").textContent = naira(interest);
    $("calc-fees").textContent = naira(l.fees);
    $("calc-fees-item").hidden = !l.fees;
    $("calc-total").textContent = naira(l.total);
    $("split-loan").style.flexGrow = l.amount || 1;
    $("split-interest").style.flexGrow = interest;

    $("calc-note").textContent = l.amount
      ? `Starting this month, the last repayment is in ${monthFromNow(l.time - 1)}.`
      : "Enter a loan amount to see the repayment.";
    const share = l.amount ? ((l.total - l.amount) / l.amount) * 100 : 0;
    $("calc-share").textContent = share ? `Interest${l.fees ? " and fees add" : " adds"} ${share < 10 ? share.toFixed(1) : Math.round(share)}% to the amount you borrow.` : "";
    document.querySelector(".schedule").hidden = !l.amount;

    updateExtra(l);
    updateTerms(l);

    // Tables exist for set amounts and times, all at one example rate.
    const hasTable = EDFIN_TABLES.loan.includes(l.amount) && [3, 6, 9, 12, 18, 24, 36].includes(l.time) && l.yearly === EDFIN_TABLES.rate;
    $("schedule-print").hidden = !hasTable;
    $("schedule-print").firstElementChild.href = `${ROOT}tables/loan-${l.amount}.html?show=${encodeURIComponent(l.time + " months")}`;

    let balance = l.amount;
    const rows = [];
    for (let month = 1; month <= l.time; month++) {
      const charged = balance * l.rate;
      balance = Math.max(balance + charged - l.monthly, 0);
      const row = document.createElement("tr");
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = month;
      row.append(heading);
      [naira(l.monthly), naira(charged), naira(balance)].forEach((value) => {
        row.insertCell().textContent = value;
      });
      rows.push(row);
    }
    $("schedule-rows").replaceChildren(...rows);
    $("schedule-paid").textContent = naira(l.repaid);
    $("schedule-interest").textContent = naira(interest);
  }
  $("schedule-download").addEventListener("click", () => {
    const rows = [...document.querySelector(".schedule table").rows].filter((row) => row.parentNode.tagName !== "TFOOT").map((row) => [...row.cells].map((cell, i) => (row.parentNode.tagName === "THEAD" ? cell.textContent + (i ? " (NGN)" : "") : Number(cell.textContent.replace(/\D/g, "")))));
    downloadCsv("loan-repayments.csv", rows);
    toast("Repayment schedule downloaded.");
  });

  // Paper cannot be clicked, so the schedule opens for printing and closes again after.
  const schedule = document.querySelector(".schedule");
  let wasOpen = false;
  addEventListener("beforeprint", () => {
    wasOpen = schedule.open;
    schedule.open = true;
  });
  addEventListener("afterprint", () => (schedule.open = wasOpen));

  // Printable tables and copied links open this page with values already chosen.
  fillFromAddress("loan-amount", "amount");
  fillFromAddress("loan-months", "months");
  fillFromAddress("loan-rate", "rate");
  if (new URLSearchParams(location.search).get("per") === "month") $("loan-per").value = "month";
  fillFromAddress("loan-fees", "fees");
  fillFromAddress("loan-extra", "extra");
  $("calc-link").addEventListener("click", () => {
    const l = loan();
    const extra = readMoney($("loan-extra"));
    copyLink({ amount: l.amount, months: l.time, rate: Number($("loan-rate").value), ...($("loan-per").value === "month" && { per: "month" }), ...(l.fees && { fees: l.fees }), ...(extra && { extra }) }, "calculator");
  });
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
