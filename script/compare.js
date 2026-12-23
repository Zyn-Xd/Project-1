/* Product comparison. */

if ($("compare-rows")) {
  const rows = [...$("compare-rows").rows];
  const filters = [...$("compare-filters").children];
  const boxes = rows.map((row) => row.querySelector("input"));

  const filter = (kind) => {
    filters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.kind === kind)));
    rows.forEach((row) => (row.hidden = kind !== "all" && row.dataset.kind !== kind));
    const shown = rows.filter((row) => !row.hidden).length;
    $("compare-count").textContent = `Showing ${shown} of ${rows.length} products`;
  };

  const showSide = () => {
    const picked = boxes.filter((box) => box.checked).map((box) => EDFIN_PRODUCTS.find((p) => p.id === box.value));
    boxes.forEach((box) => (box.disabled = picked.length === 3 && !box.checked));
    $("compare-actions").hidden = !picked.length;
    // Keep the choices in the address, so the page can be shared or reloaded.
    const address = new URL(location.href);
    picked.length ? address.searchParams.set("pick", picked.map((p) => p.id).join()) : address.searchParams.delete("pick");
    if (address.href !== location.href) history.replaceState(null, "", address.href);
    $("compare-picked").textContent = [
      "Tick up to three products to compare them here.",
      `Comparing ${picked[0]?.name}. Pick one or two more.`,
      "Comparing two products. You can pick one more.",
      "Comparing three products. Untick one to change it.",
    ][picked.length];
    const list = (items) => el("ul", {}, ...items.map((item) => el("li", { textContent: item })));
    $("compare-side").replaceChildren(
      ...picked.map((p) =>
        el(
          "article",
          {},
          el("h2", { textContent: p.name }),
          el("p", { textContent: p.lead }),
          el("h3", { textContent: "Use it for" }),
          list(p.uses),
          el("h3", { textContent: "Who it is for" }),
          list(p.who),
          el("h3", { textContent: "Ask before you sign" }),
          list(p.ask),
          el("a", { className: "button", href: `${ROOT}products/${p.id}.html`, textContent: "See details", ariaLabel: `See details of ${p.name}` })
        )
      )
    );
  };

  $("compare-ask").addEventListener("click", () => {
    const names = boxes.filter((box) => box.checked).map((box) => EDFIN_PRODUCTS.find((p) => p.id === box.value).name);
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
    openEnquiry("Ask about your choices", names.length > 1 ? `I am choosing between ${list}. Which would suit me?` : `I would like to know more about ${list}. What do I need to get started?`);
  });
  $("compare-link").addEventListener("click", () => copyLink({ pick: boxes.filter((box) => box.checked).map((box) => box.value).join() }, "compare-side"));
  $("compare-clear").addEventListener("click", () => {
    boxes.forEach((box) => (box.checked = false));
    showSide();
    boxes.find((box) => !box.closest("tr").hidden).focus();
  });
  filters.forEach((button) => button.addEventListener("click", () => filter(button.dataset.kind)));
  boxes.forEach((box) => box.addEventListener("change", showSide));
  const wanted = (new URLSearchParams(location.search).get("pick") || "").split(",");
  boxes.filter((box) => wanted.includes(box.value)).slice(0, 3).forEach((box) => (box.checked = true));
  filter("all");
  showSide();
}
