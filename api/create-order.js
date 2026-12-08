// POST /api/create-order
// Creates a Razorpay order for a donation and returns what Checkout needs.
// The donor's PAN, address and contact details are stored on the order as notes,
// so every payment in the Razorpay dashboard carries what the 80G receipt needs.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RAZORPAY_KEY_ID       rzp_test_... while testing, rzp_live_... when live
//   RAZORPAY_KEY_SECRET   the matching secret (never put this in the website files)
//   MAX_DONATION_INR      optional, largest single online gift (default 1000000)
//   RESEND_API_KEY        optional: email every donation form to teamrotibank@gmail.com (see _mail.js)

import { sendMail, inr, nowIST } from "./_mail.js";

const MEAL = 40;     // one meal, for the "meals" note on the order
const MIN_GIFT = 1;  // any amount; ₹1 is the smallest payment Razorpay takes
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const clip = (v, n = 250) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export async function POST(request) {
  // trim: a space or line break pasted with a key makes Razorpay refuse it
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim(), secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!keyId || !secret) return json({ error: "Payments are not set up yet." }, 503);

  let d;
  try { d = await request.json(); } catch { return json({ error: "Bad request." }, 400); }

  const max = Number(process.env.MAX_DONATION_INR) || 1000000;
  const amount = Math.round(Number(d.amount));
  if (!Number.isFinite(amount) || amount < MIN_GIFT || amount > max) return json({ error: `Amount must be between ₹${MIN_GIFT} and ₹${max}.` }, 400);
  const pan = clip(d.pan, 10).toUpperCase();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) return json({ error: "Check the PAN." }, 400);
  const phone = clip(d.phone, 10);
  if (!/^[6-9]\d{9}$/.test(phone)) return json({ error: "Check the mobile number." }, 400);
  const email = clip(d.email, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Check the email address." }, 400);
  const name = clip(d.name, 120), address = clip(d.address);
  if (name.split(" ").length < 2 || address.length < 10) return json({ error: "Name and address are needed for the 80G receipt." }, 400);

  // Razorpay allows up to 15 notes of up to 256 characters each.
  const notes = { purpose: "Donation", donor_name: name, pan, email, phone, address, meals: String(Math.floor(amount / MEAL)) };

  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
    body: JSON.stringify({ amount: amount * 100, currency: "INR", receipt: `rb_${Date.now()}`, notes })
  });
  const order = await r.json().catch(() => ({}));
  if (!r.ok || !order.id) {
    console.error("Razorpay order failed", r.status, order.error || order);
    // reason: Razorpay's own description (e.g. "Authentication failed"), for support; the page shows its own message
    return json({ error: "Could not start the payment.", reason: clip(order.error?.description || `Razorpay HTTP ${r.status}`) }, 502);
  }
  // The donor's form goes to the team's inbox now; a second email follows from verify-payment once they pay.
  await sendMail({
    subject: `Roti Bank Foundation - New Donation Form Submission From Website - ₹${inr(amount)} from ${name} (waiting for payment)`,
    intro: "A donor filled in the donation form on the website and was taken to Razorpay to pay. If the payment goes through, a second email confirms it.",
    rows: [["Amount", `₹${inr(amount)}`], ["Meals", notes.meals], ["Full name", name], ["PAN", pan], ["Email", email], ["Mobile", phone], ["Address", address],
      ["Order ID", order.id], ["Status", "Waiting for payment"], ["Submitted", nowIST()]],
    replyTo: email
  });
  return json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id: keyId });
}
