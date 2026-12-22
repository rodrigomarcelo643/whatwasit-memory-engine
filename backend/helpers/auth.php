<?php
declare(strict_types=1);

function getBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    if (!$header && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }

    if (preg_match('/Bearer\s+(\S+)/i', $header, $matches)) {
        return $matches[1];
    }

    return null;
}

function issueAuthToken(PDO $db, int $userId, string $deviceLabel = 'Web Browser'): string
{
    $config = require __DIR__ . '/../config/env.php';
    $plainToken = bin2hex(random_bytes(32));
    $hash = hash('sha256', $plainToken);
    $expiresAt = date('Y-m-d H:i:s', time() + ($config['token_ttl_days'] * 86400));

    $stmt = $db->prepare(
        'INSERT INTO auth_tokens (user_id, token_hash, device_label, expires_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $hash, substr($deviceLabel, 0, 120), $expiresAt]);

    return $plainToken;
}

function requireAuth(PDO $db): array
{
    $token = getBearerToken();
    if (!$token) {
        jsonError('Your session has expired. Please sign in again.', 401);
    }

    $hash = hash('sha256', $token);
    $stmt = $db->prepare(
        'SELECT u.* FROM auth_tokens t
         INNER JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > NOW()
         LIMIT 1'
    );
    $stmt->execute([$hash]);
    $user = $stmt->fetch();

    if (!$user) {
        jsonError('Your session has expired. Please sign in again.', 401);
    }

    if (empty($user['email_verified_at'])) {
        jsonError('Email verification is required before accessing your Memory Vault.', 403, [
            'requiresVerification' => true,
            'email' => $user['email'],
        ]);
    }

    if (function_exists('getShardIndexForUser')) {
        header('X-Vault-Shard: shard-' . getShardIndexForUser((int) $user['id']));
    }

    return $user;
}

function validateStrongPassword(string $password): ?string
{
    if (strlen($password) < 8) {
        return 'Password must be at least 8 characters.';
    }
    if (!preg_match('/[A-Z]/', $password)) {
        return 'Password must include at least 1 uppercase letter.';
    }
    if (!preg_match('/[a-z]/', $password)) {
        return 'Password must include at least 1 lowercase letter.';
    }
    if (!preg_match('/[^A-Za-z0-9]/', $password)) {
        return 'Password must include at least 1 special character.';
    }
    return null;
}

function formatUserPayload(PDO $db, array $user): array
{
    $stmt = $db->prepare(
        'SELECT COALESCE(SUM(file_size_bytes), 0) AS total_bytes FROM memories WHERE user_id = ? AND deleted_at IS NULL AND is_synced = 1'
    );
    $stmt->execute([(int) $user['id']]);
    $bytes = (int) ($stmt->fetchColumn() ?: 0);
    $usedMb = round($bytes / (1024 * 1024), 2);

    return [
        'id' => (int) $user['id'],
        'displayName' => $user['display_name'],
        'email' => $user['email'],
        'emailVerified' => !empty($user['email_verified_at']),
        'emailVerifiedAt' => $user['email_verified_at'] ?? null,
        'hasPassword' => array_key_exists('has_password', $user) ? (bool) $user['has_password'] : true,
        'bio' => $user['bio'],
        'avatar' => $user['avatar_url'],
        'primaryDevice' => $user['primary_device'],
        'resurfacingFrequency' => $user['resurfacing_frequency'],
        'planId' => $user['plan_id'],
        'cloudQuotaMb' => (int) $user['cloud_quota_mb'],
        'cloudUsedBytes' => $bytes,
        'cloudUsedMb' => $usedMb,
        'isSyncEnabled' => (bool) $user['is_sync_enabled'],
        'vaultLockEnabled' => !empty($user['vault_lock_enabled']),
        'hasVaultLockPassword' => !empty($user['vault_lock_hash']),
        'createdAt' => $user['created_at'],
    ];
}
