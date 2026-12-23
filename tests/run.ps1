# Runs the browser tests in Chrome or Edge without opening a window.
# Run:  powershell -ExecutionPolicy Bypass -File tests\run.ps1
# Add   -Only fees.html,loans.html   to test some pages only.
# Add   -Parts 1   to use one browser instead of three at the same time.

param([string]$Only = '', [int]$Parts = 3)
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
$runs = foreach ($part in 1..$Parts) {
  # Each browser has its own profile, so saved settings in one cannot affect another.
  $page = ([uri](Join-Path $PSScriptRoot 'index.html')).AbsoluteUri + "?only=$Only&part=$part/$Parts"
  $out = Join-Path $tmp "result-$part.html"
  $arguments = @('--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files', '--window-size=1400,1000',
    "--user-data-dir=`"$tmp\profile-$part`"", '--virtual-time-budget=300000', '--dump-dom', "`"$page`"")
  @{ out = $out; process = (Start-Process $browser $arguments -PassThru -NoNewWindow -RedirectStandardOutput $out -RedirectStandardError "$tmp\errors-$part.log") }
}

$passed = 0; $failed = 0; $broken = $false
foreach ($run in $runs) {
  if (-not $run.process.WaitForExit(180000)) { $run.process.Kill(); Write-Output 'The tests took too long.'; $broken = $true; continue }
  # The browser can hold the file open for a moment after it finishes.
  $html = ''
  for ($try = 0; $try -lt 40 -and $html -notmatch '</html>'; $try++) {
    $stream = New-Object IO.FileStream $run.out, 'Open', 'Read', 'ReadWrite'
    $html = (New-Object IO.StreamReader $stream, ([Text.Encoding]::UTF8)).ReadToEnd()
    $stream.Close()
    if ($html -notmatch '</html>') { Start-Sleep -Milliseconds 250 }
  }
  $results = [Net.WebUtility]::HtmlDecode([regex]::Match($html, '(?s)<pre id="results">(.*?)</pre>').Groups[1].Value)
  if ($results) { Write-Output $results }
  if ($html -match '<p id="summary">(\d+) passed, (\d+) failed</p>') { $passed += [int]$Matches[1]; $failed += [int]$Matches[2] }
  else { Write-Output 'One browser did not finish its tests.'; $broken = $true }
}
Write-Output "$passed passed, $failed failed"
if ($broken -or $failed -or -not $passed) { exit 1 }
