param([ValidateSet('start','stop')][string]$Mode='start',[string]$PiHost='nafees.local',[switch]$CheckOnly,[switch]$NonInteractive,[switch]$NoBrowser)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
$projectRoot=Split-Path $PSScriptRoot -Parent
Set-Location $projectRoot
function Heading($text){Write-Host '';Write-Host $text -ForegroundColor Cyan}
function Wait-User($text){if(-not $NonInteractive){[void](Read-Host $text)}}
function Helper-Python {
 foreach($candidate in @('.tools/bridge-test-venv/Scripts/python.exe','.tools/demo-venv/Scripts/python.exe')){if(Test-Path $candidate){return (Resolve-Path $candidate).Path}}
 throw 'Python connection environment missing. Run the documented first-time installation.'
}
function Show-Checks {
 $raw=& (Helper-Python) scripts/startup-status.py
 if($LASTEXITCODE -ne 0){throw 'Could not read the local receiver. Check .private/server-error.log.'}
 $report=$raw | ConvertFrom-Json
 Heading 'Connection checklist'
 foreach($check in $report.checks.PSObject.Properties){$label=if($check.Value){'PASS'}else{'WAIT'};$colour=if($check.Value){'Green'}else{'Yellow'};Write-Host ("  [{0}] {1}" -f $label,$check.Name) -ForegroundColor $colour}
 if(-not $report.checks.'IMU fresh'){Write-Host 'IMU: check BNO085 wiring/power. If initialization failed, unplug ESP32 USB for 10 seconds, reconnect, then Retry. Repeated failure needs hardware diagnosis.'}
 if(-not $report.checks.'Ultrasonic fresh'){Write-Host 'Ultrasonic: aim the probe at a stable surface in range, check trigger/echo wiring and keep the controller dry.'}
 if(-not $report.checks.'Recent RFID card scan'){Write-Host 'RFID: present the card, remove it and scan again. Reader connected alone does not prove a recent card scan.'}
 if(-not $report.checks.'Face and model results'){Write-Host 'Camera: sit facing the Pi camera with your full face visible. A working image with NO FACE has no valid fatigue score.'}
 if(-not $report.checks.'Fresh phone GPS on Pi'){Write-Host 'GPS: open current private pairing QR, Pair installed app, grant precise location, then Start outdoors. Waiting for a fresh fix means no new position yet.'}
 return $report
}
try {
 if($Mode -eq 'stop'){
  & (Join-Path $PSScriptRoot 'stop-synthetic.ps1')
  & (Join-Path $PSScriptRoot 'stop-system.ps1') -PiHost $PiHost
  Write-Host 'Project stopped. Pi remains powered; stop phone sharing manually.' -ForegroundColor Green
  exit 0
 }
 if($CheckOnly){$report=Show-Checks;if($report.all_ready){exit 0}else{exit 2}}
 Heading 'TRUCK TRACKING - GUIDED LOCAL START'
 Write-Host '1. Connect camera ribbon with the Pi powered off.'
 Write-Host '2. Connect ESP32/sensors to Pi USB, then power the Pi.'
 Write-Host '3. Turn on Galaxy hotspot (or the same Wi-Fi used by the Pi). Connect this laptop.'
 Write-Host '4. Keep the GPS phone, RFID card and camera ready.'
 while($true){
  try{$r=Invoke-WebRequest 'https://www.cloudflare.com/cdn-cgi/trace' -TimeoutSec 8 -UseBasicParsing;if($r.StatusCode -eq 200){break}}catch{}
  if($NonInteractive){throw 'Internet unavailable; connect Wi-Fi and run again.'}
  Wait-User 'Connect Wi-Fi/internet now, then press Enter to check again'
 }
 Write-Host 'Network internet check passed.' -ForegroundColor Green
 if(-not(Test-Path '.env') -or -not(Test-Path 'dist/server.cjs') -or -not(Test-Path '.tools/cloudflared.exe')){
  Heading 'Preparing local dependencies and receiver'
  & (Join-Path $PSScriptRoot 'setup.ps1')
  if($LASTEXITCODE -ne 0){throw 'Local setup failed.'}
 }
 if(-not(Test-Path 'output/synthetic-dist/index.html')){
  & node scripts/build-synthetic.mjs;if($LASTEXITCODE -ne 0){throw 'Demo build failed.'}
 }
 $bundledVideo=Join-Path $projectRoot '../../releases/demo/project-walkthrough.webm'
 if((Test-Path $bundledVideo)-and -not(Test-Path 'output/demo-recordings/project-walkthrough.webm')){New-Item -ItemType Directory -Force output/demo-recordings|Out-Null;Copy-Item -LiteralPath $bundledVideo -Destination output/demo-recordings/project-walkthrough.webm}
 & (Join-Path $PSScriptRoot 'start-synthetic.ps1') -NoBrowser
 Heading 'Starting the real receiver and checking the internet bridge'
 $reuse=$false
 if(Test-Path '.private/processes.json'){
  $saved=Get-Content '.private/processes.json' -Raw|ConvertFrom-Json
  $server=Get-Process -Id $saved.serverPid -ErrorAction SilentlyContinue
  $tunnel=Get-Process -Id $saved.tunnelPid -ErrorAction SilentlyContinue
  if($server -and $tunnel -and $server.StartTime.ToUniversalTime().Ticks -eq ([DateTimeOffset]$saved.serverStart).UtcDateTime.Ticks -and $tunnel.StartTime.ToUniversalTime().Ticks -eq ([DateTimeOffset]$saved.tunnelStart).UtcDateTime.Ticks){
   try{$h=Invoke-RestMethod ($saved.publicOrigin+'/truck-tracking/pi-gps/health.php') -TimeoutSec 8;$reuse=$h.status -eq 'ready'}catch{}
  }
  if(-not $reuse){& (Join-Path $PSScriptRoot 'stop.ps1')}
 }
 if(-not $reuse){& (Join-Path $PSScriptRoot 'run.ps1')}
 $localReady=$false
 for($i=0;$i -lt 30;$i++){try{$h=Invoke-RestMethod 'http://127.0.0.1:3000/truck-tracking/pi-gps/health.php';if($h.status -eq 'ready'){$localReady=$true;break}}catch{};Start-Sleep -Milliseconds 300}
 if(-not $localReady){throw 'Real local server did not become ready.'}
 if(-not $NoBrowser){Start-Process 'http://localhost:3000/truck-tracking/';Start-Process 'http://localhost:3001/truck-tracking/?recording=fatigue'}
 Heading 'Connecting the Pi and starting its installed project services'
 $piReady=$false
 while(-not $piReady){
  & (Helper-Python) scripts/use-local-receiver.py $PiHost
  $piReady=$LASTEXITCODE -eq 0
  if(-not $piReady){
   if($NonInteractive){throw 'Pi connection failed. Demo remains available on port 3001.'}
   $answer=Read-Host 'Check Pi power/network. Enter its IP to retry, R for hostname retry, or D to use demo only'
   if($answer -eq 'D'){Write-Host 'Demo ready only. Hardware startup is incomplete.' -ForegroundColor Yellow;exit 0}
   if($answer -and $answer -ne 'R'){$PiHost=$answer}
  }
 }
 @{mode='local';url='http://localhost:3000/truck-tracking'}|ConvertTo-Json|Set-Content .private/receiver-mode.json
 $pairingOpened=$false
 while($true){
  $report=Show-Checks
  if($report.all_ready){
   Heading 'READY - all connection checks passed'
   Write-Host 'Real dashboard: http://localhost:3000/truck-tracking/'
   Write-Host 'Demo and recordings: http://localhost:3001/truck-tracking/?recording=fatigue'
   Write-Host 'Keep the laptop awake and hotspot on. This window closes; servers continue running.'
   Write-Host 'To stop later, run the same batch file with: Truck-Tracking.bat stop'
   Start-Sleep -Seconds 2;exit 0
  }
  if($NonInteractive){Write-Host 'Servers started; one or more hardware checks are still pending.' -ForegroundColor Yellow;exit 2}
  if(-not $report.checks.'Fresh phone GPS on Pi' -and -not $pairingOpened -and -not $NoBrowser){Start-Process (Join-Path $projectRoot '.private/PHONE_PAIRING.html');$pairingOpened=$true}
  Write-Host 'Local password instructions: .private/ACCESS.md (private, keep off screen when presenting).'
  $choice=Read-Host 'After following the instructions: R = recheck, P = show private pairing, D = continue with demo only, Q = leave checks'
  switch($choice.ToUpperInvariant()){
   'P' {if(-not $NoBrowser){Start-Process (Join-Path $projectRoot '.private/PHONE_PAIRING.html')}}
   'D' {Write-Host 'Demo is ready; real sources with WAIT remain unavailable.' -ForegroundColor Yellow;exit 0}
   'Q' {Write-Host 'Checks left incomplete. Started services remain running.';exit 2}
  }
 }
}catch{
 Write-Host ('Startup needs attention: '+$_.Exception.Message) -ForegroundColor Red
 if(-not $NonInteractive){Wait-User 'Press Enter to close this window'}
 exit 1
}
