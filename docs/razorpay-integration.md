# Razorpay on the Roti Bank website

How donations work, what the donor sees in every case, and the steps to switch
real payments on. The code is already in place: payments stay off until the
keys are added and the site is built with `--live`.

## 1. How a donation flows

```
Donor on /give          Our server (Vercel, api/)            Razorpay
──────────────          ─────────────────────────            ────────
fills amount, name,
mobile, email, PAN,
address, ticks consent
presses "Pay ₹X"  ───►  /api/create-order
                        checks the details, creates an  ───► Orders API
                        order for ₹X (in paise), with        returns order_id
                        PAN, address and contact as
                        notes on the order          ◄───
                  ◄───  sends back order_id + key id
Razorpay window opens
(Checkout). Donor picks
UPI, card or net banking
and pays           ─────────────────────────────────────────► takes the payment
                  ◄─────────────────────────────────────────  payment_id + signature
sends them to     ───►  /api/verify-payment
                        recomputes the signature with
                        the secret key; only a match
                        counts as paid
                  ◄───  ok
"Thank you" screen
with the payment
reference
                        /api/razorpay-webhook  ◄──────────── payment.captured /
                        (server to server, even if           payment.failed
                        the donor closed the tab)
```

The secret key never reaches the browser. The page says "thank you" only after
the server has checked Razorpay's signature.

## 2. What the donor sees, case by case

| What happens | What the donor sees | What the team does |
|---|---|---|
| **Payment succeeds** | "Asha, you fed 50 children today", with payment reference, date, amount and meals. Told the 80G receipt will come by email. | Issue the 80G receipt (section 5). The payment is in the Razorpay dashboard with PAN and address. |
| **Card declined / UPI fails / bank error** | Razorpay shows the error in its window and lets them try again or choose another method. On our page: the reason, "No money was taken", and a link to bank transfer. | Nothing. |
| **Donor closes the Razorpay window** | "Payment window closed. No money was taken." The Pay button works again. | Nothing. |
| **UPI request approved late** (donor approves in their UPI app after closing the window) | They may not see our thank-you screen. Razorpay sends its own payment confirmation email. | The payment still arrives, and the webhook logs it. Issue the receipt as usual. |
| **Money taken but our check fails** (rare: network drop, tampering) | "We couldn't confirm this payment on our side … please don't pay again", with their payment ID and our email. | Look the payment ID up in the dashboard. If it is captured, it is a real gift: issue the receipt. If unwanted, refund it. |
| **Our server is down or keys are missing** | "Online payment isn't available right now, and no money was taken", with a link to bank transfer. | Check the Vercel logs and environment variables. |
| **Invalid details** (wrong PAN format, one-word name, bad email) | Stopped before payment, with a message and the cursor on the field. The server checks again. | Nothing. |
| **Donor presses Pay twice** | The button is disabled while the payment window is opening, so only one order is created. | Nothing. |
| **Refund request** | — | Refund from the Razorpay dashboard (Payments → the payment → Refund). Do not issue an 80G receipt for refunded gifts. |

**Amount limits:** ₹40 (one meal) to ₹10,00,000 per online gift. Change the
upper limit with the `MAX_DONATION_INR` variable. Larger gifts can use bank
transfer.

## 3. Set-up, step by step

### a. Razorpay account (the trust's, not Zik Digital's)

Sign up at razorpay.com as the trust (business type: Trust / NGO). Razorpay's
KYC usually asks for the trust's PAN, the trust deed or registration
certificate, the 12A and 80G certificates, a cancelled cheque or bank statement
for the RBL account, and the PAN and ID of the authorised signatory. Razorpay
will also review the website, so the policy pages in step (e) must be live.

### b. Dashboard settings

- **Payment capture: automatic.** Otherwise payments stay "authorised" and
  Razorpay refunds them after a few days.
- **International payments: leave off** unless the trust has FCRA registration.
  Indian trusts need FCRA to accept foreign contributions.
- **Payment methods:** UPI, cards and net banking (all on by default).
- **Webhooks** (Settings → Webhooks): URL
  `https://<your-domain>/api/razorpay-webhook`, a secret you choose, events
  `payment.captured` and `payment.failed`.

### c. Keys into Vercel (never into the code)

Vercel → the project → Settings → Environment Variables, for Production:

| Name | Value |
|---|---|
| `RAZORPAY_KEY_ID` | `rzp_test_…` first, `rzp_live_…` after activation |
| `RAZORPAY_KEY_SECRET` | the matching secret |
| `RAZORPAY_WEBHOOK_SECRET` | the webhook secret from step (b) |
| `MAX_DONATION_INR` | optional, default `1000000` |

Redeploy after changing them (Deployments → … → Redeploy).

### d. Test, then go live

1. Put the **test** keys in Vercel.
2. `python build.py --live`, commit, push.
3. On the site, give ₹40 with Razorpay's test UPI IDs and test cards (listed
   in Razorpay's docs under "Test card details"). Try a success, a failure and
   closing the window. Check each one in the dashboard (Test mode) and in
   Vercel → Logs.
4. When Razorpay activates the account, swap in the **live** keys, redeploy,
   and make one real ₹40 donation. Refund it from the dashboard if you like.

### e. Pages Razorpay needs to see

Privacy policy, terms and conditions, refund and cancellation policy, and a
contact page with the address and phone. These must be in the trust's own
words (we have not written them, because they are legal commitments). Send us
the text and we will add the pages and footer links.

## 4. The files

| File | What it does |
|---|---|
| `src/assets/js/main.js` (GIVE PAGE section) | Validates the form, calls the server, opens Razorpay Checkout, handles success, failure and closing. In preview builds it simulates a payment instead. |
| `api/create-order.js` | Checks the details again and creates the Razorpay order with the donor's details as notes. |
| `api/verify-payment.js` | Checks Razorpay's signature (HMAC-SHA256 of `order_id|payment_id` with the key secret). |
| `api/razorpay-webhook.js` | Checks the webhook signature and logs each payment to the Vercel logs. This is where receipt automation can go later. |
| `build.py --live` | Switches the page from demo to live payments and removes the demo bar and `noindex`. |

These were tested locally on 2 Dec 2026 with Razorpay's responses simulated
(22 server checks, 21 browser checks: validation, success, card failure,
closing the window, failed verification, server down). They have not yet run
against Razorpay itself: step (d) does that.

**Not on Vercel?** The same three endpoints can be written in PHP for shared
hosting (Razorpay publishes a PHP SDK). Change the two URLs at the top of the
GIVE PAGE section in `main.js` (`orderUrl`, `verifyUrl`) to point at them. The
no-code alternative is a Razorpay Payment Page linked from the Give button,
but then the ₹40 calculator, the PAN and address form and our thank-you page
are lost.

## 5. 80G receipts

Every online payment in the dashboard carries the donor's name, PAN, address,
email, phone, amount and meals in its notes (Payments → a payment → Notes, or
Reports → Payments export). The team issues the 80G receipt from these and
emails it, as the Give page promises. The same data covers the annual donation
statement filed with the Income Tax Department. Later, the webhook can create
the receipt automatically.

Bank-transfer donors are asked to email their UTR, name, PAN and address to
teamrotibank@gmail.com, as printed in the Samachar; the form on the Give page
writes that email for them.
