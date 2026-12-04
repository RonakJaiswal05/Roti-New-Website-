// POST /api/razorpay-webhook   (optional, recommended)
// Razorpay calls this server-to-server for every payment, even when the donor closes the
// browser before the thank-you page loads (common with UPI). Set it up in the Razorpay
// Dashboard → Settings → Webhooks with this URL, a secret of your choice, and the events
// payment.captured and payment.failed.
//
// Environment variable: RAZORPAY_WEBHOOK_SECRET (the secret you typed in the dashboard).
//
// Today it verifies the signature and writes each event to the Vercel logs. This is the
// place to add automation later: emailing the 80G receipt, a Google Sheet row, a CRM entry.

import { createHmac, timingSafeEqual } from "node:crypto";

export async function POST(request) {
  const secret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (!secret) return new Response("Webhook not set up", { status: 503 });
  const raw = await request.text();
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const got = request.headers.get("x-razorpay-signature") || "";
  const a = Buffer.from(expected), b = Buffer.from(got);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return new Response("Bad signature", { status: 400 });

  let event;
  try { event = JSON.parse(raw); } catch { return new Response("Bad body", { status: 400 }); }
  const pay = event?.payload?.payment?.entity || {};
  console.log(JSON.stringify({
    event: event.event,
    payment_id: pay.id, order_id: pay.order_id, status: pay.status, method: pay.method,
    amount_inr: pay.amount / 100, email: pay.email, contact: pay.contact,
    donor: pay.notes?.donor_name, pan: pay.notes?.pan ? pay.notes.pan.slice(0, 2) + "******" + pay.notes.pan.slice(-2) : undefined,
    error: pay.error_description
  }));
  // Razorpay retries until it gets a 2xx, so always answer quickly.
  return new Response("ok", { status: 200 });
}
