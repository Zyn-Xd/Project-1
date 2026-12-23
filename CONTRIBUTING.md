# Contributing

1. Edit the files in `tools/`, `script/`, `style/` or `tests/`. Do not edit the built pages: the next build replaces them.
2. Build the site. It must finish with `0 problems`.
3. Run the tests. All of them must pass.
4. Commit one change at a time, with a message that says what changed for visitors.

```
powershell -ExecutionPolicy Bypass -File tools\build.ps1
powershell -ExecutionPolicy Bypass -File tests\run.ps1
```

## Rules for the site

- Use plain HTML, CSS and JavaScript. Do not add libraries.
- Keep every page usable by keyboard, at 375 pixels wide, and in dark mode.
- Give a button the class `needs-js` if it does nothing without JavaScript.
- Rates on this site are examples. Do not present them as offers from EdFin.
- Never add real customer details. The demo account uses made-up data.
- If the site starts to store something new on a visitor's device, add it to `tools/pages/your-data.html`.

## Adding a test

Tests are in `tests/pages.test.js` (every page) and `tests/tools.test.js` (calculators, forms and the demo account). Each one opens a fresh page:

```js
test("fees.html", "what should happen", (t) => {
  t.set("fees-amount", "50000");
  t.equal(t.text("fees-month"), "₦25,000", "monthly saving");
});
```
