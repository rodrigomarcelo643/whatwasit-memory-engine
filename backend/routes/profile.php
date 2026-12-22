<?php
declare(strict_types=1);

function handleProfileRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $root = $segments[0] ?? '';
    $sub = $segments[1] ?? null;
    $action = $segments[2] ?? null;

    // PUT / POST /api/profile/vault-lock — enable/disable & store/update bcrypt Vault MPIN in DB
    if ($root === 'profile' && $sub === 'vault-lock' && $action === null && in_array($method, ['PUT', 'POST', 'PATCH'], true)) {
        $body = getJsonBody();
        $enabled = !empty($body['enabled']);
        $vaultPassword = (string) ($body['vaultPassword'] ?? '');
        $currentVaultPassword = (string) ($body['currentVaultPassword'] ?? '');

        $existingHash = $user['vault_lock_hash'] ?? null;

        if ($enabled) {
            if ($vaultPassword !== '') {
                if (!preg_match('/^\d{4}$/', $vaultPassword)) {
                    jsonError('Vault MPIN must be exactly 4 numeric digits (0-9).', 422);
                }
                // Updating an existing Vault MPIN requires verifying the current MPIN first
                if (!empty($existingHash)) {
                    if ($currentVaultPassword === '' || !password_verify($currentVaultPassword, $existingHash)) {
                        jsonError('Current Vault MPIN is incorrect.', 422);
                    }
                }
                $newHash = password_hash($vaultPassword, PASSWORD_BCRYPT);
                $stmt = $db->prepare('UPDATE users SET vault_lock_enabled = 1, vault_lock_hash = ? WHERE id = ?');
                $stmt->execute([$newHash, $userId]);
            } elseif (!empty($existingHash)) {
                $stmt = $db->prepare('UPDATE users SET vault_lock_enabled = 1 WHERE id = ?');
                $stmt->execute([$userId]);
            } else {
                jsonError('Please set and confirm a 4-digit Vault MPIN to enable Vault Lock.', 422);
            }
        } else {
            $stmt = $db->prepare('UPDATE users SET vault_lock_enabled = 0 WHERE id = ?');
            $stmt->execute([$userId]);
        }

        $fresh = $db->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([$userId]);
        jsonResponse([
            'message' => $enabled ? 'Vault MPIN saved and enabled.' : 'Vault Lock disabled.',
            'user' => formatUserPayload($db, $fresh->fetch()),
        ]);
    }

    // POST /api/profile/vault-lock/verify — verifies Vault Lock password against DB hash
    if ($root === 'profile' && $sub === 'vault-lock' && $action === 'verify' && $method === 'POST') {
        $body = getJsonBody();
        $vaultPassword = (string) ($body['vaultPassword'] ?? '');
        $hash = $user['vault_lock_hash'] ?? null;

        if (empty($hash) || !password_verify($vaultPassword, $hash)) {
            jsonError('Incorrect Vault MPIN. Please try again.', 422);
        }

        jsonResponse(['unlocked' => true]);
    }

    // PUT / PATCH /api/profile
    if ($root === 'profile' && $sub === null && in_array($method, ['PUT', 'PATCH'], true)) {
        $body = getJsonBody();
        $displayName = trim((string) ($body['displayName'] ?? $user['display_name']));
        $email = strtolower(trim((string) ($body['email'] ?? $user['email'])));
        $bio = trim((string) ($body['bio'] ?? $user['bio']));
        $primaryDevice = trim((string) ($body['primaryDevice'] ?? $user['primary_device']));
        $resurfacing = trim((string) ($body['resurfacingFrequency'] ?? $user['resurfacing_frequency']));
        $isSyncEnabled = array_key_exists('isSyncEnabled', $body)
            ? ((bool) $body['isSyncEnabled'] ? 1 : 0)
            : (int) $user['is_sync_enabled'];

        if ($displayName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Valid display name and email are required.', 422);
        }

        $avatarUrl = $user['avatar_url'];
        if (array_key_exists('avatar', $body)) {
            if ($body['avatar'] === null || $body['avatar'] === '') {
                $avatarUrl = null;
            } else {
                [$savedUrl] = saveImageInput((string) $body['avatar'], $userId);
                $avatarUrl = $savedUrl;
            }
        }

        $stmt = $db->prepare(
            'UPDATE users
             SET display_name = ?, email = ?, bio = ?, avatar_url = ?, primary_device = ?, resurfacing_frequency = ?, is_sync_enabled = ?
             WHERE id = ?'
        );
        $stmt->execute([$displayName, $email, $bio, $avatarUrl, $primaryDevice, $resurfacing, $isSyncEnabled, $userId]);

        $fresh = $db->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([$userId]);
        jsonResponse(['user' => formatUserPayload($db, $fresh->fetch())]);
    }

    // PUT / POST /api/plan
    if ($root === 'plan' && in_array($method, ['PUT', 'POST'], true)) {
        $config = require __DIR__ . '/../config/env.php';
        $body = getJsonBody();
        $planId = (string) ($body['planId'] ?? '');

        if (!isset($config['plans'][$planId])) {
            jsonError('Invalid plan ID. Allowed: free, plus, max.', 422);
        }

        $quotaMb = (int) $config['plans'][$planId]['quota_mb'];
        $stmt = $db->prepare('UPDATE users SET plan_id = ?, cloud_quota_mb = ? WHERE id = ?');
        $stmt->execute([$planId, $quotaMb, $userId]);

        $fresh = $db->prepare('SELECT * FROM users WHERE id = ?');
        $fresh->execute([$userId]);
        jsonResponse([
            'message' => 'Cloud storage plan updated.',
            'user' => formatUserPayload($db, $fresh->fetch()),
        ]);
    }

    jsonError('Profile endpoint not found.', 404);
}
