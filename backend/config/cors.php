<?php
declare(strict_types=1);

function applyCorsHeaders(): void
{
    $config = require __DIR__ . '/env.php';
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($origin === 'null' || ($origin && in_array($origin, $config['cors_origins'], true))) {
        header("Access-Control-Allow-Origin: {$origin}");
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    } else {
        header('Access-Control-Allow-Origin: *');
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Expose-Headers: X-API-Version, X-Request-Id');
    header('Content-Type: application/json; charset=utf-8');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}
