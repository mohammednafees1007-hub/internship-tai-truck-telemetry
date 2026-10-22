"""Project lifecycle for the desktop controller. No credentials are embedded."""
from pathlib import Path
import json,os,subprocess,socket,time,base64
import httpx
from pi_connection import connect,ROOT

HIDDEN=getattr(subprocess,'CREATE_NO_WINDOW',0)
UNITS='truck-laptop-bridge.service prototype-dashboard.service prototype-camera.service prototype-sensors.service'
PROFILE=ROOT/'.private/project-browser'

def run_script(name,emit,*args):
    process=subprocess.Popen(['powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',str(ROOT/'scripts'/name),*args],cwd=ROOT,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,encoding='utf-8',errors='replace',creationflags=HIDDEN)
    for line in process.stdout:
        if line.strip():emit(line.rstrip())
    if process.wait():raise RuntimeError(f'{name} failed. Read the details above; the project may be partially running.')

def snapshot():
    try:
        env=dict(line.split('=',1) for line in (ROOT/'.env').read_text(encoding='utf-8-sig').splitlines() if '=' in line and not line.startswith('#'))
        base='http://127.0.0.1:'+env.get('PORT','3000')+env.get('APP_BASE_PATH','/truck-tracking')
        with httpx.Client(timeout=2) as http:
            login=http.post(base+'/login',data={'password':env['BROWSER_PASSWORD']})
            if login.status_code!=302:return {'dashboard':'Login unavailable'}
            r=http.get(base+'/api/pi/latest');r.raise_for_status();latest=r.json().get('latest') or {}
            return {'dashboard':'Running','pi':latest.get('transport_status','Waiting'),'imu':latest.get('imu',{}).get('status','Waiting'),'ultrasonic':latest.get('fuel',{}).get('status','Waiting'),'rfid':latest.get('rfid',{}).get('status','Waiting'),'camera':latest.get('camera',{}).get('status','Waiting'),'gps':latest.get('gps',{}).get('status','Waiting')}
    except (OSError,ValueError,KeyError,httpx.HTTPError):return {'dashboard':'Off / unavailable'}

def open_project_browser(emit):
    candidates=[Path(os.environ.get('ProgramFiles(x86)','C:/Program Files (x86)'))/'Microsoft/Edge/Application/msedge.exe',Path(os.environ.get('ProgramFiles','C:/Program Files'))/'Google/Chrome/Application/chrome.exe']
    browser=next((p for p in candidates if p.exists()),None)
    if not browser:
        emit('Open http://localhost:3000/truck-tracking/ manually. No supported dedicated browser found.');return
    PROFILE.mkdir(parents=True,exist_ok=True)
    urls=['http://localhost:3000/truck-tracking/']
    pairing=ROOT/'.private/PHONE_PAIRING.html'
    if pairing.exists():urls.append(pairing.as_uri())
    subprocess.Popen([str(browser),'--user-data-dir='+str(PROFILE),'--no-first-run','--no-default-browser-check','--new-window',*urls],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=HIDDEN)
    emit('Opened the project dashboard and current private phone pairing page.')

def close_project_browser(emit):
    # Only browsers carrying this dedicated profile argument belong to this launcher.
    escaped=str(PROFILE).replace("'","''")
    script="$profileArgument='--user-data-dir="+escaped+"'; Get-CimInstance Win32_Process | Where-Object { $_.Name -in @('msedge.exe','chrome.exe') -and $_.CommandLine -and $_.CommandLine.Contains($profileArgument) } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }"
    encoded=base64.b64encode(script.encode('utf-16le')).decode()
    result=subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-EncodedCommand',encoded],capture_output=True,creationflags=HIDDEN,timeout=25)
    if result.returncode:raise RuntimeError('Could not close the dedicated project browser.')
    emit('Closed project browser windows. Other browser profiles were left alone.')

def start_project(emit,host='nafees.local',open_browser=True):
    emit('Starting receiver, internet link and Pi services...')
    run_script('college-demo.ps1',emit,'-PiHost',host,'-NoBrowser')
    state=snapshot()
    if state.get('pi')!='connected':raise RuntimeError('Pi telemetry is not connected. Check power/network; startup is incomplete.')
    if open_browser:open_project_browser(emit)
    emit('GPS phone: scan current QR, Pair, enable precise location and press Start outdoors.')
    emit('Private dashboard password is in .private/ACCESS.md.')
    return state

def port_open(host,port=22):
    try:
        with socket.create_connection((host,port),timeout=1):return True
    except OSError:return False

def power_off_pi(emit,host='nafees.local',connector=connect,probe=port_open,pause=time.sleep):
    client=connector(host)
    try:
        address=client.get_transport().getpeername()[0]
        _,out,err=client.exec_command('sudo -n -l /sbin/shutdown -h now',timeout=15)
        if out.channel.recv_exit_status():raise RuntimeError('Pi shutdown permission is missing. Configure the exact power-off command; no password is stored in this app.')
        emit('Stopping Pi bridge, local dashboard, camera and sensor services...')
        _,out,err=client.exec_command('systemctl --user stop '+UNITS+' && systemctl --user show '+UNITS+' -p ActiveState --value',timeout=35)
        states=[v for v in out.read().decode().splitlines() if v.strip()]
        if out.channel.recv_exit_status() or len(states)!=4 or any(v!='inactive' for v in states):raise RuntimeError('Some Pi services did not stop. Shutdown is not confirmed.')
        emit('All four Pi project services are inactive. Requesting safe power-off...')
        _,out,err=client.exec_command('sudo -n /sbin/shutdown -h now',timeout=15)
        if out.channel.recv_exit_status()!=0:raise RuntimeError('Pi did not accept shutdown.')
    finally:client.close()
    for attempt in range(35):
        if not probe(address):
            emit('Pi accepted shutdown and its SSH connection is now offline.');return True
        pause(1)
    raise RuntimeError('Pi accepted shutdown but is still reachable. Wait and check it before removing power.')

def stop_project(emit,host='nafees.local',pi_off=power_off_pi,local_stop=None,browser_close=close_project_browser):
    errors=[]
    try:pi_off(emit,host)
    except Exception as exc:errors.append('Pi: '+str(exc));emit(errors[-1])
    try:
        if local_stop:local_stop(emit)
        else:
            run_script('stop.ps1',emit)
            envfile=ROOT/'.env'
            lines=envfile.read_text(encoding='utf-8-sig').splitlines() if envfile.exists() else []
            port=int(next((line.split('=',1)[1] for line in lines if line.startswith('PORT=')),'3000'))
            for attempt in range(10):
                if not port_open('127.0.0.1',port):break
                time.sleep(.3)
            else:raise RuntimeError('Laptop dashboard port remains open; local shutdown is not confirmed.')
    except Exception as exc:errors.append('Laptop: '+str(exc));emit(errors[-1])
    try:browser_close(emit)
    except Exception as exc:errors.append('Browser: '+str(exc));emit(errors[-1])
    if errors:raise RuntimeError('Shutdown needs attention. '+'; '.join(errors))
    emit('Project stopped. Stop GPS sharing using the phone notification. The control window will close.')
