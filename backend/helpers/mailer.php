<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\Exception as PHPMailerException;
use PHPMailer\PHPMailer\PHPMailer;

/**
 * Loads standalone PHPMailer from the project root (or backend/) without Composer.
 */
function loadPhpMailerClasses(): bool
{
    if (class_exists(PHPMailer::class, false)) {
        return true;
    }

    $candidates = [
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'PHPMailer' . DIRECTORY_SEPARATOR . 'src',
        dirname(__DIR__) . DIRECTORY_SEPARATOR . 'PHPMailer' . DIRECTORY_SEPARATOR . 'src',
        dirname(__DIR__, 3) . DIRECTORY_SEPARATOR . 'PHPMailer' . DIRECTORY_SEPARATOR . 'src',
    ];

    foreach ($candidates as $dir) {
        if (
            is_file($dir . DIRECTORY_SEPARATOR . 'Exception.php') &&
            is_file($dir . DIRECTORY_SEPARATOR . 'PHPMailer.php') &&
            is_file($dir . DIRECTORY_SEPARATOR . 'SMTP.php')
        ) {
            require_once $dir . DIRECTORY_SEPARATOR . 'Exception.php';
            require_once $dir . DIRECTORY_SEPARATOR . 'PHPMailer.php';
            require_once $dir . DIRECTORY_SEPARATOR . 'SMTP.php';
            return true;
        }
    }

    return false;
}

/**
 * Sends a branded WhatWasIT? 6-digit verification / recovery email via PHPMailer SMTP.
 *
 * @return array{sent: bool, error: ?string}
 */
function sendVaultCodeEmail(
    string $toEmail,
    string $subject,
    string $code,
    string $headline,
    ?string $recipientName = null
): array {
    $config = require __DIR__ . '/../config/env.php';
    $mailCfg = $config['mail'] ?? [];
    $fromAddress = (string) ($mailCfg['from_address'] ?? 'no-reply@whatwasit.app');
    $fromName = trim((string) ($mailCfg['from_name'] ?? 'WhatWasIT?')) ?: 'WhatWasIT?';
    $greeting = $recipientName ? "Hi {$recipientName}," : 'Hi there,';

    $safeGreeting = htmlspecialchars($greeting, ENT_QUOTES, 'UTF-8');
    $safeHeadline = htmlspecialchars($headline, ENT_QUOTES, 'UTF-8');
    $safeCode = htmlspecialchars($code, ENT_QUOTES, 'UTF-8');
    $safeFromName = htmlspecialchars($fromName, ENT_QUOTES, 'UTF-8');

    $htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:520px;margin:32px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;box-shadow:0 12px 30px -12px rgba(15,23,42,0.12);">
    <div style="background:linear-gradient(135deg,#1d4ed8,#4f46e5,#7c3aed);padding:24px 28px;color:#ffffff;">
      <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">WhatWasIT? <span style="opacity:0.85;font-weight:600;font-size:13px;">(Unsa Gani To?)</span></div>
      <div style="font-size:12px;opacity:0.85;margin-top:4px;">Personal Memory Vault Security</div>
    </div>
    <div style="padding:28px;">
      <p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#0f172a;">{$safeGreeting}</p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#475569;">{$safeHeadline}</p>
      <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:14px;padding:18px;text-align:center;margin-bottom:22px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Your 6-Digit Code</div>
        <div style="font-size:32px;font-weight:800;letter-spacing:0.25em;color:#1e1b4b;font-family:monospace;">{$safeCode}</div>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">This code expires in <strong>15 minutes</strong>. If you didn’t request this, you can safely ignore this email.</p>
    </div>
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;font-size:11px;color:#94a3b8;text-align:center;">
      Sent by {$safeFromName} · Offline-First Memory Vault
    </div>
  </div>
</body>
</html>
HTML;

    $plainBody = "{$greeting}\r\n\r\n"
        . "{$headline}\r\n\r\n"
        . "Your 6-digit code: {$code}\r\n"
        . "This code expires in 15 minutes.\r\n\r\n"
        . "— {$fromName}\r\n";

    if (loadPhpMailerClasses() && !empty($mailCfg['username']) && !empty($mailCfg['password'])) {
        $mail = new PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host = (string) ($mailCfg['host'] ?? 'smtp.gmail.com');
            $mail->SMTPAuth = true;
            $mail->Username = (string) $mailCfg['username'];
            $mail->Password = (string) $mailCfg['password'];

            $enc = strtolower((string) ($mailCfg['encryption'] ?? 'tls'));
            if ($enc === 'ssl' || $enc === 'smtps') {
                $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
            } else {
                $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            }

            $mail->Port = (int) ($mailCfg['port'] ?? 587);
            $mail->CharSet = PHPMailer::CHARSET_UTF8;

            $mail->setFrom($fromAddress, $fromName);
            $mail->addAddress($toEmail, $recipientName ?? '');

            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $htmlBody;
            $mail->AltBody = $plainBody;

            $mail->send();
            return ['sent' => true, 'error' => null];
        } catch (PHPMailerException $e) {
            error_log('[WhatWasIT? PHPMailer Error] ' . $e->getMessage());
            return ['sent' => false, 'error' => $e->getMessage()];
        } catch (Throwable $e) {
            error_log('[WhatWasIT? Mailer Error] ' . $e->getMessage());
            return ['sent' => false, 'error' => $e->getMessage()];
        }
    }

    // Fallback to native PHP mail() if PHPMailer or SMTP credentials aren't available
    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        "From: {$fromName} <{$fromAddress}>",
        "Reply-To: {$fromAddress}",
    ];
    $ok = @mail($toEmail, $subject, $plainBody, implode("\r\n", $headers));
    return ['sent' => $ok, 'error' => $ok ? null : 'PHP mail() failed'];
}
