/**
 * Slide 2: Live Tracking Component
 * Features:
 * - Full-width Leaflet live GPS map (dedicated, larger than overview)
 * - Trip Summary bar: distance, ETA, speed, route compliance
 * - Live Geofence Events log
 * - Route Waypoint progress tracker
 * - Journey History timeline
 */

class TrackingComponent {
  constructor() {
    this.map = null;
    this.truckMarker = null;
    this.routePolyline = null;
    this.geofenceCircle = null;
    this.actualPolyline = null;
    this.actualPathPoints = [];
    this._lastVehicleId = null;
    this._geofenceLog = [];
    this._startTime = Date.now();
  }

  render(container, data) {
    const route = data.plannedRoute || [];
    const statusClass = data.status === 'Running' ? 'running' : (data.status === 'Idle' ? 'idle' : 'offline');
    const statusColor = data.status === 'Running' ? 'var(--success)' : (data.status === 'Idle' ? 'var(--warning)' : 'var(--danger)');

    // Reset on vehicle change
    if (this._lastVehicleId && this._lastVehicleId !== data.vehicleId) {
      if (this.map) { try { this.map.remove(); } catch(e){} this.map = null; }
      this.truckMarker = null; this.routePolyline = null;
      this.geofenceCircle = null; this.actualPolyline = null;
      this.actualPathPoints = []; this._geofenceLog = [];
    }

    if (container.querySelector('#trk-map')) {
      this._updateInPlace(data, statusClass, statusColor, route);
      return;
    }

    this._lastVehicleId = data.vehicleId;
    const progress = data.live ? null : Math.min(100, Math.round((data.tripDistance / Math.max(1, data.tripDistance + data.distanceRemaining)) * 100));

    container.innerHTML = `
      <div class="page-title-row" style="margin-bottom:16px;">
        <div>
          <h2 style="font-size:22px;"><i class="fa-solid fa-location-dot"></i> 2. Live Vehicle Tracking</h2>
          <div class="page-subtitle" style="font-size:13px;">
            Real-time GPS position · Route compliance · Geofence monitoring · ${data.vehicleId}
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <div class="status-badge ${statusClass}" style="font-size:12px;padding:6px 14px;">
            <i class="fa-solid fa-circle" style="font-size:8px;"></i> ${data.status}
          </div>
          <div style="font-size:11px;color:var(--text-muted);background:rgba(255,255,255,0.05);border:1px solid var(--border-color);padding:6px 12px;border-radius:4px;">
            <i class="fa-solid fa-satellite-dish" style="color:var(--primary);"></i> GPS LIVE &nbsp;·&nbsp; 1 Hz
          </div>
        </div>
      </div>

      <!-- Trip KPI Strip -->
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:16px;" id="trk-kpi-strip">
        ${this._kpi('fa-road','Distance Remaining',data.distanceRemaining+' km','var(--primary)')}
        ${this._kpi('fa-clock','ETA',data.eta,'var(--success)')}
        ${this._kpi('fa-gauge-high','Current Speed',window.formatValue(data.speed,1)+' km/h',data.speed>85?'var(--danger)':'var(--success)')}
        ${this._kpi('fa-route','Route Status',data.routeCompliance||'Compliant',data.routeCompliance==='Deviated'?'var(--danger)':'var(--success)')}
        ${this._kpi('fa-draw-polygon','Geofence',data.geofenceStatus||'—','var(--primary)')}
      </div>

      <!-- Main layout: large map left, panels right -->
      <div style="display:grid;grid-template-columns:1fr 320px;gap:14px;align-items:start;">

        <!-- Left: Full Map -->
        <div>
          <div class="card" style="padding:0;overflow:hidden;">
            <div style="background:rgba(0,0,0,0.4);padding:10px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);">
              <span style="font-size:13px;font-weight:800;color:#fff;">
                <i class="fa-solid fa-map-location-dot" style="color:var(--primary);"></i>
                &nbsp;LIVE GPS TRACKING MAP
              </span>
              <span style="font-size:10px;color:var(--text-muted);font-family:monospace;">
                LAT: <span id="trk-lat">${window.formatValue(data.currentLat,5)}</span>
                &nbsp;|&nbsp;
                LNG: <span id="trk-lng">${window.formatValue(data.currentLng,5)}</span>
              </span>
            </div>
            <div id="trk-map" style="height:460px;width:100%;"></div>
          </div>

          <!-- Route Progress Bar -->
          <div class="card" style="padding:14px 18px;margin-top:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-size:12px;font-weight:800;color:#fff;">
                <i class="fa-solid fa-route" style="color:var(--primary);"></i> ROUTE PROGRESS
              </span>
              <span style="font-size:11px;color:var(--text-muted);" id="trk-progress-pct">${progress}% Complete</span>
            </div>
            <div style="background:rgba(255,255,255,0.07);border-radius:3px;height:8px;overflow:hidden;">
              <div id="trk-progress-bar" style="height:100%;width:${progress}%;background:linear-gradient(90deg,var(--primary),var(--success));border-radius:3px;transition:width .5s;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:10px;color:var(--text-muted);">
              <span><i class="fa-solid fa-circle-dot" style="color:var(--success);"></i> ${data.startLocation}</span>
              <span>${data.destination} <i class="fa-solid fa-flag-checkered" style="color:var(--primary);"></i></span>
            </div>
          </div>
        </div>

        <!-- Right: Info Panels -->
        <div style="display:flex;flex-direction:column;gap:12px;">

          <!-- Vehicle Info -->
          <div class="card" style="padding:14px 16px;">
            <div class="card-header" style="margin-bottom:12px;">
              <span class="card-title" style="font-size:13px;"><i class="fa-solid fa-truck-front"></i> Vehicle Info</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;font-size:12px;" id="trk-veh-info">
              ${this._row('Vehicle ID', data.vehicleId)}
              ${this._row('Model', data.model)}
              ${this._row('Driver', data.driver)}
              ${this._row('Trip No.', data.tripNo)}
              ${this._row('Engine', data.engineStatus, data.engineStatus==='ON'?'var(--success)':'var(--danger)')}
              ${this._row('Trip Date', data.tripDate)}
            </div>
          </div>

          <!-- Geofence Events Log -->
          <div class="card" style="padding:14px 16px;">
            <div class="card-header" style="margin-bottom:10px;">
              <span class="card-title" style="font-size:13px;"><i class="fa-solid fa-bell"></i> Geofence Events</span>
              <span class="card-tag" id="trk-geo-count">0 Events</span>
            </div>
            <div id="trk-geo-log" style="display:flex;flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;">
              <div style="font-size:11px;color:var(--text-dim);text-align:center;padding:16px 0;">
                <i class="fa-solid fa-satellite-dish" style="color:var(--primary);font-size:20px;display:block;margin-bottom:6px;"></i>
                Monitoring geofence zones...
              </div>
            </div>
          </div>

          <!-- Journey Waypoints -->
          <div class="card" style="padding:14px 16px;">
            <div class="card-header" style="margin-bottom:10px;">
              <span class="card-title" style="font-size:13px;"><i class="fa-solid fa-map-pin"></i> Route Waypoints</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:0;" id="trk-waypoints">
              ${this._waypointsHTML(route, data)}
            </div>
          </div>

          <!-- Journey Timeline -->
          <div class="card" style="padding:14px 16px;">
            <div class="card-header" style="margin-bottom:10px;">
              <span class="card-title" style="font-size:13px;"><i class="fa-solid fa-timeline"></i> Journey Log</span>
            </div>
            <div id="trk-timeline" style="display:flex;flex-direction:column;gap:0;">
              ${this._timelineHTML(data)}
            </div>
          </div>

        </div>
      </div>
    `;

    this._initMap(data, route);
  }

