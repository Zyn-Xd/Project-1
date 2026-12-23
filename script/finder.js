/* "Who is the money for?" on the home page. */

// Suggestions for each choice: product id, then why it fits. Names come from data.js.
const SUGGESTIONS = {
  parent: [
    ["wise", "Cover school fees when they fall due before your income does."],
    ["kolo", "Start a saving habit early, with a target to reach."],
    ["wealth-plus", "Save towards a larger financial goal."],
  ],
  student: [
    ["prodigy", "Borrow for a degree abroad, with an EdFin referral code."],
    ["mpower", "Apply through EdFin on the MPOWER platform."],
    ["proof-of-funds", "Show that you can pay for your studies abroad."],
  ],
  teacher: [
    ["empower", "A personal loan to help you build your skills."],
    ["wealth", "Save and make transactions from one account."],
    ["invest", "Set aside a fixed amount over a period of time."],
  ],
  school: [
    ["asset", "Build classrooms or buy teaching aids and software."],
    ["flow", "Cover salaries, rent or uniforms between terms."],
    ["wealth-plus", "Save towards the school’s next goal."],
  ],
};

if ($("finder-results")) {
  const choices = document.querySelectorAll("[data-audience]");
  // Coming back to the home page keeps the last choice.
  const remember = (audience) => {
    try {
      sessionStorage.setItem("edfin-finder", audience);
    } catch {
      // Storage is blocked: the choice is simply not kept.
    }
  };
  choices.forEach((choice) => {
    choice.addEventListener("click", () => {
      remember(choice.dataset.audience);
      choices.forEach((c) => c.setAttribute("aria-pressed", String(c === choice)));
      $("finder-compare").href = `${ROOT}compare.html?pick=${SUGGESTIONS[choice.dataset.audience].map(([id]) => id).join()}`;
      $("finder-results").replaceChildren(
        ...SUGGESTIONS[choice.dataset.audience].map(([id, reason]) => {
          const link = document.createElement("a");
          const title = document.createElement("strong");
          const text = document.createElement("span");
          link.href = `${ROOT}products/${id}.html`;
          title.textContent = EDFIN_PRODUCTS.find((p) => p.id === id).name;
          text.textContent = reason;
          link.append(title, text);
          return link;
        })
      );
    });
  });

  let last = null;
  try {
    last = sessionStorage.getItem("edfin-finder");
  } catch {
    // Storage is blocked.
  }
  if (last && last !== "parent") document.querySelector(`[data-audience="${CSS.escape(last)}"]`)?.click();
}
