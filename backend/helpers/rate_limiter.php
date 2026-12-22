<?php
declare(strict_types=1);

/**
 * File-backed sliding-window rate limiter with atomic file locks (flock).
 * Protects auth endpoints against brute-force attacks and general endpoints against scraping/DoS.
 */
function enforceRateLimit(string $bucket, int $maxRequests, int $windowSeconds = 60): void
{
    $ip = getClientIp();
    $dir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'ratelimit';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }

    $key = hash('sha256', $bucket . '|' . $ip);
    $file = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    $now = time();
    $cutoff = $now - $windowSeconds;

    $fp = @fopen($file, 'c+');
    if (!$fp) {
        return; // Fail open only if filesystem is unwritable
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return;
    }

    $raw = stream_get_contents($fp);
    $timestamps = $raw ? json_decode($raw, true) : [];
    if (!is_array($timestamps)) {
        $timestamps = [];
    }

    // Keep only timestamps within the active sliding window
    $timestamps = array_values(array_filter(
        $timestamps,
        static fn($ts): bool => is_int($ts) && $ts > $cutoff
    ));

    $count = count($timestamps);
    $remaining = max(0, $maxRequests - $count - 1);
    $resetAt = $count > 0 ? ($timestamps[0] + $windowSeconds) : ($now + $windowSeconds);

    header('X-RateLimit-Limit: ' . $maxRequests);
    header('X-RateLimit-Remaining: ' . $remaining);
    header('X-RateLimit-Reset: ' . $resetAt);

    if ($count >= $maxRequests) {
        $retryAfter = max(1, $resetAt - $now);
        flock($fp, LOCK_UN);
        fclose($fp);
        header('Retry-After: ' . $retryAfter);
        jsonError("Too many requests. Please retry in {$retryAfter} seconds.", 429, [
            'retryAfter' => $retryAfter,
        ]);
    }

    $timestamps[] = $now;
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($timestamps));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}
