<?php
declare(strict_types=1);

/**
 * Loads environment variables from the project root.
 * - On production hosts (e.g. Hostinger, non-localhost), prioritizes `.env.production` then `.env`.
 * - On local XAMPP (localhost / 127.0.0.1 / CLI), loads `.env`.
 */
$host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
$isLocalHost = $host === ''
    || str_starts_with($host, 'localhost')
    || str_starts_with($host, '127.0.0.1')
    || PHP_SAPI === 'cli';

$rootDir = dirname(__DIR__, 2);
$parentDir = dirname(__DIR__, 3);
$envCandidates = $isLocalHost
    ? [$rootDir . DIRECTORY_SEPARATOR . '.env']
    : [
        $parentDir . DIRECTORY_SEPARATOR . '.env.production',
        $rootDir . DIRECTORY_SEPARATOR . '.env.production',
        $parentDir . DIRECTORY_SEPARATOR . '.env',
        $rootDir . DIRECTORY_SEPARATOR . '.env',
    ];

foreach ($envCandidates as $envPath) {
    if (!is_file($envPath) || !is_readable($envPath)) {
        continue;
    }
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!is_array($lines)) {
        continue;
    }
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $trimmed, 2);
        $key = trim($key);
        $value = trim($value, " \t\n\r\0\x0B\"'");
        // Expand ${VAR} placeholders such as MAIL_FROM_NAME="${APP_NAME}"
        $value = preg_replace_callback('/\$\{([A-Z0-9_]+)\}/', function (array $m): string {
            $envVal = getenv($m[1]);
            return $envVal !== false ? (string) $envVal : '';
        }, $value) ?? $value;
        if ($key !== '' && getenv($key) === false) {
            putenv("{$key}={$value}");
            $_ENV[$key] = $value;
        }
    }
    break;
}

$appEnv = getenv('APP_ENV') ?: ($isLocalHost ? 'local' : 'production');
$appDebug = getenv('APP_DEBUG') !== false
    ? strtolower((string) getenv('APP_DEBUG')) === 'true'
    : $isLocalHost;

$googleClientId = getenv('GOOGLE_CLIENT_ID') ?: (getenv('VITE_GOOGLE_CLIENT_ID') ?: '');

$defaultOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost',
];
$corsEnv = trim((string) (getenv('CORS_ORIGINS') ?: ''));
$corsOrigins = $corsEnv !== ''
    ? array_values(array_filter(array_map('trim', explode(',', $corsEnv))))
    : $defaultOrigins;

$uploadUrlPrefix = getenv('UPLOAD_URL_PREFIX') ?: ($isLocalHost ? '/whatwasit-app/backend/uploads' : '/backend/uploads');

return [
    'app_env' => $appEnv,
    'app_debug' => $appDebug,
    'db' => [
        'host' => getenv('DB_HOST') ?: '127.0.0.1',
        'port' => getenv('DB_PORT') ?: '3306',
        'name' => getenv('DB_NAME') ?: 'whatwasit_db',
        'user' => getenv('DB_USER') ?: 'root',
        'pass' => getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : '',
        'charset' => 'utf8mb4',
    ],
    'google' => [
        'client_id' => $googleClientId,
        'client_secret' => getenv('GOOGLE_CLIENT_SECRET') ?: '',
        'redirect_uri' => getenv('GOOGLE_REDIRECT_URI') ?: 'http://localhost:5173',
    ],
    'mail' => [
        'mailer' => getenv('MAIL_MAILER') ?: 'smtp',
        'host' => getenv('MAIL_HOST') ?: 'smtp.gmail.com',
        'port' => (int) (getenv('MAIL_PORT') ?: 587),
        'username' => getenv('MAIL_USERNAME') ?: '',
        'password' => getenv('MAIL_PASSWORD') ?: '',
        'encryption' => strtolower((string) (getenv('MAIL_ENCRYPTION') ?: 'tls')),
        'from_address' => getenv('MAIL_FROM_ADDRESS') ?: (getenv('MAIL_USERNAME') ?: ('no-reply@' . preg_replace('/:\d+$/', '', $host))),
        'from_name' => getenv('MAIL_FROM_NAME') ?: (getenv('APP_NAME') ?: 'WhatWasIT?'),
    ],
    'cors_origins' => $corsOrigins,
    'upload_dir' => __DIR__ . '/../uploads',
    'upload_url_prefix' => $uploadUrlPrefix,
    'token_ttl_days' => 30,
    'plans' => [
        'free' => ['quota_mb' => 250, 'monthly_php' => 0],
        'plus' => ['quota_mb' => 5120, 'monthly_php' => 129],
        'max'  => ['quota_mb' => 20480, 'monthly_php' => 299],
    ],
];
