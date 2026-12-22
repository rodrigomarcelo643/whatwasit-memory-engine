<?php
declare(strict_types=1);

function handleSyncRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $sub = $segments[1] ?? null;

    // GET /api/sync/pull?since=ISO8601
    if ($method === 'GET' && $sub === 'pull') {
        $sinceRaw = trim((string) ($_GET['since'] ?? ''));
        $sinceSql = null;
        if ($sinceRaw !== '') {
            $ts = strtotime($sinceRaw);
            if ($ts !== false) {
                $sinceSql = date('Y-m-d H:i:s', $ts);
            }
        }

        // Spaces
        $spaceStmt = $db->prepare('SELECT id, name, sort_order, updated_at FROM vault_spaces WHERE user_id = ? ORDER BY sort_order ASC, id ASC');
        $spaceStmt->execute([$userId]);
        $spaces = $spaceStmt->fetchAll();

        // Active & soft-deleted memories since timestamp
        if ($sinceSql !== null) {
            $memStmt = $db->prepare(
                'SELECT m.*, s.name AS category
                 FROM memories m
                 INNER JOIN vault_spaces s ON s.id = m.space_id
                 WHERE m.user_id = ? AND m.updated_at >= ?
                 ORDER BY m.updated_at DESC'
            );
            $memStmt->execute([$userId, $sinceSql]);
        } else {
            $memStmt = $db->prepare(
                'SELECT m.*, s.name AS category
                 FROM memories m
                 INNER JOIN vault_spaces s ON s.id = m.space_id
                 WHERE m.user_id = ?
                 ORDER BY m.created_at DESC'
            );
            $memStmt->execute([$userId]);
        }

        $rows = $memStmt->fetchAll();
        $activeRows = [];
        $deletedIds = [];
        foreach ($rows as $row) {
            if ($row['deleted_at'] !== null) {
                $deletedIds[] = (string) $row['id'];
            } else {
                $activeRows[] = $row;
            }
        }

        $tagsByMem = [];
        if (count($activeRows) > 0) {
            $ids = array_map(fn($r) => (int) $r['id'], $activeRows);
            $in = implode(',', array_fill(0, count($ids), '?'));
            $tStmt = $db->prepare("SELECT memory_id, tag FROM memory_tags WHERE memory_id IN ({$in})");
            $tStmt->execute($ids);
            foreach ($tStmt->fetchAll() as $tRow) {
                $tagsByMem[(int) $tRow['memory_id']][] = $tRow['tag'];
            }
        }

        $memories = array_map(
            fn($r) => formatMemoryRow($r, $tagsByMem[(int) $r['id']] ?? []),
            $activeRows
        );

        jsonResponse([
            'serverTime' => gmdate('Y-m-d\TH:i:s\Z'),
            'isSyncEnabled' => (bool) $user['is_sync_enabled'],
            'spaces' => $spaces,
            'memories' => $memories,
            'deletedMemoryIds' => $deletedIds,
        ]);
    }

    // POST /api/sync/push
    if ($method === 'POST' && $sub === 'push') {
        if (!(bool) $user['is_sync_enabled']) {
            jsonError('Cloud Sync is disabled on your account. Enable Cloud Sync in Settings to push offline memories.', 403);
        }

        $body = getJsonBody();
        $incoming = is_array($body['memories'] ?? null) ? $body['memories'] : [];

        $usedStmt = $db->prepare(
            'SELECT COALESCE(SUM(file_size_bytes), 0) FROM memories WHERE user_id = ? AND deleted_at IS NULL AND is_synced = 1'
        );
        $usedStmt->execute([$userId]);
        $usedBytes = (int) $usedStmt->fetchColumn();
        $quotaBytes = ((int) $user['cloud_quota_mb']) * 1024 * 1024;

        $synced = [];
        $skippedQuota = [];

        foreach ($incoming as $item) {
            if (!is_array($item)) continue;
            $title = trim((string) ($item['title'] ?? ''));
            if ($title === '') continue;

            $clientUid = isset($item['clientUid']) && trim((string) $item['clientUid']) !== ''
                ? substr(trim((string) $item['clientUid']), 0, 64)
                : null;

            $spaceId = resolveSpaceId(
                $db,
                $userId,
                $item['spaceId'] ?? null,
                isset($item['category']) ? (string) $item['category'] : null
            );

            $source = trim((string) ($item['source'] ?? 'Quick Capture'));
            $detailKind = isset($item['detailKind']) && in_array($item['detailKind'], ['price', 'duration', 'location', 'schedule', 'metric', 'custom'], true)
                ? (string) $item['detailKind']
                : null;
            $detailValue = isset($item['price']) && trim((string) $item['price']) !== '' ? trim((string) $item['price']) : null;
            $location = isset($item['location']) && trim((string) $item['location']) !== '' ? trim((string) $item['location']) : null;
            $ocrText = trim((string) ($item['ocrText'] ?? ''));
            $notes = trim((string) ($item['notes'] ?? ''));

            [$imageUrl, $sizeBytes] = saveImageInput(isset($item['image']) ? (string) $item['image'] : null, $userId);

            if ($sizeBytes > 0 && ($usedBytes + $sizeBytes) > $quotaBytes) {
                $skippedQuota[] = $clientUid ?? $title;
                continue;
            }

            if ($clientUid !== null) {
                $stmt = $db->prepare(
                    'INSERT INTO memories (client_uid, user_id, space_id, title, source_platform, detail_kind, detail_value, location, ocr_text, notes, image_url, file_size_bytes, is_synced)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                     ON DUPLICATE KEY UPDATE
                       space_id = VALUES(space_id),
                       title = VALUES(title),
                       source_platform = VALUES(source_platform),
                       detail_kind = VALUES(detail_kind),
                       detail_value = VALUES(detail_value),
                       location = VALUES(location),
                       ocr_text = VALUES(ocr_text),
                       notes = VALUES(notes),
                       image_url = COALESCE(VALUES(image_url), image_url),
                       file_size_bytes = IF(VALUES(file_size_bytes) > 0, VALUES(file_size_bytes), file_size_bytes),
                       is_synced = 1,
                       deleted_at = NULL'
                );
                $stmt->execute([$clientUid, $userId, $spaceId, $title, $source, $detailKind, $detailValue, $location, $ocrText, $notes, $imageUrl, $sizeBytes]);
                $idStmt = $db->prepare('SELECT id FROM memories WHERE user_id = ? AND client_uid = ? LIMIT 1');
                $idStmt->execute([$userId, $clientUid]);
                $memoryId = (int) $idStmt->fetchColumn();
            } else {
                $stmt = $db->prepare(
                    'INSERT INTO memories (user_id, space_id, title, source_platform, detail_kind, detail_value, location, ocr_text, notes, image_url, file_size_bytes, is_synced)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
                );
                $stmt->execute([$userId, $spaceId, $title, $source, $detailKind, $detailValue, $location, $ocrText, $notes, $imageUrl, $sizeBytes]);
                $memoryId = (int) $db->lastInsertId();
            }

            $usedBytes += $sizeBytes;

            if (is_array($item['tags'] ?? null)) {
                $db->prepare('DELETE FROM memory_tags WHERE memory_id = ?')->execute([$memoryId]);
                $tagStmt = $db->prepare('INSERT IGNORE INTO memory_tags (memory_id, tag) VALUES (?, ?)');
                foreach ($item['tags'] as $rawTag) {
                    $clean = strtolower(trim(ltrim((string) $rawTag, '#')));
                    if ($clean !== '') {
                        $tagStmt->execute([$memoryId, substr($clean, 0, 60)]);
                    }
                }
            }

            $synced[] = [
                'id' => (string) $memoryId,
                'clientUid' => $clientUid,
            ];
        }

        jsonResponse([
            'serverTime' => gmdate('Y-m-d\TH:i:s\Z'),
            'synced' => $synced,
            'skippedQuota' => $skippedQuota,
            'cloudUsedMb' => round($usedBytes / (1024 * 1024), 2),
            'cloudQuotaMb' => (int) $user['cloud_quota_mb'],
        ]);
    }

    jsonError('Sync endpoint not found.', 404);
}
