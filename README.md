# Project-1: EdFin Microfinance Bank website

A static website about EdFin's education loans, savings plans and study-abroad funding. It is plain HTML, CSS and JavaScript, with no libraries and no backend.

## What is on the site

- Pages for loans, savings, study abroad, fees, help, contact and each product
- A loan calculator, a savings planner and a school fees planner
- Repayment, savings and fees tables for a range of amounts
- A product finder, product comparison, site search and dark mode
- A dashboard demo that uses sample data only

The site takes no payments or card details. Its forms open a WhatsApp or email message for the visitor to send.

Loan figures are worked examples at sample interest rates, not offers from the bank.

## Setup

You need a web browser. To rebuild the pages you also need Windows PowerShell.

1. Clone the repository:

   ```
   git clone https://github.com/Zyn-Xd/Project-1.git
   cd Project-1
   ```

2. Open `index.html` in your browser.

## Making changes

The pages are built from the files in `tools/`. Edit those, not the built pages, because changes made directly to a built page are lost at the next build.

```
powershell -ExecutionPolicy Bypass -File tools\build.ps1
```

The build stops with an error if a link is broken, an image has no text or size, an id is repeated, or a product is missing a detail.

To add a page, create a file in `tools/pages/` that starts with `title:` and `description:` lines, then a blank line, then the content. To add a photo, put the full size WebP in `assets/image/photos/` and the smaller copies in `photos/small/`, named like the ones there.

### Links with values filled in

| Page | Example |
|---|---|
| Loan calculator | `loans.html?amount=500000&months=12&rate=2&per=month&fees=5000&extra=10000#calculator` (leave out `per` for a yearly rate) |
| Savings planner | `savings.html?goal=600000&saved=60000&time=9#planner` |
| School fees planner | `fees.html?fee=100000&children=2&start=0#fees-planner` (0 is May) |
| Compare | `compare.html?pick=wise,asset` |
| Application | `apply.html?product=kolo` |
| Help search | `help.html?q=referral` |
| Demo account | `dashboard.html?account=kolo&month=2026-10` |
| Printable table | `tables/loan-500000.html?show=12 months` |

| Path | What it holds |
|---|---|
| `tools/layout.html` | The header and footer shared by every page |
| `tools/pages/` | The content of each main page |
| `tools/products.json` | Product names and details |
| `tools/build.ps1` | The build script, including the example interest rates |
| `script/app.js` | Shared behaviour, with the WhatsApp number, email and social links at the top |
| `script/components.js` | Theme, messages, tabs, carousels and help questions |
| `script/search.js` | Site search |
| `script/*-calculator.js`, `script/*-planner.js` | The loan, savings and school fees tools |
| `script/finder.js`, `compare.js`, `apply.js`, `contact.js`, `dashboard.js` | One script for each feature, loaded only on pages that use it |
| `script/data.js` | Built from `tools/products.json` and the help page. Do not edit it |
| `style/home.css`, `style/components.css` | Colours, layout and components |
| `style/dashboard.css`, `animations.css`, `print.css` | Demo account, motion and printing |
| `assets/image/photos/small/` | Copies of each photo, 480 and 800 pixels wide, for small screens |
| `tests/` | Browser tests |
| `products/`, `tables/` | Built pages |

## Testing

The tests need Chrome or Edge. They open the built pages, use them as a visitor would and check the results.

```
powershell -ExecutionPolicy Bypass -File tests\run.ps1
```

Add `-Only fees.html,loans.html` to test some pages only. Three browsers share the work; add `-Parts 1` to use one. Tests are in `tests/*.test.js`.

## How it was made

Most of the current site was written with Claude, an AI coding assistant. Most of the line count comes from the tables in `tables/`, which `tools/build.ps1` generates.

## Credits

Photos are from Pexels and are credited on the About page. The font is Schibsted Grotesk, used under the SIL Open Font License.
