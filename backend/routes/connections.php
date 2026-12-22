<?php
declare(strict_types=1);

function handleConnectionRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $sub = $segments[1] ?? null;

    // GET /api/connections
    if ($method === 'GET' && $sub === null) {
        $stmt = $db->prepare(
            'SELECT id, title, reason, created_at
             FROM memory_connections
             WHERE user_id = ?
             ORDER BY created_at DESC'
        );
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $connIds = array_map(fn($r) => (int) $r['id'], $rows);
        $memByConn = [];
        if (count($connIds) > 0) {
            $in = implode(',', array_fill(0, count($connIds), '?'));
            $mStmt = $db->prepare(
                "SELECT cm.connection_id, cm.memory_id
                 FROM connection_memories cm
                 INNER JOIN memories m ON m.id = cm.memory_id AND m.deleted_at IS NULL
                 WHERE cm.connection_id IN ({$in})
                 ORDER BY cm.sort_order ASC, cm.memory_id ASC"
            );
            $mStmt->execute($connIds);
            foreach ($mStmt->fetchAll() as $mRow) {
                $memByConn[(int) $mRow['connection_id']][] = (string) $mRow['memory_id'];
            }
        }

        $connections = array_map(fn($r) => [
            'id' => (string) $r['id'],
            'title' => $r['title'],
            'reason' => $r['reason'],
            'memoryIds' => $memByConn[(int) $r['id']] ?? [],
            'createdAt' => $r['created_at'],
        ], $rows);

        jsonResponse(['manualConnections' => $connections]);
    }

    // POST /api/connections
    if ($method === 'POST' && $sub === null) {
        $body = getJsonBody();
        $title = trim((string) ($body['title'] ?? ''));
        $reason = trim((string) ($body['reason'] ?? 'Related research')) ?: 'Related research';
        $memoryIds = is_array($body['memoryIds'] ?? null) ? array_values(array_unique(array_filter($body['memoryIds'], 'is_numeric'))) : [];

        if ($title === '') {
            jsonError('Connection title is required.', 422);
        }
        if (count($memoryIds) < 2) {
            jsonError('Select at least 2 memories to create a connection thread.', 422);
        }

        // Verify ownership of memories
        $intIds = array_map('intval', $memoryIds);
        $in = implode(',', array_fill(0, count($intIds), '?'));
        $checkStmt = $db->prepare(
            "SELECT id FROM memories WHERE user_id = ? AND deleted_at IS NULL AND id IN ({$in})"
        );
        $checkStmt->execute(array_merge([$userId], $intIds));
        $validIds = array_map('intval', array_column($checkStmt->fetchAll(), 'id'));

        if (count($validIds) < 2) {
            jsonError('At least 2 valid memories belonging to your vault are required.', 422);
        }

        $db->beginTransaction();
        try {
            $ins = $db->prepare('INSERT INTO memory_connections (user_id, title, reason) VALUES (?, ?, ?)');
            $ins->execute([$userId, substr($title, 0, 150), substr($reason, 0, 120)]);
            $connId = (int) $db->lastInsertId();

            $link = $db->prepare('INSERT INTO connection_memories (connection_id, memory_id, sort_order) VALUES (?, ?, ?)');
            $order = 0;
            foreach ($intIds as $mid) {
                if (in_array($mid, $validIds, true)) {
                    $link->execute([$connId, $mid, $order++]);
                }
            }

            $db->commit();
        } catch (Throwable $e) {
            $db->rollBack();
            throw $e;
        }

        jsonResponse([
            'connection' => [
                'id' => (string) $connId,
                'title' => substr($title, 0, 150),
                'reason' => substr($reason, 0, 120),
                'memoryIds' => array_map('strval', array_values(array_intersect($intIds, $validIds))),
            ],
        ], 201);
    }

    // DELETE /api/connections/{id}
    if ($method === 'DELETE' && is_numeric($sub)) {
        $connId = (int) $sub;
        $stmt = $db->prepare('DELETE FROM memory_connections WHERE id = ? AND user_id = ?');
        $stmt->execute([$connId, $userId]);
        if ($stmt->rowCount() === 0) {
            jsonError('Connection not found.', 404);
        }
        jsonResponse(['message' => 'Connection removed.']);
    }

    jsonError('Connection endpoint not found.', 404);
}
