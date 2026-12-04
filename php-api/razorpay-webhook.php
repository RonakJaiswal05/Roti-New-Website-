<?php
// POST /api/razorpay-webhook  (optional; PHP version of api/razorpay-webhook.js)
// Razorpay calls this for every payment, even when the donor closes the browser before the
// thank-you page loads (common with UPI). Set it up in Razorpay → Settings → Webhooks with
// https://<your domain>/api/razorpay-webhook, a secret of your choice (RAZORPAY_WEBHOOK_SECRET
// in roti-config.php), and the events payment.captured and payment.failed.
// Today it checks the signature and writes each event to the PHP error log.

require __DIR__ . '/_lib.php';
post_only();

$secret = (string) cfg('RAZORPAY_WEBHOOK_SECRET');
if ($secret === '') { http_response_code(503); exit('Webhook not set up'); }
$raw = (string) file_get_contents('php://input');
$got = (string) ($_SERVER['HTTP_X_RAZORPAY_SIGNATURE'] ?? '');
if (!hash_equals(hash_hmac('sha256', $raw, $secret), $got)) { http_response_code(400); exit('Bad signature'); }

$event = json_decode($raw, true);
if (!is_array($event)) { http_response_code(400); exit('Bad body'); }
$pay = $event['payload']['payment']['entity'] ?? [];
$pan = (string) ($pay['notes']['pan'] ?? '');
error_log('Razorpay webhook ' . json_encode([
    'event' => $event['event'] ?? '', 'payment_id' => $pay['id'] ?? '', 'order_id' => $pay['order_id'] ?? '', 'status' => $pay['status'] ?? '',
    'method' => $pay['method'] ?? '', 'amount_inr' => isset($pay['amount']) ? $pay['amount'] / 100 : null,
    'pan' => $pan !== '' ? substr($pan, 0, 2) . '******' . substr($pan, -2) : null, 'error' => $pay['error_description'] ?? null,
]));
// Razorpay retries until it gets a 2xx, so always answer quickly.
http_response_code(200);
echo 'ok';
