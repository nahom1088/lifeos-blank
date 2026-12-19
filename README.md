# LifeOS · Blank
A clean private copy of the LifeOS Harmony workspace. The design and features are retained, while finances, transactions, budgets, goals, journal notes, meal selections, pantry records, receipts, statement history, fitness logs and career-path entries begin empty. `dist/initial-profile.js` creates empty browser-local records once and preserves later entries. Actual entries are browser-local on the Site origin; backups are user-controlled JSON exports, not cloud sync.

## Daily planning
The dated menu lives in the core planner. Kitchen records store locks, portions, food history, inventory, receipt details, price history and the most recently viewed week. The weekly food limit uses the finance ledger. No order or payment is made in this app.

- `dist/food.js`, `dist/food-ui.js` and `dist/market.js` implement meal planning, estimated portions, budgeting and pickup requests. Store samples are snapshots. Review the actual package or receipt before relying on a price.
- `dist/receipts.js` reads text PDFs and images in the browser. OCR uses the locally bundled Tesseract.js worker, LSTM core and English data in `dist/ocr/`. Only confirmed rows affect stock and the ledger. IndexedDB holds original receipt files separately from JSON backups.
- `dist/review.js` reports calendar months from saved ledger activity. It distinguishes expected pay from inflows, excludes payments and transfers from purchase totals, and shows current card balances separately.
- Run `node tests/kitchen.mjs` for synthetic receipt, meal persistence, price, inventory, cash flow and reconciliation tests.

## Development
- `dist/index.html`: main shell
- `dist/app.js`: navigation, planner, logs, career path, dashboard, local state, notepad, focus feed and prompt companion
- `dist/harmony.css`: responsive styling
- `dist/finance.html`, `dist/routine.html`: same-origin workspaces
- `node tests/smoke.mjs`: syntax, privacy and helper smoke tests

Use Data center to export a full backup or restore one locally. Backups may contain personal information; keep them private. The Site does not include a live AI API or automatic personalized YouTube feed. The assistant prepares a current, editable prompt for ChatGPT using selected dashboard sections by default; it does not send anything automatically. Financial records, notepad text and activity notes are excluded, and mood/recovery context is opt-in. The video queue supports user-selected YouTube links.

The ChatGPT Site copy remains owner-private. The GitHub Pages build is intentionally public and contains only the blank initializer and application source. Browser entries remain on the visitor's device and are never committed to the repository.

The Nutrition workspace can prepare direct Safeway ChatGPT pickup-cart prompts from the current meal plan, excluding listed pantry ingredients. Prompts are grouped in batches of up to ten distinct items and must be copied into ChatGPT with the connected Safeway app. Actual product sizes, quantities, prices and checkout are reviewed there; LifeOS never creates orders or stores Safeway credentials.

## Statement center
Checking and card statement previews are local to the Finance iframe. PDF.js 5.6.205 (Apache 2.0, license in dist/pdf) reads text, with no OCR. Keep both PDF modules at the same version. Test using node tests/statements.mjs. PDF parsing is heuristic and requires user review. Older ledger rows contribute to spending reports without changing opening balances. Transaction files and email are never fetched automatically.
