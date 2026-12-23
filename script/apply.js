/* Application form, sent through WhatsApp. */

if ($("apply-form")) {
  const steps = [...document.querySelectorAll("[data-step]")];
  const marks = [...$("apply-progress").children];
  const names = marks.map((mark) => mark.textContent);
  let current = 0;

  const wanted = new URLSearchParams(location.search).get("product");
  $("apply-products").append(
    ...EDFIN_PRODUCTS.map((p) =>
      el(
        "label",
        {},
        el("input", { type: "radio", name: "apply-product", value: p.id, checked: p.id === wanted }),
        el("span", {}, el("strong", { textContent: p.name }), el("small", { textContent: p.best }))
      )
    )
  );

  const chosen = () => EDFIN_PRODUCTS.find((p) => p.id === document.querySelector("[name=apply-product]:checked")?.value);

  const message = () => {
    const note = $("apply-note").value.trim();
    return [
      `Hello EdFin, my name is ${$("apply-name").value.trim()}.`,
      `I am interested in ${chosen().name}.`,
      `Amount: ${naira(readMoney($("apply-amount")))}. Time: ${months(Number($("apply-months").value))}.`,
      note,
      "What do I need to do next?",
    ].filter(Boolean).join("\n");
  };

  const checks = [
    () => {
      $("apply-product-error").textContent = chosen() ? "" : "Choose a product.";
      return Boolean(chosen());
    },
    () => showError("apply-amount", "apply-amount-error", readMoney($("apply-amount")) ? "" : "Enter an amount above zero."),
    () => showError("apply-name", "apply-name-error", $("apply-name").value.trim() ? "" : "Enter your name."),
    () => true,
  ];

  // Keeps the answers in this tab, so a reload does not lose them. They go when the tab closes.
  const kept = ["apply-amount", "apply-months", "apply-name", "apply-note"];
  const keep = () => {
    try {
      sessionStorage.setItem("edfin-apply", JSON.stringify({ product: chosen()?.id, values: kept.map((id) => $(id).value) }));
    } catch {
      // Storage is blocked: the answers last until the page closes.
    }
  };
  const restore = () => {
    try {
      const { product, values } = JSON.parse(sessionStorage.getItem("edfin-apply")) || {};
      if (!values) return;
      kept.forEach((id, i) => ($(id).value = values[i]));
      const box = document.querySelector(`[name=apply-product][value="${CSS.escape(product || "")}"]`);
      if (box && !chosen()) box.checked = true;
      $("apply-months-out").textContent = months(Number($("apply-months").value));
      describeSlider($("apply-months"));
    } catch {
      // Nothing usable was kept.
    }
  };

  $("apply-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message());
      toast("Message copied.");
    } catch {
      getSelection().selectAllChildren($("apply-preview"));
      toast("Message selected. Copy it from here.");
    }
  });

  const show = (index) => {
    current = index;
    const saving = chosen()?.kind === "savings";
    $("apply-amount-label").textContent = saving ? "How much do you want to save? (₦)" : "How much do you need? (₦)";
    $("apply-months-label").textContent = saving ? "Save over" : "Repay over";
    steps.forEach((step, i) => (step.hidden = i !== index));
    marks.forEach((mark, i) => {
      mark.classList.toggle("is-done", i < index);
      // A finished step becomes a button, so an answer can be changed without pressing Back.
      const button = el("button", { type: "button", className: "text-button", textContent: names[i] });
      button.addEventListener("click", () => show(i));
      mark.replaceChildren(i < index ? button : names[i]);
      i === index ? mark.setAttribute("aria-current", "step") : mark.removeAttribute("aria-current");
    });
    $("apply-back").hidden = index === 0;
    $("apply-restart").hidden = index === 0;
    $("apply-next").textContent = index === steps.length - 1 ? "Continue in WhatsApp" : "Continue";
    if (index === steps.length - 1) $("apply-preview").textContent = message();
    steps[index].querySelector("legend").focus();
  };

  $("apply-months").addEventListener("input", () => ($("apply-months-out").textContent = months(Number($("apply-months").value))));
  countLeft("apply-note", "apply-note-left");
  restore();
  $("apply-form").addEventListener("input", keep);
  $("apply-restart").addEventListener("click", () => {
    $("apply-form").reset();
    try {
      sessionStorage.removeItem("edfin-name");
    } catch {
      // Storage is blocked, so no name was kept.
    }
    $("apply-months-out").textContent = months(Number($("apply-months").value));
    show(0);
  });
  $("apply-back").addEventListener("click", () => show(current - 1));
  $("apply-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checks[current]()) return;
    if (current < steps.length - 1) return show(current + 1);
    openWhatsApp(message());
  });
}
