/* Demo account. All transactions are made-up sample data. */

const SAMPLE_MONTHS = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

// [day, description, category, amounts for each month above]. 0 means none that month.
const SAMPLE = {
  wealth: {
    opening: 184000,
    entries: [
      [1, "Salary", "Income", [285000, 285000, 285000, 285000, 298000, 298000]],
      [3, "Transfer to EdFin Kolo", "Savings", [-20000, -20000, -20000, -25000, -25000, -25000]],
      [5, "Groceries", "Food", [-46200, -43800, -51500, -47900, -49300, -62400]],
      [8, "Bus fares", "Transport", [-18500, -12000, -21400, -20800, -21100, -16500]],
      [10, "School fees", "School", [0, 0, -145000, 0, 0, 0]],
      [12, "Exercise books and uniform", "School", [0, -38500, -12400, 0, -6800, 0]],
      [15, "Airtime and data", "Bills", [-9500, -9500, -11000, -9500, -10000, -12000]],
      [17, "Weekend tutoring", "Income", [35000, 20000, 40000, 45000, 45000, 25000]],
      [20, "Electricity", "Bills", [-22000, -24500, -21000, -23500, -25000, -27000]],
      [24, "Market shopping", "Food", [-31400, -29900, -33700, -30200, -34600, -48800]],
      [27, "School lunch", "School", [0, 0, -16000, -16000, -16000, -8000]],
    ],
  },
  kolo: {
    opening: 60000,
    entries: [
      [3, "Transfer from EdFin Wealth", "Income", [20000, 20000, 20000, 25000, 25000, 25000]],
      [14, "Birthday gift", "Income", [0, 0, 0, 15000, 0, 0]],
      [21, "Pocket money saved", "Income", [2500, 3000, 1500, 2000, 2500, 4000]],
      [26, "Science kit", "School", [0, 0, 0, 0, -18500, 0]],
    ],
  },
};

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

function buildAccount({ opening, entries }) {
  let balance = opening;
  return SAMPLE_MONTHS.flatMap((month, i) =>
    entries
      .filter((entry) => entry[3][i])
      .map(([day, text, category, amounts]) => {
        balance += amounts[i];
        return { month, date: `${month}-${String(day).padStart(2, "0")}`, text, category, amount: amounts[i], balance };
      })
  );
}
const ACCOUNTS = { wealth: buildAccount(SAMPLE.wealth), kolo: buildAccount(SAMPLE.kolo) };
const signed = (n) => (n < 0 ? "−" : "+") + naira(Math.abs(n));
const shortNaira = (n) => "₦" + Math.round(n / 1000).toLocaleString("en-NG") + "k";

$("dash-month").append(
  new Option("All six months", "all"),
  ...SAMPLE_MONTHS.map((month) => new Option(MONTH.format(new Date(month + "-01")), month))
);

/* ---------- Filtering ---------- */

function periodRows() {
  const month = $("dash-month").value;
  return ACCOUNTS[$("dash-account").value].filter((row) => month === "all" || row.month === month);
}
function listedRows() {
  const query = $("dash-search").value.trim();
  const type = $("dash-type").value;
  return periodRows()
    .filter((row) => type === "all" || row.amount > 0 === (type === "in"))
    .filter((row) => matchAll(`${row.text} ${row.category}`, query));
}

/* ---------- Balance line ---------- */

const NS = "http://www.w3.org/2000/svg";
function svg(tag, attributes, text = "") {
  const node = document.createElementNS(NS, tag);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  node.textContent = text;
  return node;
}

