<?php
// Shared helpers for the website's PHP endpoints (Hostinger and any PHP host).
// Settings live in roti-config.php, one folder ABOVE public_html, so they are never served.
// See docs/hostinger.md.

declare(strict_types=1);
ini_set('display_errors', '0');

function cfg(string $key, $default = '')
{
    static $c = null;
    if ($c === null) {
        $c = [];
        // api/ → public_html/ → the domain folder that holds public_html
        foreach ([dirname(__DIR__, 2) . '/roti-config.php', dirname(__DIR__, 3) . '/roti-config.php'] as $f) {
            if (is_file($f)) {
                $v = include $f;
                if (is_array($v)) { $c = $v; break; }
            }
        }
    }
    $v = array_key_exists($key, $c) ? $c[$key] : getenv($key);
    if ($v === false || $v === null) return $default;
    if (is_string($v)) $v = trim($v); // a space or line break pasted with a key breaks it
    return $v === '' ? $default : $v;
}

function json_out(array $body, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Sends the JSON answer and closes the connection, so slow work after it (the email) doesn't
// keep the donor waiting. Works on LiteSpeed (Hostinger) and PHP-FPM; elsewhere it just flushes.
function respond_then_continue(array $body, int $status = 200): void
{
    ignore_user_abort(true);
    $json = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');
    header('Content-Length: ' . strlen($json));
    header('Connection: close');
    echo $json;
    if (function_exists('litespeed_finish_request')) litespeed_finish_request();
    elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    else { while (ob_get_level() > 0) ob_end_flush(); flush(); }
}

function post_only(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        header('Allow: POST');
        json_out(['error' => 'Use POST.'], 405);
    }
}

function read_json(): array
{
    $d = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($d)) json_out(['error' => 'Bad request.'], 400);
    return $d;
}

function clip($v, int $n = 250): string
{
    if (is_array($v) || is_object($v)) return '';
    $s = trim((string) preg_replace('/\s+/u', ' ', (string) $v));
    return mb_substr($s, 0, $n);
}

function inr($n): string
{
    $s = (string) (int) round((float) $n);
    if (strlen($s) <= 3) return $s;
    $rest = (string) preg_replace('/\B(?=(\d{2})+(?!\d))/', ',', substr($s, 0, -3));
    return $rest . ',' . substr($s, -3);
}

function now_ist(): string
{
    return (new DateTime('now', new DateTimeZone('Asia/Kolkata')))->format('j M Y, g:i a') . ' IST';
}

// Razorpay REST API with the key pair. Returns [http status, decoded body].
function razorpay(string $method, string $path, ?array $body = null): array
{
    $ch = curl_init(rtrim((string) cfg('RAZORPAY_API', 'https://api.razorpay.com/v1'), '/') . '/' . ltrim($path, '/'));
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_USERPWD => cfg('RAZORPAY_KEY_ID') . ':' . cfg('RAZORPAY_KEY_SECRET'),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    ]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE));
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $data = is_string($raw) ? json_decode($raw, true) : null;
    return [$status, is_array($data) ? $data : []];
}

// ---------------- email to the team ----------------
// Goes to NOTIFY_EMAIL (default teamrotibank@gmail.com). With MAIL_FROM and SMTP_PASSWORD set
// (an email account made in hPanel → Emails) it sends through Hostinger's SMTP server, which
// reaches Gmail most reliably; otherwise it uses PHP's mail().

function mail_ready(): bool
{
    return (bool) cfg('MAIL_FROM') || function_exists('mail');
}

