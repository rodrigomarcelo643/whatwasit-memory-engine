<?php
declare(strict_types=1);

function jsonResponse(array $data, int $status = 200): never
{
    $json = json_encode(['ok' => true] + $data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{"ok":true}';
    if (!empty($GLOBALS['__vault_cacheable_get']) && function_exists('storeCachedResponse')) {
        storeCachedResponse(
            (string) ($GLOBALS['__vault_request_path'] ?? '/'),
            $_GET,
            $json,
            $status,
            20
        );
    }
    http_response_code($status);
    echo $json;
    exit;
}

function jsonError(string $message, int $status = 400, array $extra = []): never
{
    http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $message] + $extra, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getJsonBody(): array
{
    enforceMaxRequestSize();
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    if (strlen($raw) > 12582912) {
        jsonError('Request payload exceeds maximum allowed size (12 MB).', 413);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        return [];
    }
    return sanitizePayload($decoded);
}

/**
 * Saves a base64 data URL (e.g. data:image/jpeg;base64,...) or returns an existing URL as-is.
 * Returns [url, sizeBytes].
 */
function saveImageInput(?string $input, int $userId): array
{
    if ($input === null || trim($input) === '') {
        return [null, 0];
    }

    $trimmed = trim($input);

    // Already a hosted or relative URL
    if (!str_starts_with($trimmed, 'data:image/')) {
        return [$trimmed, 0];
    }

    if (!preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,(.+)$#i', $trimmed, $matches)) {
        jsonError('Unsupported image format. Use PNG, JPEG, WEBP, or GIF.', 422);
    }

    $ext = strtolower($matches[1]) === 'jpeg' ? 'jpg' : strtolower($matches[1]);
    $binary = base64_decode($matches[2], true);
    if ($binary === false) {
        jsonError('Invalid base64 image payload.', 422);
    }

    $sizeBytes = strlen($binary);
    if ($sizeBytes > 10 * 1024 * 1024) {
        jsonError('Image exceeds 10 MB upload limit.', 413);
    }

    $config = require __DIR__ . '/../config/env.php';
    $userDir = rtrim($config['upload_dir'], '/\\') . DIRECTORY_SEPARATOR . 'u_' . $userId;
    if (!is_dir($userDir)) {
        mkdir($userDir, 0755, true);
    }

    $filename = bin2hex(random_bytes(12)) . '.' . $ext;
    $fullPath = $userDir . DIRECTORY_SEPARATOR . $filename;
    if (file_put_contents($fullPath, $binary) === false) {
        jsonError('Failed to save uploaded image.', 500);
    }

    $publicUrl = rtrim($config['upload_url_prefix'], '/') . '/u_' . $userId . '/' . $filename;
    return [$publicUrl, $sizeBytes];
}

function formatSavedAgo(string $timestamp): string
{
    $diff = max(0, time() - strtotime($timestamp));
    if ($diff < 60) return 'Just now';
    if ($diff < 3600) return floor($diff / 60) . 'm ago';
    if ($diff < 86400) return floor($diff / 3600) . 'h ago';
    $days = (int) floor($diff / 86400);
    if ($days < 7) return $days . 'd ago';
    if ($days < 30) return floor($days / 7) . 'w ago';
    return floor($days / 30) . 'mo ago';
}
