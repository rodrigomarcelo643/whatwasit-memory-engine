<?php
declare(strict_types=1);

function handleCollectionRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $colId = isset($segments[1]) && is_numeric($segments[1]) ? (int) $segments[1] : null;
    $action = $segments[2] ?? null;

    // GET /api/collections
    if ($method === 'GET' && $colId === null) {
        $stmt = $db->prepare('SELECT * FROM collections WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $linkStmt = $db->prepare(
            'SELECT cm.collection_id, cm.memory_id
             FROM collection_memories cm
             INNER JOIN collections c ON c.id = cm.collection_id
             INNER JOIN memories m ON m.id = cm.memory_id AND m.deleted_at IS NULL
             WHERE c.user_id = ?
             ORDER BY cm.added_at DESC'
        );
        $linkStmt->execute([$userId]);
        $linksByCol = [];
        foreach ($linkStmt->fetchAll() as $l) {
            $linksByCol[(int) $l['collection_id']][] = (string) $l['memory_id'];
        }

        $result = array_map(fn($c) => [
            'id' => (string) $c['id'],
            'name' => $c['name'],
            'description' => $c['description'],
            'isSuggested' => (bool) $c['is_suggested'],
            'memoryIds' => $linksByCol[(int) $c['id']] ?? [],
            'createdAt' => formatSavedAgo($c['created_at']),
        ], $rows);

        jsonResponse(['collections' => $result]);
    }

    // POST /api/collections
    if ($method === 'POST' && $colId === null) {
        $body = getJsonBody();
        $name = trim((string) ($body['name'] ?? ''));
        $desc = trim((string) ($body['description'] ?? 'Personal memory collection.'));
        $memoryIds = is_array($body['memoryIds'] ?? null) ? $body['memoryIds'] : [];

        if ($name === '') {
            jsonError('Collection name is required.', 422);
        }

        $stmt = $db->prepare('INSERT INTO collections (user_id, name, description, is_suggested) VALUES (?, ?, ?, 0)');
        $stmt->execute([$userId, substr($name, 0, 120), substr($desc, 0, 255)]);
        $newId = (int) $db->lastInsertId();

        if (count($memoryIds) > 0) {
            $linkStmt = $db->prepare('INSERT IGNORE INTO collection_memories (collection_id, memory_id) VALUES (?, ?)');
            foreach ($memoryIds as $mid) {
                if (is_numeric($mid)) {
                    $linkStmt->execute([$newId, (int) $mid]);
                }
            }
        }

        jsonResponse([
            'collection' => [
                'id' => (string) $newId,
                'name' => $name,
                'description' => $desc,
                'isSuggested' => false,
                'memoryIds' => array_map('strval', $memoryIds),
                'createdAt' => 'Just now',
            ],
        ], 201);
    }

    // POST /api/collections/{id}/toggle-memory
    if ($method === 'POST' && $colId !== null && $action === 'toggle-memory') {
        $body = getJsonBody();
        $memoryId = (int) ($body['memoryId'] ?? 0);
        if ($memoryId <= 0) {
            jsonError('memoryId is required.', 422);
        }

        $check = $db->prepare('SELECT 1 FROM collection_memories WHERE collection_id = ? AND memory_id = ?');
        $check->execute([$colId, $memoryId]);

        if ($check->fetch()) {
            $db->prepare('DELETE FROM collection_memories WHERE collection_id = ? AND memory_id = ?')
                ->execute([$colId, $memoryId]);
            jsonResponse(['linked' => false]);
        } else {
            $db->prepare('INSERT IGNORE INTO collection_memories (collection_id, memory_id) VALUES (?, ?)')
                ->execute([$colId, $memoryId]);
            jsonResponse(['linked' => true]);
        }
    }

    // POST /api/collections/{id}/accept
    if ($method === 'POST' && $colId !== null && $action === 'accept') {
        $db->prepare('UPDATE collections SET is_suggested = 0 WHERE id = ? AND user_id = ?')
            ->execute([$colId, $userId]);
        jsonResponse(['message' => 'Collection saved to Personal.']);
    }

    // DELETE /api/collections/{id}
    if ($method === 'DELETE' && $colId !== null) {
        $db->prepare('DELETE FROM collections WHERE id = ? AND user_id = ?')->execute([$colId, $userId]);
        jsonResponse(['message' => 'Collection deleted.']);
    }

    jsonError('Collection endpoint not found.', 404);
}
