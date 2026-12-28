    <?php
declare(strict_types=1);

/**
 * Ensures dedicated admin tables (admins, admin_sessions, pricing_plans) exist
 * and seeds the default super-admin + starter pricing catalog once.
 */
function ensureAdminSchema(PDO $db): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $db->exec(
        'CREATE TABLE IF NOT EXISTS admins (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(80) NULL UNIQUE,
            display_name VARCHAR(120) NOT NULL,
            email VARCHAR(190) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role VARCHAR(40) NOT NULL DEFAULT "super_admin",
            last_login_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    // Ensure username column exists on existing installations
    try {
        $colCheck = $db->query("SHOW COLUMNS FROM admins LIKE 'username'")->fetch();
        if (!$colCheck) {
            $db->exec('ALTER TABLE admins ADD COLUMN username VARCHAR(80) NULL UNIQUE AFTER id');
        }
    } catch (Throwable) {
        // Ignore if already present
    }

    $db->exec(
        'CREATE TABLE IF NOT EXISTS admin_sessions (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            admin_id BIGINT UNSIGNED NOT NULL,
            token_hash CHAR(64) NOT NULL UNIQUE,
            device_label VARCHAR(120) NOT NULL DEFAULT "Admin Console",
            expires_at DATETIME NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_admin_sessions_admin (admin_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $db->exec(
        'CREATE TABLE IF NOT EXISTS pricing_plans (
            plan_id VARCHAR(32) PRIMARY KEY,
            name VARCHAR(80) NOT NULL,
            tagline VARCHAR(255) NOT NULL,
            monthly_price_php INT NOT NULL DEFAULT 0,
            yearly_price_php INT NOT NULL DEFAULT 0,
            quota_mb INT NOT NULL DEFAULT 250,
            device_limit_label VARCHAR(80) NOT NULL DEFAULT "Up to 2 devices",
            is_popular TINYINT(1) NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    // Seed default Super Admin if none exists yet
    $adminCount = (int) ($db->query('SELECT COUNT(*) FROM admins')->fetchColumn() ?: 0);
    if ($adminCount === 0) {
        $defaultUsername = strtolower(trim((string) (getenv('ADMIN_DEFAULT_USERNAME') ?: 'whatwasit@admin_marcelo')));
        $defaultEmail = strtolower(trim((string) (getenv('ADMIN_DEFAULT_EMAIL') ?: 'rodrigomarcelo643@gmail.com')));
        $defaultPass = (string) (getenv('ADMIN_DEFAULT_PASSWORD') ?: 'Rodrigo#123');
        $hash = password_hash($defaultPass, PASSWORD_BCRYPT);
        $ins = $db->prepare(
            'INSERT INTO admins (username, display_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
        );
        $ins->execute([$defaultUsername, 'Rodrigo Marcelo', $defaultEmail, $hash, 'super_admin']);
    } else {
        // Backfill missing username from email local-part
        try {
            $db->exec("UPDATE admins SET username = SUBSTRING_INDEX(email, '@', 1) WHERE username IS NULL OR username = ''");
        } catch (Throwable) {
            // Ignore duplicate backfill edge case
        }
    }

    // Seed default Pricing Plans if empty
    $planCount = (int) ($db->query('SELECT COUNT(*) FROM pricing_plans')->fetchColumn() ?: 0);
    if ($planCount === 0) {
        $insPlan = $db->prepare(
            'INSERT INTO pricing_plans (plan_id, name, tagline, monthly_price_php, yearly_price_php, quota_mb, device_limit_label, is_popular)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $defaults = [
            ['free', 'Free Vault', 'Unlimited offline captures, Local AI & starter cloud sync.', 0, 0, 250, 'Up to 2 devices', 0],
            ['plus', 'Vault Plus', 'Cloud Smart AI Boost + 5 GB sync across all devices.', 129, 107, 5120, 'Unlimited devices', 1],
            ['max', 'Vault Max', 'Heavy photo libraries, study archives & power users.', 299, 249, 20480, 'Unlimited devices', 0],
        ];
        foreach ($defaults as $p) {
            $insPlan->execute($p);
        }
    }

    // Security & System Audit Logs
    $db->exec(
        'CREATE TABLE IF NOT EXISTS system_audit_logs (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            actor_type VARCHAR(24) NOT NULL DEFAULT "admin",
            actor_id BIGINT UNSIGNED NULL,
            actor_label VARCHAR(160) NOT NULL,
            action VARCHAR(80) NOT NULL,
            target_label VARCHAR(190) NULL,
            severity VARCHAR(20) NOT NULL DEFAULT "info",
            ip_address VARCHAR(64) NULL,
            user_agent VARCHAR(255) NULL,
            details TEXT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY idx_audit_created (created_at),
            KEY idx_audit_severity (severity),
            KEY idx_audit_action (action)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    // Editable Terms & Privacy Policy
    $db->exec(
        'CREATE TABLE IF NOT EXISTS legal_documents (
            doc_key VARCHAR(32) PRIMARY KEY,
            title VARCHAR(140) NOT NULL,
            version_label VARCHAR(40) NOT NULL DEFAULT "v1.0",
            content MEDIUMTEXT NOT NULL,
            updated_by_name VARCHAR(120) NULL,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );

    $docCount = (int) ($db->query('SELECT COUNT(*) FROM legal_documents')->fetchColumn() ?: 0);
    if ($docCount === 0) {
        $insDoc = $db->prepare(
            'INSERT IGNORE INTO legal_documents (doc_key, title, version_label, content, updated_by_name) VALUES (?, ?, ?, ?, ?)'
        );
        $insDoc->execute([
            'terms',
            'Terms of Service',
            'v1.0',
            "Welcome to WhatWasIT? (Unsa Gani To?). By creating an account or using the WhatWasIT? application, you agree to these Terms of Service.\n\n1. Your Memory Vault\nYou retain full ownership of all screenshots, photos, notes, and files you save locally or sync to WhatWasIT? Cloud.\n\n2. Acceptable Use\nYou agree not to misuse the platform or attempt unauthorized access.\n\n3. Subscriptions & Billing\nFree Vault is available at no cost. Paid tiers (Vault Plus and Vault Max) renew according to your chosen billing cycle and may be canceled at any time.",
            'System',
        ]);
        $insDoc->execute([
            'privacy',
            'Privacy Policy',
            'v1.0',
            "Your memories belong to you. WhatWasIT? is built local-first so your personal captures stay private.\n\n1. Local-First Storage\nBy default, memories saved on your device remain stored locally unless you explicitly enable Cloud Sync.\n\n2. Cloud Sync & Private Sharing\nWhen Cloud Sync is enabled, your synced memories are stored securely so you can access them across devices or share specific items with verified members.\n\n3. Data Usage\nWe never sell your personal memories or contact details to third parties.",
            'System',
        ]);
    }
}

function recordAdminAuditLog(
    PDO $db,
    string $action,
    string $actorLabel,
    ?int $actorId = null,
    ?string $targetLabel = null,
    string $severity = 'info',
    ?string $details = null,
    string $actorType = 'admin'
): void {
    try {
        $ip = substr((string) ($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);
        $ua = substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
        $stmt = $db->prepare(
            'INSERT INTO system_audit_logs (actor_type, actor_id, actor_label, action, target_label, severity, ip_address, user_agent, details)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $actorType,
            $actorId,
            substr($actorLabel, 0, 160),
            substr($action, 0, 80),
            $targetLabel !== null ? substr($targetLabel, 0, 190) : null,
            in_array($severity, ['info', 'warning', 'critical'], true) ? $severity : 'info',
            $ip !== '' ? $ip : null,
            $ua !== '' ? $ua : null,
            $details,
        ]);
    } catch (Throwable) {
        // Never block main request if audit log insert fails
    }
}

function getAdminBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$header && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if (preg_match('/Bearer\s+([a-f0-9]{64})/i', (string) $header, $m)) {
        return strtolower($m[1]);
    }
    return null;
}

function issueAdminToken(PDO $db, int $adminId, string $device = 'Admin Console'): string
{
    $raw = bin2hex(random_bytes(32));
    $hash = hash('sha256', $raw);
    $expiresAt = date('Y-m-d H:i:s', time() + 7 * 86400);

    $stmt = $db->prepare(
        'INSERT INTO admin_sessions (admin_id, token_hash, device_label, expires_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$adminId, $hash, substr($device, 0, 120), $expiresAt]);

    $db->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([$adminId]);
    return $raw;
}

function requireAdminAuth(PDO $db): array
{
    $token = getAdminBearerToken();
    if (!$token) {
        jsonError('Admin authentication required.', 401);
    }

    $hash = hash('sha256', $token);
    $stmt = $db->prepare(
        'SELECT a.id, a.username, a.display_name, a.email, a.role, a.last_login_at, a.created_at
         FROM admin_sessions s
         INNER JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ? AND s.expires_at > NOW()
         LIMIT 1'
    );
    $stmt->execute([$hash]);
    $admin = $stmt->fetch();
    if (!$admin) {
        jsonError('Admin session expired. Please sign in again.', 401);
    }

    return [
        'id' => (int) $admin['id'],
        'username' => (string) ($admin['username'] ?? ''),
        'displayName' => (string) $admin['display_name'],
        'email' => (string) $admin['email'],
        'role' => (string) $admin['role'],
        'lastLoginAt' => $admin['last_login_at'] ?? null,
        'createdAt' => (string) $admin['created_at'],
    ];
}