function drawLine(rows) {
  const box = $("dash-line");
  const width = Math.max(box.clientWidth, 280);
  const height = 280;
  const pad = { top: 16, right: 16, bottom: 30, left: 58 };
  const time = (row) => Date.parse(row.date);
  const first = time(rows[0]);
  const last = time(rows[rows.length - 1]);

  // Round the scale up to a tidy step. It always starts at zero.
  const highest = Math.max(...rows.map((row) => row.balance));
  const rough = highest / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough);
  const top = step * Math.ceil(highest / step);

  const x = (row) => pad.left + ((time(row) - first) / (last - first || 1)) * (width - pad.left - pad.right);
  const y = (value) => height - pad.bottom - (value / top) * (height - pad.top - pad.bottom);

  const chart = svg("svg", { viewBox: `0 0 ${width} ${height}`, width, height, role: "img", tabindex: 0 });
  chart.setAttribute(
    "aria-label",
    `Balance from ${naira(rows[0].balance)} on ${DAY.format(first)} to ${naira(rows[rows.length - 1].balance)} on ${DAY.format(last)}. Use the arrow keys, Home and End to read each point. All values are in the table below.`
  );
  for (let value = 0; value <= top; value += step) {
    chart.append(
      svg("line", { x1: pad.left, x2: width - pad.right, y1: y(value), y2: y(value), class: "chart-grid" }),
      svg("text", { x: pad.left - 8, y: y(value) + 4, "text-anchor": "end", class: "chart-label" }, shortNaira(value))
    );
  }
  chart.append(
    svg("text", { x: pad.left, y: height - 6, class: "chart-label" }, DAY.format(first)),
    svg("text", { x: width - pad.right, y: height - 6, "text-anchor": "end", class: "chart-label" }, DAY.format(last)),
    svg("path", { d: "M" + rows.map((row) => `${x(row)} ${y(row.balance)}`).join("L"), pathLength: 1, class: "chart-line" })
  );

  const guide = svg("line", { y1: pad.top, y2: height - pad.bottom, class: "chart-guide" });
  const dot = svg("circle", { r: 5, class: "chart-dot" });
  chart.append(guide, dot);
  const tip = el("p", { className: "chart-tip", hidden: true });
  tip.setAttribute("aria-live", "polite");

  let index = rows.length - 1;
  const point = (i) => {
    index = Math.min(Math.max(i, 0), rows.length - 1);
    const row = rows[index];
    guide.setAttribute("x1", x(row));
    guide.setAttribute("x2", x(row));
    dot.setAttribute("cx", x(row));
    dot.setAttribute("cy", y(row.balance));
    chart.classList.add("is-active");
    tip.hidden = false;
    tip.replaceChildren(el("strong", { textContent: naira(row.balance) }), `${DAY.format(time(row))}, after ${row.text} ${signed(row.amount)}`);
    tip.style.left = Math.min(Math.max(x(row) - tip.offsetWidth / 2, 0), width - tip.offsetWidth) + "px";
    tip.style.top = (y(row.balance) > height / 2 ? pad.top : height - pad.bottom - tip.offsetHeight - 8) + "px";
  };
  const leave = () => {
    chart.classList.remove("is-active");
    tip.hidden = true;
  };
  chart.addEventListener("pointermove", (e) => {
    const at = e.clientX - chart.getBoundingClientRect().left;
    point(rows.reduce((best, row, i) => (Math.abs(x(row) - at) < Math.abs(x(rows[best]) - at) ? i : best), 0));
  });
  chart.addEventListener("pointerleave", leave);
  chart.addEventListener("blur", leave);
  chart.addEventListener("focus", () => point(index));
  chart.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return leave();
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: rows.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    point(next);
  });
  box.replaceChildren(chart, tip);
}

/* ---------- Spending bars ---------- */

function drawBars(rows) {
  const totals = {};
  rows.filter((row) => row.amount < 0).forEach((row) => (totals[row.category] = (totals[row.category] || 0) - row.amount));
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) {
    $("dash-bars").replaceChildren(el("p", { textContent: "No money went out in this period." }));
    return;
  }
  const all = sorted.reduce((sum, [, value]) => sum + value, 0);
  $("dash-bars").replaceChildren(
    ...sorted.map(([category, value], i) => {
      const share = Math.round((value / all) * 100);
      const bar = el("span", { className: "bar" });
      bar.style.width = (value / sorted[0][1]) * 100 + "%";
      bar.style.animationDelay = i * 70 + "ms";
      const row = el(
        "button",
        { type: "button", className: "bar-row" },
        el("span", { className: "bar-name", textContent: category }),
        el("span", { className: "bar-track" }, bar),
        el("span", { className: "bar-value" }, naira(value), el("small", { textContent: `${share}%` }))
      );
      row.setAttribute("aria-label", `Show ${category} transactions, ${naira(value)}, ${share}% of money out`);
      row.addEventListener("click", () => {
        $("dash-search").value = category;
        $("dash-type").value = "out";
        drawTable();
        $("dash-search").focus();
      });
      return row;
    })
  );
}

/* ---------- Table and export ---------- */

const order = { by: "date", down: true };

document.querySelectorAll("[data-sort]").forEach((button) =>
  button.addEventListener("click", () => {
    order.down = order.by === button.dataset.sort ? !order.down : button.dataset.sort !== "text";
    order.by = button.dataset.sort;
    document.querySelectorAll("[data-sort]").forEach((other) => {
      const heading = other.closest("th");
      other === button ? heading.setAttribute("aria-sort", order.down ? "descending" : "ascending") : heading.removeAttribute("aria-sort");
    });
    drawTable();
  })
);

function inOrder(rows) {
  const compare = { amount: (a, b) => a.amount - b.amount, text: (a, b) => a.text.localeCompare(b.text) }[order.by];
  const sorted = compare ? [...rows].sort(compare) : [...rows];
  return order.down ? sorted.reverse() : sorted;
}

