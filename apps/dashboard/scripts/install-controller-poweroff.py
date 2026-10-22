import sys,getpass,uuid,shlex
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from pi_connection import connect
c=connect();path='/tmp/truck-project-poweroff-'+uuid.uuid4().hex
secret=getpass.getpass('Pi sudo password (not saved): ')
try:
 s=c.open_sftp()
 with s.file(path,'w') as f:f.write('nafees ALL=(root) NOPASSWD: /sbin/shutdown -h now\n')
 s.chmod(path,0o600);s.close()
 command='/usr/sbin/visudo -cf '+shlex.quote(path)+' && /usr/bin/install -o root -g root -m 0440 '+shlex.quote(path)+' /etc/sudoers.d/nafees-truck-project-poweroff && /usr/sbin/visudo -cf /etc/sudoers.d/nafees-truck-project-poweroff'
 i,o,e=c.exec_command("sudo -S -p '' /bin/sh -c "+shlex.quote(command),timeout=15);i.write(secret+'\n');i.flush();secret=None
 code=o.channel.recv_exit_status()
 if code:raise RuntimeError('Shutdown permission setup failed: '+e.read().decode()[:200])
 _,o,e=c.exec_command('sudo -n -l /sbin/shutdown -h now',timeout=10)
 if o.channel.recv_exit_status():raise RuntimeError('Noninteractive power-off permission check failed.')
 print('Verified permission for exactly /sbin/shutdown -h now; no shutdown executed.')
finally:
 secret=None
 try:
  s=c.open_sftp();s.remove(path);s.close()
 except Exception:pass
 c.close()
