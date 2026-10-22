"""Stop this project's four Pi services. Leave the Pi powered on."""
import sys
from pi_connection import connect
units='truck-laptop-bridge.service prototype-dashboard.service prototype-camera.service prototype-sensors.service'
try:
    client=connect(sys.argv[1] if len(sys.argv)>1 else None)
    try:
        _,out,err=client.exec_command('systemctl --user stop '+units+' && systemctl --user show '+units+' -p ActiveState --value',timeout=35)
        states=[v.strip() for v in out.read().decode().splitlines() if v.strip()]
        if out.channel.recv_exit_status() or len(states)!=4 or any(v!='inactive' for v in states):
            raise RuntimeError('Some Pi services did not stop. Check service status on the Pi.')
        print('Pi bridge, dashboard, camera and sensor services stopped. Pi remains powered on.')
    finally:client.close()
except Exception as exc:
    print('Pi stop could not be confirmed: '+str(exc),file=sys.stderr)
    sys.exit(1)
