<?php
declare(strict_types=1);

function fetchMemoryWithTags(PDO $db, int $memoryId, int $userId): ?array
{
    $stmt = $db->prepare(
        'SELECT m.*, s.name AS category
         FROM memories m
         INNER JOIN vault_spaces s ON s.id = m.space_id
         WHERE m.id = ? AND m.user_id = ? AND m.deleted_at IS NULL
         LIMIT 1'
    );
    $stmt->execute([$memoryId, $userId]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }

    $tagStmt = $db->prepare('SELECT tag FROM memory_tags WHERE memory_id = ? ORDER BY id ASC');
    $tagStmt->execute([$memoryId]);
    $tags = array_column($tagStmt->fetchAll(), 'tag');

    return formatMemoryRow($row, $tags);
}

function formatMemoryRow(array $row, array $tags): array
{
    $createdMs = strtotime($row['created_at']) * 1000;
    $daysAgo = (int) floor(max(0, time() - strtotime($row['created_at'])) / 86400);

    return [
        'id' => (string) $row['id'],
        'clientUid' => $row['client_uid'],
        'title' => $row['title'],
        'category' => $row['category'],
        'spaceId' => (int) $row['space_id'],
        'source' => $row['source_platform'],
        'detailKind' => $row['detail_kind'],
        'price' => $row['detail_value'],
        'location' => $row['location'],
        'ocrText' => $row['ocr_text'] ?? '',
        'notes' => $row['notes'] ?? '',
        'image' => $row['image_url'],
        'fileSizeBytes' => (int) ($row['file_size_bytes'] ?? 0),
        'isSynced' => (bool) $row['is_synced'],
        'shareToken' => $row['share_token'] ?? null,
        'shareExpiresAt' => $row['share_expires_at'] ?? null,
        'tags' => $tags,
        'savedAgo' => formatSavedAgo($row['created_at']),
        'savedDaysAgo' => $daysAgo,
        'createdAtMs' => $createdMs,
        'createdAt' => $row['created_at'],
        'updatedAt' => $row['updated_at'],
    ];
}

function resolveSpaceId(PDO $db, int $userId, mixed $spaceIdInput, ?string $categoryName): int
{
    if (is_numeric($spaceIdInput)) {
        $stmt = $db->prepare('SELECT id FROM vault_spaces WHERE id = ? AND user_id = ? LIMIT 1');
        $stmt->execute([(int) $spaceIdInput, $userId]);
        $found = $stmt->fetchColumn();
        if ($found) return (int) $found;
    }

    if ($categoryName !== null && trim($categoryName) !== '') {
        $name = trim($categoryName);
        $stmt = $db->prepare('SELECT id FROM vault_spaces WHERE user_id = ? AND LOWER(name) = LOWER(?) LIMIT 1');
        $stmt->execute([$userId, $name]);
        $found = $stmt->fetchColumn();
        if ($found) return (int) $found;

        // Auto-create custom Space if user typed a new one
        $ins = $db->prepare('INSERT INTO vault_spaces (user_id, name) VALUES (?, ?)');
        $ins->execute([$userId, substr($name, 0, 80)]);
        return (int) $db->lastInsertId();
    }

    $fallback = $db->prepare('SELECT id FROM vault_spaces WHERE user_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1');
    $fallback->execute([$userId]);
    return (int) $fallback->fetchColumn();
}

function getUserCloudUsedBytes(PDO $db, int $userId): int
{
    $stmt = $db->prepare(
        'SELECT COALESCE(SUM(file_size_bytes), 0) FROM memories WHERE user_id = ? AND deleted_at IS NULL AND is_synced = 1'
    );
    $stmt->execute([$userId]);
    return (int) ($stmt->fetchColumn() ?: 0);
}

function handleMemoryRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $sub = $segments[1] ?? null;

    // GET /api/memories  (supports ?space=, ?time=today|week|month|all, ?q=)
    if ($method === 'GET' && ($sub === null || $sub === 'recall')) {
        $space = trim((string) ($_GET['space'] ?? ''));
        $time = trim((string) ($_GET['time'] ?? 'all'));
        $q = trim((string) ($_GET['q'] ?? ''));

        $sql = 'SELECT m.*, s.name AS category
                FROM memories m
                INNER JOIN vault_spaces s ON s.id = m.space_id
                WHERE m.user_id = ? AND m.deleted_at IS NULL';
        $params = [$userId];

        if ($space !== '') {
            $sql .= ' AND LOWER(s.name) = LOWER(?)';
            $params[] = $space;
        }
        if ($time === 'today') {
            $sql .= ' AND m.created_at >= CURDATE()';
        } elseif ($time === 'week') {
            $sql .= ' AND m.created_at >= NOW() - INTERVAL 7 DAY';
        } elseif ($time === 'month') {
            $sql .= ' AND m.created_at >= NOW() - INTERVAL 30 DAY';
        }
        if ($q !== '') {
            $like = '%' . $q . '%';
            $sql .= ' AND (m.title LIKE ? OR m.notes LIKE ? OR m.ocr_text LIKE ? OR m.detail_value LIKE ? OR m.location LIKE ? OR s.name LIKE ? OR EXISTS (SELECT 1 FROM memory_tags mt WHERE mt.memory_id = m.id AND mt.tag LIKE ?))';
            array_push($params, $like, $like, $like, $like, $like, $like, $like);
        }

        $sql .= ' ORDER BY m.created_at DESC';
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $memoryIds = array_map(fn($r) => (int) $r['id'], $rows);
        $tagsByMem = [];
        if (count($memoryIds) > 0) {
            $in = implode(',', array_fill(0, count($memoryIds), '?'));
            $tStmt = $db->prepare("SELECT memory_id, tag FROM memory_tags WHERE memory_id IN ({$in})");
            $tStmt->execute($memoryIds);
            foreach ($tStmt->fetchAll() as $tRow) {
                $tagsByMem[(int) $tRow['memory_id']][] = $tRow['tag'];
            }
        }

        $result = array_map(
            fn($r) => formatMemoryRow($r, $tagsByMem[(int) $r['id']] ?? []),
            $rows
        );

        jsonResponse(['memories' => $result]);
    }

    // POST /api/memories
    if ($method === 'POST' && $sub === null) {
        $body = getJsonBody();
        $title = trim((string) ($body['title'] ?? ''));
        if ($title === '') {
            jsonError('Memory title is required.', 422);
        }

        $spaceId = resolveSpaceId($db, $userId, $body['spaceId'] ?? null, isset($body['category']) ? (string) $body['category'] : null);
        $source = trim((string) ($body['source'] ?? 'Quick Capture'));
        $detailKind = isset($body['detailKind']) && in_array($body['detailKind'], ['price', 'duration', 'location', 'schedule', 'metric', 'custom'], true)
            ? (string) $body['detailKind']
            : null;
        $detailValue = isset($body['price']) && trim((string) $body['price']) !== '' ? trim((string) $body['price']) : null;
        $location = isset($body['location']) && trim((string) $body['location']) !== '' ? trim((string) $body['location']) : null;
        $ocrText = trim((string) ($body['ocrText'] ?? ''));
        $notes = trim((string) ($body['notes'] ?? ''));

        [$imageUrl, $sizeBytes] = saveImageInput(isset($body['image']) ? (string) $body['image'] : null, $userId);

        // Enforce Cloud Sync quota only if user has cloud sync enabled
        $isSynced = (int) $user['is_sync_enabled'];
        if ($isSynced === 1 && $sizeBytes > 0) {
            $usedStmt = $db->prepare('SELECT COALESCE(SUM(file_size_bytes), 0) FROM memories WHERE user_id = ? AND deleted_at IS NULL AND is_synced = 1');
            $usedStmt->execute([$userId]);
            $usedBytes = (int) $usedStmt->fetchColumn();
            $quotaBytes = ((int) $user['cloud_quota_mb']) * 1024 * 1024;
            if (($usedBytes + $sizeBytes) > $quotaBytes) {
                $isSynced = 0; // Keep saved locally offline without locking user out!
            }
        }

        $stmt = $db->prepare(
            'INSERT INTO memories (user_id, space_id, title, source_platform, detail_kind, detail_value, location, ocr_text, notes, image_url, file_size_bytes, is_synced)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$userId, $spaceId, $title, $source, $detailKind, $detailValue, $location, $ocrText, $notes, $imageUrl, $sizeBytes, $isSynced]);
        $memoryId = (int) $db->lastInsertId();

        $tags = is_array($body['tags'] ?? null) ? $body['tags'] : [];
        if (count($tags) > 0) {
            $tagStmt = $db->prepare('INSERT IGNORE INTO memory_tags (memory_id, tag) VALUES (?, ?)');
            foreach ($tags as $rawTag) {
                $clean = strtolower(trim(ltrim((string) $rawTag, '#')));
                if ($clean !== '') {
                    $tagStmt->execute([$memoryId, substr($clean, 0, 60)]);
                }
            }
        }

        $usedBytes = getUserCloudUsedBytes($db, $userId);
        jsonResponse([
            'memory' => fetchMemoryWithTags($db, $memoryId, $userId),
            'cloudUsedBytes' => $usedBytes,
            'cloudUsedMb' => round($usedBytes / (1024 * 1024), 2),
        ], 201);
    }

    $memoryId = is_numeric($sub) ? (int) $sub : null;

    // PUT / PATCH /api/memories/{id}
    if (in_array($method, ['PUT', 'PATCH'], true) && $memoryId !== null) {
        $existingStmt = $db->prepare('SELECT * FROM memories WHERE id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1');
        $existingStmt->execute([$memoryId, $userId]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            jsonError('Memory not found.', 404);
        }

        $body = getJsonBody();
        $title = trim((string) ($body['title'] ?? $existing['title']));
        $spaceId = resolveSpaceId($db, $userId, $body['spaceId'] ?? null, isset($body['category']) ? (string) $body['category'] : null);
        $detailKind = array_key_exists('detailKind', $body) ? ($body['detailKind'] ?: null) : $existing['detail_kind'];
        $detailValue = array_key_exists('price', $body) ? (trim((string) $body['price']) ?: null) : $existing['detail_value'];
        $location = array_key_exists('location', $body) ? (trim((string) $body['location']) ?: null) : $existing['location'];
        $notes = array_key_exists('notes', $body) ? trim((string) $body['notes']) : (string) $existing['notes'];

        $imageUrl = $existing['image_url'];
        $sizeBytes = (int) $existing['file_size_bytes'];
        if (array_key_exists('image', $body)) {
            if ($body['image'] === null || $body['image'] === '') {
                $imageUrl = null;
                $sizeBytes = 0;
            } else {
                [$newUrl, $newSize] = saveImageInput((string) $body['image'], $userId);
                $imageUrl = $newUrl;
                if ($newSize > 0) $sizeBytes = $newSize;
            }
        }

        $stmt = $db->prepare(
            'UPDATE memories
             SET space_id = ?, title = ?, detail_kind = ?, detail_value = ?, location = ?, notes = ?, image_url = ?, file_size_bytes = ?
             WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([$spaceId, $title, $detailKind, $detailValue, $location, $notes, $imageUrl, $sizeBytes, $memoryId, $userId]);

        if (is_array($body['tags'] ?? null)) {
            $db->prepare('DELETE FROM memory_tags WHERE memory_id = ?')->execute([$memoryId]);
            $tagStmt = $db->prepare('INSERT IGNORE INTO memory_tags (memory_id, tag) VALUES (?, ?)');
            foreach ($body['tags'] as $rawTag) {
                $clean = strtolower(trim(ltrim((string) $rawTag, '#')));
                if ($clean !== '') {
                    $tagStmt->execute([$memoryId, substr($clean, 0, 60)]);
                }
            }
        }

        $usedBytes = getUserCloudUsedBytes($db, $userId);
        jsonResponse([
            'memory' => fetchMemoryWithTags($db, $memoryId, $userId),
            'cloudUsedBytes' => $usedBytes,
            'cloudUsedMb' => round($usedBytes / (1024 * 1024), 2),
        ]);
    }

    // DELETE /api/memories/{id} (soft delete for offline sync safety)
    if ($method === 'DELETE' && $memoryId !== null) {
        $stmt = $db->prepare('UPDATE memories SET deleted_at = NOW() WHERE id = ? AND user_id = ?');
        $stmt->execute([$memoryId, $userId]);
        $usedBytes = getUserCloudUsedBytes($db, $userId);
        jsonResponse([
            'message' => 'Memory deleted.',
            'cloudUsedBytes' => $usedBytes,
            'cloudUsedMb' => round($usedBytes / (1024 * 1024), 2),
        ]);
    }

    jsonError('Memory endpoint not found.', 404);
}
