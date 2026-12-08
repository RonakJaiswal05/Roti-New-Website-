// POST /api/verify-payment
// Checks the signature Razorpay Checkout returns after a successful payment:
// HMAC-SHA256 of "order_id|payment_id" with the key secret. Only a match means the
// payment really came from Razorpay for this order. The page shows "thank you" only then.

import { createHmac, timingSafeEqual } from "node:crypto";
import { sendMail, mailReady, inr, nowIST } from "./_mail.js";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export function signatureOk(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request) {
  const secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
  if (!secret) return json({ error: "Payments are not set up yet." }, 503);
  let d;
  try { d = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = d || {};
  if (!signatureOk(o, p, s, secret)) {
    console.error("Payment signature mismatch", { order: o, payment: p });
    return json({ ok: false, error: "Payment could not be verified." }, 400);
  }
  await mailPaid(o, p, secret);
  return json({ ok: true, payment_id: p });
}

// Emails the team that the payment went through, with the donor's details from the order.
async function mailPaid(orderId, paymentId, secret) {
  if (!mailReady()) return;
  const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
  const get = path => fetch(`https://api.razorpay.com/v1/${path}`, {
    headers: { Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
    signal: AbortSignal.timeout(5000)
  }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const [order, pay] = await Promise.all([get(`orders/${encodeURIComponent(orderId)}`), get(`payments/${encodeURIComponent(paymentId)}`)]);
  const n = order.notes || {};
  const paise = pay.amount || order.amount_paid || order.amount;
  await sendMail({
    subject: `Roti Bank Foundation - Donation Received From Website - ₹${paise ? inr(paise / 100) : "?"} from ${n.donor_name || "a donor"}`,
    intro: "A donation was paid on the website. These are the details for the 80G receipt.",
    rows: [["Amount", paise ? `₹${inr(paise / 100)}` : ""], ["Meals", n.meals], ["Full name", n.donor_name], ["PAN", n.pan], ["Email", n.email], ["Mobile", n.phone], ["Address", n.address],
      ["Paid by", pay.method], ["Razorpay status", pay.status], ["Payment ID", paymentId], ["Order ID", orderId], ["Paid at", nowIST()]],
    replyTo: n.email
  });
}
