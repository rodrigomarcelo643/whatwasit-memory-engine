<?php
declare(strict_types=1);

date_default_timezone_set((string) (getenv('APP_TIMEZONE') ?: 'Asia/Manila'));

require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/config/sharding.php';
require_once __DIR__ . '/helpers/security.php';
require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/helpers/rate_limiter.php';
require_once __DIR__ . '/helpers/cache.php';
require_once __DIR__ . '/helpers/mailer.php';
require_once __DIR__ . '/helpers/auth.php';
require_once __DIR__ . '/routes/auth.php';
require_once __DIR__ . '/routes/profile.php';
require_once __DIR__ . '/routes/spaces.php';
require_once __DIR__ . '/routes/memories.php';
require_once __DIR__ . '/routes/collections.php';
require_once __DIR__ . '/routes/connections.php';
require_once __DIR__ . '/routes/resurfacing.php';
require_once __DIR__ . '/routes/books.php';
require_once __DIR__ . '/routes/sync.php';
require_once __DIR__ . '/routes/ai.php';
require_once __DIR__ . '/routes/share.php';

applyCorsHeaders();
applySecurityHeaders();
enforceMaxRequestSize();
sanitizeQueryParams();

$requestId = bin2hex(random_bytes(8));
$GLOBALS['__vault_request_id'] = $requestId;
header('X-Request-Id: ' . $requestId);

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');

if ($scriptDir !== '' && $scriptDir !== '/' && str_starts_with($requestPath, $scriptDir)) {
    $requestPath = substr($requestPath, strlen($scriptDir));
}

$requestPath = '/' . ltrim($requestPath, '/');
if (str_starts_with($requestPath, '/api/')) {
    $requestPath = substr($requestPath, 4);
} elseif ($requestPath === '/api') {
    $requestPath = '/';
}

$segments = array_values(array_filter(explode('/', trim($requestPath, '/')), fn($s) => $s !== ''));

// API Versioning (/api/v1/...), with seamless backwards compatibility for unversioned /api/... calls
$supportedVersions = ['v1'];
$apiVersion = 'v1';
$isVersionedRequest = false;

if (isset($segments[0]) && preg_match('/^v(\d+)$/i', $segments[0])) {
    $requestedVersion = strtolower(array_shift($segments));
    if (!in_array($requestedVersion, $supportedVersions, true)) {
        header('X-API-Version: ' . $apiVersion);
        jsonError(
            "Unsupported API version \"{$requestedVersion}\". Supported versions: " . implode(', ', $supportedVersions) . '.',
            404,
            ['supportedVersions' => $supportedVersions]
        );
    }
    $apiVersion = $requestedVersion;
    $isVersionedRequest = true;
}

header('X-API-Version: ' . $apiVersion);
if (!$isVersionedRequest) {
    header('X-API-Legacy-Fallback: true');
}

$canonicalPath = '/' . implode('/', $segments);
$resource = $segments[0] ?? 'health';

// Sliding-window rate limiting: strict on auth endpoints, generous on regular API
if ($resource === 'auth') {
    enforceRateLimit('auth', 15, 60);
} elseif ($resource !== 'health') {
    enforceRateLimit('api', 120, 60);
}

// Per-user read caching for GET endpoints; automatic invalidation on writes
$cacheableResources = ['spaces', 'memories', 'collections', 'connections', 'resurfacing', 'books'];
$GLOBALS['__vault_request_path'] = '/' . $apiVersion . $canonicalPath;
$GLOBALS['__vault_cacheable_get'] = ($method === 'GET' && in_array($resource, $cacheableResources, true));

if ($GLOBALS['__vault_cacheable_get']) {
    tryServeCachedResponse($method, $GLOBALS['__vault_request_path'], $_GET);
} elseif (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
    invalidateUserCache();
}

try {
    $db = getDb();

    if ($method === 'GET' && ($resource === 'health' || count($segments) === 0)) {
        $db->query('SELECT 1');
        jsonResponse([
            'service' => 'WhatWasIT? Pure PHP API',
            'apiVersion' => $apiVersion,
            'supportedVersions' => $supportedVersions,
            'requestId' => $requestId,
            'status' => 'healthy',
            'phpVersion' => PHP_VERSION,
            'security' => [
                'sanitization' => true,
                'rateLimiting' => true,
                'caching' => true,
            ],
            'sharding' => getShardTopology(),
            'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
        ]);
    }

    match ($resource) {
        'auth' => handleAuthRoutes($db, $method, $segments),
        'profile', 'plan' => handleProfileRoutes($db, $method, $segments),
        'spaces' => handleSpaceRoutes($db, $method, $segments),
        'memories' => handleMemoryRoutes($db, $method, $segments),
        'collections' => handleCollectionRoutes($db, $method, $segments),
        'connections' => handleConnectionRoutes($db, $method, $segments),
        'resurfacing' => handleResurfacingRoutes($db, $method, $segments),
        'books' => handleBookRoutes($db, $method, $segments),
        'sync' => handleSyncRoutes($db, $method, $segments),
        'ai' => handleAiRoutes($db, $method, $segments),
        'share' => handleShareRoutes($db, $method, $segments),
        default => jsonError('API route not found: /' . implode('/', $segments), 404),
    };
} catch (PDOException $e) {
    $config = require __DIR__ . '/config/env.php';
    $detail = $config['app_debug'] ? $e->getMessage() : 'Database error.';
    jsonError($detail, 500);
} catch (Throwable $e) {
    $config = require __DIR__ . '/config/env.php';
    $detail = $config['app_debug'] ? $e->getMessage() : 'Internal server error.';
    jsonError($detail, 500);
}
