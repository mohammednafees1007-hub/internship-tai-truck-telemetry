"""Pull authenticated phone fixes from shared hosting; Pi receipt stays local UTC."""
import asyncio,json,os,time
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlparse
import httpx
from pi_gateway.gps_ingest import GPSFix
ROOT=Path(__file__).resolve().parents[1]
class RelayWorker:
 def __init__(self,base_url,token,gateway_url='http://127.0.0.1:8765'):
  self.base=base_url.rstrip('/');self.token=token;self.gateway=gateway_url;self.seen=None;self.acked=None;self.rejected=None
  self.status={'state':'waiting','forwarded':0,'acknowledged':0,'errors':0,'last_source_timestamp':None,'last_pi_received_at':None}
 async def step(self,client):
  headers={'X-GPS-Key':self.token}
  r=await client.get(self.base+'/latest.php',headers=headers);r.raise_for_status();data=r.json()
  if data.get('schema_version')!=1:raise ValueError('Unsupported relay schema')
  if data.get('fix') is None:self.status['state']='waiting_for_phone';return
  stream=data.get('stream_id');seq=data.get('seq')
  if not isinstance(stream,str) or len(stream)!=32 or type(seq) is not int or seq<1:raise ValueError('Invalid relay sequence')
  fix=GPSFix.model_validate(data['fix']);signature=(stream,seq)
  if self.seen and self.seen[0]==stream and seq<self.seen[1]:raise ValueError('Relay sequence moved backwards')
  if signature==self.rejected:self.status['state']='pi_rejected_source_time';return
  if signature!=self.seen:
   delivered=await client.post(self.gateway+'/api/v1/gps',json=fix.model_dump())
   if delivered.status_code==409:self.rejected=signature;self.status['state']='pi_rejected_source_time';return
   delivered.raise_for_status()
   if type(delivered.json().get('accepted')) is not bool:raise ValueError('Invalid Pi receipt')
   self.seen=signature;self.status['forwarded']+=1
   self.status['last_source_timestamp']=fix.timestamp
   self.status['last_pi_received_at']=datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
  if signature!=self.acked:
   ack=await client.post(self.base+'/ack.php',headers=headers,json={'stream_id':stream,'seq':seq});ack.raise_for_status()
   if ack.json().get('acknowledged') is not True:raise ValueError('Invalid relay acknowledgement')
   self.acked=signature;self.status['acknowledged']+=1
  self.status['state']='connected'
def validate_config(config):
 u=urlparse(config['base_url'])
 if u.scheme!='https' or not u.hostname or u.username or u.password or u.query or u.fragment:raise ValueError('Relay URL must be HTTPS with no credentials, query or fragment')
 token=config['reader_token']
 if not isinstance(token,str) or not 32<=len(token)<=128:raise ValueError('Invalid relay reader key')
def status_file(status):
 path=ROOT/'gps_internet/relay-status.json';tmp=path.with_suffix('.tmp')
 tmp.write_text(json.dumps(status,indent=2)+'\n');tmp.chmod(0o600);tmp.replace(path)
async def main():
 path=ROOT/'gps_internet/relay-config.json';config=json.loads(path.read_text());validate_config(config)
 if not config.get('enabled'):
  status_file({'state':'disabled_until_hosting_upload'});return
 worker=RelayWorker(config['base_url'],config['reader_token']);interval=max(1,float(config.get('poll_interval_s',1)))
 async with httpx.AsyncClient(timeout=httpx.Timeout(8,connect=5),follow_redirects=False,limits=httpx.Limits(max_connections=4,max_keepalive_connections=2)) as client:
  while True:
   start=time.monotonic()
   try:await worker.step(client);worker.status.pop('error',None)
   except Exception as e:
    worker.status['state']='not_connected';worker.status['errors']+=1;worker.status['error']=type(e).__name__+': '+str(e).replace(config['reader_token'],'[redacted]')[:200]
   status_file(worker.status);await asyncio.sleep(max(.05,interval-(time.monotonic()-start)))
if __name__=='__main__':asyncio.run(main())
