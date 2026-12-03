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
3. Point the domain at the Vercel project. Then set `SITE_URL` in `build.py` to
   `https://rotibankfoundation.org`, rebuild with `--live` and push, so canonical tags,
   the sitemap, `llms.txt` and the structured data all name the real domain.

## Search engines and AI assistants

The build writes everything search engines and AI assistants read, from the pages
and the fact sheet, so it always matches what visitors see:

- a canonical address and share tags on every page, and `noindex` on the 404 page;
- schema.org structured data: the foundation (registrations, cities, contact,
  donate action), breadcrumbs, the founder and trustees, the Samachar, and the
  questions on About and Give as an FAQ;
- `sitemap.xml`, `robots.txt` (open to every crawler in the go-live build, closed in
  the preview build) and `llms.txt`, a plain-text brief for AI assistants.

The `roti-bank-new-website.vercel.app` address always answers with a `noindex` header
(set in `vercel.json`), so search engines only ever index rotibankfoundation.org.

After the domain moves: verify the site in Google Search Console and Bing Webmaster
Tools, submit `https://rotibankfoundation.org/sitemap.xml` to both, submit the home
page at search.brave.com/submit-url, and update the Google Business Profile's
website link.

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
