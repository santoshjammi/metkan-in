<?php
/**
 * POST /admission.php — trade-test requests on the MITT static host.
 *
 * The PHP twin of src/app/api/admissions/route.ts. Contract, in order — the
 * order is the promise, and it is the same promise as /enquiry.php:
 *
 *   1. read + parse JSON            → 400 invalid_json
 *   2. honeypot + render age        → 400 generic rejection
 *   3. rate limit per client IP     → 429 + Retry-After
 *   4. validate                     → 400 with a field map
 *   5. durable JSONL append         → 503 store_unavailable if it did not land
 *   6. staff mail                   → never changes the status code
 *   7. registry handoff (HMAC)      → never changes the status code
 *   8. 201 { ok, reference, notified, registry }
 *
 * Two rules that are easy to get wrong and expensive to get wrong:
 *   - a record is written BEFORE success is reported, and a failed write is
 *     NEVER reported as success;
 *   - the registry is an internal system. Its absence must not cost a visitor
 *     their request, so the handoff is best-effort and its outcome is recorded
 *     beside the lead rather than replacing it.
 *
 * No submitted value is echoed in a response, written to a log line, or put in
 * an error message. ASCII only, no dependencies, PHP 8.0+.
 */

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

require __DIR__ . '/admission-config.php';

const MITT_GENERIC_REJECTION =
    "We couldn't accept this submission. Please reload the page and try again.";
const MITT_STORE_UNAVAILABLE =
    'Your request could not be saved, so it was not sent. Please try again, or call MITT on 74163 42020.';
const MITT_RATE_LIMITED =
    'Too many requests have been sent from this connection. Please wait a few minutes and try again.';
const MITT_MALFORMED =
    "We couldn't read that request. Please reload the page and submit the form again.";
const MITT_FIELD_SUMMARY = 'Please check the highlighted fields and submit again.';
const MITT_SERVER_ERROR =
    'Something went wrong on our side, so this request was not saved. Please try again, or call MITT.';

const MITT_TRADES = ['structural-welding', 'pipe-welding', 'pipe-fitter', 'structural-fitter', 'not-sure'];
const MITT_EXPERIENCE = ['none', 'under-1', '1-3', '3-plus'];
const MITT_WHEN = ['this-month', 'next-month', 'evenings-only'];
const MITT_HEARD = ['google', 'whatsapp', 'friend', 'flyer', 'walk-in', 'other'];

const MITT_MIN_RENDER_DELAY_MS = 2500;
const MITT_STORE_VERSION = 1;
const MITT_REFERENCE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const MITT_REFERENCE_BODY_LENGTH = 6;
const MITT_IST_OFFSET_SECONDS = 19800;
const MITT_MAX_BODY_BYTES = 32768;

$GLOBALS['mitt_response_sent'] = false;
register_shutdown_function(static function (): void {
    if (!empty($GLOBALS['mitt_response_sent'])) {
        return;
    }
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'message' => MITT_SERVER_ERROR]);
    $GLOBALS['mitt_response_sent'] = true;
});

function json_out(int $status, array $body): void
{
    $GLOBALS['mitt_response_sent'] = true;
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_SLASHES);
    exit;
}

function now_ms(): float
{
    return microtime(true) * 1000.0;
}

function client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return filter_var($ip, FILTER_VALIDATE_IP) !== false ? $ip : 'unknown';
}

function ensure_directory(string $dir): bool
{
    if (is_dir($dir)) {
        return true;
    }
    return @mkdir($dir, 0700, true);
}

/** E.164 for Indian numbers; anything else is stored with its country code. */
function to_e164(string $raw): string
{
    $digits = preg_replace('/[^\d+]/', '', $raw) ?? '';
    if (str_starts_with($digits, '+')) {
        return $digits;
    }
    $plain = ltrim($digits, '+');
    if (strlen($plain) === 10) {
        return '+91' . $plain;
    }
    if (strlen($plain) === 11 && str_starts_with($plain, '0')) {
        return '+91' . substr($plain, 1);
    }
    if (strlen($plain) === 12 && str_starts_with($plain, '91')) {
        return '+' . $plain;
    }
    return '+' . $plain;
}

