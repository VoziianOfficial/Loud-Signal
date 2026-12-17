<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $code, array $payload): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function field(string $key): string
{
    return isset($_POST[$key]) && is_string($_POST[$key]) ? trim($_POST[$key]) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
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

$raw = @file_get_contents(__DIR__ . '/config/config.js');
$matches = [];
if (!$raw || !preg_match('/\A\s*window\.SITE\s*=\s*(\{.*\})\s*;?\s*\z/s', $raw, $matches)) {
    respond(503, ['ok' => false, 'error' => 'The form is temporarily unavailable. Please try again later.']);
}

$config = json_decode($matches[1], true);
$settings = $config['form'] ?? [];
$recipient = $config['email'] ?? '';
$subject = $settings['subject'] ?? '';
if (!is_string($recipient) || !filter_var($recipient, FILTER_VALIDATE_EMAIL) || !is_string($subject)
    || $subject === '' || preg_match('/[\r\n]/', $subject) || !is_array($settings['services'] ?? null)) {
    respond(503, ['ok' => false, 'error' => 'The form is temporarily unavailable. Please try again later.']);
}

$name = field('name');
$email = field('email');
$service = field('service');
$message = field('message');
if (field('website') !== '' || $name === '' || preg_match('//u', $name) !== 1 || preg_match_all('/./us', $name) > 100
    || preg_match('/[\x00-\x1F\x7F]/', $name)
    || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)
    || !in_array($service, $settings['services'], true) || $message === ''
    || preg_match('//u', $message) !== 1 || preg_match_all('/./us', $message) > 6000) {
    respond(422, ['ok' => false, 'error' => 'Please check your name, email, service and project brief.']);
}

if (preg_match('/\.example\z/i', $recipient)) {
    respond(503, ['ok' => false, 'error' => 'Our studio mailbox is being set up. Please try again later.']);
}

$body = "Name: $name\nEmail: $email\nService: $service\n\nProject brief:\n$message\n";
$headers = [
    'From' => $recipient,
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64'
];

try {
    $accepted = function_exists('mail') && @mail($recipient, $subject, chunk_split(base64_encode($body)), $headers);
} catch (Throwable $error) {
    $accepted = false;
}

if (!$accepted) {
    respond(503, ['ok' => false, 'error' => 'We couldn’t send your brief. Your details are still here so you can try again.']);
}

respond(200, ['ok' => true]);
