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

  function updatePlan() {
    const p = plan();
    $("goal-months-out").textContent = months(p.time);
    $("plan-month").textContent = naira(p.monthly);
    $("plan-note").textContent = !p.goal
      ? "Enter the amount you want to save."
      : p.left
        ? `That is about ${naira(p.weekly)} a week, until ${monthFromNow(p.time - 1)}.`
        : "You already have enough for this goal.";
    $("plan-bar").style.width = p.percent + "%";
    $("plan-progress").textContent = `You have ${p.percent}% of your goal so far.`;
  }
  $("planner-form").addEventListener("input", updatePlan);
  updatePlan();
  $("planner-form").addEventListener("submit", (e) => e.preventDefault());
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
