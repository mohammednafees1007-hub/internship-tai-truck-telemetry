"""Local, explicitly cued Pi-camera capture. Never uploads footage or records GPS."""
from pathlib import Path
import argparse,io,json,time,urllib.request,urllib.parse,http.cookiejar,subprocess,os
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('mode',choices=['check','capture','finish']);parser.add_argument('--action',default='Look forward');parser.add_argument('--seconds',type=float,default=7);parser.add_argument('--take',default='first');args=parser.parse_args()
env=dict(l.split('=',1) for l in (ROOT/'.env').read_text(encoding='utf-8-sig').splitlines() if '=' in l and not l.startswith('#'))
base='http://127.0.0.1:'+env.get('PORT','3000')+env.get('APP_BASE_PATH','/truck-tracking')
opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
opener.open(urllib.request.Request(base+'/login',data=urllib.parse.urlencode({'password':env['BROWSER_PASSWORD']}).encode()),timeout=5).close()
def latest():
 with opener.open(base+'/api/pi/latest',timeout=3) as r:return json.load(r).get('latest') or {}
if not args.take.replace('-','').isalnum():raise SystemExit('Invalid take name')
work=ROOT/'.private/fatigue-capture'
if args.take!='first':work=work/args.take
manifest=work/'session.json'
if args.mode=='check':
 p=latest();c=p.get('camera') or {};print(json.dumps({'camera_status':c.get('status'),'face_detected':c.get('face_detected'),'results_present':c.get('results') is not None}));raise SystemExit()
if args.mode=='capture':
 if not 1<=args.seconds<=15:raise SystemExit('Capture duration must be 1-15 seconds per cue')
 work.mkdir(parents=True,exist_ok=True)
 data=json.loads(manifest.read_text()) if manifest.exists() else {'kind':'Recorded Pi camera demonstration','fps':5,'frames':[],'segments':[]}
 if len(data['frames'])>1800:raise SystemExit('Recording limit reached')
 start=len(data['frames']);begin=time.monotonic();last=None;captured=0;failures=0
 for n in range(round(args.seconds*5)):
  time.sleep(max(0,begin+n/5-time.monotonic()))
  try:
   p=latest();c=p.get('camera') or {};result=c.get('results') or {}
   if c.get('status') not in ['ok','no_face']:raise ValueError('Camera results unavailable')
   with opener.open(base+'/api/camera/latest',timeout=2) as r:jpeg=r.read(512*1024+1)
   if len(jpeg)>512*1024:raise ValueError('Oversized frame')
   frame=Image.open(io.BytesIO(jpeg)).convert('RGB');frame.thumbnail((640,480))
   canvas=Image.new('RGB',(640,560),'#0f172a');canvas.paste(frame,((640-frame.width)//2,(480-frame.height)//2));draw=ImageDraw.Draw(canvas)
   score=result.get('fatigue_score');state=result.get('fatigue_state') if c.get('face_detected') else 'NO FACE'
   draw.text((12,486),'RECORDED PI CAMERA - CONTROLLED DEMONSTRATION',fill='#fbbf24')
   draw.text((12,505),'CUE: '+args.action[:85],fill='white')
   draw.text((12,524),f'Observed state: {state or "UNAVAILABLE"}   Score: {score if score is not None else "unavailable"}',fill='#67e8f9')
   number=len(data['frames']);name=f'frame-{number:05d}.jpg';canvas.save(work/name,quality=85)
   data['frames'].append({'file':name,'action':args.action,'camera_status':c.get('status'),'face_detected':c.get('face_detected'),'source_time':c.get('captured_at'),'fatigue_state':result.get('fatigue_state'),'fatigue_score':score})
   captured+=1
  except Exception:failures+=1
 data['segments'].append({'action':args.action,'start_frame':start,'end_frame':len(data['frames']),'failed_requests':failures})
 manifest.write_text(json.dumps(data,indent=2),encoding='utf-8');print(json.dumps({'cue':args.action,'captured_frames':captured,'failed_requests':failures,'observed_face_frames':sum(bool(f['face_detected']) for f in data['frames'][start:])}))
elif args.mode=='finish':
 data=json.loads(manifest.read_text());out=ROOT/'output/demo-recordings';out.mkdir(parents=True,exist_ok=True)
 if len(data['frames'])<10:raise SystemExit('Not enough captured frames')
 encoder=Path(os.environ.get('LOCAL_FFMPEG',str(Path.home()/'AppData/Local/ms-playwright/ffmpeg-1011/ffmpeg-win64.exe')))
 target=out/'fatigue-camera-demo.webm'
 payload=b''.join((work/f['file']).read_bytes() for f in data['frames'])
 result=subprocess.run([str(encoder),'-hide_banner','-loglevel','error','-f','image2pipe','-framerate','5','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libvpx','-b:v','900k','-y',str(target)],input=payload,capture_output=True)
 if result.returncode:raise SystemExit('Local encoder failed: '+result.stderr.decode(errors='replace')[-800:])
 summary={'kind':data['kind'],'recorded_not_live':True,'fps':5,'frames':len(data['frames']),'duration_seconds':len(data['frames'])/5,'segments':[{'action':s['action'],'frames':s['end_frame']-s['start_frame'],'face_frames':sum(bool(f['face_detected']) for f in data['frames'][s['start_frame']:s['end_frame']])} for s in data['segments']]}
 (out/'fatigue-camera-demo.json').write_text(json.dumps(summary,indent=2),encoding='utf-8');print(json.dumps({'video':str(target),'duration_seconds':summary['duration_seconds'],'segments':summary['segments']}))
