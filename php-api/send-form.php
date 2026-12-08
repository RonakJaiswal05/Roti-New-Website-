<?php
// POST /api/send-form  (PHP version of api/send-form.js, for Hostinger)
// The website's other forms (Samachar sign-up, volunteering, 80G receipt for a bank transfer)
// arrive here and go to the team's inbox by email.

require __DIR__ . '/_lib.php';
post_only();

const EMAIL_RE = '/^[^\s@]+@[^\s@]+\.[^\s@]+$/';
const MOBILE_RE = '/^[6-9]\d{9}$/';
$mobile = fn($v) => substr((string) preg_replace('/\D/', '', clip($v, 20)), -10);
// Keeps the visitor's line breaks: an address becomes "line 1, line 2", a message keeps its lines.
$lines = function ($v, string $sep, int $n): string {
    if (is_array($v) || is_object($v)) return '';
    $out = array_filter(array_map(fn($l) => trim(rtrim(clip($l, 1000), ',')), preg_split('/\r?\n/', (string) $v)), fn($l) => $l !== '');
    return mb_substr(implode($sep, $out), 0, $n);
};

$raw = read_json();
$form = is_string($raw['form'] ?? null) ? $raw['form'] : '';
if (!in_array($form, ['samachar', 'volunteer', 'transfer'], true)) json_out(['error' => 'Unknown form.'], 400);
if (clip($raw['company'] ?? '') !== '') json_out(['ok' => true]); // hidden field only bots fill in
if (!mail_ready()) json_out(['error' => 'Email is not set up yet.'], 503);

$help = $raw['help'] ?? [];
$help = array_slice(array_values(array_filter(array_map(fn($x) => clip($x, 60), is_array($help) ? $help : [$help]))), 0, 6);
$amountDigits = preg_replace('/[^\d.]/', '', clip($raw['amount'] ?? '', 20));
$d = [
    'name' => clip($raw['name'] ?? '', 120), 'email' => clip($raw['email'] ?? '', 120),
    'whatsapp' => !empty($raw['whatsapp']) ? $mobile($raw['whatsapp']) : '', 'mobile' => $mobile($raw['mobile'] ?? ''),
    'area' => clip($raw['area'] ?? '', 80), 'when' => clip($raw['when'] ?? '', 60), 'message' => $lines($raw['message'] ?? '', "\n", 1000),
    'utr' => clip($raw['utr'] ?? '', 40), 'amount' => is_numeric($amountDigits) ? (int) round((float) $amountDigits) : 0,
    'pan' => strtoupper(clip($raw['pan'] ?? '', 10)), 'address' => $lines($raw['address'] ?? '', ', ', 300),
];
$bad = fn(string $msg) => json_out(['error' => $msg], 400);
$now = now_ist();

if ($form === 'samachar') {
    if (mb_strlen($d['name']) < 2) $bad('Please add your name.');
    if ($d['email'] === '' && $d['whatsapp'] === '') $bad('Please add an email address or a WhatsApp number.');
    if ($d['email'] !== '' && !preg_match(EMAIL_RE, $d['email'])) $bad('Please check the email address.');
    if ($d['whatsapp'] !== '' && !preg_match(MOBILE_RE, $d['whatsapp'])) $bad('Please check the WhatsApp number: 10 digits.');
    $ok = send_mail("Roti Bank Foundation - New Samachar Sign-up From Website - {$d['name']}", 'Someone asked to receive the Roti Bank Samachar every month.',
        [['Name', $d['name']], ['Email', $d['email']], ['WhatsApp', $d['whatsapp']], ['Signed up', $now]], $d['email']);
} elseif ($form === 'volunteer') {
    if (mb_strlen($d['name']) < 2) $bad('Please add your name.');
    if (!preg_match(MOBILE_RE, $d['mobile'])) $bad('Please add a 10-digit mobile number.');
    if ($d['email'] !== '' && !preg_match(EMAIL_RE, $d['email'])) $bad('Please check the email address.');
    $ok = send_mail('Roti Bank Foundation - New Volunteer Form Submission From Website - ' . $d['name'] . ($d['area'] !== '' ? ", {$d['area']}" : ''), 'Someone signed up to volunteer on the website.',
        [['Name', $d['name']], ['Mobile / WhatsApp', $d['mobile']], ['Email', $d['email']], ['Area or city', $d['area']],
         ['Would like to help with', implode(', ', $help)], ['Available', $d['when']], ['Message', $d['message']], ['Signed up', $now]], $d['email']);
} else {
    if (mb_strlen($d['utr']) < 4) $bad('Please add the UTR or reference number of your transfer.');
    if ($d['amount'] <= 0) $bad('Please add the amount you transferred.');
    if (count(explode(' ', $d['name'])) < 2) $bad('Please add your full name, as on your PAN.');
    if (!preg_match('/^[A-Z]{5}[0-9]{4}[A-Z]$/', $d['pan'])) $bad('Please check the PAN.');
    if (mb_strlen($d['address']) < 10) $bad('Please add your full address with PIN code.');
    if (!preg_match(MOBILE_RE, $d['mobile'])) $bad('Please add a 10-digit mobile number.');
    if (!preg_match(EMAIL_RE, $d['email'])) $bad('Please add your email, so we can send your receipt.');
    $ok = send_mail("Roti Bank Foundation - New 80G Receipt Request From Website - bank transfer of ₹" . inr($d['amount']) . " from {$d['name']}",
        'A donor who paid by bank transfer asked for their 80G receipt. Match the UTR with the bank statement before issuing it.',
        [['UTR / reference', $d['utr']], ['Amount', '₹' . inr($d['amount'])], ['Full name', $d['name']], ['PAN', $d['pan']], ['Address', $d['address']],
         ['Mobile', $d['mobile']], ['Email', $d['email']], ['Submitted', $now]], $d['email']);
}
$ok ? json_out(['ok' => true]) : json_out(['error' => 'Could not send right now.'], 502);