function rate_limit(string $dir, string $key, int $max, int $window): array
{
    ensure_directory($dir);
    $now = time();
    $path = $dir . '/rl-' . sha1($key) . '.json';
    $handle = @fopen($path, 'c+');
    if (!$handle) {
        return ['allowed' => true, 'retry_after' => 0];
    }
    if (!flock($handle, LOCK_EX)) {
        fclose($handle);
        return ['allowed' => true, 'retry_after' => 0];
    }

    $state = json_decode(stream_get_contents($handle) ?: '{}', true);
    $count = is_array($state) ? (int) ($state['count'] ?? 0) : 0;
    $resetAt = is_array($state) ? (int) ($state['resetAt'] ?? 0) : 0;
    if ($resetAt <= $now) {
        $count = 0;
        $resetAt = $now + $window;
    }

    if ($count >= $max) {
        $retry = max(1, $resetAt - $now);
        flock($handle, LOCK_UN);
        fclose($handle);
        return ['allowed' => false, 'retry_after' => $retry];
    }

    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode(['count' => $count + 1, 'resetAt' => $resetAt]));
    fflush($handle);
    flock($handle, LOCK_UN);
    fclose($handle);

    return ['allowed' => true, 'retry_after' => 0];
}

/** @return array{ok: bool, data?: array, fields?: array<string,string>} */
function validate(array $payload): array
{
    $fields = [];
    $data = [];

    $name = trim((string) ($payload['fullName'] ?? ''));
    if (strlen($name) < 2) {
        $fields['fullName'] = 'Please enter your name.';
    } elseif (strlen($name) > 80) {
        $fields['fullName'] = 'Please use 80 characters or fewer.';
    } else {
        $data['fullName'] = $name;
    }

    /*
     * Mirrors isValidMobile() in src/lib/validation.ts exactly. A number that
     * passes in the browser and the Node route must not be refused here: this is
     * the runtime the public host actually uses.
     */
    $phone = trim((string) ($payload['phone'] ?? ''));
    $phoneDigits = preg_replace('/\D/', '', $phone) ?? '';
    $phoneOk = strlen($phone) >= 7
        && strlen($phone) <= 18
        && preg_match('/^[0-9+\-\s]+$/', $phone) === 1
        && strlen($phoneDigits) >= 10
        && strlen($phoneDigits) <= 13
        && count(array_unique(str_split($phoneDigits))) > 1;
    if (!$phoneOk) {
        $fields['phone'] = 'Enter a mobile number we can call you on.';
    } else {
        $data['phone'] = $phone;
    }

    $trade = (string) ($payload['trade'] ?? '');
    if (!in_array($trade, MITT_TRADES, true)) {
        $fields['trade'] = "Choose a trade, or pick 'not sure yet'.";
    } else {
        $data['trade'] = $trade;
    }

    $experience = (string) ($payload['experience'] ?? '');
    if ($experience !== '') {
        if (in_array($experience, MITT_EXPERIENCE, true)) {
            $data['experience'] = $experience;
        } else {
            $fields['experience'] = 'Choose one of the listed options.';
        }
    }

    $when = (string) ($payload['when'] ?? '');
    if ($when !== '') {
        if (in_array($when, MITT_WHEN, true)) {
            $data['when'] = $when;
        } else {
            $fields['when'] = 'Choose one of the listed options.';
        }
    }

    $heard = (string) ($payload['heard'] ?? '');
    if ($heard !== '') {
        if (in_array($heard, MITT_HEARD, true)) {
            $data['heard'] = $heard;
        } else {
            $fields['heard'] = 'Choose one of the listed options.';
        }
    }

    $email = trim((string) ($payload['email'] ?? ''));
    if ($email !== '') {
        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 120) {
            $fields['email'] = 'That email does not look right.';
        } else {
            $data['email'] = strtolower($email);
        }
    }

    if (($payload['consent'] ?? null) !== true) {
        $fields['consent'] = 'Please confirm we may contact you about your enquiry.';
    }

    if ($fields !== []) {
        return ['ok' => false, 'fields' => $fields];
    }

    return ['ok' => true, 'data' => $data];
}

function make_reference(): string
{
    $dayPart = gmdate('ymd', time() + MITT_IST_OFFSET_SECONDS);
    $body = '';
    $bytes = random_bytes(MITT_REFERENCE_BODY_LENGTH);
    for ($i = 0; $i < MITT_REFERENCE_BODY_LENGTH; $i++) {
        $body .= MITT_REFERENCE_ALPHABET[ord($bytes[$i]) % 32];
    }
    return 'MITT-' . $dayPart . '-' . $body;
}

