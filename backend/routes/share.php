<?php
declare(strict_types=1);

/**
 * Ensures the memory_user_shares table exists for private user-to-user Cloud memory sharing.
 */
function ensureMemoryUserSharesTable(PDO $db): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $db->exec(
        'CREATE TABLE IF NOT EXISTS memory_user_shares (
            id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            memory_id BIGINT UNSIGNED NOT NULL,
            owner_user_id BIGINT UNSIGNED NOT NULL,
            recipient_user_id BIGINT UNSIGNED NOT NULL,
            note VARCHAR(255) NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_memory_recipient (memory_id, recipient_user_id),
            KEY idx_share_recipient (recipient_user_id),
            KEY idx_share_owner (owner_user_id),
            KEY idx_share_memory (memory_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
}

function handleShareRoutes(PDO $db, string $method, array $segments): void
{
    ensureMemoryUserSharesTable($db);

    $user = requireAuth($db);
    $userId = (int) $user['id'];

    $first = $segments[1] ?? null;
    $second = $segments[2] ?? null;
    $third = $segments[3] ?? null;

    // GET /api/v1/share/users?q=... — search specific registered users to share with
    if ($method === 'GET' && $first === 'users') {
        $q = trim((string) ($_GET['q'] ?? ''));
        if (mb_strlen($q) < 2) {
            jsonResponse(['users' => []]);
        }

        $like = '%' . $q . '%';
        $stmt = $db->prepare(
            'SELECT id, display_name, email, avatar_url
             FROM users
             WHERE id <> ?
               AND email_verified_at IS NOT NULL
               AND (LOWER(display_name) LIKE LOWER(?) OR LOWER(email) LIKE LOWER(?))
             ORDER BY display_name ASC
             LIMIT 10'
        );
        $stmt->execute([$userId, $like, $like]);
        $rows = $stmt->fetchAll();

        $users = array_map(
            static fn(array $r): array => [
                'id' => (int) $r['id'],
                'displayName' => (string) $r['display_name'],
                'email' => (string) $r['email'],
                'avatar' => $r['avatar_url'] ?? null,
            ],
            $rows
        );

        jsonResponse(['users' => $users]);
    }

    // GET /api/v1/share/incoming — memories shared WITH the current user by other people
    if ($method === 'GET' && $first === 'incoming') {
        $stmt = $db->prepare(
            'SELECT
                mus.id AS share_id,
                mus.note AS share_note,
                mus.created_at AS shared_at,
                u.id AS owner_id,
                u.display_name AS owner_name,
                u.email AS owner_email,
                u.avatar_url AS owner_avatar,
                m.*,
                s.name AS category
             FROM memory_user_shares mus
             INNER JOIN memories m ON m.id = mus.memory_id AND m.deleted_at IS NULL AND m.is_synced = 1
             INNER JOIN vault_spaces s ON s.id = m.space_id
             INNER JOIN users u ON u.id = mus.owner_user_id
             WHERE mus.recipient_user_id = ?
             ORDER BY mus.created_at DESC
             LIMIT 100'
        );
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $items = [];
        $tagStmt = $db->prepare('SELECT tag FROM memory_tags WHERE memory_id = ? ORDER BY id ASC');
        foreach ($rows as $row) {
            $tagStmt->execute([(int) $row['id']]);
            $tags = array_column($tagStmt->fetchAll(), 'tag');
            $formatted = formatMemoryRow($row, $tags);
            $items[] = [
                'shareId' => (int) $row['share_id'],
                'shareNote' => $row['share_note'] ?? null,
                'sharedAt' => (string) $row['shared_at'],
                'sharedAgo' => formatSavedAgo((string) $row['shared_at']),
                'sharedBy' => [
                    'id' => (int) $row['owner_id'],
                    'displayName' => (string) $row['owner_name'],
                    'email' => (string) $row['owner_email'],
                    'avatar' => $row['owner_avatar'] ?? null,
                ],
                'memory' => $formatted,
            ];
        }

        jsonResponse(['items' => $items]);
    }

    // GET /api/v1/share/outgoing — memories shared BY the current user to other people
    if ($method === 'GET' && $first === 'outgoing') {
        $stmt = $db->prepare(
            'SELECT
                mus.id AS share_id,
                mus.note AS share_note,
                mus.created_at AS shared_at,
                u.id AS recipient_id,
                u.display_name AS recipient_name,
                u.email AS recipient_email,
                u.avatar_url AS recipient_avatar,
                m.*,
                s.name AS category
             FROM memory_user_shares mus
             INNER JOIN memories m ON m.id = mus.memory_id AND m.deleted_at IS NULL AND m.is_synced = 1
             INNER JOIN vault_spaces s ON s.id = m.space_id
             INNER JOIN users u ON u.id = mus.recipient_user_id
             WHERE mus.owner_user_id = ?
             ORDER BY mus.created_at DESC
             LIMIT 200'
        );
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $grouped = [];
        $tagStmt = $db->prepare('SELECT tag FROM memory_tags WHERE memory_id = ? ORDER BY id ASC');
        foreach ($rows as $row) {
            $memId = (string) $row['id'];
            if (!isset($grouped[$memId])) {
                $tagStmt->execute([(int) $row['id']]);
                $tags = array_column($tagStmt->fetchAll(), 'tag');
                $grouped[$memId] = [
                    'memory' => formatMemoryRow($row, $tags),
                    'recipients' => [],
                ];
            }
            $grouped[$memId]['recipients'][] = [
                'shareId' => (int) $row['share_id'],
                'userId' => (int) $row['recipient_id'],
                'displayName' => (string) $row['recipient_name'],
                'email' => (string) $row['recipient_email'],
                'avatar' => $row['recipient_avatar'] ?? null,
                'note' => $row['share_note'] ?? null,
                'sharedAt' => (string) $row['shared_at'],
                'sharedAgo' => formatSavedAgo((string) $row['shared_at']),
            ];
        }

        jsonResponse(['items' => array_values($grouped)]);
    }

    // GET /api/v1/share/memory/:id/recipients — list recipients for a specific owned memory
    if ($method === 'GET' && $first === 'memory' && $second !== null && ctype_digit($second) && $third === 'recipients') {
        $memoryId = (int) $second;
        $stmt = $db->prepare(
            'SELECT
                mus.id AS share_id,
                mus.note,
                mus.created_at AS shared_at,
                u.id AS user_id,
                u.display_name,
                u.email,
                u.avatar_url
             FROM memory_user_shares mus
             INNER JOIN users u ON u.id = mus.recipient_user_id
             WHERE mus.memory_id = ? AND mus.owner_user_id = ?
             ORDER BY mus.created_at DESC'
        );
        $stmt->execute([$memoryId, $userId]);
        $rows = $stmt->fetchAll();

        $recipients = array_map(
            static fn(array $r): array => [
                'shareId' => (int) $r['share_id'],
                'userId' => (int) $r['user_id'],
                'displayName' => (string) $r['display_name'],
                'email' => (string) $r['email'],
                'avatar' => $r['avatar_url'] ?? null,
                'note' => $r['note'] ?? null,
                'sharedAt' => (string) $r['shared_at'],
                'sharedAgo' => formatSavedAgo((string) $r['shared_at']),
            ],
            $rows
        );

        jsonResponse(['recipients' => $recipients]);
    }

    // POST /api/v1/share/memory/:id — privately share a Cloud Synced memory with a specific user
    if ($method === 'POST' && $first === 'memory' && $second !== null && ctype_digit($second)) {
        $memoryId = (int) $second;
        $body = getJsonBody();
        $recipientUserId = (int) ($body['recipientUserId'] ?? 0);
        $note = trim((string) ($body['note'] ?? ''));
        $noteVal = $note !== '' ? mb_substr($note, 0, 255) : null;

        if ($recipientUserId <= 0) {
            jsonError('Please select a user to share with.', 422);
        }
        if ($recipientUserId === $userId) {
            jsonError('You cannot share a memory with yourself.', 422);
        }

        // Verify memory belongs to owner and is Cloud Synced
        $memStmt = $db->prepare(
            'SELECT id, is_synced FROM memories
             WHERE id = ? AND user_id = ? AND deleted_at IS NULL
             LIMIT 1'
        );
        $memStmt->execute([$memoryId, $userId]);
        $mem = $memStmt->fetch();
        if (!$mem) {
            jsonError('Memory not found.', 404);
        }
        if (empty($mem['is_synced'])) {
            jsonError('Sync this memory to the Cloud first before sharing with another user.', 422);
        }

        // Verify recipient exists
        $recStmt = $db->prepare(
            'SELECT id, display_name, email, avatar_url FROM users
             WHERE id = ? AND email_verified_at IS NOT NULL
             LIMIT 1'
        );
        $recStmt->execute([$recipientUserId]);
        $recipient = $recStmt->fetch();
        if (!$recipient) {
            jsonError('Selected user account was not found.', 404);
        }

        $ins = $db->prepare(
            'INSERT INTO memory_user_shares (memory_id, owner_user_id, recipient_user_id, note)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE note = VALUES(note), created_at = NOW()'
        );
        $ins->execute([$memoryId, $userId, $recipientUserId, $noteVal]);

        jsonResponse([
            'message' => 'Shared with ' . $recipient['display_name'] . '.',
            'recipient' => [
                'shareId' => (int) $db->lastInsertId(),
                'userId' => (int) $recipient['id'],
                'displayName' => (string) $recipient['display_name'],
                'email' => (string) $recipient['email'],
                'avatar' => $recipient['avatar_url'] ?? null,
                'note' => $noteVal,
                'sharedAt' => date('Y-m-d H:i:s'),
                'sharedAgo' => 'Just now',
            ],
        ], 201);
    }

    // DELETE /api/v1/share/memory/:id/:recipientUserId — revoke share for a specific recipient
    if (
        $method === 'DELETE'
        && $first === 'memory'
        && $second !== null && ctype_digit($second)
        && $third !== null && ctype_digit($third)
    ) {
        $memoryId = (int) $second;
        $recipientUserId = (int) $third;

        $del = $db->prepare(
            'DELETE FROM memory_user_shares
             WHERE memory_id = ? AND owner_user_id = ? AND recipient_user_id = ?'
        );
        $del->execute([$memoryId, $userId, $recipientUserId]);

        jsonResponse([
            'message' => 'Access revoked for that user.',
            'revoked' => true,
        ]);
    }

    jsonError('Share route not found.', 404);
}
