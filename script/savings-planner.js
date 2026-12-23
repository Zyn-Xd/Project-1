/* Savings goal planner. Uses the helpers in app.js. */

if ($("planner-form")) {
  function plan() {
    const goal = readMoney($("goal"));
    const saved = readMoney($("saved"));
    const time = Number($("goal-months").value);
    const left = Math.max(goal - saved, 0);
    const percent = goal ? Math.min(Math.floor((saved / goal) * 100), 100) : 0;
    return { goal, saved, time, left, percent, monthly: Math.ceil(left / time), weekly: Math.ceil((left * 12) / (time * 52)) };
  }

  function affordNote(left) {
    const amount = readMoney($("goal-afford"));
    if (!amount || !left) return "See how long the goal would take.";
    const time = Math.ceil(left / amount);
    const years = Math.floor(time / 12);
    if (years >= 50) return "That would take more than 50 years. Try a larger amount.";
    const long = years ? `, about ${years === 1 ? "1 year" : years + " years"}` : "";
    return `${naira(amount)} a month gets you there in ${months(time)}${time > 12 ? long : ""}, in ${monthFromNow(time - 1)}.`;
  }

  function updatePlan() {
    const p = plan();
    $("goal-afford-note").textContent = affordNote(p.left);
    $("goal-months-out").textContent = months(p.time);
    $("plan-month").textContent = naira(p.monthly);
    $("plan-note").textContent = !p.goal
      ? "Enter the amount you want to save."
      : p.left
        ? `That is about ${naira(p.weekly)} a week, until ${monthFromNow(p.time - 1)}.`
        : "You already have enough for this goal.";
    // Counts the savings needed to reach half the goal.
    const half = p.left ? Math.ceil((p.goal / 2 - p.saved) / p.monthly) : 0;
    $("plan-half").textContent = half > 0 && p.time > 2 ? `You would be halfway in ${monthFromNow(half - 1)}.` : "";
    $("plan-table").hidden = !EDFIN_TABLES.savings.includes(p.left);
    $("plan-table").firstElementChild.href = `${ROOT}tables/savings-${p.left}.html`;
    $("plan-bar").style.width = p.percent + "%";
    $("plan-progress").textContent = `You have ${p.percent}% of your goal so far.`;
  }
  // Printable tables and copied links open this page with a goal already filled in.
  fillFromAddress("goal", "goal");
  fillFromAddress("saved", "saved");
  fillFromAddress("goal-months", "time");
  $("planner-form").addEventListener("input", updatePlan);
  updatePlan();
  $("planner-form").addEventListener("submit", (e) => e.preventDefault());
  $("plan-link").addEventListener("click", () => {
    const p = plan();
    copyLink({ goal: p.goal, saved: p.saved, time: p.time }, "planner");
  });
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
