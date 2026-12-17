<?php
declare(strict_types=1);

// Server-only delivery settings. Environment variables override these defaults.
// Keep passwords and API keys here or in the PHP environment, NEVER in config.js.
// Recipient and subject are always read from config/config.js below.
$deliveryDefaults = [
    'CONTACT_MAIL_TRANSPORT' => 'auto', // auto, mail, smtp, resend
    'CONTACT_MAIL_FROM' => '', // Verified sender; empty uses SITE.email for local mail only.
    'CONTACT_SMTP_HOST' => '',
    'CONTACT_SMTP_PORT' => '587',
    'CONTACT_SMTP_SECURITY' => 'tls', // tls (STARTTLS) or ssl (implicit TLS, usually port 465).
    'CONTACT_SMTP_USERNAME' => '',
    'CONTACT_SMTP_PASSWORD' => '',
    'CONTACT_RESEND_API_KEY' => '' // HTTPS delivery for hosts that block SMTP, including DigitalOcean.
];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $payload): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function field(string $key): string
{
    return isset($_POST[$key]) && is_string($_POST[$key]) ? trim($_POST[$key]) : '';
}

function deliverySetting(string $key): string
{
    global $deliveryDefaults;
    $value = function_exists('getenv') ? getenv($key) : false;
    if ($value === false) {
        $value = $_SERVER[$key] ?? $_ENV[$key] ?? $deliveryDefaults[$key] ?? '';
    }
    return is_string($value) ? $value : '';
}

function validMailbox($email): bool
{
    return is_string($email) && strlen($email) <= 254
        && !preg_match('/[\x00-\x20\x7F]/', $email)
        && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function placeholderMailbox(string $email): bool
{
    return preg_match('/\.(example|invalid|test)\z/i', $email) === 1;
}

function encodedHeader(string $value): string
{
    // Encode in short UTF-8 chunks so non-ASCII subjects and studio names remain valid MIME headers.
    preg_match_all('/.{1,10}/us', $value, $parts);
    return implode("\r\n ", array_map(static function (string $part): string {
        return '=?UTF-8?B?' . base64_encode($part) . '?=';
    }, $parts[0]));
}

function smtpWrite($socket, string $data, float $deadline): void
{
    while ($data !== '') {
        $remaining = $deadline - microtime(true);
        if ($remaining <= 0) {
            throw new RuntimeException('SMTP timeout.');
        }
        stream_set_timeout($socket, max(1, (int) ceil($remaining)));
        $written = @fwrite($socket, $data);
        if ($written === false || $written === 0) {
            throw new RuntimeException('SMTP write failed.');
        }
        $data = substr($data, $written);
    }
}

function smtpReply($socket, array $expected, float $deadline): string
{
    $reply = '';
    for ($lineNumber = 0; $lineNumber < 100; $lineNumber++) {
        $remaining = $deadline - microtime(true);
        if ($remaining <= 0) {
            throw new RuntimeException('SMTP timeout.');
        }
        stream_set_timeout($socket, max(1, (int) ceil($remaining)));
        $line = @fgets($socket, 515);
        if ($line === false || !preg_match('/\A([0-9]{3})([ -])[^\r\n]*\r\n\z/', $line, $match)) {
            throw new RuntimeException('Invalid SMTP response.');
        }
        $reply .= $line;
        if ($match[2] === ' ') {
            if (!in_array((int) $match[1], $expected, true)) {
                throw new RuntimeException('SMTP rejected a command (' . $match[1] . ').');
            }
            return $reply;
        }
    }
    throw new RuntimeException('SMTP response too long.');
}

function sendSmtp(string $sender, string $recipient, array $headers, string $body): bool
{
    $host = trim(deliverySetting('CONTACT_SMTP_HOST'));
    $port = filter_var(deliverySetting('CONTACT_SMTP_PORT'), FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1, 'max_range' => 65535]
    ]);
    $security = strtolower(trim(deliverySetting('CONTACT_SMTP_SECURITY')));
    $username = deliverySetting('CONTACT_SMTP_USERNAME');
    $password = deliverySetting('CONTACT_SMTP_PASSWORD');
    if (!filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) || !$port
        || !in_array($security, ['tls', 'ssl'], true)
        || $username === '' || $password === '' || strlen($username) > 1024 || strlen($password) > 4096) {
        throw new RuntimeException('SMTP settings are incomplete.');
    }
    $crypto = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
    if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) {
        $crypto |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
    }
    $context = stream_context_create(['ssl' => [
        'verify_peer' => true,
        'verify_peer_name' => true,
        'allow_self_signed' => false,
        'peer_name' => $host,
        'crypto_method' => $crypto
    ]]);
    $deadline = microtime(true) + 20;
    $socket = @stream_socket_client(($security === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port,
        $errorNumber, $errorMessage, 5, STREAM_CLIENT_CONNECT, $context);
    if (!$socket) {
        throw new RuntimeException('SMTP connection failed.');
    }
    try {
        smtpReply($socket, [220], $deadline);
        $hello = substr(strrchr($sender, '@'), 1);
        smtpWrite($socket, "EHLO $hello\r\n", $deadline);
        $capabilities = smtpReply($socket, [250], $deadline);
        if ($security === 'tls') {
            if (!preg_match('/^250[ -]STARTTLS\b/im', $capabilities)) {
                throw new RuntimeException('SMTP server does not offer STARTTLS.');
            }
            smtpWrite($socket, "STARTTLS\r\n", $deadline);
            smtpReply($socket, [220], $deadline);
            if (@stream_socket_enable_crypto($socket, true, $crypto) !== true) {
                throw new RuntimeException('SMTP TLS negotiation failed.');
            }
            smtpWrite($socket, "EHLO $hello\r\n", $deadline);
            $capabilities = smtpReply($socket, [250], $deadline);
        }
        if (preg_match('/^250[ -]AUTH[^\r\n]*\bLOGIN\b/im', $capabilities)) {
            foreach ([['AUTH LOGIN', 334], [base64_encode($username), 334], [base64_encode($password), 235]] as $step) {
                smtpWrite($socket, $step[0] . "\r\n", $deadline);
                smtpReply($socket, [$step[1]], $deadline);
            }
        } elseif (preg_match('/^250[ -]AUTH[^\r\n]*\bPLAIN\b/im', $capabilities)) {
            smtpWrite($socket, 'AUTH PLAIN ' . base64_encode("\0$username\0$password") . "\r\n", $deadline);
            smtpReply($socket, [235], $deadline);
        } else {
            throw new RuntimeException('SMTP server does not offer LOGIN or PLAIN authentication.');
        }
        foreach ([['MAIL FROM:<' . $sender . '>', [250]], ['RCPT TO:<' . $recipient . '>', [250, 251]], ['DATA', [354]]] as $step) {
            smtpWrite($socket, $step[0] . "\r\n", $deadline);
            smtpReply($socket, $step[1], $deadline);
        }
        $lines = [];
        foreach ($headers as $key => $value) {
            $lines[] = $key . ': ' . $value;
        }
        $message = implode("\r\n", $lines) . "\r\n\r\n" . $body;
        $message = preg_replace('/^\./m', '..', $message);
        smtpWrite($socket, rtrim($message, "\r\n") . "\r\n.\r\n", $deadline);
        smtpReply($socket, [250], $deadline);
        // Acceptance of DATA is the delivery result. A failed QUIT must not trigger a duplicate retry.
        @fwrite($socket, "QUIT\r\n");
        return true;
    } finally {
        fclose($socket);
    }
}

