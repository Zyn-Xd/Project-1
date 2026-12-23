/* A small test runner. Each test gets a freshly loaded page in a frame.
   Open tests/index.html through a local web server, or run tests/run.ps1. */

const TESTS = [];

// test("fees.html", "what should happen", (t) => { ... }, { width: 390 })
function test(page, name, run, options = {}) {
  TESTS.push({ page, name, run, options });
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function openPage(page, { width = 1280, height = 900, storage = {} } = {}) {
  localStorage.clear();
  sessionStorage.clear();
  Object.entries(storage).forEach(([key, value]) => localStorage.setItem(key, value));
  const frame = document.createElement("iframe");
  frame.style.width = width + "px";
  frame.style.height = height + "px";
  document.getElementById("stage").replaceChildren(frame);
  await new Promise((done) => {
    frame.addEventListener("load", done, { once: true });
    frame.src = "../" + page;
  });
  const win = frame.contentWindow;
  const doc = win.document;
  const errors = [];
  win.addEventListener("error", (e) => errors.push(e.message));
  // Links to WhatsApp are recorded here instead of being opened.
  const opened = [];
  win.open = (url) => {
    opened.push(decodeURIComponent(url));
    return null;
  };

  const get = (id) => doc.getElementById(id);
  return {
    win,
    doc,
    opened,
    errors,
    get,
    wait,
    text: (id) => get(id).textContent.trim(),
    all: (selector) => [...doc.querySelectorAll(selector)],
    one: (selector) => doc.querySelector(selector),
    click: (target) => (typeof target === "string" ? get(target) : target).click(),
    set(id, value) {
      get(id).value = value;
      get(id).dispatchEvent(new win.Event("input", { bubbles: true }));
      get(id).dispatchEvent(new win.Event("change", { bubbles: true }));
    },
    key(target, key, options = {}) {
      target.dispatchEvent(new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options }));
    },
    submit: (id) => get(id).requestSubmit(),
    equal(actual, expected, label = "value") {
      if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    },
    ok(value, label) {
      if (!value) throw new Error(label);
    },
  };
}

async function runTests() {
  const address = new URLSearchParams(location.search);
  const only = (address.get("only") || "").split(",").filter(Boolean);
  // ?part=2/3 runs every third test, starting with the second.
  const [part, parts] = (address.get("part") || "1/1").split("/").map(Number);
  const chosen = TESTS.filter((item) => !only.length || only.some((start) => item.page.startsWith(start))).filter((_, i) => i % parts === part - 1);
  const lines = [];
  let failed = 0;
  for (const item of chosen) {
    try {
      const t = await openPage(item.page, item.options);
      await Promise.race([item.run(t), wait(10000).then(() => Promise.reject(new Error("took longer than 10 seconds")))]);
      if (t.errors.length) throw new Error("page error: " + t.errors.join("; "));
      lines.push(`ok    ${item.page}: ${item.name}`);
    } catch (error) {
      failed++;
      lines.push(`FAIL  ${item.page}: ${item.name} (${error.message})`);
    }
    document.getElementById("results").textContent = lines.join("\n");
  }
  document.getElementById("stage").replaceChildren();
  localStorage.clear();
  sessionStorage.clear();
  document.getElementById("summary").textContent = `${chosen.length - failed} passed, ${failed} failed`;
}
