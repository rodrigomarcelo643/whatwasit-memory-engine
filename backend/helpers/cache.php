<?php
declare(strict_types=1);

/**
 * Lightweight file-backed per-user response cache with ETag support.
 * Caches read-heavy GET responses per authenticated token/user and automatically
 * invalidates the user's cache bucket on any mutating request (POST/PUT/PATCH/DELETE).
 */
function getCacheDir(): string
{
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'cache';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir;
}

function getCacheUserScope(): ?string
{
    $token = getBearerToken();
    if (!$token) {
        return null;
    }
    return substr(hash('sha256', $token), 0, 16);
}

function tryServeCachedResponse(string $method, string $requestPath, array $query): void
{
    if ($method !== 'GET') {
        return;
    }
    $scope = getCacheUserScope();
    if ($scope === null) {
        return;
    }

    ksort($query);
    $cacheKey = hash('sha256', $scope . '|' . $requestPath . '|' . http_build_query($query));
    $file = getCacheDir() . DIRECTORY_SEPARATOR . $scope . '_' . $cacheKey . '.json';

    if (!is_file($file)) {
        return;
    }

    $raw = @file_get_contents($file);
    if (!$raw) {
        return;
    }

    $entry = json_decode($raw, true);
    if (!is_array($entry) || empty($entry['expiresAt']) || $entry['expiresAt'] < time()) {
        @unlink($file);
        return;
    }

    $etag = (string) ($entry['etag'] ?? '');
    header('X-Vault-Cache: HIT');
    header('Cache-Control: private, max-age=15');
    if ($etag !== '') {
        header('ETag: "' . $etag . '"');
        $clientEtag = trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''), '" ');
        if ($clientEtag === $etag) {
            http_response_code(304);
            exit;
        }
    }

    http_response_code((int) ($entry['status'] ?? 200));
    echo (string) ($entry['body'] ?? '{}');
    exit;
}

function storeCachedResponse(string $requestPath, array $query, string $jsonBody, int $status = 200, int $ttlSeconds = 20): void
{
    if ($status < 200 || $status >= 300) {
        return;
    }
    $scope = getCacheUserScope();
    if ($scope === null) {
        return;
    }

    ksort($query);
    $cacheKey = hash('sha256', $scope . '|' . $requestPath . '|' . http_build_query($query));
    $file = getCacheDir() . DIRECTORY_SEPARATOR . $scope . '_' . $cacheKey . '.json';
    $etag = substr(hash('sha256', $jsonBody), 0, 24);

    $payload = json_encode([
        'expiresAt' => time() + $ttlSeconds,
        'status' => $status,
        'etag' => $etag,
        'body' => $jsonBody,
    ]);

    if ($payload !== false) {
        @file_put_contents($file, $payload, LOCK_EX);
    }

    header('X-Vault-Cache: MISS');
    header('Cache-Control: private, max-age=' . $ttlSeconds);
    header('ETag: "' . $etag . '"');
}

function invalidateUserCache(): void
{
    $scope = getCacheUserScope();
    if ($scope === null) {
        return;
    }
    $pattern = getCacheDir() . DIRECTORY_SEPARATOR . $scope . '_*.json';
    $files = glob($pattern);
    if (is_array($files)) {
        foreach ($files as $file) {
            @unlink($file);
        }
    }
}
