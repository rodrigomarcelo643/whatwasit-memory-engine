<?php
declare(strict_types=1);

/**
 * Applies strict HTTP security headers to protect API responses from
 * MIME sniffing, clickjacking, XSS reflection, and unauthorized embedding.
 */
function applySecurityHeaders(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('X-XSS-Protection: 0');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    if ($isHttps) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
    }
}

/**
 * Keys whose raw values must NOT have HTML/tag stripping applied
 * (passwords can contain <, >, &; base64 images start with data:image/).
 */
const SANITIZE_EXEMPT_KEYS = [
    'password',
    'currentPassword',
    'newPassword',
    'confirmPassword',
    'vaultPassword',
    'currentVaultPassword',
    'confirmVaultPassword',
    'image',
    'avatar',
    'credential',
    'accessToken',
];

/**
 * Strips null bytes, dangerous control characters, and HTML/script tags from strings.
 */
function sanitizeString(string $value, bool $preserveRaw = false): string
{
    // Always strip null bytes to prevent C-string truncation / path-traversal attacks
    $clean = str_replace("\0", '', $value);
    if ($preserveRaw) {
        return $clean;
    }

    // Remove invisible ASCII control characters except \t, \n, \r
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $clean) ?? $clean;
    // Remove script/style blocks completely before stripping remaining HTML tags
    $clean = preg_replace('#<(script|style)\b[^>]*>.*?</\1>#is', '', $clean) ?? $clean;
    $clean = strip_tags($clean);

    return trim($clean);
}

/**
 * Recursively sanitizes JSON payloads and query arrays.
 */
function sanitizePayload(mixed $data, ?string $parentKey = null, int $depth = 0): mixed
{
    if ($depth > 10) {
        return null;
    }

    if (is_string($data)) {
        $isExempt = $parentKey !== null && in_array($parentKey, SANITIZE_EXEMPT_KEYS, true);
        return sanitizeString($data, $isExempt);
    }

    if (is_array($data)) {
        $result = [];
        foreach ($data as $key => $val) {
            $safeKey = is_string($key) ? sanitizeString($key) : $key;
            $result[$safeKey] = sanitizePayload($val, is_string($safeKey) ? $safeKey : null, $depth + 1);
        }
        return $result;
    }

    return $data;
}

/**
 * Sanitizes $_GET query parameters in-place on every incoming request.
 */
function sanitizeQueryParams(): void
{
    foreach ($_GET as $key => $val) {
        $_GET[$key] = sanitizePayload($val, is_string($key) ? $key : null);
    }
}

/**
 * Blocks oversized request bodies (>12 MB) before JSON decoding to prevent DoS.
 */
function enforceMaxRequestSize(int $maxBytes = 12582912): void
{
    $contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > $maxBytes) {
        jsonError('Request payload exceeds maximum allowed size (12 MB).', 413);
    }
}

/**
 * Resolves the real client IP safely for rate-limiting buckets.
 */
function getClientIp(): string
{
    $candidates = [
        $_SERVER['HTTP_CF_CONNECTING_IP'] ?? null,
        $_SERVER['HTTP_X_FORWARDED_FOR'] ?? null,
        $_SERVER['REMOTE_ADDR'] ?? null,
    ];

    foreach ($candidates as $raw) {
        if (!$raw) continue;
        $first = trim(explode(',', (string) $raw)[0]);
        if (filter_var($first, FILTER_VALIDATE_IP)) {
            return $first;
        }
    }

    return '127.0.0.1';
}
