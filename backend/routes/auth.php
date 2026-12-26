<?php
declare(strict_types=1);

function fetchJsonHttp(string $url, array $headers = []): ?array
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_SSL_VERIFYPEER => true,
        ]);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($raw === false || $status < 200 || $status >= 300) {
            return null;
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : null;
    }

    $ctx = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => implode("\r\n", $headers),
            'timeout' => 10,
            'ignore_errors' => true,
        ],
    ]);
    $raw = @file_get_contents($url, false, $ctx);
    if ($raw === false) {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function createEmailVerificationCode(PDO $db, int $userId, string $email, ?string $displayName = null): array
{
    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $expiresAt = date('Y-m-d H:i:s', time() + 900); // 15 minutes

    $stmt = $db->prepare(
        'INSERT INTO email_verifications (user_id, email, code, expires_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $email, $code, $expiresAt]);

    $mailResult = sendVaultCodeEmail(
        $email,
        'Verify your WhatWasIT? Memory Vault email',
        $code,
        'Use the 6-digit code below to authorize your email address and unlock your Memory Vault:',
        $displayName
    );

    return ['code' => $code, 'mailSent' => $mailResult['sent'], 'mailError' => $mailResult['error']];
}

function seedStarterSpaces(PDO $db, int $userId, array $bestPicks = []): void
{
    $starterSpaces = count($bestPicks) > 0
        ? array_values(array_unique(array_filter(array_map('trim', $bestPicks))))
        : ['Shopping', 'OJT Tracker', 'Places', 'Learning', 'Food', 'Fitness', 'Ideas', 'Personal'];

    $spaceStmt = $db->prepare('INSERT IGNORE INTO vault_spaces (user_id, name, sort_order) VALUES (?, ?, ?)');
    foreach ($starterSpaces as $idx => $spaceName) {
        $spaceStmt->execute([$userId, substr((string) $spaceName, 0, 80), $idx + 1]);
    }
}

function handleAuthRoutes(PDO $db, string $method, array $segments): void
{
    $action = $segments[1] ?? '';

    // POST /api/auth/register — creates unverified account and sends 6-digit verification code
    if ($method === 'POST' && $action === 'register') {
        $body = getJsonBody();
        $displayName = trim((string) ($body['displayName'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $primaryDevice = trim((string) ($body['primaryDevice'] ?? 'Android'));
        $resurfacing = trim((string) ($body['resurfacingFrequency'] ?? 'Weekly'));
        $bestPicks = is_array($body['bestPicks'] ?? null) ? $body['bestPicks'] : [];

        if ($displayName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Valid display name and email are required.', 422);
        }

        $pwErr = validateStrongPassword($password);
        if ($pwErr !== null) {
            jsonError($pwErr, 422);
        }

        $allowedCadence = ['Daily', 'Weekly', 'Monthly', 'Manual only'];
        if (!in_array($resurfacing, $allowedCadence, true)) {
            $resurfacing = 'Weekly';
        }

        $check = $db->prepare('SELECT id, email_verified_at FROM users WHERE email = ? LIMIT 1');
        $check->execute([$email]);
        $existing = $check->fetch();
        if ($existing) {
            if (empty($existing['email_verified_at'])) {
                $v = createEmailVerificationCode($db, (int) $existing['id'], $email, $displayName);
                $cfg = require __DIR__ . '/../config/env.php';
                $resp = [
                    'requiresVerification' => true,
                    'email' => $email,
                    'mailSent' => $v['mailSent'],
                    'message' => 'Account exists but is not verified yet. A fresh 6-digit verification code has been sent to your email.',
                ];
                if ($cfg['app_debug']) {
                    $resp['devVerificationCode'] = $v['code'];
                }
                jsonResponse($resp, 200);
            }
            jsonError('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $db->prepare(
            'INSERT INTO users (display_name, email, email_verified_at, password_hash, primary_device, resurfacing_frequency, plan_id, cloud_quota_mb, is_sync_enabled)
             VALUES (?, ?, NULL, ?, ?, ?, "free", 250, 0)'
        );
        $stmt->execute([$displayName, $email, $hash, $primaryDevice, $resurfacing]);
        $userId = (int) $db->lastInsertId();

        seedStarterSpaces($db, $userId, $bestPicks);
        $v = createEmailVerificationCode($db, $userId, $email, $displayName);
        $cfg = require __DIR__ . '/../config/env.php';

        // No Bearer token is issued until the user verifies their real email address
        $resp = [
            'requiresVerification' => true,
            'email' => $email,
            'mailSent' => $v['mailSent'],
            'message' => $v['mailSent']
                ? 'Account created! Enter the 6-digit code sent to your email to unlock your Memory Vault.'
                : 'Account created, but we could not deliver the verification email. Please check your email address and tap Resend code.',
        ];
        if (!$v['mailSent'] && $cfg['app_debug'] && !empty($v['mailError'])) {
            $resp['mailError'] = $v['mailError'];
        }
        jsonResponse($resp, 201);
    }

    // POST /api/auth/verify-email — authorizes the email and issues the session token
    if ($method === 'POST' && $action === 'verify-email') {
        $body = getJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $code = trim((string) ($body['code'] ?? ''));
        $device = trim((string) ($body['device'] ?? 'Web Browser'));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !preg_match('/^\d{6}$/', $code)) {
            jsonError('Please enter a valid email and 6-digit verification code.', 422);
        }

        $stmt = $db->prepare(
            'SELECT id, user_id FROM email_verifications
             WHERE email = ? AND code = ? AND verified_at IS NULL AND expires_at > NOW()
             ORDER BY id DESC LIMIT 1'
        );
        $stmt->execute([$email, $code]);
        $row = $stmt->fetch();

        if (!$row) {
            jsonError('Invalid or expired verification code.', 422);
        }

        $userId = (int) $row['user_id'];
        $db->prepare('UPDATE email_verifications SET verified_at = NOW() WHERE id = ?')->execute([(int) $row['id']]);
        $db->prepare('UPDATE users SET email_verified_at = NOW() WHERE id = ?')->execute([$userId]);

        $token = issueAuthToken($db, $userId, $device);
        $userStmt = $db->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $userStmt->execute([$userId]);
        $user = $userStmt->fetch();

        jsonResponse([
            'message' => 'Email verified! Your Memory Vault is now unlocked.',
            'token' => $token,
            'user' => formatUserPayload($db, $user),
        ]);
    }

    // POST /api/auth/resend-verification
    if ($method === 'POST' && $action === 'resend-verification') {
        $body = getJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Please provide a valid email address.', 422);
        }

        $stmt = $db->prepare('SELECT id, display_name, email_verified_at FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonError('No account found with that email address.', 404);
        }
        if (!empty($user['email_verified_at'])) {
            jsonResponse(['message' => 'This email is already verified. You can sign in now.', 'alreadyVerified' => true]);
        }

        $v = createEmailVerificationCode($db, (int) $user['id'], $email, (string) ($user['display_name'] ?? ''));
        if (!$v['mailSent']) {
            jsonError('Could not send verification email right now. Please try again in a moment.', 502);
        }
        jsonResponse([
            'mailSent' => true,
            'message' => 'New 6-digit verification code sent to your email.',
        ]);
    }

    // POST /api/auth/google — verifies Google OAuth credential / access token against GOOGLE_CLIENT_ID
    if ($method === 'POST' && $action === 'google') {
        $config = require __DIR__ . '/../config/env.php';
        $expectedClientId = trim((string) ($config['google']['client_id'] ?? ''));
        $body = getJsonBody();
        $credential = trim((string) ($body['credential'] ?? ''));
        $accessToken = trim((string) ($body['accessToken'] ?? ''));
        $device = trim((string) ($body['device'] ?? 'Web Browser'));

        if ($credential === '' && $accessToken === '') {
            jsonError('Google OAuth token is required.', 422);
        }

        $googleProfile = null;
        if ($credential !== '') {
            $googleProfile = fetchJsonHttp('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential));
            if ($googleProfile && $expectedClientId !== '' && !str_starts_with($expectedClientId, 'your-google-client-id')) {
                if (($googleProfile['aud'] ?? '') !== $expectedClientId) {
                    jsonError('Google token audience does not match GOOGLE_CLIENT_ID.', 401);
                }
            }
        } else {
            $googleProfile = fetchJsonHttp('https://www.googleapis.com/oauth2/v3/userinfo', [
                'Authorization: Bearer ' . $accessToken,
            ]);
        }

        if (!$googleProfile || empty($googleProfile['email'])) {
            jsonError('Could not verify your Google account token.', 401);
        }

        $emailVerified = ($googleProfile['email_verified'] ?? false) === true
            || ($googleProfile['email_verified'] ?? '') === 'true';
        if (!$emailVerified) {
            jsonError('Your Google email address must be verified before accessing WhatWasIT?.', 403);
        }

        $email = strtolower(trim((string) $googleProfile['email']));
        $googleSub = (string) ($googleProfile['sub'] ?? '');
        $displayName = trim((string) ($googleProfile['name'] ?? '')) ?: ucfirst(explode('@', $email)[0]);
        $picture = !empty($googleProfile['picture']) ? (string) $googleProfile['picture'] : null;

        $stmt = $db->prepare('SELECT * FROM users WHERE email = ? OR (google_sub IS NOT NULL AND google_sub = ?) LIMIT 1');
        $stmt->execute([$email, $googleSub]);
        $user = $stmt->fetch();

        // First-time Google user: redirect to complete onboarding signup unless completeSignup=true
        $completeSignup = !empty($body['completeSignup']);
        if (!$user && !$completeSignup) {
            jsonResponse([
                'needsSignup' => true,
                'googleProfile' => [
                    'email' => $email,
                    'displayName' => $displayName,
                    'avatar' => $picture,
                    'googleSub' => $googleSub,
                ],
            ]);
        }

        if (!$user) {
            $customName = trim((string) ($body['displayName'] ?? '')) ?: $displayName;
            $primaryDevice = trim((string) ($body['primaryDevice'] ?? 'Web / Desktop'));
            $resurfacing = trim((string) ($body['resurfacingFrequency'] ?? 'Weekly'));
            $allowedCadence = ['Daily', 'Weekly', 'Monthly', 'Manual only'];
            if (!in_array($resurfacing, $allowedCadence, true)) {
                $resurfacing = 'Weekly';
            }
            $bestPicks = is_array($body['bestPicks'] ?? null) ? $body['bestPicks'] : [];

            $optionalPassword = (string) ($body['password'] ?? '');
            $hasPassword = 0;
            if ($optionalPassword !== '') {
                $pwErr = validateStrongPassword($optionalPassword);
                if ($pwErr !== null) {
                    jsonError($pwErr, 422);
                }
                $passwordHash = password_hash($optionalPassword, PASSWORD_BCRYPT);
                $hasPassword = 1;
            } else {
                $passwordHash = password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT);
            }

            $ins = $db->prepare(
                'INSERT INTO users (display_name, email, email_verified_at, google_sub, has_password, password_hash, avatar_url, primary_device, resurfacing_frequency, plan_id, cloud_quota_mb, is_sync_enabled)
                 VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, ?, "free", 250, 0)'
            );
            $ins->execute([$customName, $email, $googleSub ?: null, $hasPassword, $passwordHash, $picture, $primaryDevice, $resurfacing]);
            $userId = (int) $db->lastInsertId();
            seedStarterSpaces($db, $userId, $bestPicks);
        } else {
            $userId = (int) $user['id'];
            $db->prepare(
                'UPDATE users
                 SET email_verified_at = COALESCE(email_verified_at, NOW()),
                     google_sub = COALESCE(google_sub, ?),
                     avatar_url = COALESCE(avatar_url, ?)
                 WHERE id = ?'
            )->execute([$googleSub ?: null, $picture, $userId]);
        }

        $token = issueAuthToken($db, $userId, $device);
        $fresh = $db->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $fresh->execute([$userId]);
        $user = $fresh->fetch();

        jsonResponse([
            'needsSignup' => false,
            'token' => $token,
            'user' => formatUserPayload($db, $user),
        ]);
    }

    // POST /api/auth/login — blocks unverified accounts until email is authorized
    if ($method === 'POST' && $action === 'login') {
        $body = getJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $device = trim((string) ($body['device'] ?? 'Web Browser'));

        if ($email === '' || $password === '') {
            jsonError('Email and password are required.', 422);
        }

        $stmt = $db->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonError('Invalid email or password.', 401);
        }

        if (empty($user['email_verified_at'])) {
            jsonError('Please verify your email address before signing in.', 403, [
                'requiresVerification' => true,
                'email' => $user['email'],
            ]);
        }

        $token = issueAuthToken($db, (int) $user['id'], $device);
        jsonResponse([
            'token' => $token,
            'user' => formatUserPayload($db, $user),
        ]);
    }

    // POST /api/auth/logout
    if ($method === 'POST' && $action === 'logout') {
        $token = getBearerToken();
        if ($token) {
            $stmt = $db->prepare('DELETE FROM auth_tokens WHERE token_hash = ?');
            $stmt->execute([hash('sha256', $token)]);
        }
        jsonResponse(['message' => 'Logged out successfully.']);
    }

    // GET /api/auth/me
    if ($method === 'GET' && $action === 'me') {
        $user = requireAuth($db);
        jsonResponse(['user' => formatUserPayload($db, $user)]);
    }

    // POST /api/auth/change-password (also allows first-time Google users with has_password=0 to set initial password)
    if ($method === 'POST' && $action === 'change-password') {
        $user = requireAuth($db);
        $body = getJsonBody();
        $current = (string) ($body['currentPassword'] ?? '');
        $next = (string) ($body['newPassword'] ?? '');
        $alreadyHasPassword = !array_key_exists('has_password', $user) || (bool) $user['has_password'];

        if ($alreadyHasPassword && !password_verify($current, $user['password_hash'])) {
            jsonError('Current password is incorrect.', 422);
        }

        $pwErr = validateStrongPassword($next);
        if ($pwErr !== null) {
            jsonError($pwErr, 422);
        }

        $stmt = $db->prepare('UPDATE users SET password_hash = ?, has_password = 1 WHERE id = ?');
        $stmt->execute([password_hash($next, PASSWORD_BCRYPT), (int) $user['id']]);
        jsonResponse([
            'message' => $alreadyHasPassword ? 'Password updated successfully.' : 'Password set successfully.',
            'hasPassword' => true,
        ]);
    }

    // POST /api/auth/forgot-password
    if ($method === 'POST' && $action === 'forgot-password') {
        $body = getJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonError('Please provide a valid email address.', 422);
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $expiresAt = date('Y-m-d H:i:s', time() + 900); // 15 mins

        $stmt = $db->prepare('INSERT INTO password_resets (email, otp_code, expires_at) VALUES (?, ?, ?)');
        $stmt->execute([$email, $otp, $expiresAt]);

        $mailResult = sendVaultCodeEmail(
            $email,
            'WhatWasIT? Password Recovery Code',
            $otp,
            'Use the 6-digit recovery code below to reset your password:'
        );

        $cfg = require __DIR__ . '/../config/env.php';
        $resp = [
            'mailSent' => $mailResult['sent'],
            'message' => 'Verification code sent to your email.',
        ];
        if ($cfg['app_debug']) {
            $resp['devOtp'] = $otp;
        }
        jsonResponse($resp);
    }

    // POST /api/auth/reset-password
    if ($method === 'POST' && $action === 'reset-password') {
        $body = getJsonBody();
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $otp = trim((string) ($body['otp'] ?? ''));
        $newPassword = (string) ($body['newPassword'] ?? '');

        $pwErr = validateStrongPassword($newPassword);
        if ($pwErr !== null) {
            jsonError($pwErr, 422);
        }

        $stmt = $db->prepare(
            'SELECT id FROM password_resets
             WHERE email = ? AND otp_code = ? AND used_at IS NULL AND expires_at > NOW()
             ORDER BY id DESC LIMIT 1'
        );
        $stmt->execute([$email, $otp]);
        $resetRow = $stmt->fetch();

        if (!$resetRow) {
            jsonError('Invalid or expired verification code.', 422);
        }

        $db->prepare('UPDATE users SET password_hash = ? WHERE email = ?')
            ->execute([password_hash($newPassword, PASSWORD_BCRYPT), $email]);
        $db->prepare('UPDATE password_resets SET used_at = NOW() WHERE id = ?')
            ->execute([(int) $resetRow['id']]);

        jsonResponse(['message' => 'Password reset successfully.']);
    }

    jsonError('Auth endpoint not found.', 404);
}
