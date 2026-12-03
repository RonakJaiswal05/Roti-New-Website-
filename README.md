# Roti Bank website (Roti Foundation Mumbai)

The new rotibankfoundation.org, built by Zik Digital. Static pages built from
`src/` into `site/`, plus three small server functions in `api/` for Razorpay.
Hosted on Vercel from this repository (GitHub → Vercel deploys on every push).

## Build

```powershell
python build.py          # preview build: demo bar, payments in demo mode, noindex
python build.py --live   # go-live build: no demo bar, real Razorpay payments, indexable
python serve.py          # http://localhost:5173, clean URLs like Vercel
```

`site/` is the one deploy-ready folder. Commit it and push, and Vercel publishes it.

Pages whose first line says `"live": false` (CSR, Press, Get involved, My
account) are built into `drafts/` instead. They are never deployed, and
`serve.py` still shows them locally for review. To publish one later, remove
`"live": false` from its first line and rebuild.

## Going live

1. Finish the Razorpay set-up in [docs/razorpay-integration.md](docs/razorpay-integration.md)
   (keys go into Vercel's environment variables, never into these files).
2. `python build.py --live`, then commit and push.
3. Point the domain at the Vercel project.

Old WordPress addresses keep working: `/donations` (printed in the Samachar and its QR
code), `/about-us`, `/our-activities`, `/do-your-bit`, `/roti-samachar` and `/contact-us`
redirect to the new pages (see `OLD_PAGES` in `build.py`), and every old Samachar PDF
and cover is hosted here at its old `/wp-content/uploads/...` address.

The language switcher (EN / हिं / मरा) is off for launch until the Hindi and Marathi
text has had a native-speaker review. See the note in `src/partials/header.html`.

## Folders

| Path | What it is |
|---|---|
| `src/data/facts.json` | **The fact sheet.** Every figure on every page comes from here, with its source. Change a number, rebuild, and it updates everywhere. See `docs/number-audit.md`. |
| `src/pages/*.html` | The pages. `{{fact:key}}` tokens are filled from the fact sheet at build time. |
| `src/partials/` | Shared head, header and footer. Anything marked `data-demo-only` is left out of the go-live build. |
| `src/assets/css/main.css` | The design system. |
| `src/assets/js/main.js` | ₹40 calculator, give flow with Razorpay Checkout, counters, maps, Samachar search. |
| `src/assets/js/i18n.js` | Hindi and Marathi strings (drafts for the Roti Bank team to review; switcher hidden at launch). |
| `src/assets/samachar/` | Samachar PDFs hosted on this site (Issues 89 onwards). |
| `src/wp-content/` | Copies of the older Samachar PDFs and covers, at the same addresses as on the old WordPress site. |
| `src/assets/docs/` | Registration certificates (trust, 12A, 80G, CSR-1), downloadable from About. |
| `api/` | Razorpay: `create-order`, `verify-payment`, `razorpay-webhook`. |
| `site/` | Build output. This is what goes live. |
| `drafts/` | Draft pages, local only (not in git). |
