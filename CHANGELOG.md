# Changelog

## December 2026

### Calculators and planners
- Loan calculator: one-off fees, extra monthly payments, finishing month, CSV download, shareable links and a link to the matching printable table.
- Savings planner: works out the time from what you can save, names the finishing month and can be shared.
- School fees planner: any starting month, money already saved, books and uniform, printing and shareable links.
- Money fields understand `50k` and `1.5m`.
- Loan rates can be yearly or monthly, and common repayment times are compared side by side.
- The planners name the halfway month and the first payment, and warn when school fees are due straight away.
- Every calculator can start again, move one month at a time and print on its own. Fees plans and printable tables download as CSV.

### Finding things
- Search covers help questions and printable tables, forgives spelling mistakes and opens with Ctrl+K.
- Compare shows questions to ask, keeps choices in the address and fits a phone.
- New page that explains money terms, which search also covers.
- Help answers open all at once, and a help search can be shared.

### Forms
- The application shows its steps, lets you change an answer and can start again.
- Email spelling mistakes are spotted, unfinished messages are kept, and empty ones are not sent.
- New page that says what the website stores, with a button to clear it.

### Demo account
- Sorting, money in or out filter, month comparison and spending shares.

### Accessibility and devices
- Works without JavaScript, in high contrast mode and with the device's dark mode setting.
- Breadcrumbs, current page markers, clearer names for sliders and buttons, larger footer links.

### Speed
- Smaller photos for small screens, and scripts and styles loaded only where they are used.

### Fixed
- `1.5m` was read as 1 naira.
- Interest rates above 200% were changed without a message.
- Dark mode printed pale text.
- Sections that had not scrolled into view were missing from printed pages.
- White text on dark panels disappeared on paper.
- Commas in a description broke the CSV download.
- Phones had no menu when JavaScript was off.

### For developers
- Browser tests in `tests/`, and a build that fails on broken links, images and product details.
