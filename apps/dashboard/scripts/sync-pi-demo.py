"""Reconnect installed Pi services to the current laptop HTTPS receiver."""
import json,sys,time
import httpx
from pi_connection import connect,ROOT
config=ROOT/'.private/pi-config.json'
if not config.exists():raise SystemExit('Start the laptop server first.')
value=json.loads(config.read_text(encoding='utf-8-sig'))
with httpx.Client(timeout=8) as http:
 for attempt in range(12):
  try:
   health=http.get(value['public_origin']+value.get('base_path','/truck-tracking')+'/pi-gps/health.php');health.raise_for_status()
   if health.json().get('status')=='ready':break
  except (httpx.HTTPError,ValueError):pass
  time.sleep(2)
 else:raise SystemExit('Public HTTPS receiver not ready. Pi config unchanged; check laptop internet/tunnel.')
client=connect(sys.argv[1] if len(sys.argv)>1 and sys.argv[1] else None)
try:
 sftp=client.open_sftp();remote='/home/nafees/truck-laptop-bridge/config.json'
 with sftp.file(remote,'rb') as f:previous=f.read()
 installed=json.loads(previous)
 if installed.get('receiver_mode')=='hosted':
  url=installed['public_origin'].rstrip('/')+installed['base_path']
  (ROOT/'.private/receiver-mode.json').write_text(json.dumps({'mode':'hosted','url':url}),encoding='utf-8')
  sftp.close()
  raise SystemExit('Pi uses the hosted receiver. Its keys were preserved. Run Start-Truck-Tracking.bat again to use hosted mode.')
 installed.update(value)
 with sftp.file(remote+'.before-college','wb') as f:f.write(previous)
 sftp.chmod(remote+'.before-college',0o600)
 with sftp.file(remote+'.tmp','wb') as f:f.write(json.dumps(installed).encode('utf-8'))
 sftp.chmod(remote+'.tmp',0o600);sftp.posix_rename(remote+'.tmp',remote);sftp.close()
 units='prototype-sensors.service prototype-camera.service prototype-dashboard.service truck-laptop-bridge.service'
 _,out,err=client.exec_command('systemctl --user enable --now '+units+' && systemctl --user restart truck-laptop-bridge.service && systemctl --user is-active '+units,timeout=35)
 result=out.read().decode().strip().splitlines();code=out.channel.recv_exit_status()
 if code or len(result)!=4 or any(line!='active' for line in result):raise SystemExit('Pi startup needs attention; inspect systemctl status on Pi.')
 print('Pi sensor, camera, local dashboard and internet bridge active. Bridge uses current laptop HTTPS. No firmware flashed.')
finally:client.close()
