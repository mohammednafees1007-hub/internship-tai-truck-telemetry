"""Pinned SSH; dedicated laptop key, with interactive password fallback."""
from pathlib import Path
import getpass,json,sys
import paramiko
ROOT=Path(__file__).resolve().parents[1]
def connect(host=None):
    file=Path.home()/'.ssh/known_hosts'
    if not file.exists():raise RuntimeError('First verify and save the Pi SSH host key on this laptop.')
    known=paramiko.HostKeys(str(file));trusted=known.lookup('192.168.29.243') or known.lookup('nafees.local')
    if not trusted:raise RuntimeError('Previously verified Pi SSH host key is missing.')
    class PinnedPi(paramiko.MissingHostKeyPolicy):
        def missing_host_key(self,client,hostname,key):
            if not any(key==saved for saved in trusted.values()):raise paramiko.BadHostKeyException(hostname,key,next(iter(trusted.values())))
    last=ROOT/'.private/pi-host.json'
    previous=json.loads(last.read_text()).get('host') if last.exists() else None
    candidates=list(dict.fromkeys(h for h in [host,'nafees.local',previous,'192.168.29.243'] if h))
    keyfile=ROOT/'.private/pi-demo-key'
    key=paramiko.Ed25519Key.from_private_key_file(str(keyfile)) if keyfile.exists() else None
    def attempt(address,password=None):
        c=paramiko.SSHClient();c.load_host_keys(str(file));c.set_missing_host_key_policy(PinnedPi())
        try:
            c.connect(address,username='nafees',pkey=key,password=password,look_for_keys=True,allow_agent=True,timeout=5,auth_timeout=7,banner_timeout=7)
            last.parent.mkdir(exist_ok=True);last.write_text(json.dumps({'host':address}),encoding='utf-8');c.get_transport().set_keepalive(15);return c
        except Exception:c.close();raise
    auth_host=None
    for address in candidates:
        try:return attempt(address)
        except paramiko.BadHostKeyException:raise
        except paramiko.AuthenticationException:auth_host=address
        except (OSError,paramiko.SSHException):pass
    if sys.stdin is None or not sys.stdin.isatty():raise RuntimeError('Pi offline or authentication unavailable. Check power, network and the Pi address. The controller needs the configured private SSH key.')
    if not auth_host:
        auth_host=input('Pi not found. Enter address from hotspot Connected devices (blank to cancel): ').strip()
        if not auth_host:raise RuntimeError('Pi connection cancelled; laptop server remains running.')
        try:return attempt(auth_host)
        except paramiko.BadHostKeyException:raise
        except paramiko.AuthenticationException:pass
    password=getpass.getpass('Pi SSH password (not saved): ')
    try:return attempt(auth_host,password)
    finally:password=None
