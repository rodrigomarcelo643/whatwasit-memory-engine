<#
.SYNOPSIS
  WhatWasIT? (Unsa Gani To?) — Native Windows Floating Capture Popup Bridge
  Runs in the background on Windows. Whenever you press Win+Shift+S or PrtScn
  inside ANY external app (TikTok, Facebook, Instagram, Chrome, VS Code, etc.),
  a sleek always-on-top Windows popup appears RIGHT ON THAT SCREEN so you can
  preview, pick a Vault Space, add a note, and Save to Vault in 1 click — without
  ever switching back to the browser!

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\whatwasit-bridge.ps1 -ApiUrl "http://localhost/whatwasit-app/backend/api" -Token "YOUR_BEARER_TOKEN"
#>

param(
    [Parameter(Mandatory = $true)]
    [string]$ApiUrl,

    [Parameter(Mandatory = $true)]
    [string]$Token,

    [string]$DefaultSpace = "Personal",
    [int]$PollIntervalMs = 900
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

# Win32 helper to detect which installed desktop app was active when you took the screenshot
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class ActiveWindowHelper {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    public static string GetActiveTitle() {
        IntPtr hwnd = GetForegroundWindow();
        if (hwnd == IntPtr.Zero) return "";
        StringBuilder sb = new StringBuilder(256);
        GetWindowText(hwnd, sb, sb.Capacity);
        return sb.ToString();
    }
}
"@

function Detect-SourcePlatform([string]$windowTitle) {
    $lower = $windowTitle.ToLowerInvariant()
    if ($lower.Contains("tiktok")) { return "TikTok Screenshot" }
    if ($lower.Contains("facebook")) { return "Facebook Screenshot" }
    if ($lower.Contains("instagram")) { return "Instagram Screenshot" }
    if ($lower.Contains("youtube")) { return "YouTube Screenshot" }
    if ($lower.Contains("messenger") -or $lower.Contains("discord") -or $lower.Contains("slack")) { return "Chat / Messenger" }
    if ($lower.Contains("chrome") -or $lower.Contains("edge") -or $lower.Contains("firefox") -or $lower.Contains("brave")) { return "Browser Screenshot" }
    return "Snipping Tool (Desktop)"
}

# Persist ignored / already-saved screenshot hashes on disk so they never re-trigger
$stateDir = Join-Path $env:APPDATA "WhatWasIT"
if (-not (Test-Path $stateDir)) { New-Item -ItemType Directory -Force -Path $stateDir | Out-Null }
$handledFile = Join-Path $stateDir "handled_hashes.txt"
$handledHashes = New-Object 'System.Collections.Generic.HashSet[string]'
if (Test-Path $handledFile) {
    Get-Content $handledFile | ForEach-Object { if ($_.Trim()) { [void]$handledHashes.Add($_.Trim()) } }
}

function Remember-HandledHash([string]$h) {
    if ($handledHashes.Add($h)) {
        Add-Content -Path $handledFile -Value $h
    }
}

$endpoint = $ApiUrl.TrimEnd('/') + "/memories"
$spacesEndpoint = $ApiUrl.TrimEnd('/') + "/spaces"

# Fetch user's live Vault Spaces from the Pure PHP backend (with fallback)
$vaultSpaces = @("Shopping", "OJT Tracker", "Places", "Learning", "Food", "Fitness", "Ideas", "Personal")
try {
    $spaceResp = Invoke-RestMethod -Uri $spacesEndpoint -Method Get -Headers @{ "Authorization" = "Bearer $Token" }
    if ($spaceResp.ok -and $spaceResp.spaces.Count -gt 0) {
        $vaultSpaces = @($spaceResp.spaces | ForEach-Object { $_.name })
    }
} catch {
    # Fallback to default starter spaces
}

# Native Windows System Tray icon
$trayIcon = New-Object System.Windows.Forms.NotifyIcon
$trayIcon.Icon = [System.Drawing.SystemIcons]::Application
$trayIcon.Visible = $true
$trayIcon.Text = "WhatWasIT? — Listening for Screenshots (Win+Shift+S / PrtScn)"

function Show-SaveOnScreenPopup {
    param(
        [System.Drawing.Image]$Image,
        [byte[]]$PngBytes,
        [string]$SuggestedTitle,
        [string]$SourcePlatform
    )

    $form = New-Object System.Windows.Forms.Form
    $form.Text = "WhatWasIT? — Save Screenshot to Vault"
    $form.Size = New-Object System.Drawing.Size(430, 440)
    $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedDialog
    $form.MaximizeBox = $false
    $form.MinimizeBox = $false
    $form.TopMost = $true
    $form.BackColor = [System.Drawing.Color]::White
    $form.Font = New-Object System.Drawing.Font("Segoe UI", 9.5)

    # Position cleanly in the bottom-right corner on top of whatever external app is open
    $workArea = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
    $form.Location = New-Object System.Drawing.Point(
        ($workArea.Right - $form.Width - 20),
        ($workArea.Bottom - $form.Height - 20)
    )

    # Header bar
    $header = New-Object System.Windows.Forms.Panel
    $header.Dock = [System.Windows.Forms.DockStyle]::Top
    $header.Height = 46
    $header.BackColor = [System.Drawing.Color]::FromArgb(79, 70, 229)

    $headerLbl = New-Object System.Windows.Forms.Label
    $headerLbl.Text = "WhatWasIT?  —  Screenshot Captured"
    $headerLbl.ForeColor = [System.Drawing.Color]::White
    $headerLbl.Font = New-Object System.Drawing.Font("Segoe UI", 10.5, [System.Drawing.FontStyle]::Bold)
    $headerLbl.AutoSize = $true
    $headerLbl.Location = New-Object System.Drawing.Point(14, 13)
    $header.Controls.Add($headerLbl)
    $form.Controls.Add($header)

    # Preview thumbnail
    $pic = New-Object System.Windows.Forms.PictureBox
    $pic.Location = New-Object System.Drawing.Point(16, 58)
    $pic.Size = New-Object System.Drawing.Size(382, 136)
    $pic.SizeMode = [System.Windows.Forms.PictureBoxSizeMode]::Zoom
    $pic.BackColor = [System.Drawing.Color]::FromArgb(15, 23, 42)
    $pic.Image = $Image
    $form.Controls.Add($pic)

    # Title input
    $lblTitle = New-Object System.Windows.Forms.Label
    $lblTitle.Text = "Title"
    $lblTitle.Location = New-Object System.Drawing.Point(16, 204)
    $lblTitle.AutoSize = $true
    $form.Controls.Add($lblTitle)

    $txtTitle = New-Object System.Windows.Forms.TextBox
    $txtTitle.Location = New-Object System.Drawing.Point(16, 224)
    $txtTitle.Size = New-Object System.Drawing.Size(382, 26)
    $txtTitle.Text = $SuggestedTitle
    $form.Controls.Add($txtTitle)

    # Vault Space selector
    $lblSpace = New-Object System.Windows.Forms.Label
    $lblSpace.Text = "Vault Space"
    $lblSpace.Location = New-Object System.Drawing.Point(16, 258)
    $lblSpace.AutoSize = $true
    $form.Controls.Add($lblSpace)

    $cmbSpace = New-Object System.Windows.Forms.ComboBox
    $cmbSpace.Location = New-Object System.Drawing.Point(16, 278)
    $cmbSpace.Size = New-Object System.Drawing.Size(184, 26)
    $cmbSpace.DropDownStyle = [System.Windows.Forms.ComboBoxStyle]::DropDownList
    foreach ($sp in $vaultSpaces) { [void]$cmbSpace.Items.Add($sp) }
    $idx = $cmbSpace.Items.IndexOf($DefaultSpace)
    $cmbSpace.SelectedIndex = if ($idx -ge 0) { $idx } else { 0 }
    $form.Controls.Add($cmbSpace)

    # Source display
    $lblSrc = New-Object System.Windows.Forms.Label
    $lblSrc.Text = "Detected Source"
    $lblSrc.Location = New-Object System.Drawing.Point(214, 258)
    $lblSrc.AutoSize = $true
    $form.Controls.Add($lblSrc)

    $txtSrc = New-Object System.Windows.Forms.TextBox
    $txtSrc.Location = New-Object System.Drawing.Point(214, 278)
    $txtSrc.Size = New-Object System.Drawing.Size(184, 26)
    $txtSrc.Text = $SourcePlatform
    $form.Controls.Add($txtSrc)

    # Quick Note
    $lblNote = New-Object System.Windows.Forms.Label
    $lblNote.Text = "Quick Note (optional)"
    $lblNote.Location = New-Object System.Drawing.Point(16, 312)
    $lblNote.AutoSize = $true
    $form.Controls.Add($lblNote)

    $txtNote = New-Object System.Windows.Forms.TextBox
    $txtNote.Location = New-Object System.Drawing.Point(16, 332)
    $txtNote.Size = New-Object System.Drawing.Size(382, 26)
    $form.Controls.Add($txtNote)

    # Buttons
    $btnIgnore = New-Object System.Windows.Forms.Button
    $btnIgnore.Text = "Ignore"
    $btnIgnore.Location = New-Object System.Drawing.Point(16, 368)
    $btnIgnore.Size = New-Object System.Drawing.Size(120, 32)
    $btnIgnore.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
    $form.Controls.Add($btnIgnore)

    $btnSave = New-Object System.Windows.Forms.Button
    $btnSave.Text = "Save to Vault"
    $btnSave.Location = New-Object System.Drawing.Point(148, 368)
    $btnSave.Size = New-Object System.Drawing.Size(250, 32)
    $btnSave.BackColor = [System.Drawing.Color]::FromArgb(79, 70, 229)
    $btnSave.ForeColor = [System.Drawing.Color]::White
    $btnSave.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $btnSave.Font = New-Object System.Drawing.Font("Segoe UI", 9.5, [System.Drawing.FontStyle]::Bold)
    $btnSave.DialogResult = [System.Windows.Forms.DialogResult]::OK
    $form.Controls.Add($btnSave)

    $form.AcceptButton = $btnSave
    $form.CancelButton = $btnIgnore

    $dialogResult = $form.ShowDialog()
    $out = $null
    if ($dialogResult -eq [System.Windows.Forms.DialogResult]::OK) {
        $out = @{
            title    = if ($txtTitle.Text.Trim()) { $txtTitle.Text.Trim() } else { $SuggestedTitle }
            category = [string]$cmbSpace.SelectedItem
            source   = if ($txtSrc.Text.Trim()) { $txtSrc.Text.Trim() } else { $SourcePlatform }
            notes    = $txtNote.Text.Trim()
        }
    }
    $form.Dispose()
    return $out
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  WhatWasIT? Native Windows Popup Bridge — ACTIVE" -ForegroundColor Green
Write-Host "  Take a screenshot (Win+Shift+S / PrtScn) in ANY app and" -ForegroundColor Gray
Write-Host "  the Save-to-Vault popup will appear right on that screen!" -ForegroundColor Gray
Write-Host "  Target: $endpoint" -ForegroundColor DarkGray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

while ($true) {
    try {
        if ([System.Windows.Forms.Clipboard]::ContainsImage()) {
            $img = [System.Windows.Forms.Clipboard]::GetImage()
            if ($null -ne $img) {
                $ms = New-Object System.IO.MemoryStream
                $img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
                $bytes = $ms.ToArray()
                $ms.Dispose()

                $sha = [System.Security.Cryptography.SHA256]::Create()
                $hash = [System.BitConverter]::ToString($sha.ComputeHash($bytes)).Replace("-", "")
                $sha.Dispose()

                if ($bytes.Length -gt 0 -and -not $handledHashes.Contains($hash)) {
                    Remember-HandledHash $hash
                    $activeTitle = [ActiveWindowHelper]::GetActiveTitle()
                    $source = Detect-SourcePlatform $activeTitle
                    $stamp = (Get-Date).ToString("MMM dd, hh:mm tt")
                    $suggestedTitle = if ($activeTitle -and $activeTitle -notmatch "Snipping Tool|Screen Snipping") {
                        $activeTitle.Substring(0, [Math]::Min(80, $activeTitle.Length))
                    } else {
                        "Desktop Snip — $stamp"
                    }

                    # Show always-on-top Save popup RIGHT ON TOP OF THE ACTIVE EXTERNAL APP!
                    $choice = Show-SaveOnScreenPopup -Image $img -PngBytes $bytes -SuggestedTitle $suggestedTitle -SourcePlatform $source
                    $img.Dispose()

                    if ($null -ne $choice) {
                        $base64 = "data:image/png;base64," + [System.Convert]::ToBase64String($bytes)
                        $payload = @{
                            title    = $choice.title
                            category = $choice.category
                            source   = $choice.source
                            notes    = if ($choice.notes) { $choice.notes } else { "Captured via WhatWasIT? Windows Overlay." }
                            image    = $base64
                        } | ConvertTo-Json -Depth 3

                        $headers = @{
                            "Authorization" = "Bearer $Token"
                            "Content-Type"  = "application/json"
                        }

                        $resp = Invoke-RestMethod -Uri $endpoint -Method Post -Headers $headers -Body $payload
                        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Saved to Vault: $($choice.title) -> #$($choice.category)" -ForegroundColor Green
                        $trayIcon.BalloonTipTitle = "Saved to WhatWasIT? Vault"
                        $trayIcon.BalloonTipText = "$($choice.title) (#$($choice.category))"
                        $trayIcon.ShowBalloonTip(2500)
                    } else {
                        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Ignored screenshot (remembered)." -ForegroundColor DarkGray
                    }
                } else {
                    $img.Dispose()
                }
            }
        }
    } catch {
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Warning: $($_.Exception.Message)" -ForegroundColor Yellow
    }

    Start-Sleep -Milliseconds $PollIntervalMs
}