function sendResend(string $sender, string $recipient, string $replyTo, string $subject, string $body): bool
{
    $key = trim(deliverySetting('CONTACT_RESEND_API_KEY'));
    if (!function_exists('curl_init') || $key === '' || preg_match('/[\x00-\x20\x7F]/', $key)) {
        throw new RuntimeException('HTTPS email delivery needs cURL and a Resend API key.');
    }
    $payload = json_encode([
        'from' => $sender,
        'to' => [$recipient],
        'reply_to' => $replyTo,
        'subject' => $subject,
        'text' => $body
    ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $request = curl_init('https://api.resend.com/emails');
    if ($request === false) {
        throw new RuntimeException('Could not initialise HTTPS email delivery.');
    }
    try {
        curl_setopt_array($request, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $key, 'Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_FOLLOWLOCATION => false
        ]);
        $response = curl_exec($request);
        $status = (int) curl_getinfo($request, CURLINFO_HTTP_CODE);
        $result = is_string($response) ? json_decode($response, true) : null;
        if ($status < 200 || $status >= 300 || !is_array($result) || !is_string($result['id'] ?? null) || $result['id'] === '') {
            throw new RuntimeException('HTTPS email provider rejected the request.');
        }
        return true;
    } finally {
        // cURL handles are objects on PHP 8 and close automatically.
        unset($request);
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'error' => 'Please send your brief using the contact form.']);
}

if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 65536) {
    respond(413, ['ok' => false, 'error' => 'Your brief is too long. Please shorten it and try again.']);
}

if (isset($_SERVER['HTTP_ORIGIN'])) {
    $host = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $serverHost = parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!$host || !$serverHost || strcasecmp($host, $serverHost) !== 0) {
        respond(403, ['ok' => false, 'error' => 'Please submit your brief directly from our site.']);
    }
}

