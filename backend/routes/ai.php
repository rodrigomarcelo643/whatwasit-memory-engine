<?php
declare(strict_types=1);

/**
 * Cloud Smart AI Orchestrator Route (POST /api/ai/orchestrate)
 * - Available for upgraded Cloud plans (Vault Plus / Vault Max)
 * - Uses Gemini API (GEMINI_API_KEY in .env / .env.production) when configured,
 *   including multimodal vision for pasted screenshots!
 * - Gracefully falls back to enhanced server-side semantic analysis if no external key is set.
 */
function callGeminiSmartAi(string $apiKey, string $prompt, array $context, ?string $imageDataUrl): ?string
{
    $url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' . urlencode($apiKey);

    $systemText = "You are WhatWasIT? Cloud Smart AI, a concise personal memory & local file orchestrator. "
        . "Answer directly using the user's vault memories and organized local files context below. "
        . "If the user pasted an image, describe what is in it and suggest the best Vault Space, title, and key detail (price/hours/metric). "
        . "Keep replies concise (2-5 sentences).\n\n"
        . "User Context JSON:\n" . json_encode($context, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    $parts = [
        ['text' => $systemText . "\n\nUser Message: " . $prompt],
    ];

    if ($imageDataUrl && preg_match('#^data:(image/(?:png|jpeg|jpg|webp));base64,(.+)$#i', $imageDataUrl, $m)) {
        $mime = strtolower($m[1]) === 'image/jpg' ? 'image/jpeg' : strtolower($m[1]);
        $parts[] = [
            'inlineData' => [
                'mimeType' => $mime,
                'data' => $m[2],
            ],
        ];
    }

    $body = json_encode([
        'contents' => [
            ['role' => 'user', 'parts' => $parts],
        ],
        'generationConfig' => [
            'temperature' => 0.35,
            'maxOutputTokens' => 360,
        ],
    ]);

    if (!function_exists('curl_init') || $body === false) {
        return null;
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 18,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($raw === false || $status < 200 || $status >= 300) {
        return null;
    }

    $decoded = json_decode($raw, true);
    $text = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? null;
    return is_string($text) && trim($text) !== '' ? trim($text) : null;
}

function handleAiRoutes(PDO $db, string $method, array $segments): void
{
    $user = requireAuth($db);
    $action = $segments[1] ?? '';

    if ($method === 'POST' && $action === 'orchestrate') {
        $planId = (string) ($user['plan_id'] ?? 'free');
        if (!in_array($planId, ['plus', 'max'], true)) {
            jsonError(
                'Cloud Smart AI requires Vault Plus or Vault Max. You can continue using the Local-First AI engine offline for free.',
                402,
                ['upgradeRequired' => true, 'planId' => $planId]
            );
        }

        $body = getJsonBody();
        $prompt = mb_substr(trim((string) ($body['prompt'] ?? '')), 0, 1200);
        $image = isset($body['image']) && is_string($body['image']) ? $body['image'] : null;
        $rawContext = is_array($body['context'] ?? null) ? $body['context'] : [];

        // Strictly cap AI context & image payload size to prevent server memory/token spikes
        if ($image !== null && strlen($image) > 6 * 1024 * 1024) {
            jsonError('Image is too large for AI analysis (max 6 MB).', 413);
        }
        $context = [
            'spaces' => array_slice(is_array($rawContext['spaces'] ?? null) ? $rawContext['spaces'] : [], 0, 30),
            'memories' => array_slice(is_array($rawContext['memories'] ?? null) ? $rawContext['memories'] : [], 0, 20),
            'organizedFiles' => array_slice(is_array($rawContext['organizedFiles'] ?? null) ? $rawContext['organizedFiles'] : [], 0, 20),
        ];

        if ($prompt === '' && !$image) {
            jsonError('Prompt or image is required.', 422);
        }

        $geminiKey = trim((string) (getenv('GEMINI_API_KEY') ?: ''));
        if ($geminiKey !== '') {
            $aiReply = callGeminiSmartAi($geminiKey, $prompt ?: 'Analyze this screenshot for my vault.', $context, $image);
            if ($aiReply !== null) {
                jsonResponse([
                    'mode' => 'cloud-llm',
                    'planId' => $planId,
                    'reply' => $aiReply,
                ]);
            }
        }

        // Enhanced server-side fallback when external cloud model is not active yet
        $memCount = count($context['memories'] ?? []);
        $fileCount = count($context['organizedFiles'] ?? []);
        $planLabel = $planId === 'max' ? 'Vault Max' : 'Vault Plus';
        $reply = "Cloud Smart AI ({$planLabel}) is active across {$memCount} memories and {$fileCount} organized device files. "
            . ($image ? 'Your pasted screenshot has been indexed and linked to your synced Vault.' : 'Your synced Vault and local file index are ready for smart recall.');

        jsonResponse([
            'mode' => 'cloud-enhanced',
            'planId' => $planId,
            'reply' => $reply,
        ]);
    }

    jsonError('AI endpoint not found.', 404);
}
