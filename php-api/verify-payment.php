<?php
// POST /api/verify-payment  (PHP version of api/verify-payment.js, for Hostinger)
// Checks the signature Razorpay Checkout returns after a payment: HMAC-SHA256 of
// "order_id|payment_id" with the key secret. Only a match means the payment really came
// from Razorpay for this order; the page says thank you only then. The team gets an email.

require __DIR__ . '/_lib.php';
post_only();

$secret = (string) cfg('RAZORPAY_KEY_SECRET');
if ($secret === '') json_out(['error' => 'Payments are not set up yet.'], 503);
$d = read_json();
$o = is_string($d['razorpay_order_id'] ?? null) ? $d['razorpay_order_id'] : '';
$p = is_string($d['razorpay_payment_id'] ?? null) ? $d['razorpay_payment_id'] : '';
$s = is_string($d['razorpay_signature'] ?? null) ? $d['razorpay_signature'] : '';
if ($o === '' || $p === '' || $s === '' || !hash_equals(hash_hmac('sha256', "$o|$p", $secret), $s)) {
    error_log("Payment signature mismatch: order $o, payment $p");
    json_out(['ok' => false, 'error' => 'Payment could not be verified.'], 400);
}

// Thank the donor at once; then email the team, with the donor's details from the order.
respond_then_continue(['ok' => true, 'payment_id' => $p]);
[, $order] = razorpay('GET', 'orders/' . rawurlencode($o));
[, $pay] = razorpay('GET', 'payments/' . rawurlencode($p));
$n = is_array($order['notes'] ?? null) ? $order['notes'] : [];
$paise = $pay['amount'] ?? $order['amount_paid'] ?? $order['amount'] ?? 0;
$amt = $paise ? '₹' . inr($paise / 100) : '';
send_mail(
    'Roti Bank Foundation - Donation Received From Website - ' . ($amt ?: '₹?') . ' from ' . ($n['donor_name'] ?? 'a donor'),
    'A donation was paid on the website. These are the details for the 80G receipt.',
    [['Amount', $amt], ['Meals', $n['meals'] ?? ''], ['Full name', $n['donor_name'] ?? ''], ['PAN', $n['pan'] ?? ''], ['Email', $n['email'] ?? ''],
     ['Mobile', $n['phone'] ?? ''], ['Address', $n['address'] ?? ''], ['Paid by', $pay['method'] ?? ''], ['Razorpay status', $pay['status'] ?? ''],
     ['Payment ID', $p], ['Order ID', $o], ['Paid at', now_ist()]],
    (string) ($n['email'] ?? '')
);