// config.js intentionally contains a JSON object assigned to window.SITE.
// Parse it as data on the server; never trust a recipient or subject submitted by a visitor.
$raw = @file_get_contents(__DIR__ . '/config/config.js');
$matches = [];
if (!$raw || !preg_match('/\A\s*(?:\xEF\xBB\xBF)?\s*window\.SITE\s*=\s*(\{.*\})\s*;?\s*\z/s', $raw, $matches)) {
    error_log('contact.php: could not read the JSON object in config/config.js.');
    respond(503, ['ok' => false, 'error' => 'The form is temporarily unavailable. Please try again later.']);
}
$config = json_decode($matches[1], true);
$settings = is_array($config) && is_array($config['form'] ?? null) ? $config['form'] : [];
$recipient = is_array($config) && is_string($config['email'] ?? null) ? trim($config['email']) : '';
$subject = $settings['subject'] ?? '';
$studio = is_array($config) ? ($config['name'] ?? '') : '';
$services = $settings['services'] ?? null;
if (!validMailbox($recipient) || !is_string($subject) || trim($subject) === '' || strlen($subject) > 500
    || preg_match('//u', $subject) !== 1 || preg_match('/[\x00-\x1F\x7F]/', $subject)
    || !is_string($studio) || trim($studio) === '' || strlen($studio) > 300
    || preg_match('//u', $studio) !== 1 || preg_match('/[\x00-\x1F\x7F]/', $studio)
    || !is_array($services) || count($services) === 0) {
    error_log('contact.php: invalid email, name, subject or services in config/config.js.');
    respond(503, ['ok' => false, 'error' => 'The form is temporarily unavailable. Please try again later.']);
}
foreach ($services as $choice) {
    if (!is_string($choice) || trim($choice) === '' || strlen($choice) > 500
        || preg_match('//u', $choice) !== 1 || preg_match('/[\x00-\x1F\x7F]/', $choice)) {
        respond(503, ['ok' => false, 'error' => 'The form is temporarily unavailable. Please try again later.']);
    }
}

$name = field('name');
$email = field('email');
$service = isset($_POST['service']) && is_string($_POST['service']) ? $_POST['service'] : '';
$message = field('message');
if ((isset($_POST['website']) && (!is_string($_POST['website']) || field('website') !== ''))
    || $name === '' || preg_match('//u', $name) !== 1 || preg_match_all('/./us', $name) > 100
    || preg_match('/[\x00-\x1F\x7F]/', $name) || !validMailbox($email)
    || !in_array($service, $services, true) || $message === ''
    || preg_match('//u', $message) !== 1 || preg_match_all('/./us', $message) > 6000
    || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $message)) {
    respond(422, ['ok' => false, 'error' => 'Please check your name, email, service and project brief.']);
}

if (placeholderMailbox($recipient)) {
    respond(503, ['ok' => false, 'error' => 'Our studio mailbox is being set up. Please try again later.']);
}

$body = "Studio: $studio\nName: $name\nEmail: $email\nService: $service\n\nProject brief:\n$message\n";
$encodedBody = chunk_split(base64_encode($body), 76, "\r\n");
$deliveryError = is_string($settings['error'] ?? null) && trim($settings['error']) !== ''
    && strlen($settings['error']) <= 1000 && preg_match('//u', $settings['error']) === 1
    ? $settings['error'] : 'We couldn’t send your brief. Your details are still here so you can try again.';
try {
    $transport = strtolower(trim(deliverySetting('CONTACT_MAIL_TRANSPORT')));
    if ($transport === 'auto') {
        $transport = trim(deliverySetting('CONTACT_RESEND_API_KEY')) !== '' ? 'resend'
            : (trim(deliverySetting('CONTACT_SMTP_HOST')) !== '' ? 'smtp' : 'mail');
    }
    if (!in_array($transport, ['mail', 'smtp', 'resend'], true)) {
        throw new RuntimeException('Unknown email transport.');
    }
    $sender = trim(deliverySetting('CONTACT_MAIL_FROM'));
    // External transports require an explicitly configured, verified sender. Recipients can be any mailbox.
    if ($sender === '' && $transport === 'mail') {
        $sender = $recipient;
    }
    if (!validMailbox($sender) || placeholderMailbox($sender)) {
        throw new RuntimeException('Configure CONTACT_MAIL_FROM with a verified sender address.');
    }
    $headers = [
        'Date' => gmdate('D, d M Y H:i:s') . ' +0000',
        'From' => encodedHeader($studio) . ' <' . $sender . '>',
        'Reply-To' => $email,
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8',
        'Content-Transfer-Encoding' => 'base64'
    ];
    if ($transport === 'smtp') {
        $headers['To'] = $recipient;
        $headers['Subject'] = encodedHeader($subject);
        $headers['Message-ID'] = '<' . bin2hex(random_bytes(16)) . '@' . substr(strrchr($sender, '@'), 1) . '>';
        $accepted = sendSmtp($sender, $recipient, $headers, $encodedBody);
    } elseif ($transport === 'resend') {
        $accepted = sendResend($sender, $recipient, $email, $subject, $body);
    } else {
        $accepted = function_exists('mail') && @mail($recipient, encodedHeader($subject), $encodedBody, $headers);
    }
    if (!$accepted) {
        throw new RuntimeException('The local mail service did not accept the message.');
    }
} catch (Throwable $error) {
    // Log operational errors without names, briefs, passwords or provider response bodies.
    error_log('contact.php: ' . ($error instanceof RuntimeException ? $error->getMessage() : 'Email delivery failed.'));
    respond(503, ['ok' => false, 'error' => $deliveryError]);
}

respond(200, ['ok' => true]);