function staff_text(array $record): string
{
    $line = static function (string $label, string $value): string {
        return str_pad($label, 16) . $value . "\n";
    };

    return "A new trade-test request was submitted on the MITT website.\n\n"
        . $line('Reference:', $record['reference'])
        . $line('Received (UTC):', $record['submittedAt'])
        . "\n"
        . $line('Name:', $record['fullName'])
        . $line('Phone:', $record['phone_e164'])
        . $line('Email:', $record['email'] ?? 'Not provided')
        . $line('Trade:', $record['trade'])
        . $line('Experience:', $record['experience'] ?? 'Not provided')
        . $line('Preferred:', $record['when'] ?? 'Not provided')
        . $line('Heard via:', $record['heard'] ?? 'Not provided')
        . "\nCall within one working day. The visitor agreed to be contacted about this\n"
        . "enquiry when submitting the form.\n\n"
        . "Generated automatically by the MITT website.\n";
}

/** Never changes the status code; returns whether a message went out. */
function notify_staff(array $record): bool
{
    $to = MITT_ADMISSION_TO_EMAIL;
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $subject = 'Trade test request ' . $record['reference'];
    $headers = [
        'From: ' . MITT_ADMISSION_FROM_NAME . ' <' . MITT_ADMISSION_FROM_EMAIL . '>',
        'Reply-To: ' . MITT_ADMISSION_FROM_EMAIL,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: MITT-website',
    ];

    return @mail($to, $subject, staff_text($record), implode("\r\n", $headers));
}

/**
 * POST the lead to the internal app so it becomes a candidate row whose
 * created_at is the submission instant, not the import instant.
 *
 * Signature: HMAC-SHA256 over the exact bytes sent, in the header
 * `x-mitt-signature: sha256=<hex>`. The registry verifies it with a shared
 * secret, so a wrong URL cannot become an open write endpoint.
 *
 * @return string sent | duplicate | failed | not-configured
 */
function registry_handoff(array $record): string
{
    $base = trim((string) MITT_REGISTRY_INGEST_URL);
    $secret = trim((string) MITT_REGISTRY_INGEST_SECRET);
    if ($base === '' || $secret === '') {
        return 'not-configured';
    }

    $body = json_encode([
        'reference' => $record['reference'],
        'submittedAt' => $record['submittedAt'],
        'fullName' => $record['fullName'],
        'phone' => $record['phone_e164'],
        'email' => $record['email'] ?? null,
        'trade' => $record['trade'],
        'experience' => $record['experience'] ?? null,
        'when' => $record['when'] ?? null,
        'heard' => $record['heard'] ?? null,
        'consentVersion' => MITT_ADMISSION_CONSENT_VERSION,
    ], JSON_UNESCAPED_SLASHES);

    if ($body === false) {
        return 'failed';
    }

    $signature = 'sha256=' . hash_hmac('sha256', $body, $secret);
    $url = rtrim($base, '/') . '/api/registry/admissions';
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\n"
                . "x-mitt-signature: {$signature}\r\n"
                . "Content-Length: " . strlen($body) . "\r\n",
            'content' => $body,
            'timeout' => MITT_ADMISSION_HANDOFF_TIMEOUT,
            'ignore_errors' => true,
        ],
    ]);

    for ($attempt = 0; $attempt < 2; $attempt++) {
        $response = @file_get_contents($url, false, $context);
        $status = 0;
        if (isset($http_response_header) && is_array($http_response_header)) {
            foreach ($http_response_header as $header) {
                if (preg_match('#^HTTP/\S+\s+(\d{3})#', $header, $m) === 1) {
                    $status = (int) $m[1];
                }
            }
        }

        if ($status === 201) {
            return 'sent';
        }
        if ($status === 200) {
            return 'duplicate';
        }
        if ($status >= 400 && $status < 500) {
            /* A contract problem: retrying sends the same rejected bytes. */
            return 'failed';
        }
        /* 0 (network/timeout) or 5xx: one retry, then give up honestly. */
    }

    return 'failed';
}

/** Daily counters by trade and source, so attribution never needs a third party. */
function record_counter(array $record): void
{
    $dir = MITT_ADMISSION_DIR . '/counters';
    if (!ensure_directory($dir)) {
        return;
    }
    $file = $dir . '/' . substr($record['submittedAt'], 0, 10) . '.jsonl';
    $line = json_encode([
        'reference' => $record['reference'],
        'trade' => $record['trade'],
        'heard' => $record['heard'] ?? null,
        'registrySync' => $record['registrySync'] ?? null,
    ], JSON_UNESCAPED_SLASHES);

    if ($line !== false) {
        @file_put_contents($file, $line . "\n", FILE_APPEND | LOCK_EX);
    }
}