function drawTable() {
  const rows = listedRows();
  const total = periodRows().length;
  const net = rows.reduce((sum, row) => sum + row.amount, 0);
  $("dash-count").textContent = rows.length
    ? `Showing ${rows.length} of ${total} transactions, adding up to ${signed(net)}`
    : "No transactions match. Clear the filters to see them all.";
  $("dash-clear").hidden = !$("dash-search").value && $("dash-type").value === "all";
  $("dash-export").disabled = !rows.length;
  $("dash-rows").replaceChildren(
    ...inOrder(rows).map((row) =>
      el(
        "tr",
        {},
        el("td", { textContent: DAY.format(Date.parse(row.date)) }),
        el("td", {}, row.text, el("small", { textContent: row.category })),
        el("td", { textContent: signed(row.amount), className: row.amount > 0 ? "is-in-money" : "" }),
        el("td", { textContent: naira(row.balance) })
      )
    )
  );
}

$("dash-clear").addEventListener("click", () => {
  $("dash-search").value = "";
  $("dash-type").value = "all";
  drawTable();
  $("dash-search").focus();
});

$("dash-export").addEventListener("click", () => {
  downloadCsv(`demo-${$("dash-account").value}-${$("dash-month").value === "all" ? "six-months" : $("dash-month").value}.csv`, [
    ["Date", "Description", "Category", "Amount (NGN)", "Balance (NGN)"],
    ...listedRows().map((row) => [row.date, row.text, row.category, row.amount, row.balance]),
  ]);
  toast("Demo transactions downloaded.");
});

// Compares one month's spending with the month before it, or gives the average for all months.
function describeChange() {
  const month = $("dash-month").value;
  if (month === "all") {
    const rows = periodRows();
    const average = (test) => naira(rows.filter(test).reduce((sum, row) => sum + Math.abs(row.amount), 0) / SAMPLE_MONTHS.length);
    $("dash-change").hidden = false;
    $("dash-change").textContent = `On average, ${average((row) => row.amount > 0)} came in and ${average((row) => row.amount < 0)} went out each month.`;
    return;
  }
  const before = SAMPLE_MONTHS[SAMPLE_MONTHS.indexOf(month) - 1];
  $("dash-change").hidden = !before;
  if (!before) return;
  const spent = (wanted) => ACCOUNTS[$("dash-account").value].filter((row) => row.month === wanted && row.amount < 0).reduce((sum, row) => sum - row.amount, 0);
  const change = spent(month) - spent(before);
  const name = MONTH.format(new Date(before + "-01"));
  $("dash-change").textContent = change
    ? `Money out was ${naira(Math.abs(change))} ${change > 0 ? "more" : "less"} than in ${name}.`
    : `Money out was the same as in ${name}.`;
}

function drawMonths() {
  $("dash-month-rows").replaceChildren(
    ...SAMPLE_MONTHS.map((month) => {
      const rows = ACCOUNTS[$("dash-account").value].filter((row) => row.month === month);
      const moneyIn = rows.reduce((sum, row) => sum + Math.max(row.amount, 0), 0);
      const moneyOut = rows.reduce((sum, row) => sum - Math.min(row.amount, 0), 0);
      const heading = el("th", { scope: "row", textContent: MONTH.format(new Date(month + "-01")) });
      return el("tr", {}, heading, ...[naira(moneyIn), naira(moneyOut), signed(moneyIn - moneyOut)].map((text) => el("td", { textContent: text })));
    })
  );
}

function drawAll() {
  drawMonths();
  const rows = periodRows();
  const sum = (test) => rows.filter(test).reduce((total, row) => total + Math.abs(row.amount), 0);
  countTo($("dash-balance"), rows[rows.length - 1].balance);
  countTo($("dash-in"), sum((row) => row.amount > 0));
  countTo($("dash-out"), sum((row) => row.amount < 0));
  describeChange();
  drawLine(rows);
  drawBars(rows);
  drawTable();
}

// The address remembers the account and period, so a reload shows the same view.
const DASH_FIELDS = { account: "dash-account", month: "dash-month" };
Object.entries(DASH_FIELDS).forEach(([name, id]) => {
  const wanted = new URLSearchParams(location.search).get(name);
  if ([...$(id).options].some((option) => option.value === wanted)) $(id).value = wanted;
  $(id).addEventListener("change", () => {
    const address = new URL(location.href);
    address.searchParams.set(name, $(id).value);
    history.replaceState(null, "", address.href);
    drawAll();
  });
});
$("dash-search").addEventListener("input", drawTable);
$("dash-type").addEventListener("change", drawTable);
let lastWidth = $("dash-line").clientWidth;
new ResizeObserver(() => {
  if ($("dash-line").clientWidth === lastWidth) return;
  lastWidth = $("dash-line").clientWidth;
  drawLine(periodRows());
}).observe($("dash-line"));
drawAll();
