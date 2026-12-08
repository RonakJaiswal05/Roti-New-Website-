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
| `MAIL_FROM`, `SMTP_PASSWORD`, `SMTP_HOST`, `SMTP_PORT` | The mailbox the site sends from. **Needed: read "Email" below first.** |
| `RAZORPAY_WEBHOOK_SECRET` | Optional. See step 5. |

Spaces or line breaks pasted around a value are ignored.

### Email

**What we found (7 Dec 2026).** The email for `rotibankfoundation.org` is on Google (its MX record
points to Google), and its DNS is managed at GoDaddy. The domain's SPF record lists neither
Hostinger's mail servers nor Google, and the domain has no DKIM key. Gmail rejects or spams mail
that passes neither check. So mail sent "from @rotibankfoundation.org" through Hostinger would
not arrive reliably as things stand.

**How the old WordPress site sent email** (from its backup, 8 Dec 2026). The WP Mail SMTP plugin
sent everything through Google as `team@rotibankfoundation.org`, the domain's own Google mailbox.
The contact form went to `teamrotibank@gmail.com`, the footer form to `info@rotibankfoundation.org`,
and new-donation alerts (Charitable with Instamojo) to `contact@rotibankfoundation.org`.

The team doesn't have a `team@rotibankfoundation.org` mailbox (checked 8 Dec 2026). Whoever set up
Google for the domain may still control it.

**Route A, in use (no DNS changes).** The site sends through Google's mail server as
`teamrotibank@gmail.com`, to `teamrotibank@gmail.com`. Tested 8 Dec 2026 with the real code: all
eight test emails (every form and both donation emails) arrived in the Primary inbox. Gmail lists
them as from "me".

1. On `teamrotibank@gmail.com`, 2-Step Verification is on and an App password named
   "Roti website" exists (made 8 Dec 2026).
2. In `roti-config.php`, `MAIL_FROM` is `teamrotibank@gmail.com` and `SMTP_PASSWORD` is that App
   password. `SMTP_HOST` is `smtp.gmail.com` and `SMTP_PORT` is `465`.
3. If the App password is ever deleted or the account's password is changed, make a new App
   password and put it in `SMTP_PASSWORD`. Otherwise the forms show "This didn't reach us".

**Route B (sender address on the domain).** Create `website@rotibankfoundation.org` in hPanel →
Emails. Then, at GoDaddy, the person who manages the domain adds two records:

1. **SPF:** add `include:_spf.mail.hostinger.com` to the existing SPF record (keep what is there).
2. **DKIM:** add the DKIM record that hPanel → Emails → DNS settings shows.

Do **not** change the MX records or the nameservers: that would cut off the email on Google.
In `roti-config.php` set `SMTP_HOST` to `smtp.hostinger.com`, `MAIL_FROM` to the new address
and `SMTP_PASSWORD` to its password.

If the mailbox settings are left empty, PHP `mail()` is used. That is the least reliable way:
Hostinger limits it to 100 emails a day, and Gmail often puts those emails in spam.

## 4. Hostinger settings

- **PHP version:** hPanel → Advanced → PHP Configuration. Use PHP 8.1 or newer, with `curl` and
  `mbstring` turned on (both are on by default).
- **HTTPS:** hPanel → Security → SSL. Install the free certificate, then turn on **Force HTTPS**.
- **Domain:** the current site already runs on Hostinger, and the domain already points to it.
  Don't change the nameservers: the domain's DNS at GoDaddy also carries the Google email.

## 5. Razorpay (optional but recommended)

1. Go to Razorpay → Settings → Webhooks.
2. Add `https://rotibankfoundation.org/api/razorpay-webhook` with events `payment.captured` and
   `payment.failed`, and a secret of your choice.
3. Put the same secret in `RAZORPAY_WEBHOOK_SECRET`.

## 6. Check it works

1. **Email first.** Fill in the Samachar sign-up (`/samachar#subscribe`) with your own name.
   - A green "Thank you" means the mail server accepted the email.
   - A red "This didn't reach us" means it did not. Check `MAIL_FROM` and `SMTP_PASSWORD`. If
     they are right, ask Hostinger support whether outgoing connections to `smtp.gmail.com` on port
     465 are open. Port 587 is the other option: set `SMTP_PORT` to `587`.
2. Check the email is in the **Inbox** of `teamrotibank@gmail.com`, not in Spam. If it is in Spam,
   mark it "Not spam" once.
3. Send the volunteer form (`/our-work#volunteer`) and the bank-transfer form (`/give#bank`).
4. Open `/give`, give ₹1 and pay. The thank-you page should appear, and two emails arrive:
   "Donation form…", then "Donation received…".
5. Check that `/donations`, `/about-us` and `/roti-samachar` (old WordPress links) open the new pages.

## Updating the site later

Run `python build.py --hostinger` again. Upload and extract the new zip over the old files.
`roti-config.php` stays where it is and is never overwritten.
