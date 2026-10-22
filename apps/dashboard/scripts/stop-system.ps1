param([string]$PiHost='nafees.local')
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$piStopped=$false
$localStopped=$false
try {
 $helperPython=Join-Path (Get-Location) '.tools/bridge-test-venv/Scripts/python.exe'
 if (-not (Test-Path $helperPython)) { $helperPython=Join-Path (Get-Location) '.tools/demo-venv/Scripts/python.exe' }
 if (-not (Test-Path $helperPython)) {
  $pythonCommand=Get-Command python -ErrorAction SilentlyContinue
  if (-not $pythonCommand) {throw 'Python helper unavailable; Pi services could not be stopped.'}
  $helperPython=$pythonCommand.Source
 }
 & $helperPython scripts/stop-pi-services.py $PiHost
 $piStopped=$LASTEXITCODE -eq 0
} catch {Write-Host $_.Exception.Message}
finally {
 try { & (Join-Path $PSScriptRoot 'stop.ps1');$localStopped=$true }
 catch {Write-Host ('Laptop stop failed: '+$_.Exception.Message)}
}
Write-Host 'Stop GPS sharing using the phone notification. The Pi stays powered on for the next start.'
if (-not $piStopped -or -not $localStopped) {throw 'Stop incomplete. Review the messages above; laptop cleanup was attempted even if the Pi was unreachable.'}
Write-Host 'Truck Tracking project services stopped.'
