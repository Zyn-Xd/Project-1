/* School fees planner.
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
