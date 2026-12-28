<?php
declare(strict_types=1);

date_default_timezone_set((string) (getenv('APP_TIMEZONE') ?: 'Asia/Manila'));

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/security.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/rate_limiter.php';
require_once __DIR__ . '/helpers/admin_auth.php';

applyCorsHeaders();
applySecurityHeaders();
enforceMaxRequestSize();
sanitizeQueryParams();

$requestId = bin2hex(random_bytes(8));
header('X-Request-Id: ' . $requestId);
header('X-API-Version: v1');
header('X-Admin-Backend: isolated');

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
if (isset($segments[0]) && strtolower($segments[0]) === 'v1') {
    array_shift($segments);
}

$resource = $segments[0] ?? 'health';
$sub = $segments[1] ?? null;
$third = $segments[2] ?? null;

if ($resource === 'auth') {
    enforceRateLimit('admin_auth', 20, 60);
} else {
    enforceRateLimit('admin_api', 180, 60);
}

try {
    $db = getDb();
    ensureAdminSchema($db);

    // Health check
    if ($method === 'GET' && ($resource === 'health' || count($segments) === 0)) {
        $db->query('SELECT 1');
        jsonResponse([
            'service' => 'WhatWasIT? Isolated Admin API',
            'apiVersion' => 'v1',
            'status' => 'healthy',
            'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
        ]);
    }

    // ==================== ADMIN AUTH ====================
    if ($resource === 'auth') {
        if ($method === 'POST' && $sub === 'login') {
            $body = getJsonBody();
            $identifier = strtolower(trim((string) ($body['username'] ?? $body['email'] ?? '')));
            $password = (string) ($body['password'] ?? '');

            if ($identifier === '' || $password === '') {
                jsonError('Username and password are required.', 422);
            }

            $stmt = $db->prepare('SELECT * FROM admins WHERE username = ? OR email = ? LIMIT 1');
            $stmt->execute([$identifier, $identifier]);
            $row = $stmt->fetch();

            if (!$row || !password_verify($password, (string) $row['password_hash'])) {
                recordAdminAuditLog($db, 'failed_login', $identifier, null, 'Admin Login', 'warning', 'Invalid password or unknown username.');
                jsonError('Invalid username or password.', 401);
            }

            $token = issueAdminToken($db, (int) $row['id'], 'Admin Web');
            recordAdminAuditLog($db, 'admin_login', (string) $row['display_name'], (int) $row['id'], (string) $row['email'], 'info', 'Signed in via username & password.');
            jsonResponse([
                'message' => 'Admin authenticated.',
                'token' => $token,
                'admin' => [
                    'id' => (int) $row['id'],
                    'username' => (string) ($row['username'] ?? ''),
                    'displayName' => (string) $row['display_name'],
                    'email' => (string) $row['email'],
                    'role' => (string) $row['role'],
                    'lastLoginAt' => $row['last_login_at'] ?? null,
                    'createdAt' => (string) $row['created_at'],
                ],
            ]);
        }

        if ($method === 'POST' && $sub === 'google') {
            $body = getJsonBody();
            $accessToken = trim((string) ($body['accessToken'] ?? ''));
            if ($accessToken === '') {
                jsonError('Google access token is required.', 422);
            }

            $ctx = stream_context_create([
                'http' => [
                    'method' => 'GET',
                    'header' => "Authorization: Bearer {$accessToken}\r\nAccept: application/json\r\n",
                    'timeout' => 10,
                    'ignore_errors' => true,
                ],
            ]);
            $raw = @file_get_contents('https://www.googleapis.com/oauth2/v3/userinfo', false, $ctx);
            $profile = is_string($raw) ? json_decode($raw, true) : null;
            $googleEmail = is_array($profile) ? strtolower(trim((string) ($profile['email'] ?? ''))) : '';
            $emailVerified = is_array($profile) && !empty($profile['email_verified']);

            if ($googleEmail === '' || !$emailVerified) {
                jsonError('Could not verify your Google account.', 401);
            }

            $stmt = $db->prepare('SELECT * FROM admins WHERE email = ? LIMIT 1');
            $stmt->execute([$googleEmail]);
            $row = $stmt->fetch();

            if (!$row) {
                recordAdminAuditLog($db, 'failed_google_login', $googleEmail, null, 'Google Sign-In', 'warning', 'Unregistered Google email attempted admin access.');
                jsonError('This Google account is not registered as an administrator.', 403);
            }

            $token = issueAdminToken($db, (int) $row['id'], 'Admin Google');
            recordAdminAuditLog($db, 'admin_google_login', (string) $row['display_name'], (int) $row['id'], (string) $row['email'], 'info', 'Signed in via Google.');
            jsonResponse([
                'message' => 'Admin authenticated with Google.',
                'token' => $token,
                'admin' => [
                    'id' => (int) $row['id'],
                    'username' => (string) ($row['username'] ?? ''),
                    'displayName' => (string) $row['display_name'],
                    'email' => (string) $row['email'],
                    'role' => (string) $row['role'],
                    'lastLoginAt' => $row['last_login_at'] ?? null,
                    'createdAt' => (string) $row['created_at'],
                ],
            ]);
        }

        if ($method === 'GET' && $sub === 'me') {
            $admin = requireAdminAuth($db);
            jsonResponse(['admin' => $admin]);
        }

        if ($method === 'POST' && $sub === 'logout') {
            $token = getAdminBearerToken();
            if ($token) {
                $db->prepare('DELETE FROM admin_sessions WHERE token_hash = ?')->execute([hash('sha256', $token)]);
            }
            jsonResponse(['message' => 'Admin signed out.']);
        }

        jsonError('Admin auth route not found.', 404);
    }

    // All routes below require an authenticated Admin Bearer token
    $admin = requireAdminAuth($db);

    // ==================== ANALYTICS OVERVIEW ====================
    if ($method === 'GET' && $resource === 'analytics') {
        $totalUsers = (int) ($db->query('SELECT COUNT(*) FROM users')->fetchColumn() ?: 0);
        $verifiedUsers = (int) ($db->query('SELECT COUNT(*) FROM users WHERE email_verified_at IS NOT NULL')->fetchColumn() ?: 0);
        $cloudSyncEnabledUsers = (int) ($db->query('SELECT COUNT(*) FROM users WHERE is_sync_enabled = 1')->fetchColumn() ?: 0);
        $activeVaults = (int) ($db->query('SELECT COUNT(DISTINCT user_id) FROM memories WHERE deleted_at IS NULL')->fetchColumn() ?: 0);
        $totalSpaces = (int) ($db->query('SELECT COUNT(*) FROM vault_spaces')->fetchColumn() ?: 0);
        $totalMemories = (int) ($db->query('SELECT COUNT(*) FROM memories WHERE deleted_at IS NULL')->fetchColumn() ?: 0);
        $syncedMemories = (int) ($db->query('SELECT COUNT(*) FROM memories WHERE deleted_at IS NULL AND is_synced = 1')->fetchColumn() ?: 0);
        $totalCloudBytes = (int) ($db->query('SELECT COALESCE(SUM(file_size_bytes), 0) FROM memories WHERE deleted_at IS NULL AND is_synced = 1')->fetchColumn() ?: 0);

        $totalShares = 0;
        try {
            $totalShares = (int) ($db->query('SELECT COUNT(*) FROM memory_user_shares')->fetchColumn() ?: 0);
        } catch (Throwable) {
            $totalShares = 0;
        }

        // Plan distribution
        $planRows = $db->query('SELECT plan_id, COUNT(*) AS cnt FROM users GROUP BY plan_id')->fetchAll();
        $planBreakdown = ['free' => 0, 'plus' => 0, 'max' => 0];
        foreach ($planRows as $pr) {
            $pid = (string) ($pr['plan_id'] ?? 'free');
            if (isset($planBreakdown[$pid])) {
                $planBreakdown[$pid] = (int) $pr['cnt'];
            }
        }

        // Estimated Monthly Recurring Revenue (MRR) from pricing_plans
        $priceMap = [];
        foreach ($db->query('SELECT plan_id, monthly_price_php FROM pricing_plans')->fetchAll() as $p) {
            $priceMap[(string) $p['plan_id']] = (int) $p['monthly_price_php'];
        }
        $estimatedMrrPhp =
            ($planBreakdown['plus'] * ($priceMap['plus'] ?? 129)) +
            ($planBreakdown['max'] * ($priceMap['max'] ?? 299));

        // 7-day capture & signup trend
        $trend = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-{$i} days"));
            $label = date('M j', strtotime($day));
            $uStmt = $db->prepare('SELECT COUNT(*) FROM users WHERE DATE(created_at) = ?');
            $uStmt->execute([$day]);
            $mStmt = $db->prepare('SELECT COUNT(*) FROM memories WHERE deleted_at IS NULL AND DATE(created_at) = ?');
            $mStmt->execute([$day]);
            $trend[] = [
                'date' => $day,
                'label' => $label,
                'signups' => (int) ($uStmt->fetchColumn() ?: 0),
                'memories' => (int) ($mStmt->fetchColumn() ?: 0),
            ];
        }

        // Recent signups
        $recentUsers = array_map(
            static fn(array $r): array => [
                'id' => (int) $r['id'],
                'displayName' => (string) $r['display_name'],
                'email' => (string) $r['email'],
                'planId' => (string) $r['plan_id'],
                'verified' => !empty($r['email_verified_at']),
                'createdAt' => (string) $r['created_at'],
            ],
            $db->query(
                'SELECT id, display_name, email, plan_id, email_verified_at, created_at
                 FROM users ORDER BY id DESC LIMIT 6'
            )->fetchAll()
        );

        jsonResponse([
            'kpis' => [
                'totalUsers' => $totalUsers,
                'verifiedUsers' => $verifiedUsers,
                'cloudSyncEnabledUsers' => $cloudSyncEnabledUsers,
                'activeVaults' => $activeVaults,
                'totalSpaces' => $totalSpaces,
                'totalMemories' => $totalMemories,
                'syncedMemories' => $syncedMemories,
                'totalCloudMb' => round($totalCloudBytes / (1024 * 1024), 2),
                'totalShares' => $totalShares,
                'estimatedMrrPhp' => $estimatedMrrPhp,
            ],
            'planBreakdown' => $planBreakdown,
            'trend' => $trend,
            'recentUsers' => $recentUsers,
        ]);
    }

    // ==================== USERS MANAGEMENT ====================
    if ($resource === 'users') {
        if ($method === 'GET' && $sub === null) {
            $q = trim((string) ($_GET['q'] ?? ''));
            $planFilter = trim((string) ($_GET['plan'] ?? ''));

            $where = [];
            $params = [];
            if ($q !== '') {
                $where[] = '(LOWER(u.display_name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?))';
                $like = '%' . $q . '%';
                $params[] = $like;
                $params[] = $like;
            }
            if (in_array($planFilter, ['free', 'plus', 'max'], true)) {
                $where[] = 'u.plan_id = ?';
                $params[] = $planFilter;
            }

            $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';
            $sql = "SELECT
                        u.id, u.display_name, u.email, u.plan_id, u.cloud_quota_mb,
                        u.is_sync_enabled, u.email_verified_at, u.primary_device, u.created_at,
                        (SELECT COUNT(*) FROM memories m WHERE m.user_id = u.id AND m.deleted_at IS NULL) AS memory_count,
                        (SELECT COUNT(*) FROM vault_spaces s WHERE s.user_id = u.id) AS space_count,
                        (SELECT COALESCE(SUM(m.file_size_bytes), 0) FROM memories m WHERE m.user_id = u.id AND m.deleted_at IS NULL AND m.is_synced = 1) AS cloud_bytes
                    FROM users u
                    {$whereSql}
                    ORDER BY u.id DESC
                    LIMIT 100";

            $stmt = $db->prepare($sql);
            $stmt->execute($params);
            $users = array_map(
                static fn(array $r): array => [
                    'id' => (int) $r['id'],
                    'displayName' => (string) $r['display_name'],
                    'email' => (string) $r['email'],
                    'planId' => (string) $r['plan_id'],
                    'cloudQuotaMb' => (int) $r['cloud_quota_mb'],
                    'cloudUsedMb' => round(((int) $r['cloud_bytes']) / (1024 * 1024), 2),
                    'isSyncEnabled' => (bool) $r['is_sync_enabled'],
                    'verified' => !empty($r['email_verified_at']),
                    'primaryDevice' => (string) ($r['primary_device'] ?: 'Web'),
                    'memoryCount' => (int) $r['memory_count'],
                    'spaceCount' => (int) $r['space_count'],
                    'createdAt' => (string) $r['created_at'],
                ],
                $stmt->fetchAll()
            );

            jsonResponse(['users' => $users]);
        }

        if ($method === 'PUT' && $sub !== null && ctype_digit($sub) && $third === 'plan') {
            $targetUserId = (int) $sub;
            $body = getJsonBody();
            $planId = strtolower(trim((string) ($body['planId'] ?? '')));
            if (!in_array($planId, ['free', 'plus', 'max'], true)) {
                jsonError('Invalid planId. Must be free, plus, or max.', 422);
            }

            $qStmt = $db->prepare('SELECT quota_mb FROM pricing_plans WHERE plan_id = ? LIMIT 1');
            $qStmt->execute([$planId]);
            $quotaMb = (int) ($qStmt->fetchColumn() ?: ($planId === 'max' ? 20480 : ($planId === 'plus' ? 5120 : 250)));

            $upd = $db->prepare('UPDATE users SET plan_id = ?, cloud_quota_mb = ? WHERE id = ?');
            $upd->execute([$planId, $quotaMb, $targetUserId]);
            recordAdminAuditLog($db, 'user_plan_updated', (string) $admin['displayName'], (int) $admin['id'], "User #{$targetUserId}", 'info', "Changed plan to {$planId} ({$quotaMb} MB).");

            jsonResponse([
                'message' => 'User plan updated.',
                'userId' => $targetUserId,
                'planId' => $planId,
                'cloudQuotaMb' => $quotaMb,
            ]);
        }
    }

    // ==================== ACTIVE VAULTS MONITOR ====================
    if ($method === 'GET' && $resource === 'vaults') {
        $sql = 'SELECT
                    u.id AS user_id,
                    u.display_name,
                    u.email,
                    u.plan_id,
                    u.cloud_quota_mb,
                    u.is_sync_enabled,
                    COUNT(DISTINCT s.id) AS space_count,
                    COUNT(DISTINCT m.id) AS memory_count,
                    SUM(CASE WHEN m.is_synced = 1 THEN 1 ELSE 0 END) AS synced_count,
                    COALESCE(SUM(CASE WHEN m.is_synced = 1 THEN m.file_size_bytes ELSE 0 END), 0) AS cloud_bytes,
                    MAX(m.created_at) AS last_activity_at
                FROM users u
                LEFT JOIN vault_spaces s ON s.user_id = u.id
                LEFT JOIN memories m ON m.user_id = u.id AND m.deleted_at IS NULL
                GROUP BY u.id
                ORDER BY last_activity_at DESC, u.id DESC
                LIMIT 100';

        $vaults = array_map(
            static fn(array $r): array => [
                'userId' => (int) $r['user_id'],
                'ownerName' => (string) $r['display_name'],
                'ownerEmail' => (string) $r['email'],
                'planId' => (string) $r['plan_id'],
                'cloudQuotaMb' => (int) $r['cloud_quota_mb'],
                'cloudUsedMb' => round(((int) $r['cloud_bytes']) / (1024 * 1024), 2),
                'isSyncEnabled' => (bool) $r['is_sync_enabled'],
                'spaceCount' => (int) $r['space_count'],
                'memoryCount' => (int) $r['memory_count'],
                'syncedCount' => (int) ($r['synced_count'] ?? 0),
                'lastActivityAt' => $r['last_activity_at'] ?? null,
            ],
            $db->query($sql)->fetchAll()
        );

        jsonResponse(['vaults' => $vaults]);
    }

    // ==================== MEMORY FEED & PRIVATE SHARING MONITOR ====================
    if ($method === 'GET' && $resource === 'feed-sharing') {
        $totalMemories = (int) ($db->query('SELECT COUNT(*) FROM memories WHERE deleted_at IS NULL')->fetchColumn() ?: 0);
        $syncedMemories = (int) ($db->query('SELECT COUNT(*) FROM memories WHERE deleted_at IS NULL AND is_synced = 1')->fetchColumn() ?: 0);
        $localMemories = max(0, $totalMemories - $syncedMemories);

        $totalShares = 0;
        $uniqueSharers = 0;
        $uniqueRecipients = 0;
        $recentShares = [];

        try {
            $totalShares = (int) ($db->query('SELECT COUNT(*) FROM memory_user_shares')->fetchColumn() ?: 0);
            $uniqueSharers = (int) ($db->query('SELECT COUNT(DISTINCT owner_user_id) FROM memory_user_shares')->fetchColumn() ?: 0);
            $uniqueRecipients = (int) ($db->query('SELECT COUNT(DISTINCT recipient_user_id) FROM memory_user_shares')->fetchColumn() ?: 0);

            $shareSql = 'SELECT
                            mus.id AS share_id,
                            mus.note,
                            mus.created_at AS shared_at,
                            m.id AS memory_id,
                            m.title AS memory_title,
                            COALESCE(s.name, "Uncategorized") AS category,
                            uo.display_name AS owner_name,
                            uo.email AS owner_email,
                            ur.display_name AS recipient_name,
                            ur.email AS recipient_email
                         FROM memory_user_shares mus
                         INNER JOIN memories m ON m.id = mus.memory_id AND m.deleted_at IS NULL
                         LEFT JOIN vault_spaces s ON s.id = m.space_id
                         INNER JOIN users uo ON uo.id = mus.owner_user_id
                         INNER JOIN users ur ON ur.id = mus.recipient_user_id
                         ORDER BY mus.created_at DESC
                         LIMIT 50';

            $recentShares = array_map(
                static fn(array $r): array => [
                    'shareId' => (int) $r['share_id'],
                    'memoryId' => (int) $r['memory_id'],
                    'memoryTitle' => (string) $r['memory_title'],
                    'category' => (string) $r['category'],
                    'ownerName' => (string) $r['owner_name'],
                    'ownerEmail' => (string) $r['owner_email'],
                    'recipientName' => (string) $r['recipient_name'],
                    'recipientEmail' => (string) $r['recipient_email'],
                    'note' => $r['note'] !== null ? (string) $r['note'] : null,
                    'sharedAt' => (string) $r['shared_at'],
                ],
                $db->query($shareSql)->fetchAll()
            );
        } catch (Throwable) {
            // memory_user_shares table not created yet
        }

        $feedSql = 'SELECT
                        m.id,
                        m.title,
                        m.is_synced,
                        m.file_size_bytes,
                        m.created_at,
                        COALESCE(s.name, "Uncategorized") AS category,
                        u.display_name AS owner_name,
                        u.email AS owner_email,
                        (SELECT COUNT(*) FROM memory_user_shares mus WHERE mus.memory_id = m.id) AS share_count
                    FROM memories m
                    INNER JOIN users u ON u.id = m.user_id
                    LEFT JOIN vault_spaces s ON s.id = m.space_id
                    WHERE m.deleted_at IS NULL
                    ORDER BY m.created_at DESC
                    LIMIT 40';

        $recentFeed = [];
        try {
            $recentFeed = array_map(
                static fn(array $r): array => [
                    'id' => (int) $r['id'],
                    'title' => (string) $r['title'],
                    'category' => (string) $r['category'],
                    'ownerName' => (string) $r['owner_name'],
                    'ownerEmail' => (string) $r['owner_email'],
                    'isSynced' => (bool) $r['is_synced'],
                    'sizeKb' => round(((int) ($r['file_size_bytes'] ?? 0)) / 1024, 1),
                    'shareCount' => (int) ($r['share_count'] ?? 0),
                    'createdAt' => (string) $r['created_at'],
                ],
                $db->query($feedSql)->fetchAll()
            );
        } catch (Throwable) {
            // Fallback without share_count subquery if memory_user_shares doesn't exist
            $fallbackSql = 'SELECT
                                m.id, m.title, m.is_synced, m.file_size_bytes, m.created_at,
                                COALESCE(s.name, "Uncategorized") AS category,
                                u.display_name AS owner_name, u.email AS owner_email
                            FROM memories m
                            INNER JOIN users u ON u.id = m.user_id
                            LEFT JOIN vault_spaces s ON s.id = m.space_id
                            WHERE m.deleted_at IS NULL
                            ORDER BY m.created_at DESC
                            LIMIT 40';
            $recentFeed = array_map(
                static fn(array $r): array => [
                    'id' => (int) $r['id'],
                    'title' => (string) $r['title'],
                    'category' => (string) $r['category'],
                    'ownerName' => (string) $r['owner_name'],
                    'ownerEmail' => (string) $r['owner_email'],
                    'isSynced' => (bool) $r['is_synced'],
                    'sizeKb' => round(((int) ($r['file_size_bytes'] ?? 0)) / 1024, 1),
                    'shareCount' => 0,
                    'createdAt' => (string) $r['created_at'],
                ],
                $db->query($fallbackSql)->fetchAll()
            );
        }

        jsonResponse([
            'summary' => [
                'totalMemories' => $totalMemories,
                'syncedMemories' => $syncedMemories,
                'localMemories' => $localMemories,
                'totalShares' => $totalShares,
                'uniqueSharers' => $uniqueSharers,
                'uniqueRecipients' => $uniqueRecipients,
            ],
            'recentFeed' => $recentFeed,
            'recentShares' => $recentShares,
        ]);
    }

    // ==================== ADMIN ACCOUNTS MANAGEMENT (USERNAME + EMAIL) ====================
    if ($resource === 'admins') {
        if ($method === 'GET' && $sub === null) {
            $rows = $db->query(
                'SELECT id, username, display_name, email, role, last_login_at, created_at
                 FROM admins ORDER BY id ASC'
            )->fetchAll();
            $admins = array_map(
                static fn(array $r): array => [
                    'id' => (int) $r['id'],
                    'username' => (string) ($r['username'] ?? ''),
                    'displayName' => (string) $r['display_name'],
                    'email' => (string) $r['email'],
                    'role' => (string) $r['role'],
                    'lastLoginAt' => $r['last_login_at'] ?? null,
                    'createdAt' => (string) $r['created_at'],
                ],
                $rows
            );
            jsonResponse(['admins' => $admins]);
        }

        if ($method === 'POST' && $sub === null) {
            $body = getJsonBody();
            $displayName = trim((string) ($body['displayName'] ?? ''));
            $username = strtolower(trim((string) ($body['username'] ?? '')));
            $email = strtolower(trim((string) ($body['email'] ?? '')));
            $password = (string) ($body['password'] ?? '');
            $role = trim((string) ($body['role'] ?? 'admin'));

            if ($displayName === '' || $username === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                jsonError('Display name, username, and a valid email address are required.', 422);
            }
            if (!preg_match('/^[a-z0-9._@-]{3,60}$/', $username)) {
                jsonError('Username must be 3–60 characters (letters, numbers, @, dots, underscores, or hyphens).', 422);
            }
            if (strlen($password) < 8) {
                jsonError('Password must be at least 8 characters.', 422);
            }
            if (!in_array($role, ['super_admin', 'admin', 'analyst'], true)) {
                $role = 'admin';
            }

            $dup = $db->prepare('SELECT id FROM admins WHERE username = ? OR email = ? LIMIT 1');
            $dup->execute([$username, $email]);
            if ($dup->fetch()) {
                jsonError('An administrator with that username or email already exists.', 409);
            }

            $hash = password_hash($password, PASSWORD_BCRYPT);
            $ins = $db->prepare(
                'INSERT INTO admins (username, display_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
            );
            $ins->execute([$username, $displayName, $email, $hash, $role]);
            $newId = (int) $db->lastInsertId();
            recordAdminAuditLog($db, 'admin_created', (string) $admin['displayName'], (int) $admin['id'], "{$displayName} ({$email})", 'info', "Created {$role} account.");

            jsonResponse([
                'message' => 'Administrator account created.',
                'admin' => [
                    'id' => $newId,
                    'username' => $username,
                    'displayName' => $displayName,
                    'email' => $email,
                    'role' => $role,
                    'lastLoginAt' => null,
                    'createdAt' => date('Y-m-d H:i:s'),
                ],
            ], 201);
        }

        if ($method === 'DELETE' && $sub !== null && ctype_digit($sub)) {
            $targetId = (int) $sub;
            if ($targetId === (int) $admin['id']) {
                jsonError('You cannot delete your own active administrator account.', 422);
            }
            $db->prepare('DELETE FROM admin_sessions WHERE admin_id = ?')->execute([$targetId]);
            $db->prepare('DELETE FROM admins WHERE id = ?')->execute([$targetId]);
            recordAdminAuditLog($db, 'admin_deleted', (string) $admin['displayName'], (int) $admin['id'], "Admin #{$targetId}", 'warning', 'Removed administrator account.');
            jsonResponse(['message' => 'Administrator account removed.']);
        }
    }

    // ==================== SECURITY & SYSTEM AUDIT LOGS ====================
    if ($resource === 'security-logs') {
        if ($method === 'GET' && $sub === null) {
            $severity = strtolower(trim((string) ($_GET['severity'] ?? '')));
            $q = trim((string) ($_GET['q'] ?? ''));

            $where = [];
            $params = [];
            if (in_array($severity, ['info', 'warning', 'critical'], true)) {
                $where[] = 'severity = ?';
                $params[] = $severity;
            }
            if ($q !== '') {
                $where[] = '(LOWER(actor_label) LIKE LOWER(?) OR LOWER(action) LIKE LOWER(?) OR LOWER(COALESCE(target_label, "")) LIKE LOWER(?) OR LOWER(COALESCE(details, "")) LIKE LOWER(?))';
                $like = '%' . $q . '%';
                array_push($params, $like, $like, $like, $like);
            }
            $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

            $stmt = $db->prepare(
                "SELECT id, actor_type, actor_id, actor_label, action, target_label, severity, ip_address, user_agent, details, created_at
                 FROM system_audit_logs
                 {$whereSql}
                 ORDER BY id DESC
                 LIMIT 150"
            );
            $stmt->execute($params);
            $logs = array_map(
                static fn(array $r): array => [
                    'id' => (int) $r['id'],
                    'actorType' => (string) $r['actor_type'],
                    'actorLabel' => (string) $r['actor_label'],
                    'action' => (string) $r['action'],
                    'targetLabel' => $r['target_label'] !== null ? (string) $r['target_label'] : null,
                    'severity' => (string) $r['severity'],
                    'ipAddress' => $r['ip_address'] !== null ? (string) $r['ip_address'] : null,
                    'details' => $r['details'] !== null ? (string) $r['details'] : null,
                    'createdAt' => (string) $r['created_at'],
                ],
                $stmt->fetchAll()
            );

            $activeAdminSessions = (int) ($db->query('SELECT COUNT(*) FROM admin_sessions WHERE expires_at > NOW()')->fetchColumn() ?: 0);
            $totalEvents = (int) ($db->query('SELECT COUNT(*) FROM system_audit_logs')->fetchColumn() ?: 0);
            $warnings24h = (int) ($db->query("SELECT COUNT(*) FROM system_audit_logs WHERE severity IN ('warning','critical') AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)")->fetchColumn() ?: 0);
            $failedLogins24h = (int) ($db->query("SELECT COUNT(*) FROM system_audit_logs WHERE action LIKE 'failed_%' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)")->fetchColumn() ?: 0);

            jsonResponse([
                'summary' => [
                    'activeAdminSessions' => $activeAdminSessions,
                    'totalEvents' => $totalEvents,
                    'warnings24h' => $warnings24h,
                    'failedLogins24h' => $failedLogins24h,
                ],
                'logs' => $logs,
            ]);
        }

        if ($method === 'POST' && $sub === 'revoke-sessions') {
            $currentToken = getAdminBearerToken();
            $currentHash = $currentToken ? hash('sha256', $currentToken) : '';
            $del = $db->prepare('DELETE FROM admin_sessions WHERE token_hash <> ?');
            $del->execute([$currentHash]);
            $revoked = $del->rowCount();
            recordAdminAuditLog($db, 'sessions_revoked', (string) $admin['displayName'], (int) $admin['id'], 'Admin Sessions', 'warning', "Revoked {$revoked} other active session(s).");
            jsonResponse([
                'message' => "Revoked {$revoked} other active session(s).",
                'revokedCount' => $revoked,
            ]);
        }
    }

    // ==================== TERMS & PRIVACY POLICY MANAGEMENT ====================
    if ($resource === 'policies') {
        if ($method === 'GET' && $sub === null) {
            $rows = $db->query('SELECT doc_key, title, version_label, content, updated_by_name, updated_at FROM legal_documents ORDER BY doc_key DESC')->fetchAll();
            $documents = array_map(
                static fn(array $r): array => [
                    'docKey' => (string) $r['doc_key'],
                    'title' => (string) $r['title'],
                    'versionLabel' => (string) $r['version_label'],
                    'content' => (string) $r['content'],
                    'updatedByName' => $r['updated_by_name'] !== null ? (string) $r['updated_by_name'] : 'System',
                    'updatedAt' => (string) $r['updated_at'],
                ],
                $rows
            );
            jsonResponse(['documents' => $documents]);
        }

        if ($method === 'PUT' && $sub !== null && in_array($sub, ['terms', 'privacy'], true)) {
            $body = getJsonBody();
            $title = trim((string) ($body['title'] ?? ($sub === 'terms' ? 'Terms of Service' : 'Privacy Policy')));
            $versionLabel = trim((string) ($body['versionLabel'] ?? 'v1.0'));
            $content = trim((string) ($body['content'] ?? ''));

            if ($title === '' || $content === '') {
                jsonError('Title and policy content are required.', 422);
            }

            $stmt = $db->prepare(
                'INSERT INTO legal_documents (doc_key, title, version_label, content, updated_by_name)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                   title = VALUES(title),
                   version_label = VALUES(version_label),
                   content = VALUES(content),
                   updated_by_name = VALUES(updated_by_name)'
            );
            $stmt->execute([$sub, $title, $versionLabel !== '' ? $versionLabel : 'v1.0', $content, (string) $admin['displayName']]);

            recordAdminAuditLog($db, 'policy_updated', (string) $admin['displayName'], (int) $admin['id'], "{$title} ({$versionLabel})", 'info', "Updated {$sub} policy document.");

            jsonResponse([
                'message' => "{$title} saved successfully.",
                'docKey' => $sub,
                'updatedAt' => date('Y-m-d H:i:s'),
                'updatedByName' => (string) $admin['displayName'],
            ]);
        }
    }

    // ==================== PRICING & PLANS MANAGEMENT ====================
    if ($resource === 'pricing') {
        if ($method === 'GET' && $sub === null) {
            $rows = $db->query('SELECT * FROM pricing_plans ORDER BY monthly_price_php ASC')->fetchAll();
            $plans = array_map(
                static fn(array $r): array => [
                    'planId' => (string) $r['plan_id'],
                    'name' => (string) $r['name'],
                    'tagline' => (string) $r['tagline'],
                    'monthlyPricePhp' => (int) $r['monthly_price_php'],
                    'yearlyPricePhp' => (int) $r['yearly_price_php'],
                    'quotaMb' => (int) $r['quota_mb'],
                    'deviceLimitLabel' => (string) $r['device_limit_label'],
                    'isPopular' => (bool) $r['is_popular'],
                    'updatedAt' => (string) $r['updated_at'],
                ],
                $rows
            );
            jsonResponse(['plans' => $plans]);
        }

        if ($method === 'PUT' && $sub !== null && in_array($sub, ['free', 'plus', 'max'], true)) {
            $body = getJsonBody();
            $name = trim((string) ($body['name'] ?? ''));
            $tagline = trim((string) ($body['tagline'] ?? ''));
            $monthly = max(0, (int) ($body['monthlyPricePhp'] ?? 0));
            $yearly = max(0, (int) ($body['yearlyPricePhp'] ?? 0));
            $quotaMb = max(50, (int) ($body['quotaMb'] ?? 250));
            $deviceLimit = trim((string) ($body['deviceLimitLabel'] ?? 'Unlimited devices'));

            if ($name === '') {
                jsonError('Plan name is required.', 422);
            }

            $upd = $db->prepare(
                'UPDATE pricing_plans
                 SET name = ?, tagline = ?, monthly_price_php = ?, yearly_price_php = ?, quota_mb = ?, device_limit_label = ?
                 WHERE plan_id = ?'
            );
            $upd->execute([$name, $tagline, $monthly, $yearly, $quotaMb, $deviceLimit, $sub]);

            // Sync updated quota to users on this plan
            $db->prepare('UPDATE users SET cloud_quota_mb = ? WHERE plan_id = ?')->execute([$quotaMb, $sub]);

            jsonResponse(['message' => "{$name} pricing updated.", 'planId' => $sub]);
        }
    }

    jsonError('Admin API route not found: /' . implode('/', $segments), 404);
} catch (PDOException $e) {
    $config = require __DIR__ . '/../config/env.php';
    jsonError($config['app_debug'] ? $e->getMessage() : 'Database error.', 500);
} catch (Throwable $e) {
    $config = require __DIR__ . '/../config/env.php';
    jsonError($config['app_debug'] ? $e->getMessage() : 'Internal server error.', 500);
}
