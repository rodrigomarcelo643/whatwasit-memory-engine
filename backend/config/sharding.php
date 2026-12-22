<?php
declare(strict_types=1);

/**
 * Deterministic Horizontal Sharding Router for WhatWasIT? Memory Vaults.
 *
 * - Default (XAMPP / single Hostinger DB): routes all users to Shard 0 (`DB_*`).
 * - Horizontal scale-out: define `DB_SHARDS_JSON` in `.env.production` as a JSON array
 *   of shard DSN configs: [{"host":"...","port":"3306","name":"...","user":"...","pass":"..."}, ...]
 *   and users are deterministically routed via `userId % shardCount`.
 */
function getShardConfigs(): array
{
    static $shards = null;
    if ($shards !== null) {
        return $shards;
    }

    $rawJson = trim((string) (getenv('DB_SHARDS_JSON') ?: ''));
    if ($rawJson !== '') {
        $decoded = json_decode($rawJson, true);
        if (is_array($decoded) && count($decoded) > 0) {
            $shards = array_values($decoded);
            return $shards;
        }
    }

    $config = require __DIR__ . '/env.php';
    $shards = [$config['db']];
    return $shards;
}

function getShardIndexForUser(int $userId): int
{
    $count = count(getShardConfigs());
    if ($count <= 1) {
        return 0;
    }
    return abs($userId) % $count;
}

function getShardForUser(int $userId): PDO
{
    static $pool = [];
    $index = getShardIndexForUser($userId);
    header('X-Vault-Shard: shard-' . $index);

    if ($index === 0) {
        return getDb();
    }

    if (isset($pool[$index])) {
        return $pool[$index];
    }

    $shards = getShardConfigs();
    $db = $shards[$index];
    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        $db['host'] ?? '127.0.0.1',
        $db['port'] ?? '3306',
        $db['name'] ?? 'whatwasit_db',
        $db['charset'] ?? 'utf8mb4'
    );

    $pool[$index] = new PDO($dsn, (string) ($db['user'] ?? 'root'), (string) ($db['pass'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pool[$index];
}

function getShardTopology(): array
{
    $shards = getShardConfigs();
    return [
        'mode' => count($shards) > 1 ? 'sharded' : 'single-shard',
        'shardCount' => count($shards),
    ];
}
