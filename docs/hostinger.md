# Going live on Hostinger

The site is static HTML plus four small PHP files for payments and forms. It runs on any Hostinger
web hosting plan: no Node.js, database or WordPress is needed.

## 1. Build the package

```
python build.py --hostinger
```

This writes:

- `dist/roti-website-hostinger.zip`: the whole site (extract it **inside** `public_html`)
- `dist/roti-config.php`: the settings file (goes **one folder above** `public_html`)

The site address is `https://rotibankfoundation.org`. For another address, add
`--site-url=https://example.org`. It is used in canonical tags, the sitemap and link previews.

## 2. Upload (hPanel → Files → File Manager)

1. **Back up the old site first:** hPanel → Files → Backups, or download `public_html`.
2. Open `domains/rotibankfoundation.org/`. Move everything inside `public_html` into a new folder
   **next to** `public_html` (for example `old-wordpress`). Don't delete it yet.
3. Upload `roti-website-hostinger.zip` into `public_html`. Right-click it, choose **Extract**, then
   delete the zip.
4. Turn on **Show hidden files**. Check that `public_html/.htaccess` is there; clean URLs need it.

## 3. Settings: `roti-config.php`

1. Upload `dist/roti-config.php` to `domains/rotibankfoundation.org/`. That is the folder **above**
   `public_html`, next to it, never inside it.
2. Open it in the File Manager editor and fill in these values:

| Setting | Where it comes from |
|---|---|
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay → Account & Settings → API Keys (Live) |
| `NOTIFY_EMAIL` | Already `teamrotibank@gmail.com`. Every donation and form goes here. |
| `MAIL_FROM`, `SMTP_PASSWORD` | Create an email account in hPanel → Emails, such as `website@rotibankfoundation.org`, and enter it here with its password. The site sends through it. Left empty, PHP `mail()` is used instead, and Gmail is more likely to put those emails in spam. |
| `RAZORPAY_WEBHOOK_SECRET` | Optional. See step 5. |

Spaces or line breaks pasted around a value are ignored.

## 4. Hostinger settings

- **PHP version:** hPanel → Advanced → PHP Configuration. Use PHP 8.1 or newer, with `curl` and
  `mbstring` turned on (both are on by default).
- **HTTPS:** hPanel → Security → SSL. Install the free certificate, then turn on **Force HTTPS**.
- **Domain:** if `rotibankfoundation.org` was hosted somewhere else, point its DNS to Hostinger
  (hPanel → Domains shows the nameservers).

## 5. Razorpay (optional but recommended)

1. Go to Razorpay → Settings → Webhooks.
2. Add `https://rotibankfoundation.org/api/razorpay-webhook` with events `payment.captured` and
   `payment.failed`, and a secret of your choice.
3. Put the same secret in `RAZORPAY_WEBHOOK_SECRET`.

## 6. Check it works

1. Open `/give`, give ₹1 and pay. The thank-you page should appear.
2. Check that `teamrotibank@gmail.com` got two emails: "Donation form…", then "Donation received…".
3. Fill in the Samachar sign-up (`/samachar#subscribe`) and the volunteer form (`/our-work#volunteer`).
   Each one should arrive as an email.
4. Check that `/donations`, `/about-us` and `/roti-samachar` (old WordPress links) open the new pages.

If emails don't arrive, look in Gmail's spam folder first, then fill in `MAIL_FROM` and
`SMTP_PASSWORD` (step 3).

## Updating the site later

Run `python build.py --hostinger` again. Upload and extract the new zip over the old files.
`roti-config.php` stays where it is and is never overwritten.
