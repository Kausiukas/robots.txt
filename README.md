# robots.txt editor (MO)

Static **robots.txt policy editor** with:
- **Structured Policy** editor (groups/bots + rules + sitemaps)
- **Preview** (generated `robots.txt`)
- **Import/Export** (robots.txt + JSON)
- **Help / tutorials** with common templates/recipes
- **Museum benchmarks** (offline snapshots) + a Benchmark picker in the UI
- **Snapshots + diff** stored in `localStorage`

## Run locally

This folder must be served over **HTTP** (not mandatory for basic edit, but avoids some browser quirks):

```bash
cd "Containers/MO museum/robots-console"
npx --yes serve .
```

Or use VS Code **Live Server** on `index.html`.

Open the printed URL (e.g. `http://localhost:3000`).

## How to use (new workflow)

1. Open **Help / tutorials (start here)** for quick start and templates.
2. Use **Import** to paste an existing `robots.txt` (or start from Demo).
3. Edit **Policy** (groups + rules + sitemaps).
4. Confirm output in **Preview**.
5. **Export robots.txt** (or Copy) and deploy it.
6. Save a **snapshot** before/after changes so you can diff later.

## Museum benchmarks (compare influential sites)

This repo includes **snapshot copies** of several major museum `robots.txt` files under [`reference/`](reference/).

In the UI: **Benchmarks → pick a museum → Load**. This avoids live `fetch()` calls (CSP/CORS safe) and is friendly for Notion embeds.

### Compare two benchmarks (recommended)

1. Load benchmark A → **Save snapshot**
2. Load benchmark B → **Save snapshot**
3. Use **Snapshots → Compare** to run a line diff

### Refreshing benchmark data

1. Update the text files in [`reference/`](reference/)
2. Regenerate the bundled list:

```bash
node scripts/gen-benchmarks.mjs
```

This rewrites [`benchmarks.generated.js`](benchmarks.generated.js).

### Note on “British Museum”

`britishmuseum.org` is commonly behind **bot/challenge protections** for automated downloads, so it is **not included** as a reliable snapshot in this repo. The benchmark set includes other major EU/US museums instead.

## Why paste for “Live”?

`robots.txt` responses usually **do not** send CORS headers. A static page on another origin **cannot read** `https://mo.lt/robots.txt` via `fetch()` in the browser. Options:

1. **Paste** the file from your browser (open the URL, copy all), SFTP, or `curl`.
2. Later: same-origin **reverse proxy** (e.g. nginx) that forwards `/robots-proxy?url=…` and add a small fetch in this app.

## Deploy targets

| Site | Where the real file lives |
|------|---------------------------|
| **mo.lt** | Web root `robots.txt` or Yoast SEO robots settings — use **Download .txt** from this console after editing, then upload/sync. |
| **shop.mo.lt** | Shopify **Online Store → Themes → Edit code → `templates/robots.txt.liquid`** — merge lines manually; see [`../robots-shop-mo-lt-append.fragment.txt`](../robots-shop-mo-lt-append.fragment.txt). |

## Sync embedded demos

When you change templates in the repo, copy content into:

- [`demo-data.js`](demo-data.js) → `moLt` and `shopMoLt` strings (from [`../robots-mo-lt.txt`](../robots-mo-lt.txt) and the Shopify fragment).

## Snapshots

- Up to **20** snapshots per **site key** (`mo.lt`, `shop.mo.lt`, or `custom:your-label`).
- Stored under `localStorage` key `mo_robots_snapshots`.
- **Compare** two snapshots with line-based diff (no external libraries).

## Files

| File | Role |
|------|------|
| `index.html` | Layout |
| `styles.css` | Console styling |
| `app.js` | Policy model, preview generation, validation, storage, diff |
| `demo-data.js` | Embedded demo bodies |
| `reference/*.robots.txt` | Curated benchmark snapshots (source-of-truth text) |
| `scripts/gen-benchmarks.mjs` | Generates `benchmarks.generated.js` from `reference/` |
| `benchmarks.generated.js` | Auto-generated benchmark bundle for the browser |
