<?php
declare(strict_types=1);

function handleSpaceRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $spaceId = isset($segments[1]) ? (int) $segments[1] : null;

    // GET /api/spaces
    if ($method === 'GET' && $spaceId === null) {
        $stmt = $db->prepare(
            'SELECT s.id, s.name, s.sort_order,
                    (SELECT COUNT(*) FROM memories m WHERE m.space_id = s.id AND m.deleted_at IS NULL) AS memory_count
             FROM vault_spaces s
             WHERE s.user_id = ?
             ORDER BY s.sort_order ASC, s.id ASC'
        );
        $stmt->execute([$userId]);
        jsonResponse(['spaces' => $stmt->fetchAll()]);
    }

    // POST /api/spaces
    if ($method === 'POST' && $spaceId === null) {
        $body = getJsonBody();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '') {
            jsonError('Space name is required.', 422);
        }

        $stmt = $db->prepare(
            'INSERT INTO vault_spaces (user_id, name, sort_order)
             VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM vault_spaces vs WHERE vs.user_id = ?))'
        );
        try {
            $stmt->execute([$userId, substr($name, 0, 80), $userId]);
        } catch (PDOException) {
            jsonError('A Vault Space with that name already exists.', 409);
        }

        jsonResponse([
            'space' => [
                'id' => (int) $db->lastInsertId(),
                'name' => substr($name, 0, 80),
                'memory_count' => 0,
            ],
        ], 201);
    }

    // PUT / PATCH /api/spaces/{id} (Rename Space)
    if (in_array($method, ['PUT', 'PATCH'], true) && $spaceId !== null) {
        $body = getJsonBody();
        $name = trim((string) ($body['name'] ?? ''));
        if ($name === '') {
            jsonError('New space name is required.', 422);
        }

        $stmt = $db->prepare('UPDATE vault_spaces SET name = ? WHERE id = ? AND user_id = ?');
        try {
            $stmt->execute([substr($name, 0, 80), $spaceId, $userId]);
        } catch (PDOException) {
            jsonError('Another Vault Space already uses that name.', 409);
        }

        jsonResponse(['message' => 'Vault Space renamed.', 'id' => $spaceId, 'name' => $name]);
    }

    // DELETE /api/spaces/{id} (Moves memories to fallback space before deleting)
    if ($method === 'DELETE' && $spaceId !== null) {
        $listStmt = $db->prepare('SELECT id FROM vault_spaces WHERE user_id = ? ORDER BY sort_order ASC, id ASC');
        $listStmt->execute([$userId]);
        $allIds = array_map(fn($r) => (int) $r['id'], $listStmt->fetchAll());

        if (count($allIds) <= 1) {
            jsonError('Cannot delete your last remaining Vault Space.', 422);
        }

        $fallbackId = null;
        foreach ($allIds as $id) {
            if ($id !== $spaceId) {
                $fallbackId = $id;
                break;
            }
        }

        $db->beginTransaction();
        $db->prepare('UPDATE memories SET space_id = ? WHERE space_id = ? AND user_id = ?')
            ->execute([$fallbackId, $spaceId, $userId]);
        $db->prepare('DELETE FROM vault_spaces WHERE id = ? AND user_id = ?')
            ->execute([$spaceId, $userId]);
        $db->commit();

        jsonResponse(['message' => 'Vault Space deleted.', 'reassignedToSpaceId' => $fallbackId]);
    }

    jsonError('Space endpoint not found.', 404);
}
