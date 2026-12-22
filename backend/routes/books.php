<?php
declare(strict_types=1);

function handleBookRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $userId = (int) $user['id'];
    $sub = $segments[1] ?? null;

    if (!is_numeric($sub)) {
        jsonError('Valid spaceId is required (e.g. /api/books/{spaceId}).', 400);
    }

    $spaceId = (int) $sub;

    // Verify space belongs to user
    $spaceStmt = $db->prepare('SELECT id, name FROM vault_spaces WHERE id = ? AND user_id = ? LIMIT 1');
    $spaceStmt->execute([$spaceId, $userId]);
    $space = $spaceStmt->fetch();
    if (!$space) {
        jsonError('Vault Space not found.', 404);
    }

    // GET /api/books/{spaceId}
    if ($method === 'GET') {
        $stmt = $db->prepare(
            'SELECT * FROM memory_books WHERE user_id = ? AND space_id = ? LIMIT 1'
        );
        $stmt->execute([$userId, $spaceId]);
        $book = $stmt->fetch();

        if (!$book) {
            jsonResponse([
                'book' => [
                    'spaceId' => $spaceId,
                    'spaceName' => $space['name'],
                    'title' => $space['name'] . ' Moments',
                    'subtitle' => 'My saved photos, finds, and notes from #' . $space['name'] . '.',
                    'authorName' => $user['display_name'],
                    'sequenceOrder' => 'chronological',
                    'customOrderIds' => [],
                    'excludedIds' => [],
                ],
            ]);
        }

        jsonResponse([
            'book' => [
                'id' => (int) $book['id'],
                'spaceId' => $spaceId,
                'spaceName' => $space['name'],
                'title' => $book['title'],
                'subtitle' => $book['subtitle'],
                'authorName' => $book['author_name'],
                'sequenceOrder' => $book['sequence_order'],
                'customOrderIds' => $book['custom_order_json'] ? json_decode($book['custom_order_json'], true) : [],
                'excludedIds' => $book['excluded_ids_json'] ? json_decode($book['excluded_ids_json'], true) : [],
                'updatedAt' => $book['updated_at'],
            ],
        ]);
    }

    // PUT / PATCH /api/books/{spaceId}
    if (in_array($method, ['PUT', 'PATCH'], true)) {
        $body = getJsonBody();
        $title = trim((string) ($body['title'] ?? ($space['name'] . ' Moments')));
        if ($title === '') {
            $title = $space['name'] . ' Moments';
        }
        $subtitle = trim((string) ($body['subtitle'] ?? ''));
        $authorName = trim((string) ($body['authorName'] ?? $user['display_name']));
        $sequenceOrder = in_array($body['sequenceOrder'] ?? '', ['chronological', 'newest', 'custom'], true)
            ? (string) $body['sequenceOrder']
            : 'chronological';

        $customOrderIds = is_array($body['customOrderIds'] ?? null)
            ? array_values(array_map('strval', $body['customOrderIds']))
            : [];
        $excludedIds = is_array($body['excludedIds'] ?? null)
            ? array_values(array_map('strval', $body['excludedIds']))
            : [];

        $stmt = $db->prepare(
            'INSERT INTO memory_books (user_id, space_id, title, subtitle, author_name, sequence_order, custom_order_json, excluded_ids_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               title = VALUES(title),
               subtitle = VALUES(subtitle),
               author_name = VALUES(author_name),
               sequence_order = VALUES(sequence_order),
               custom_order_json = VALUES(custom_order_json),
               excluded_ids_json = VALUES(excluded_ids_json)'
        );
        $stmt->execute([
            $userId,
            $spaceId,
            substr($title, 0, 160),
            substr($subtitle, 0, 255),
            substr($authorName, 0, 120),
            $sequenceOrder,
            json_encode($customOrderIds),
            json_encode($excludedIds),
        ]);

        jsonResponse([
            'book' => [
                'spaceId' => $spaceId,
                'spaceName' => $space['name'],
                'title' => substr($title, 0, 160),
                'subtitle' => substr($subtitle, 0, 255),
                'authorName' => substr($authorName, 0, 120),
                'sequenceOrder' => $sequenceOrder,
                'customOrderIds' => $customOrderIds,
                'excludedIds' => $excludedIds,
            ],
        ]);
    }

    jsonError('Book endpoint not found.', 404);
}
