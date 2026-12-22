<?php
declare(strict_types=1);

function handleResurfacingRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $sub = $segments[1] ?? null;
    $action = $segments[2] ?? null;

    // GET /api/resurfacing
    if ($method === 'GET' && $sub === null) {
        $stmt = $db->prepare(
            'SELECT rp.*, m.title AS memory_title, m.image_url AS memory_image
             FROM resurfacing_prompts rp
             LEFT JOIN memories m ON m.id = rp.memory_id AND m.deleted_at IS NULL
             WHERE rp.user_id = ?
             ORDER BY rp.is_dismissed ASC, rp.is_snoozed ASC, rp.created_at DESC'
        );
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $prompts = array_map(fn($r) => [
            'id' => (string) $r['id'],
            'memoryId' => $r['memory_id'] !== null ? (string) $r['memory_id'] : null,
            'memoryTitle' => $r['memory_title'],
            'memoryImage' => $r['memory_image'],
            'kind' => $r['kind'],
            'text' => $r['prompt_text'],
            'meta' => $r['meta_text'],
            'targetRoute' => $r['target_route'],
            'isSnoozed' => (bool) $r['is_snoozed'],
            'isDismissed' => (bool) $r['is_dismissed'],
            'createdAt' => $r['created_at'],
        ], $rows);

        jsonResponse([
            'frequency' => $user['resurfacing_frequency'],
            'prompts' => $prompts,
        ]);
    }

    // POST /api/resurfacing/{id}/snooze | dismiss | restore
    if ($method === 'POST' && is_numeric($sub) && in_array($action, ['snooze', 'dismiss', 'restore'], true)) {
        $promptId = (int) $sub;

        if ($action === 'snooze') {
            $stmt = $db->prepare(
                'UPDATE resurfacing_prompts SET is_snoozed = 1, is_dismissed = 0 WHERE id = ? AND user_id = ?'
            );
        } elseif ($action === 'dismiss') {
            $stmt = $db->prepare(
                'UPDATE resurfacing_prompts SET is_dismissed = 1 WHERE id = ? AND user_id = ?'
            );
        } else {
            $stmt = $db->prepare(
                'UPDATE resurfacing_prompts SET is_snoozed = 0, is_dismissed = 0 WHERE id = ? AND user_id = ?'
            );
        }

        $stmt->execute([$promptId, $userId]);
        if ($stmt->rowCount() === 0) {
            // Confirm prompt exists for user (might already have same flag values)
            $check = $db->prepare('SELECT id FROM resurfacing_prompts WHERE id = ? AND user_id = ? LIMIT 1');
            $check->execute([$promptId, $userId]);
            if (!$check->fetchColumn()) {
                jsonError('Resurfacing prompt not found.', 404);
            }
        }

        jsonResponse(['message' => 'Prompt updated.', 'action' => $action, 'id' => (string) $promptId]);
    }

    jsonError('Resurfacing endpoint not found.', 404);
}
