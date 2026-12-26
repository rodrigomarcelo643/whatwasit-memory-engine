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
 * Locates the WhatWasIT? main app logo PNG for inline CID email embedding.
 */
function resolveBrandLogoPath(): ?string
{
    $candidates = [
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'src' . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'logo' . DIRECTORY_SEPARATOR . 'main_logo.png',
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'public' . DIRECTORY_SEPARATOR . 'icons' . DIRECTORY_SEPARATOR . 'icon-192.png',
        dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'dist' . DIRECTORY_SEPARATOR . 'icons' . DIRECTORY_SEPARATOR . 'icon-192.png',
    ];

    foreach ($candidates as $path) {
        if (is_file($path)) {
            return $path;
        }
    }

    return null;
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
    $safeFromName = htmlspecialchars($fromName, ENT_QUOTES, 'UTF-8');
    $safeEmail = htmlspecialchars($toEmail, ENT_QUOTES, 'UTF-8');

    $logoPath = resolveBrandLogoPath();
    $logoHtml = $logoPath
        ? '<td style="width:52px;vertical-align:middle;padding-right:14px;">'
            . '<img src="cid:whatwasit_logo" alt="WhatWasIT?" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;border:2px solid rgba(255,255,255,0.28);background:#ffffff;" />'
            . '</td>'
        : '';

    // Render individual crisp digit tiles for easy scanning on desktop & mobile
    $digitCells = '';
    foreach (str_split($code) as $ch) {
        $safeCh = htmlspecialchars($ch, ENT_QUOTES, 'UTF-8');
        $digitCells .= '<td style="padding:0 4px;">'
            . '<div style="width:42px;height:52px;line-height:52px;text-align:center;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;font-family:\'SFMono-Regular\',Consolas,\'Liberation Mono\',Menlo,monospace;font-size:26px;font-weight:800;color:#1e1b4b;box-shadow:0 2px 6px rgba(15,23,42,0.05);">'
            . $safeCh
            . '</div>'
            . '</td>';
    }

    $year = date('Y');
    $htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:20px;overflow:hidden;box-shadow:0 16px 38px -16px rgba(15,23,42,0.14);">
          <!-- Branded Header with Embedded Logo -->
          <tr>
            <td style="background:linear-gradient(135deg,#1d4ed8 0%,#4f46e5 55%,#7c3aed 100%);padding:24px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  {$logoHtml}
                  <td style="vertical-align:middle;">
                    <div style="font-size:21px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;line-height:1.2;">
                      WhatWasIT? <span style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.82);">(Unsa Gani To?)</span>
                    </div>
                    <div style="font-size:12px;font-weight:500;color:rgba(255,255,255,0.82);margin-top:3px;">
                      Personal Memory Vault Security
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:30px 28px 24px 28px;">
              <p style="margin:0 0 10px 0;font-size:16px;font-weight:700;color:#0f172a;">{$safeGreeting}</p>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.65;color:#475569;">{$safeHeadline}</p>

              <!-- 6-Digit Security Code Panel -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;margin-bottom:22px;">
                <tr>
                  <td align="center" style="padding:20px 14px 18px 14px;">
                    <div style="font-size:10px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#6366f1;margin-bottom:14px;">
                      Your 6-Digit Verification Code
                    </div>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                      <tr>
                        {$digitCells}
                      </tr>
                    </table>
                    <div style="margin-top:14px;font-size:11px;font-weight:600;color:#64748b;">
                      Expires in <strong style="color:#0f172a;">15 minutes</strong> · One-time use only
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fefce8;border:1px solid #fef08a;border-radius:12px;">
                <tr>
                  <td style="padding:12px 14px;font-size:12px;line-height:1.55;color:#713f12;">
                    <strong>Didn’t request this code?</strong> You can safely ignore this email — your WhatWasIT? account (<span style="color:#0f172a;font-weight:600;">{$safeEmail}</span>) remains secure.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Minimal Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <div style="font-size:11px;font-weight:600;color:#64748b;">
                {$safeFromName} · Offline-First Memory Vault
              </div>
              <div style="font-size:10px;color:#94a3b8;margin-top:4px;">
                © {$year} WhatWasIT? — Save now. Find it whenever you need it.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

    $plainBody = "{$greeting}\r\n\r\n"
        . "{$headline}\r\n\r\n"
        . "Your 6-digit code: {$code}\r\n"
        . "This code expires in 15 minutes.\r\n\r\n"
        . "If you didn't request this code, you can safely ignore this email.\r\n\r\n"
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

            if ($logoPath) {
                $mail->addEmbeddedImage($logoPath, 'whatwasit_logo', 'whatwasit-logo.png', 'base64', 'image/png');
            }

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