/* ── main ───────────────────────────────────────────────────────────────── */

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    json_out(405, ['ok' => false, 'error' => 'method_not_allowed']);
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) === 0 || strlen($raw) > MITT_MAX_BODY_BYTES) {
    json_out(400, ['ok' => false, 'error' => 'invalid_json', 'message' => MITT_MALFORMED]);
}

$payload = json_decode($raw, true);
if (!is_array($payload)) {
    json_out(400, ['ok' => false, 'error' => 'invalid_json', 'message' => MITT_MALFORMED]);
}

/* Bot traps first: a bot must never burn a real person's rate allowance. */
$honeypot = $payload['website'] ?? '';
if ((is_string($honeypot) && trim($honeypot) !== '')) {
    json_out(400, ['ok' => false, 'error' => 'submission_rejected', 'message' => MITT_GENERIC_REJECTION]);
}
$renderedAt = $payload['renderedAt'] ?? null;
if (!is_numeric($renderedAt) || (now_ms() - (float) $renderedAt) < MITT_MIN_RENDER_DELAY_MS) {
    json_out(400, ['ok' => false, 'error' => 'submission_rejected', 'message' => MITT_GENERIC_REJECTION]);
}

$limit = rate_limit(MITT_ADMISSION_DIR . '-limit', client_ip(), 5, 600);
if (!$limit['allowed']) {
    header('Retry-After: ' . $limit['retry_after']);
    json_out(429, ['ok' => false, 'error' => 'rate_limited', 'message' => MITT_RATE_LIMITED]);
}

$validated = validate($payload);
if ($validated['ok'] !== true) {
    json_out(400, [
        'ok' => false,
        'error' => 'validation_failed',
        'message' => MITT_FIELD_SUMMARY,
        'fields' => $validated['fields'],
    ]);
}

$data = $validated['data'];
$reference = make_reference();
$submittedAt = gmdate('Y-m-d\TH:i:s\Z');
$source = isset($payload['src']) && is_string($payload['src']) ? substr($payload['src'], 0, 24) : null;

$record = [
    'version' => MITT_STORE_VERSION,
    'reference' => $reference,
    'submittedAt' => $submittedAt,
    'kind' => 'admission',
    'fullName' => $data['fullName'],
    'phone' => $data['phone'],
    'phone_e164' => to_e164($data['phone']),
    'email' => $data['email'] ?? null,
    'trade' => $data['trade'],
    'experience' => $data['experience'] ?? null,
    'when' => $data['when'] ?? null,
    'heard' => $data['heard'] ?? $source,
    'consent' => [
        'version' => MITT_ADMISSION_CONSENT_VERSION,
        'at' => $submittedAt,
    ],
    'registrySync' => 'pending',
];

if (!ensure_directory(MITT_ADMISSION_DIR)) {
    error_log('[admissions] store_unavailable ref=' . $reference . ' reason=mkdir');
    json_out(503, ['ok' => false, 'error' => 'store_unavailable', 'message' => MITT_STORE_UNAVAILABLE]);
}

$file = MITT_ADMISSION_DIR . '/admissions-' . gmdate('Y-m') . '.jsonl';
$line = json_encode($record, JSON_UNESCAPED_SLASHES);
$written = $line === false ? false : @file_put_contents($file, $line . "\n", FILE_APPEND | LOCK_EX);

if ($written === false) {
    error_log('[admissions] store_unavailable ref=' . $reference . ' reason=write');
    json_out(503, ['ok' => false, 'error' => 'store_unavailable', 'message' => MITT_STORE_UNAVAILABLE]);
}

/* From here the lead is safe: nothing below may turn it into an error. */
$notified = notify_staff($record);
$sync = registry_handoff($record);

$record['registrySync'] = $sync;
$update = json_encode(
    ['reference' => $reference, 'registrySync' => $sync, 'notified' => $notified],
    JSON_UNESCAPED_SLASHES
);
if ($update !== false) {
    @file_put_contents($file, $update . "\n", FILE_APPEND | LOCK_EX);
}
record_counter($record);

error_log('[admissions] stored ref=' . $reference . ' notified=' . ($notified ? '1' : '0') . ' registry=' . $sync);

json_out(201, [
    'ok' => true,
    'reference' => $reference,
    'notified' => $notified,
    'registry' => $sync,
]);
