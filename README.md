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

## Folders

| Path | What it is |
|---|---|
| `src/data/facts.json` | **The fact sheet.** Every figure on every page comes from here, with its source. Change a number, rebuild, and it updates everywhere. See `docs/number-audit.md`. |
| `src/pages/*.html` | The pages. `{{fact:key}}` tokens are filled from the fact sheet at build time. |
| `src/partials/` | Shared head, header and footer. Anything marked `data-demo-only` is left out of the go-live build. |
| `src/assets/css/main.css` | The design system. |
| `src/assets/js/main.js` | ₹40 calculator, give flow with Razorpay Checkout, counters, maps, Samachar search. |
| `src/assets/js/i18n.js` | Hindi and Marathi strings (drafts for the Roti Bank team to review). |
| `src/assets/samachar/` | Samachar PDFs hosted on this site (Issue 93 onwards). |
| `src/assets/docs/` | Registration documents for the CSR page (to be added). |
| `api/` | Razorpay: `create-order`, `verify-payment`, `razorpay-webhook`. |
| `site/` | Build output. This is what goes live. |
| `drafts/` | Draft pages, local only (not in git). |