  // ---- Map Init ----
  _initMap(data, route) {
    if(data.live){window.liveMap(this,'trk-map',data);return;}

    if (typeof L === 'undefined') return;
    const mapEl = document.getElementById('trk-map');
    if (!mapEl) return;

    const coords = [data.currentLat, data.currentLng];
    this.map = L.map('trk-map', { zoomControl: true, attributionControl: false }).setView(coords, 14);

    const HERE_API_KEY = (window.APP_CONFIG && window.APP_CONFIG.HERE_MAPS_API_KEY) || '';
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });

    if (HERE_API_KEY) {
      const hereTile = L.tileLayer(
        `https://maps.hereapi.com/v3/base/mc/{z}/{x}/{y}/png?style=satellite.day&apiKey=${HERE_API_KEY}`,
        { maxZoom: 20 }
      );
      hereTile.on('tileerror', () => { this.map.removeLayer(hereTile); osm.addTo(this.map); });
      hereTile.addTo(this.map);
    } else {
      osm.addTo(this.map);
    }

    // Geofence circle
    this.geofenceCircle = L.circle(coords, {
      color: '#00e676', fillColor: '#00e676', fillOpacity: 0.08, radius: 600,
      dashArray: '6,6'
    }).addTo(this.map);

    // Planned route polyline
    if (route && route.length > 1) {
      this.routePolyline = L.polyline(route, {
        color: '#00d2ff', weight: 3, dashArray: '10,8', opacity: 0.75
      }).addTo(this.map);
    }

    // Actual path
    this.actualPathPoints = [coords];
    this.actualPolyline = L.polyline(this.actualPathPoints, {
      color: 'var(--primary)', weight: 3, opacity: 0.9
    }).addTo(this.map);

    // Truck marker
    const icon = L.divIcon({
      className: '',
      html: `<div style="background:var(--primary);border:2px solid #fff;border-radius:50%;width:18px;height:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(218,41,28,0.8);">
               <i class="fa-solid fa-truck" style="color:#fff;font-size:9px;"></i>
             </div>`,
      iconSize: [18, 18], iconAnchor: [9, 9]
    });
    this.truckMarker = L.marker(coords, { icon }).addTo(this.map)
      .bindPopup(`<b>${data.vehicleId}</b><br>${data.locationName}<br>${window.formatValue(data.speed,1)} km/h`);
  }

  // ---- In-Place Update ----
  _updateInPlace(data, statusClass, statusColor, route) {
    this._lastVehicleId = data.vehicleId;
    const coords = [data.currentLat, data.currentLng];

    // Update map
    if(data.live)window.liveMap(this,'trk-map',data);
    if (this.map && !data.live) {
      this.map.panTo(coords);
      if (this.truckMarker) {
        this.truckMarker.setLatLng(coords);
        this.truckMarker.setPopupContent(`<b>${data.vehicleId}</b><br>${data.locationName}<br>${window.formatValue(data.speed,1)} km/h`);
      }
      // Extend actual path
      if (this.actualPolyline && data.status === 'Running') {
        this.actualPathPoints.push(coords);
        if (this.actualPathPoints.length > 500) this.actualPathPoints.shift();
        this.actualPolyline.setLatLngs(this.actualPathPoints);
      }
    }

    // Coords readout
    const latEl = document.getElementById('trk-lat');
    const lngEl = document.getElementById('trk-lng');
    if (latEl) latEl.textContent = window.formatValue(data.currentLat,5);
    if (lngEl) lngEl.textContent = window.formatValue(data.currentLng,5);

    // KPI strip
    const kpi = document.getElementById('trk-kpi-strip');
    if (kpi) kpi.innerHTML =
      this._kpi('fa-road','Distance Remaining',data.distanceRemaining+' km','var(--primary)') +
      this._kpi('fa-clock','ETA',data.eta,'var(--success)') +
      this._kpi('fa-gauge-high','Current Speed',window.formatValue(data.speed,1)+' km/h',data.speed>85?'var(--danger)':'var(--success)') +
      this._kpi('fa-route','Route Status',data.routeCompliance||'Compliant',data.routeCompliance==='Deviated'?'var(--danger)':'var(--success)') +
      this._kpi('fa-draw-polygon','Geofence',data.geofenceStatus||'—','var(--primary)');

    // Progress bar
    const progress = data.live ? null : Math.min(100, Math.round((data.tripDistance / Math.max(1, data.tripDistance + data.distanceRemaining)) * 100));
    const bar = document.getElementById('trk-progress-bar');
    const pct = document.getElementById('trk-progress-pct');
    if (bar) bar.style.width = progress + '%';
    if (pct) pct.textContent = progress + '% Complete';

    // Geofence log — add event if status changed
    if (this._lastGeoStatus && this._lastGeoStatus !== data.geofenceStatus) {
      const now = new Date().toLocaleTimeString();
      this._geofenceLog.unshift({ time: now, status: data.geofenceStatus, prev: this._lastGeoStatus });
      if (this._geofenceLog.length > 10) this._geofenceLog.pop();
      const log = document.getElementById('trk-geo-log');
      const cnt = document.getElementById('trk-geo-count');
      if (log) log.innerHTML = this._geofenceLogHTML();
      if (cnt) cnt.textContent = this._geofenceLog.length + ' Events';
    }
    this._lastGeoStatus = data.geofenceStatus;
  }

  // ---- Helpers ----
  _kpi(icon, label, value, color) {
    return `<div class="card" style="padding:12px 14px;text-align:center;">
      <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.8px;margin-bottom:5px;">
        <i class="fa-solid ${icon}" style="color:${color};margin-right:4px;"></i>${label}
      </div>
      <div style="font-size:16px;font-weight:800;color:${color};">${value}</div>
    </div>`;
  }

  _row(label, value, color) {
    return `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.04);">
      <span style="color:var(--text-muted);">${label}</span>
      <span style="color:${color||'#fff'};font-weight:700;text-align:right;max-width:180px;word-break:break-word;">${value||'—'}</span>
    </div>`;
  }

  _waypointsHTML(route, data) {
    if(data.live)return '<div class="metric-label">No planned route configured.</div>';

    if (!route || route.length === 0) {
      return `<div style="font-size:11px;color:var(--text-dim);text-align:center;padding:12px 0;">No waypoints loaded</div>`;
    }
    const pts = route.slice(0, 6);
    return pts.map((pt, i) => {
      const isFirst = i === 0;
      const isLast = i === pts.length - 1 && i === route.length - 1;
      const icon = isFirst ? '🟢' : isLast ? '🏁' : '🔵';
      const label = isFirst ? data.startLocation : (isLast ? data.destination : `WP-${i+1}`);
      return `<div style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;${i>0?'border-top:1px solid rgba(255,255,255,0.04)':''}">
        <span style="font-size:12px;margin-top:1px;">${icon}</span>
        <div>
          <div style="font-size:11px;font-weight:700;color:#fff;">${label}</div>
          <div style="font-size:9px;font-family:monospace;color:var(--text-dim);">${pt[0].toFixed(4)}, ${pt[1].toFixed(4)}</div>
        </div>
      </div>`;
    }).join('') + (route.length > 6 ? `<div style="font-size:10px;color:var(--text-dim);text-align:center;padding:4px;">+${route.length-6} more waypoints</div>` : '');
  }

  _timelineHTML(data) {
    if(data.live)return '<div class="metric-label">Session route only. Trip boundaries and destinations are unconfigured.</div>';

    const events = [
      { icon: 'fa-flag', color: 'var(--success)',  label: 'Trip Started',       detail: `${data.startTime} · ${data.startLocation}` },
      { icon: 'fa-truck', color: 'var(--primary)', label: 'Current Position',   detail: data.locationName },
      { icon: 'fa-flag-checkered', color: 'var(--text-muted)', label: 'Destination', detail: `ETA ${data.eta} · ${data.destination}` },
    ];
    return events.map((e, i) => `
      <div style="display:flex;gap:10px;align-items:flex-start;padding:6px 0;${i>0?'border-top:1px solid rgba(255,255,255,0.04)':''}">
        <div style="width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,0.06);border:1px solid ${e.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <i class="fa-solid ${e.icon}" style="color:${e.color};font-size:10px;"></i>
        </div>
        <div>
          <div style="font-size:11px;font-weight:800;color:#fff;">${e.label}</div>
          <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">${e.detail}</div>
        </div>
      </div>`).join('');
  }

  _geofenceLogHTML() {
    if (this._geofenceLog.length === 0) return `<div style="font-size:11px;color:var(--text-dim);text-align:center;padding:12px 0;">No events yet</div>`;
    return this._geofenceLog.map(e => `
      <div style="padding:5px 8px;background:rgba(255,255,255,0.03);border-radius:4px;border-left:2px solid var(--primary);">
        <div style="font-size:10px;font-weight:800;color:#fff;">${e.status}</div>
        <div style="font-size:9px;color:var(--text-muted);">from: ${e.prev} · ${e.time}</div>
      </div>`).join('');
  }
}

window.TrackingComponent = TrackingComponent;
