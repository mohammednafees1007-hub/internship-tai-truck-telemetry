"""Internet-facing GPS-only receiver. Never exposes serial, camera or dashboard."""
import hmac,os
from pathlib import Path
from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI,Request,HTTPException
from fastapi.responses import JSONResponse,FileResponse,HTMLResponse
from pi_gateway.gps_ingest import GPSFix
ROOT=Path(__file__).resolve().parents[1]
TOKEN_FILE=ROOT/'gps_internet/.pairing-token'
TOKEN=TOKEN_FILE.read_text().strip()
if len(TOKEN)<32:raise RuntimeError('GPS pairing token missing or too short')
@asynccontextmanager
async def lifespan(app):
    app.state.upstream=httpx.AsyncClient(base_url='http://127.0.0.1:8765',timeout=4,limits=httpx.Limits(max_connections=8,max_keepalive_connections=4))
    yield
    await app.state.upstream.aclose()
app=FastAPI(lifespan=lifespan,docs_url=None,redoc_url=None,openapi_url=None)
@app.middleware('http')
async def secure_bounds(request,call_next):
    if request.url.path=='/api/v1/gps':
        supplied=request.headers.get('authorization','')
        if len(supplied)>256 or not hmac.compare_digest(supplied.encode(),('Bearer '+TOKEN).encode()):return JSONResponse({'detail':'Pairing key required'},status_code=401,headers={'Cache-Control':'no-store'})
    if request.method=='POST':
        total=0;chunks=[]
        async for chunk in request.stream():
            total+=len(chunk)
            if total>4096:return JSONResponse({'detail':'body too large'},status_code=413)
            chunks.append(chunk)
        request._body=b''.join(chunks)
    response=await call_next(request)
    response.headers['Cache-Control']='no-store';response.headers['X-Content-Type-Options']='nosniff';response.headers['Referrer-Policy']='no-referrer'
    return response
@app.get('/health')
def health():return {'service':'pi-gps-receiver','status':'running','authentication':'required for location uploads'}
@app.post('/api/v1/gps')
async def location(fix:GPSFix,request:Request):
    try:r=await request.app.state.upstream.post('/api/v1/gps',json=fix.model_dump())
    except httpx.HTTPError:raise HTTPException(503,'Pi sensor gateway unavailable; retry the latest fix')
    if r.status_code not in (200,409,422):raise HTTPException(502,'Pi rejected the delivery')
    return JSONResponse(r.json(),status_code=r.status_code)
@app.get('/download/PiGPS.apk')
def apk():
    path=ROOT/'android_app/build/PiGPS.apk'
    if not path.is_file():raise HTTPException(503,'APK build is not ready')
    return FileResponse(path,media_type='application/vnd.android.package-archive',filename='PiGPS.apk')
@app.get('/')
@app.get('/setup')
def setup():return HTMLResponse((ROOT/'gps_internet/setup.html').read_text())
if __name__=='__main__':
    import uvicorn
    uvicorn.run(app,host='127.0.0.1',port=8767,access_log=False)
