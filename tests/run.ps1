# Runs the browser tests in Chrome or Edge without opening a window.
# Run:  powershell -ExecutionPolicy Bypass -File tests\run.ps1
# Add   -Only fees.html,loans.html   to test some pages only.

param([string]$Only = '')
$ErrorActionPreference = 'Stop'

$browser = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { Write-Output 'Install Chrome or Edge to run the tests.'; exit 2 }

$tmp = Join-Path $PSScriptRoot '.tmp'
[void][IO.Directory]::CreateDirectory($tmp)
$page = ([uri](Join-Path $PSScriptRoot 'index.html')).AbsoluteUri + "?only=$Only"
$out = Join-Path $tmp 'result.html'
$arguments = @('--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files', '--window-size=1400,1000',
  "--user-data-dir=`"$tmp\profile`"", '--virtual-time-budget=300000', '--dump-dom', "`"$page`"")
$run = Start-Process $browser $arguments -PassThru -NoNewWindow -RedirectStandardOutput $out -RedirectStandardError "$tmp\errors.log"
if (-not $run.WaitForExit(180000)) { $run.Kill(); Write-Output 'The tests took too long.'; exit 1 }

# The browser can hold the file open for a moment after it finishes.
$html = ''
for ($try = 0; $try -lt 40 -and $html -notmatch '</html>'; $try++) {
  $stream = New-Object IO.FileStream $out, 'Open', 'Read', 'ReadWrite'
  $html = (New-Object IO.StreamReader $stream, ([Text.Encoding]::UTF8)).ReadToEnd()
  $stream.Close()
  if ($html -notmatch '</html>') { Start-Sleep -Milliseconds 250 }
}
$results = [Net.WebUtility]::HtmlDecode([regex]::Match($html, '(?s)<pre id="results">(.*?)</pre>').Groups[1].Value)
$summary = [regex]::Match($html, '<p id="summary">(.*?)</p>').Groups[1].Value
Write-Output $results
Write-Output $summary
if ($summary -notmatch '^[1-9]\d* passed, 0 failed$') { exit 1 }
