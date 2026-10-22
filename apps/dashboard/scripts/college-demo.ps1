param([string]$PiHost='nafees.local',[switch]$NoBrowser)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
Set-Location (Split-Path $PSScriptRoot -Parent)
$receiverStateFile=Join-Path (Get-Location) '.private/receiver-mode.json'
if (Test-Path $receiverStateFile) {
 $receiverState=Get-Content $receiverStateFile -Raw | ConvertFrom-Json
 if ($receiverState.mode -eq 'hosted') {
  $hostedPython=Join-Path (Get-Location) '.tools/bridge-test-venv/Scripts/python.exe'
  if (-not (Test-Path $hostedPython)) {$hostedPython=Join-Path (Get-Location) '.tools/demo-venv/Scripts/python.exe'}
  if (-not (Test-Path $hostedPython)) {throw 'Python connection helper is missing. Prepare it before starting hosted services.'}
  & $hostedPython scripts/start-hosted.py $PiHost
  if ($LASTEXITCODE -ne 0) {throw 'Hosted startup incomplete. Pi receiver configuration was not replaced.'}
  $receiverState=Get-Content $receiverStateFile -Raw | ConvertFrom-Json
  if (-not $NoBrowser) {
   Start-Process ($receiverState.url+'/')
   Start-Process ($receiverState.url+'/pi-gps/')
  }
  return
 }
}
if (-not (Test-Path .env) -or -not (Test-Path dist/server.cjs) -or -not (Test-Path .tools/cloudflared.exe)) {
 Write-Host 'Preparing laptop dependencies and dashboard...'
 & (Join-Path $PSScriptRoot 'setup.ps1')
}
if (Test-Path .private/processes.json) {
 $demoState=Get-Content .private/processes.json -Raw | ConvertFrom-Json
 $serverProcess=Get-Process -Id $demoState.serverPid -ErrorAction SilentlyContinue
 $tunnelProcess=Get-Process -Id $demoState.tunnelPid -ErrorAction SilentlyContinue
 $serverMatches=$serverProcess -and $serverProcess.StartTime.ToUniversalTime().ToString('o') -eq $demoState.serverStart
 $tunnelMatches=$tunnelProcess -and $tunnelProcess.StartTime.ToUniversalTime().ToString('o') -eq $demoState.tunnelStart
 if (-not $serverMatches -or -not $tunnelMatches) { & (Join-Path $PSScriptRoot 'stop.ps1') }
}
if (-not (Test-Path .private/processes.json)) { & (Join-Path $PSScriptRoot 'run.ps1') }
$serverReady=$false
for ($attempt=0;$attempt -lt 30;$attempt++) {
 try { $health=Invoke-RestMethod 'http://127.0.0.1:3000/truck-tracking/pi-gps/health.php';if ($health.status -eq 'ready') {$serverReady=$true;break} } catch {}
 Start-Sleep -Milliseconds 500
}
if (-not $serverReady) {throw 'Laptop server not ready. Read .private/server-error.log.'}
$demoPython=Join-Path (Get-Location) '.tools/bridge-test-venv/Scripts/python.exe'
if (-not (Test-Path $demoPython)) {
 $demoPython=Join-Path (Get-Location) '.tools/demo-venv/Scripts/python.exe'
 if (-not (Test-Path $demoPython)) {
  $pythonCommand=Get-Command python -ErrorAction SilentlyContinue
  if (-not $pythonCommand) {throw 'Install Python 3.11+ for the Pi connection helper.'}
  & $pythonCommand.Source -m venv .tools/demo-venv
  if ($LASTEXITCODE -ne 0) {throw 'Python environment creation failed.'}
  & $demoPython -m pip install -r scripts/demo-requirements.txt
  if ($LASTEXITCODE -ne 0) {throw 'Pi helper dependency installation failed.'}
 }
}
Write-Host 'Connecting Pi and starting installed services...'
& $demoPython scripts/sync-pi-demo.py $PiHost
if ($LASTEXITCODE -ne 0) {throw 'Pi connection incomplete; laptop remains running. Check power/network/address.'}
& $demoPython scripts/check-demo.py
if ($LASTEXITCODE -ne 0) {throw 'Live Pi data check failed. See message above.'}
Write-Host 'Dashboard ready. GPS phone: scan current QR, Pair, then Start outdoors. Keep laptop awake.'
Write-Host 'Private dashboard password: .private/ACCESS.md. Stop phone sharing before shutdown.'
if (-not $NoBrowser) {
 Start-Process 'http://127.0.0.1:3000/truck-tracking/'
 Start-Process (Join-Path (Get-Location) '.private/PHONE_PAIRING.html')
 Start-Process (Join-Path (Get-Location) '.private/ACCESS.md')
}
