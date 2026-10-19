import {TelemetryClient,deriveSnapshot,SessionRoute} from './telemetry-client.js';
window.formatValue=(v,n=1)=>Number.isFinite(v)?v.toFixed(n):'—';
const demo=new URLSearchParams(location.search).get('mode')==='demo';
window.prototypeLive=!demo;
const blank=()=>({live:true,vehicleId:'veh-1',model:'Single vehicle prototype',driver:'Unknown driver',status:'Waiting',engineStatus:'Unavailable',tripNo:'Session only',tripDate:'Unconfigured',startTime:'Unconfigured',startLocation:'Unconfigured',destination:'Unconfigured',locationName:'Waiting for phone GPS',distanceRemaining:null,eta:'Unconfigured',routeCompliance:'Unconfigured',geofenceStatus:'Unconfigured',drivingStatus:'Unconfigured',adasStatus:'Unavailable',batteryStatus:'Unavailable',plannedRoute:[],tpms:[],components:{},history:{timestamps:[],speed:[],acceleration:[],rawFuel:[],correctedFuel:[],fuelConsumption:[]},sourceStatus:{imu:'waiting',ultrasonic:'waiting',rfid:'waiting',gps:'waiting',fatigue:'waiting'},...Object.fromEntries(['currentLat','currentLng','speed','maxSpeed','avgSpeed','totalDistance','tripDistance','acceleration','deceleration','brakingIntensity','drivingScore','pitch','roll','yaw','tankCapacity','rawFuelHeight','rawFuelVolume','correctedFuelHeight','correctedFuelVolume','fuelPercent','instantConsumption','avgConsumption','tripFuelConsumed','fuelEconomy','estimatedRange','batteryVoltage','batteryCurrent','batterySoc','batterySoh','batteryTemp','overallHealthScore','driverDrowsiness','driverDistraction'].map(k=>[k,null]))});
class LiveEngine {
 constructor(){this.data=blank();this.listeners=[];this.defaultLocations=['Unconfigured'];this.defaultDrivers=['Unknown driver'];this.route=new SessionRoute();this.lastIMU=null;this.lastHistory=0;this.lastPacket=null;this.lastFatigue=null;this.dirty=true;this.fatigue=null;this.transport='waiting';
  const host=location.host,scheme=location.protocol==='https:'?'wss':'ws';
  this.client=new TelemetryClient({sensorUrl:`${scheme}://${host}/ws/sensors`,fatigueUrl:`${scheme}://${location.hostname}:8766/ws/fatigue`,onSensors:p=>this.accept(p),onFatigue:p=>{this.lastFatigue=performance.now();this.fatigue=p;this.data.sourceStatus.fatigue=p.status;this.dirty=true;},onStatus:(source,status)=>{if(source==='sensors')this.transport=status;else if(status!=='connected'){this.fatigue=null;this.data.sourceStatus.fatigue=status;}this.dirty=true;}});
  this.client.start();this.timer=setInterval(()=>this.tick(),100);
 }
 accept(p){
  const d=this.data,a=deriveSnapshot(p,window.APP_CONFIG?.drivers||{});this.lastPacket=performance.now();this.raw=p;d.raw=p;d.vehicleId=p.vehicle_id;d.sourceStatus={...d.sourceStatus,...Object.fromEntries(['imu','ultrasonic','rfid','gps'].map(k=>[k,p[k].status]))};d.driver=a.driver.name;d.rfidUid=a.driver.uid;
  d.status='Live';d.rawFuelHeight=a.water.distance_mm;d.pitch=a.orientation?.pitch??null;d.roll=a.orientation?.roll??null;d.yaw=a.orientation?.yaw??null;d.acceleration=p.imu.status==='ok'?p.imu.lin_accel_x:null;
  if(p.gps.status==='ok'){
   d.currentLat=p.gps.latitude;d.currentLng=p.gps.longitude;d.locationName=`${d.currentLat.toFixed(5)}, ${d.currentLng.toFixed(5)}`;
   const route=this.route.update(p.gps);if(route){d.speed=route.speed_m_s===null?null:route.speed_m_s*3.6;d.tripDistance=route.distance_m/1000;d.actualRoute=route.points;}
  }else{this.route.update(p.gps);d.currentLat=null;d.currentLng=null;d.speed=null;d.locationName=`GPS ${p.gps.status}`;}
  const now=performance.now();if(now-this.lastHistory>=1000){this.lastHistory=now;d.history.timestamps.push(new Date(p.timestamp).toLocaleTimeString());d.history.acceleration.push(d.acceleration);d.history.speed.push(d.speed);d.history.correctedFuel.push(null);d.history.fuelConsumption.push(null);for(const list of Object.values(d.history))if(list.length>120)list.shift();}
  this.dirty=true;
 }
 tick(){const d=this.data;
  if(this.lastPacket && performance.now()-this.lastPacket>1000 || this.transport==='disconnected'){
   d.status='Disconnected';for(const k of ['imu','ultrasonic','rfid','gps'])d.sourceStatus[k]='disconnected';d.currentLat=null;d.currentLng=null;d.speed=null;d.pitch=null;d.roll=null;d.yaw=null;d.acceleration=null;d.rawFuelHeight=null;this.dirty=true;
  }
  if(this.lastFatigue && ['ok','no_face'].includes(this.fatigue?.status) && performance.now()-this.lastFatigue>3000){this.fatigue=null;d.sourceStatus.fatigue='stale';this.dirty=true;}
  d.adasStatus=this.fatigue?.status??'Unavailable';
  if(this.dirty){this.dirty=false;for(const f of this.listeners)f(d,this.getFleetList());}
 }
 subscribe(f){this.listeners.push(f);return()=>{this.listeners=this.listeners.filter(x=>x!==f);};}
 getActiveVehicleData(){return this.data;}
 getFleetList(){const d=this.data;return [{id:d.vehicleId,driver:d.driver,model:d.model,status:d.status,speed:d.speed,location:d.locationName,health:"Unavailable",fuel:"Unconfigured",tyre:"Unavailable",route:"Unconfigured"}];}
 setActiveVehicle(){}
}
window.liveMap=(component,id,data)=>{
 const el=document.getElementById(id);if(!el)return;
 if(!Number.isFinite(data.currentLat)||!Number.isFinite(data.currentLng)){
  if(component.map){component.map.remove();component.map=null;}
  el.textContent=`GPS ${data.sourceStatus.gps} — awaiting a fresh phone location`;return;
 }
 if(typeof L==='undefined'){el.textContent=`${data.locationName} (map library unavailable)`;return;}
 if(!component.map || component.map.getContainer()!==el){if(component.map)component.map.remove();el.textContent='';component.map=L.map(el).setView([data.currentLat,data.currentLng],14);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(component.map);component.truckMarker=L.marker([data.currentLat,data.currentLng]).addTo(component.map);component.actualPolyline=L.polyline([],{color:'#da291c'}).addTo(component.map);}
 component.truckMarker.setLatLng([data.currentLat,data.currentLng]);component.actualPolyline.setLatLngs(data.actualRoute||[]);component.map.invalidateSize();
};
window.finishLiveView=(container,d,view)=>{
 container.querySelectorAll('button[onclick*="telemetryEngine"],select,input').forEach(el=>{el.disabled=true;if(el.tagName==='BUTTON')el.style.display='none';});
 const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);let node;
 while(node=walker.nextNode())node.textContent=node.textContent.replace(/\b(null|undefined|NaN)\b/g,'—').replace('Driver ID Verified','RFID identifies driver only').replace('Deviated Route','Route unconfigured').replace('Speed Nominal','Driving rules unconfigured').replace('Driver Alert','See separate camera state').replace(/MPU6050/g,'BNO085').replace('0% Complete','Progress unconfigured').replace('—% Complete','Progress unconfigured').replace('GPS LIVE','GPS SOURCE').replace('1 Hz','1 Hz target').replace('Monitoring geofence zones...','Geofence unconfigured').replace('Trip fuel efficiency operating within nominal eco-driving limits.','Water geometry and calibration required.').replace('Inline Digital Flow','No flow sensor configured').replace('TRIP FUEL DETAILS','SESSION / WATER SETUP').replace('Avg Fuel Economy:','Fuel economy unavailable:').replace('24V Commercial Starter','Battery source unavailable').replace('24V SYSTEM','UNAVAILABLE').replace('BNO085 6-DOF','BNO085 quaternion / acceleration / gyro');
 const canvas=container.querySelector('#imu-3d-canvas');if(canvas)canvas.style.visibility=d.pitch===null?'hidden':'visible';
 for(const id of ['dyn-speed-pill','dyn-fatigue-pill']){const el=container.querySelector('#'+id);if(el)el.textContent=id.includes('speed')?'Driving rules unconfigured':`Fatigue: ${d.sourceStatus.fatigue}`;}
 const geo=container.querySelector('#trk-geo-count');if(geo)geo.textContent='Unconfigured';
 if(!container.querySelector('#live-source-note')){const note=document.createElement('div');note.id='live-source-note';note.className='card';note.style.padding='12px';container.prepend(note);}
 container.querySelector('#live-source-note').textContent=`Live session · ${Object.entries(d.sourceStatus).map(([k,v])=>`${k}: ${v}`).join(' · ')}${view==='fuel'?' · Water geometry not configured':''}`;
};
if(!demo){
 window.telemetryEngine=new LiveEngine();
 // Out-of-scope hardware retains navigation and explicit unavailable cards.
 for(const [name,label] of [['TPMSComponent','TPMS sensors'],['BatteryComponent','Battery measurements'],['MaintenanceComponent','Maintenance scoring']]){
  const original=window[name].prototype.render;
  window[name].prototype.render=function(container,d){if(!d.live)return original.call(this,container,d);container.innerHTML=`<div class="card" style="padding:24px"><div class="card-header"><span class="card-title">${label}</span></div><p>Unavailable — no source configured for this prototype.</p></div>`;};
 }
 const original=window.CamerasComponent.prototype.render;
 window.CamerasComponent.prototype.render=function(container,d){if(!d.live)return original.call(this,container,d);const f=window.telemetryEngine.fatigue;container.innerHTML='<div class="card" style="padding:24px"><div class="card-header"><span class="card-title">Pi Camera 3 · Separate fatigue service</span></div><p id="camera-state"></p><pre id="camera-results"></pre></div>';container.querySelector('#camera-state').textContent=f?.status??'Unavailable';container.querySelector('#camera-results').textContent=f?.results?JSON.stringify(f.results,null,2):'No current inference result';};
}

if(demo){document.addEventListener('DOMContentLoaded',()=>{const badge=document.getElementById('header-status-badge');if(badge)badge.textContent='DEMO — simulated data';const note=document.createElement('div');note.className='card';note.style.padding='12px';note.textContent='DEMO MODE — all measurements are simulated. Remove ?mode=demo for live sources.';document.querySelector('.content-area')?.prepend(note);});}
