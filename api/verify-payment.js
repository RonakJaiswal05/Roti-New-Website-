// POST /api/verify-payment
// Checks the signature Razorpay Checkout returns after a successful payment:
// HMAC-SHA256 of "order_id|payment_id" with the key secret. Only a match means the
// payment really came from Razorpay for this order. The page shows "thank you" only then.

import { createHmac, timingSafeEqual } from "node:crypto";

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
  return json({ ok: true, payment_id: p });
}