function send_mail(string $subject, string $intro, array $rows, string $replyTo = ''): bool
{
    try {
        $to = array_values(array_filter(array_map('trim', explode(',', (string) cfg('NOTIFY_EMAIL', 'teamrotibank@gmail.com')))));
        $host = preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
        $from = (string) cfg('MAIL_FROM', 'website@' . preg_replace('/^www\./', '', $host));
        $replyTo = filter_var($replyTo, FILTER_VALIDATE_EMAIL) ? $replyTo : '';
        $rows = array_values(array_filter($rows, fn($r) => trim((string) ($r[1] ?? '')) !== ''));
        $e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');

        $html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#121a33">'
            . ($intro !== '' ? '<p style="margin:0 0 14px">' . $e($intro) . '</p>' : '')
            . '<table style="border-collapse:collapse">';
        foreach ($rows as [$k, $v]) {
            $html .= '<tr><td style="padding:6px 16px 6px 0;color:#5b6478;vertical-align:top;white-space:nowrap">' . $e($k)
                . '</td><td style="padding:6px 0;font-weight:bold">' . nl2br($e($v)) . '</td></tr>';
        }
        $html .= '</table><p style="margin:20px 0 0;color:#8a92a6;font-size:12px">Sent by the Roti Foundation Mumbai website.</p></div>';
        $text = ($intro !== '' ? $intro . "\n\n" : '') . implode("\n", array_map(fn($r) => $r[0] . ': ' . $r[1], $rows));

        $b = 'rb' . bin2hex(random_bytes(8));
        // RFC 2047: encoded and folded, so a long subject with a rupee sign or a Hindi name arrives intact.
        $subj = mb_encode_mimeheader(clip($subject, 200), 'UTF-8', 'B', "\r\n", 9);
        $headers = [
            "From: Roti Bank website <$from>",
            'MIME-Version: 1.0',
            "Content-Type: multipart/alternative; boundary=\"$b\"",
        ];
        if ($replyTo) $headers[] = "Reply-To: $replyTo";
        $body = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
            . "--$b\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
            . "--$b--\r\n";

        if (cfg('SMTP_PASSWORD')) {
            $msg = implode("\r\n", array_merge([
                'Date: ' . date(DATE_RFC2822),
                'To: ' . implode(', ', $to),
                "Subject: $subj",
                'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . substr($from, strpos($from, '@') + 1) . '>',
            ], $headers)) . "\r\n\r\n" . $body;
            return smtp_send($from, $to, $msg);
        }
        return mail(implode(', ', $to), $subj, $body, implode("\r\n", $headers), '-f' . $from);
    } catch (Throwable $t) {
        error_log('Email not sent: ' . $t->getMessage());
        return false;
    }
}

function smtp_send(string $from, array $to, string $msg): bool
{
    $host = (string) cfg('SMTP_HOST', 'smtp.hostinger.com');
    $port = (int) cfg('SMTP_PORT', 465);
    $fp = @stream_socket_client(($port === 465 ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, 12);
    if (!$fp) { error_log("SMTP connect failed: $errstr"); return false; }
    stream_set_timeout($fp, 12);
    $read = function () use ($fp) {
        $out = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $out .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return $out;
    };
    $say = function (string $cmd, array $ok) use ($fp, $read) {
        if ($cmd !== '') fwrite($fp, $cmd . "\r\n");
        $r = $read();
        if (!in_array((int) substr($r, 0, 3), $ok, true)) throw new RuntimeException('SMTP: ' . trim($r));
        return $r;
    };
    try {
        $say('', [220]);
        $say('EHLO roti-website', [250]);
        if ($port === 587) {
            $say('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new RuntimeException('SMTP: TLS failed');
            $say('EHLO roti-website', [250]);
        }
        $user = (string) cfg('SMTP_USER', $from);
        $say('AUTH LOGIN', [334]);
        $say(base64_encode($user), [334]);
        $pass = (string) cfg('SMTP_PASSWORD');
        if (stripos($host, 'gmail.com') !== false) $pass = str_replace(' ', '', $pass); // Google shows App passwords in groups of 4
        $say(base64_encode($pass), [235]);
        $say("MAIL FROM:<$from>", [250]);
        foreach ($to as $t) $say("RCPT TO:<$t>", [250, 251]);
        $say('DATA', [354]);
        $data = preg_replace('/^\./m', '..', str_replace(["\r\n", "\n"], ["\n", "\r\n"], $msg));
        $say($data . "\r\n.", [250]);
        fwrite($fp, "QUIT\r\n");
        return true;
    } catch (Throwable $t) {
        error_log('Email not sent: ' . $t->getMessage());
        return false;
    } finally {
        fclose($fp);
    }
}
