"""Start the installed Pi stack without downloading or overwriting its hosted keys."""
import json,sys
from urllib.parse import urlparse
import httpx
from pi_connection import connect,ROOT
client=connect(sys.argv[1] if len(sys.argv)>1 else None)
try:
    inspect="python3 - <<'PY'\nimport json\nfrom pathlib import Path\nc=json.loads(Path('/home/nafees/truck-laptop-bridge/config.json').read_text())\nprint(json.dumps({k:c.get(k) for k in ['receiver_mode','public_origin','base_path']}))\nPY"
    _,out,err=client.exec_command(inspect,timeout=15)
    raw=out.read().decode()
    if out.channel.recv_exit_status():raise RuntimeError('Cannot inspect Pi receiver destination.')
    config=json.loads(raw)
    if config.get('receiver_mode')!='hosted':raise RuntimeError('Pi is not marked for hosted mode; no configuration was changed.')
    url=config['public_origin'].rstrip('/')+config['base_path'];config=None
    parsed=urlparse(url)
    if parsed.scheme!='https' or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:raise RuntimeError('Invalid hosted receiver URL.')
    with httpx.Client(timeout=15) as http:
        r=http.get(url+'/pi-gps/health.php');r.raise_for_status()
        if r.json().get('status')!='ready':raise RuntimeError('Hosted receiver is not ready.')
    units='prototype-sensors.service prototype-camera.service prototype-dashboard.service truck-laptop-bridge.service'
    _,out,err=client.exec_command('systemctl --user enable --now '+units+' && systemctl --user is-active '+units,timeout=35)
    statuses=out.read().decode().splitlines()
    if out.channel.recv_exit_status() or len(statuses)!=4 or any(v!='active' for v in statuses):raise RuntimeError('Pi services need checking.')
    code="python3 - <<'PY'\nimport json,urllib.request\nfor port in [8765,8766]:\n with urllib.request.urlopen('http://127.0.0.1:'+str(port)+'/health',timeout=8) as r:\n  body=json.load(r)\n  print(json.dumps({'service_port':port,'status':body.get('status'),'source_rates_hz':body.get('source_rates_hz')}))\nPY"
    _,out,err=client.exec_command(code,timeout=20)
    print(out.read().decode().strip())
    if out.channel.recv_exit_status():raise RuntimeError('Pi health check failed.')
    (ROOT/'.private').mkdir(exist_ok=True)
    (ROOT/'.private/receiver-mode.json').write_text(json.dumps({'mode':'hosted','url':url}),encoding='utf-8')
    print('Hosted project active: '+url)
    print('Private machine keys remain on the Pi. No laptop tunnel or key replacement is needed.')
    print('Phone GPS: sign into the website GPS setup page, pair, then press Start outdoors.')
finally:client.close()
