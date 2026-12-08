<?php
// POST /api/create-order  (PHP version of api/create-order.js, for Hostinger)
// Creates a Razorpay order for a donation and returns what Checkout needs. The donor's PAN,
// address and contact details are stored on the order as notes, and emailed to the team.
// Settings: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (and optional MAX_DONATION_INR) in roti-config.php.

require __DIR__ . '/_lib.php';
post_only();

const MEAL = 40;     // one meal, for the "meals" note on the order
const MIN_GIFT = 1;  // any amount; ₹1 is the smallest payment Razorpay takes

$keyId = (string) cfg('RAZORPAY_KEY_ID');
if ($keyId === '' || cfg('RAZORPAY_KEY_SECRET') === '') json_out(['error' => 'Payments are not set up yet.'], 503);

$d = read_json();
$max = (int) cfg('MAX_DONATION_INR', 1000000) ?: 1000000;
$amount = is_numeric($d['amount'] ?? null) ? (int) round((float) $d['amount']) : -1;
if ($amount < MIN_GIFT || $amount > $max) json_out(['error' => 'Amount must be between ₹' . MIN_GIFT . " and ₹$max."], 400);
$pan = strtoupper(clip($d['pan'] ?? '', 10));
if (!preg_match('/^[A-Z]{5}[0-9]{4}[A-Z]$/', $pan)) json_out(['error' => 'Check the PAN.'], 400);
$phone = clip($d['phone'] ?? '', 10);
if (!preg_match('/^[6-9]\d{9}$/', $phone)) json_out(['error' => 'Check the mobile number.'], 400);
$email = clip($d['email'] ?? '', 120);
if (!preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email)) json_out(['error' => 'Check the email address.'], 400);
$name = clip($d['name'] ?? '', 120);
$address = clip($d['address'] ?? '');
if (count(explode(' ', $name)) < 2 || mb_strlen($address) < 10) json_out(['error' => 'Name and address are needed for the 80G receipt.'], 400);

// Razorpay allows up to 15 notes of up to 256 characters each.
$notes = ['purpose' => 'Donation', 'donor_name' => $name, 'pan' => $pan, 'email' => $email, 'phone' => $phone, 'address' => $address, 'meals' => (string) intdiv($amount, MEAL)];

[$status, $order] = razorpay('POST', 'orders', ['amount' => $amount * 100, 'currency' => 'INR', 'receipt' => 'rb_' . round(microtime(true) * 1000), 'notes' => $notes]);
if ($status < 200 || $status >= 300 || empty($order['id'])) {
    error_log('Razorpay order failed ' . $status . ' ' . json_encode($order['error'] ?? $order));
    json_out(['error' => 'Could not start the payment.', 'reason' => clip($order['error']['description'] ?? "Razorpay HTTP $status")], 502);
}

// Answer first so Razorpay opens at once; then the donor's form goes to the team's inbox.
// A second email follows from verify-payment once they pay.
respond_then_continue(['order_id' => $order['id'], 'amount' => $order['amount'] ?? $amount * 100, 'currency' => $order['currency'] ?? 'INR', 'key_id' => $keyId]);
send_mail(
    "Roti Bank Foundation - New Donation Form Submission From Website - ₹" . inr($amount) . " from $name (waiting for payment)",
    'A donor filled in the donation form on the website and was taken to Razorpay to pay. If the payment goes through, a second email confirms it.',
    [['Amount', '₹' . inr($amount)], ['Meals', $notes['meals']], ['Full name', $name], ['PAN', $pan], ['Email', $email], ['Mobile', $phone], ['Address', $address],
     ['Order ID', $order['id']], ['Status', 'Waiting for payment'], ['Submitted', now_ist()]],
    $email
);
