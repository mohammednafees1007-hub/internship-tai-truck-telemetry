"""Explicit presentation cutover; hosted credentials are backed up only on the Pi."""
import json,sys,time,shlex
import httpx
from pi_connection import connect,ROOT
value=json.loads((ROOT/'.private/pi-config.json').read_text(encoding='utf-8-sig'))
with httpx.Client(timeout=8) as http:
    for attempt in range(12):
        try:
            r=http.get(value['public_origin']+value['base_path']+'/pi-gps/health.php');r.raise_for_status()
            if r.json().get('status')=='ready':break
        except (ValueError,httpx.HTTPError):pass
        time.sleep(2)
    else:raise SystemExit('Laptop public receiver is not ready; Pi configuration was not changed.')
client=connect(sys.argv[1] if len(sys.argv)>1 else None)
try:
    script="""from pathlib import Path
import json,sys,os
root=Path('/home/nafees/truck-laptop-bridge');path=root/'config.json'
current=json.loads(path.read_text());local=json.load(sys.stdin)
private=root/'.private';private.mkdir(mode=0o700,exist_ok=True);private.chmod(0o700)
def write(path,data):
 tmp=path.with_name(path.name+'.tmp')
 fd=os.open(tmp,os.O_WRONLY|os.O_CREAT|os.O_TRUNC,0o600)
 with os.fdopen(fd,'w') as f:json.dump(data,f);f.flush();os.fsync(f.fileno())
 tmp.chmod(0o600);os.replace(tmp,path)
if current.get('receiver_mode')=='hosted':write(private/'hosted-receiver.json',current)
current.update(local);current['receiver_mode']='local_demo';write(path,current)
print('Local presentation receiver configured. Hosted backup stays private on the Pi.')
"""
    stdin,out,err=client.exec_command('python3 -c '+shlex.quote(script),timeout=20)
    stdin.write(json.dumps(value));stdin.flush();stdin.channel.shutdown_write()
    output=out.read().decode()
    if out.channel.recv_exit_status():raise RuntimeError('Pi receiver update failed; inspect configuration privately.')
    print(output.strip())
    units='prototype-sensors.service prototype-camera.service prototype-dashboard.service truck-laptop-bridge.service'
    _,out,err=client.exec_command('systemctl --user enable --now '+units+' && systemctl --user restart truck-laptop-bridge.service && systemctl --user is-active '+units,timeout=35)
    states=out.read().decode().splitlines()
    if out.channel.recv_exit_status() or len(states)!=4 or any(s!='active' for s in states):raise RuntimeError('Some Pi services need attention.')
    (ROOT/'.private/receiver-mode.json').write_text(json.dumps({'mode':'local','url':'http://localhost:3000/truck-tracking'}),encoding='utf-8')
    print('All Pi project services active. Receiving on the laptop for this presentation.')
finally:client.close()
