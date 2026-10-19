/**
 * Slide 4: TPMS Tyre Pressure Component
 * - SVG axle layout selector (4x2, 6x2, 6x4, 8x4, Tipper 6x4, Tipper 8x4)
 * - 3 live tyre layout views based on selected config
 * - Tipper mode with industry-standard higher PSI thresholds
 */

class TPMSComponent {
  constructor() {
    this._selectedLayout = null; // user-overridden layout
    this._vehicleType = 'tractor'; // 'tractor' | 'tipper'
  }

  render(container, data) {
    const tyres = data.tpms || [];
    const autoAxle = data.axleConfig || this._detectAxle(data.model, tyres.length);
    const axle = this._selectedLayout || autoAxle;
    const minPSI = this._vehicleType === 'tipper' ? 100.0 : 95.0;
    const normalPSI = this._vehicleType === 'tipper' ? 120.0 : 105.0;
    const activePressureAlerts = tyres.filter(t => t.press < minPSI || t.temp > 65 || t.status === 'CRITICAL');

    // Reset on vehicle change
    if (container.querySelector('#tpms-auto-axle') &&
        container.querySelector('#tpms-auto-axle').dataset.auto !== autoAxle) {
      this._selectedLayout = null;
      container.innerHTML = '';
    }

    if (container.querySelector('#tpms-auto-axle')) {
      this.updateInPlace(data, tyres, activePressureAlerts, axle, minPSI, normalPSI);
      return;
    }

    container.innerHTML = `
      <div class="page-title-row" style="margin-bottom:16px;">
        <div>
          <h2 style="font-size:22px;"><i class="fa-solid fa-compact-disc"></i> 4. Tyre Pressure &amp; Axle Layout Telematics</h2>
          <div class="page-subtitle" style="font-size:13px;">
            Real-time 433 MHz RF TPMS &nbsp;·&nbsp; Auto-detected: <strong id="tpms-auto-axle" data-auto="${autoAxle}">${autoAxle}</strong>
            &nbsp;·&nbsp; <span id="tpms-tyre-count">${tyres.length} tyres</span>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <!-- Vehicle Type Toggle -->
          <div style="display:flex;background:rgba(255,255,255,0.05);border:1px solid var(--border-color);border-radius:4px;overflow:hidden;">
            <button id="tpms-btn-tractor" onclick="window.tpmsComp._setType('tractor')"
              style="padding:7px 14px;font-size:11px;font-weight:800;letter-spacing:1px;border:none;cursor:pointer;
              background:${this._vehicleType==='tractor'?'var(--primary)':'transparent'};
              color:${this._vehicleType==='tractor'?'#fff':'var(--text-muted)'};">
              <i class="fa-solid fa-truck-front"></i> TRACTOR
            </button>
            <button id="tpms-btn-tipper" onclick="window.tpmsComp._setType('tipper')"
              style="padding:7px 14px;font-size:11px;font-weight:800;letter-spacing:1px;border:none;cursor:pointer;
              background:${this._vehicleType==='tipper'?'var(--primary)':'transparent'};
              color:${this._vehicleType==='tipper'?'#fff':'var(--text-muted)'};">
              <i class="fa-solid fa-dump-truck"></i> TIPPER
            </button>
          </div>
          <button class="sim-btn ${data.flags?.tyreLeakActive?'active':''}" style="padding:7px 14px;font-size:11px;" onclick="window.telemetryEngine.toggleTyreLeak()">
            <i class="fa-solid fa-triangle-exclamation"></i> ${data.flags?.tyreLeakActive?'Reset Leak':'Simulate Leak'}
          </button>
        </div>
      </div>

      <!-- Axle Layout Selector Grid -->
      <div class="card span-12" style="padding:18px 20px;margin-bottom:16px;">
        <div style="font-size:12px;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:1.2px;margin-bottom:14px;">
          <i class="fa-solid fa-sliders"></i> &nbsp;Select Vehicle Axle Layout
        </div>
        <div id="tpms-layout-selector" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;">
          ${this._layoutSelectorHTML(axle)}
        </div>
      </div>

      <!-- Alert Banner -->
      <div id="tpms-alert-banner-container">
        ${this._alertBannerHTML(activePressureAlerts, tyres.length, minPSI)}
      </div>

      <!-- Chassis + Tyre Layout -->
      <div class="card span-12" style="padding:22px 20px;margin-bottom:16px;">
        <div class="card-header" style="margin-bottom:18px;">
          <span class="card-title" style="font-size:15px;">
            <i class="fa-solid fa-truck-monster"></i>
            Top-View Chassis: <span id="tpms-layout-title">${this._layoutLabel(axle)}</span>
          </span>
          <span class="card-tag sensor">433 MHz RF TPMS</span>
        </div>
        <div id="tpms-chassis-layout">
          ${this._chassisLayout(tyres, axle, minPSI)}
        </div>
      </div>

      <!-- Safety Threshold Bar -->
      <div class="card span-12" style="padding:14px 20px;background:rgba(0,210,255,0.03);border:1px solid var(--border-color);">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="width:40px;height:40px;border-radius:50%;background:rgba(0,210,255,0.1);border:1px solid var(--primary);display:flex;align-items:center;justify-content:center;color:var(--primary);font-size:16px;">
              <i class="fa-solid fa-shield-halved"></i>
            </div>
            <div>
              <div style="font-size:13px;font-weight:800;color:#fff;">
                ${this._vehicleType==='tipper'?'Tipper Minimum Safety Threshold':'Minimum Safety Pressure Threshold Logic'}
              </div>
              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;" id="tpms-threshold-desc">
                ${this._vehicleType==='tipper'
                  ? 'Tipper trucks carry heavier point loads — alert triggers below <strong>100.0 PSI</strong>. Recommended tyre: 120 PSI (loaded), 110 PSI (steer).'
                  : 'Triggers acoustic &amp; telematics alert <strong>ONLY when pressure drops below 95.0 PSI</strong> or when a rapid leak occurs.'}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;" id="tpms-threshold-pills">
            ${this._thresholdPills(minPSI, normalPSI)}
          </div>
        </div>
      </div>
    `;

    window.tpmsComp = this;
    window.tpmsComp._currentData = data;
  }

  // ------- Layout selector HTML -------
  _layoutSelectorHTML(activeAxle) {
    const configs = [
      { id:'4x2',        label:'4X2',        tyres:6,  desc:'Tractor · 6 tyres',  svg: this._svg4x2() },
      { id:'6x2',        label:'6X2',        tyres:10, desc:'Tractor · 10 tyres', svg: this._svg6x2() },
      { id:'6x4',        label:'6X4',        tyres:10, desc:'Tractor · 10 tyres', svg: this._svg6x4() },
      { id:'8x4',        label:'8X4',        tyres:12, desc:'Tractor · 12 tyres', svg: this._svg8x4() },
      { id:'tipper-6x4', label:'6X4 TIPPER', tyres:10, desc:'Tipper · 10 tyres',  svg: this._svg6x4() },
      { id:'tipper-8x4', label:'8X4 TIPPER', tyres:12, desc:'Tipper · 12 tyres',  svg: this._svg8x4() },
    ];
    return configs.map(c => {
      const active = c.id === activeAxle;
      return `
        <div onclick="window.tpmsComp._selectLayout('${c.id}')"
          style="cursor:pointer;border:2px solid ${active?'var(--primary)':'var(--border-color)'};
          border-radius:6px;padding:10px 8px;background:${active?'rgba(218,41,28,0.1)':'rgba(255,255,255,0.03)'};
          text-align:center;transition:all .2s;position:relative;">
          ${active?'<div style="position:absolute;top:4px;right:6px;font-size:9px;color:var(--primary);font-weight:800;">✓ ACTIVE</div>':''}
          ${c.svg}
          <div style="font-size:12px;font-weight:800;color:${active?'var(--primary)':'#fff'};margin-top:8px;">${c.label}</div>
          <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">${c.desc}</div>
        </div>`;
    }).join('');
  }

  _selectLayout(id) {
    const isTipper = id.startsWith('tipper');
    this._vehicleType = isTipper ? 'tipper' : 'tractor';
    this._selectedLayout = id;
    const data = window.tpmsComp._currentData;
    if (data) {
      const container = document.getElementById('view-tpms');
      if (container) { container.innerHTML = ''; this.render(container, data); }
    }
  }

  _setType(type) {
    this._vehicleType = type;
    const data = window.tpmsComp._currentData;
    if (data) {
      const container = document.getElementById('view-tpms');
      if (container) { container.innerHTML = ''; this.render(container, data); }
    }
  }

  // ------- Axle detection -------
  _detectAxle(model, count) {
    if (model) {
      if (/8x4/i.test(model)) return '8x4';
      if (/6x4/i.test(model)) return '6x4';
      if (/6x2/i.test(model)) return '6x2';
      if (/4x2/i.test(model)) return '4x2';
    }
    if (count >= 12) return '8x4';
    if (count >= 10) return '6x2';
    return '4x2';
  }

  _layoutLabel(axle) {
    const map = {
      '4x2':'4X2 — 6 Tyres','6x2':'6X2 — 10 Tyres','6x4':'6X4 — 10 Tyres',
      '8x4':'8X4 — 12 Tyres','tipper-6x4':'6X4 Tipper — 10 Tyres','tipper-8x4':'8X4 Tipper — 12 Tyres'
    };
    return map[axle] || axle;
  }

  // ------- Chassis layout dispatcher -------
  _chassisLayout(tyres, axle, minPSI) {
    if (axle === '4x2')                    return this._layout4x2(tyres, minPSI);
    if (axle === '8x4' || axle === 'tipper-8x4') return this._layout8x4(tyres, minPSI);
    return this._layout6x2(tyres, minPSI); // 6x2, 6x4, tipper-6x4
  }

  _colWrap(cards, id) {
    return `<div style="display:flex;flex-direction:column;gap:10px;" id="${id}">${cards}</div>`;
  }

  _axleLabel(text) {
    return `<div style="text-align:center;font-size:9px;font-weight:800;color:var(--primary);letter-spacing:1.1px;text-transform:uppercase;padding:2px 0;">${text}</div>`;
  }

  // LAYOUT A — 4x2 (6 tyres)
  _layout4x2(t, minPSI) {
    const [fl,fr,rli,rlo,rri,rro] = t;
    return `<div style="display:grid;grid-template-columns:200px 1fr 200px;gap:20px;align-items:center;">
      ${this._colWrap(this._axleLabel('FRONT AXLE')+this._card(fl,minPSI)+this._axleLabel('REAR DRIVE AXLE')+this._card(rli,minPSI)+this._card(rlo,minPSI),'tpms-left-wheels')}
      ${this._truckImg('4x2 — 6 Tyres')}
      ${this._colWrap(this._axleLabel('FRONT AXLE')+this._card(fr,minPSI)+this._axleLabel('REAR DRIVE AXLE')+this._card(rri,minPSI)+this._card(rro,minPSI),'tpms-right-wheels')}
    </div>`;
  }

  // LAYOUT B — 6x2 / 6x4 / tipper-6x4 (10 tyres)
  _layout6x2(t, minPSI) {
    const [fl,fr,mli,mlo,mri,mro,rli,rlo,rri,rro] = t;
    const mid = (this._selectedLayout==='6x4'||this._selectedLayout==='tipper-6x4')?'DRIVE AXLE 1':'MID AXLE';
    return `<div style="display:grid;grid-template-columns:200px 1fr 200px;gap:20px;align-items:center;">
      ${this._colWrap(this._axleLabel('FRONT AXLE')+this._card(fl,minPSI)+this._axleLabel(mid)+this._card(mli,minPSI)+this._card(mlo,minPSI)+this._axleLabel('REAR AXLE')+this._card(rli,minPSI)+this._card(rlo,minPSI),'tpms-left-wheels')}
      ${this._truckImg('6x2/6x4 — 10 Tyres')}
      ${this._colWrap(this._axleLabel('FRONT AXLE')+this._card(fr,minPSI)+this._axleLabel(mid)+this._card(mri,minPSI)+this._card(mro,minPSI)+this._axleLabel('REAR AXLE')+this._card(rri,minPSI)+this._card(rro,minPSI),'tpms-right-wheels')}
    </div>`;
  }

  // LAYOUT C — 8x4 / tipper-8x4 (12 tyres)
  _layout8x4(t, minPSI) {
    const [f1l,f1r,f2l,f2r,d1li,d1lo,d1ri,d1ro,d2li,d2lo,d2ri,d2ro] = t;
    return `<div style="display:grid;grid-template-columns:200px 1fr 200px;gap:20px;align-items:center;">
      ${this._colWrap(this._axleLabel('STEER AXLE 1')+this._card(f1l,minPSI)+this._axleLabel('STEER AXLE 2')+this._card(f2l,minPSI)+this._axleLabel('DRIVE AXLE 1')+this._card(d1li,minPSI)+this._card(d1lo,minPSI)+this._axleLabel('DRIVE AXLE 2')+this._card(d2li,minPSI)+this._card(d2lo,minPSI),'tpms-left-wheels')}
      ${this._truckImg('8x4 — 12 Tyres')}
      ${this._colWrap(this._axleLabel('STEER AXLE 1')+this._card(f1r,minPSI)+this._axleLabel('STEER AXLE 2')+this._card(f2r,minPSI)+this._axleLabel('DRIVE AXLE 1')+this._card(d1ri,minPSI)+this._card(d1ro,minPSI)+this._axleLabel('DRIVE AXLE 2')+this._card(d2ri,minPSI)+this._card(d2ro,minPSI),'tpms-right-wheels')}
    </div>`;
  }

  // ------- Truck top-view image -------
  _truckImg(label) {
    return `<div style="min-height:480px;background:rgba(0,0,0,0.55);border:1px solid var(--border-color);border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:14px 10px;box-shadow:inset 0 0 20px rgba(0,210,255,0.08);">
      <div style="font-weight:800;color:var(--primary);font-size:11px;text-transform:uppercase;letter-spacing:1.4px;"><i class="fa-solid fa-arrow-up"></i> FRONT (CABIN)</div>
      <img src="assets/volvo_truck_top_view.png" alt="Volvo FH Top View"
        style="height:400px;width:100%;object-fit:contain;filter:drop-shadow(0 0 18px rgba(0,210,255,0.6));"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
      <div style="display:none;color:var(--text-dim);font-size:12px;text-align:center;flex-direction:column;align-items:center;gap:6px;">
        <i class="fa-solid fa-truck-front" style="font-size:60px;color:rgba(0,210,255,0.4);"></i>
        <span style="font-weight:800;color:#fff;font-size:13px;">VOLVO FH ${label}</span>
      </div>
      <div style="font-weight:800;color:var(--text-muted);font-size:10px;text-transform:uppercase;letter-spacing:1.4px;"><i class="fa-solid fa-arrow-down"></i> REAR · ${label}</div>
    </div>`;
  }

  // ------- Tyre card -------
  _card(tyre, minPSI) {
    if (!tyre || !tyre.pos) return '<div style="height:70px;background:rgba(255,255,255,0.02);border:1px dashed var(--border-color);border-radius:4px;"></div>';
    const press = tyre.press != null ? tyre.press : 105;
    const temp  = tyre.temp  != null ? tyre.temp  : 42;
    const isCrit = press < minPSI || tyre.status === 'CRITICAL';
    const isWarn = !isCrit && (tyre.status === 'WARNING' || temp > 65);
    const sc = isCrit ? 'var(--danger)' : (isWarn ? 'var(--warning)' : 'var(--success)');
    const label = isCrit ? `< ${minPSI} PSI!` : (isWarn ? 'WARNING' : 'NORMAL');
    return `<div class="tyre-card ${isCrit?'critical':isWarn?'warning':'normal'}" style="padding:10px 12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;">
        <span style="color:var(--text-muted);font-weight:700;">${tyre.pos}</span>
        <span style="color:${sc};font-weight:800;font-size:9px;">${label}</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin:4px 0;">
        <span style="color:${isCrit?'var(--danger)':'#fff'};font-size:18px;font-weight:800;">${press.toFixed(1)}<span style="font-size:10px;color:var(--text-muted);"> PSI</span></span>
        <span style="font-size:12px;font-weight:700;color:var(--text-muted);">${temp.toFixed(1)}°C</span>
      </div>
      <div style="font-size:9px;font-family:monospace;color:var(--text-dim);">RF: ${tyre.id||'—'}</div>
    </div>`;
  }

  // ------- Alert banner -------
  _alertBannerHTML(alerts, total, minPSI) {
    if (alerts.length > 0) return `
      <div class="alert-banner" style="margin-bottom:14px;padding:12px 18px;">
        <div class="alert-banner-content">
          <i class="fa-solid fa-triangle-exclamation" style="font-size:20px;"></i>
          <div class="alert-banner-text">
            <h3 style="font-size:14px;">LOW TYRE PRESSURE ALERT</h3>
            <p style="font-size:11px;">Below ${minPSI} PSI: ${alerts.map(t=>t.pos+' ('+t.press.toFixed(1)+' PSI)').join(', ')}</p>
          </div>
        </div>
        <button class="sim-btn active" style="padding:5px 12px;font-size:11px;" onclick="window.telemetryEngine.resetAllTriggers()">Clear</button>
      </div>`;
    return `<div class="card" style="background:rgba(0,230,118,0.05);border:1px solid rgba(0,230,118,0.25);margin-bottom:14px;padding:10px 18px;">
      <div style="display:flex;align-items:center;gap:10px;font-size:12px;color:var(--success);font-weight:700;">
        <i class="fa-solid fa-circle-check" style="font-size:18px;"></i>
        All ${total} tyre pressures above minimum threshold (${minPSI} PSI). Chassis telemetry nominal.
      </div>
    </div>`;
  }

  // ------- Threshold pills -------
  _thresholdPills(minPSI, normalPSI) {
    const isTipper = this._vehicleType === 'tipper';
    return `
      <div style="background:rgba(0,230,118,0.08);border:1px solid rgba(0,230,118,0.25);padding:7px 14px;border-radius:4px;text-align:center;">
        <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Normal (Steer)</div>
        <div style="font-size:15px;font-weight:800;color:var(--success);">${isTipper?'110.0':normalPSI+'.0'} PSI</div>
      </div>
      ${isTipper?`<div style="background:rgba(0,180,255,0.08);border:1px solid rgba(0,180,255,0.25);padding:7px 14px;border-radius:4px;text-align:center;">
        <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Normal (Drive)</div>
        <div style="font-size:15px;font-weight:800;color:var(--primary);">120.0 PSI</div>
      </div>`:''}
      <div style="background:rgba(255,61,113,0.1);border:1px solid rgba(255,61,113,0.3);padding:7px 14px;border-radius:4px;text-align:center;">
        <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Min Alert</div>
        <div style="font-size:15px;font-weight:800;color:var(--danger);">${minPSI}.0 PSI</div>
      </div>
      <div style="font-size:10px;color:var(--text-muted);background:rgba(255,255,255,0.04);padding:7px 10px;border-radius:4px;border:1px solid var(--border-color);">
        <i class="fa-solid fa-microchip" style="color:var(--primary);"></i> 433 MHz RF<br>
        <span style="font-size:9px;">${isTipper?'Tipper Standard':'Tractor Standard'}</span>
      </div>`;
  }

  // ------- In-place update -------
  updateInPlace(data, tyres, alerts, axle, minPSI, normalPSI) {
    const banner = document.getElementById('tpms-alert-banner-container');
    if (banner) banner.innerHTML = this._alertBannerHTML(alerts, tyres.length, minPSI);
    const chassis = document.getElementById('tpms-chassis-layout');
    if (chassis) chassis.innerHTML = this._chassisLayout(tyres, axle, minPSI);
  }

  // ================================================================
  // SVG AXLE DIAGRAMS (top-view schematic like the reference image)
  // ================================================================

  // Shared wheel primitives
  _singleWheel(x, y, side) {
    const dx = side === 'L' ? -22 : 22;
    return `<rect x="${x+dx-5}" y="${y-8}" width="10" height="16" rx="2" fill="#1a1a1a" stroke="#555" stroke-width="1"/>`;
  }
  _dualWheel(x, y, side) {
    const dx = side === 'L' ? -28 : 18;
    return `
      <rect x="${x+dx-5}" y="${y-8}" width="9" height="16" rx="2" fill="#1a1a1a" stroke="#555" stroke-width="1"/>
      <rect x="${x+dx+6}" y="${y-8}" width="9" height="16" rx="2" fill="#1a1a1a" stroke="#555" stroke-width="1"/>`;
  }
  _axle(x, y1, y2) {
    return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#333" stroke-width="3"/>
            <circle cx="${x}" cy="${(y1+y2)/2}" r="5" fill="#222" stroke="#555" stroke-width="1.5"/>`;
  }

  // 4x2: front-single + rear-dual
  _svg4x2() {
    const W=160, H=70, cx=W/2;
    return `<svg viewBox="0 0 ${W} ${H}" width="130" height="55" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="15" width="${W-16}" height="40" rx="10" fill="#b8d4e8" opacity=".45"/>
      <rect x="8" y="18" width="30" height="34" rx="5" fill="#8ab0cc" opacity=".5"/>
      ${this._axle(50, 14, 56)}
      ${this._singleWheel(50, 35, 'L')}
      ${this._singleWheel(50, 35, 'R')}
      ${this._axle(120, 14, 56)}
      ${this._dualWheel(120, 35, 'L')}
      ${this._dualWheel(120, 35, 'R')}
    </svg>`;
  }

  // 6x2: front-single + mid-single + rear-dual
  _svg6x2() {
    const W=190, H=70;
    return `<svg viewBox="0 0 ${W} ${H}" width="130" height="55" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="15" width="${W-16}" height="40" rx="10" fill="#b8d4e8" opacity=".45"/>
      <rect x="8" y="18" width="30" height="34" rx="5" fill="#8ab0cc" opacity=".5"/>
      ${this._axle(50, 14, 56)}
      ${this._singleWheel(50, 35, 'L')}
      ${this._singleWheel(50, 35, 'R')}
      ${this._axle(110, 14, 56)}
      ${this._singleWheel(110, 35, 'L')}
      ${this._singleWheel(110, 35, 'R')}
      ${this._axle(155, 14, 56)}
      ${this._dualWheel(155, 35, 'L')}
      ${this._dualWheel(155, 35, 'R')}
    </svg>`;
  }

  // 6x4: front-single + dual + dual
  _svg6x4() {
    const W=190, H=70;
    return `<svg viewBox="0 0 ${W} ${H}" width="130" height="55" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="15" width="${W-16}" height="40" rx="10" fill="#b8d4e8" opacity=".45"/>
      <rect x="8" y="18" width="30" height="34" rx="5" fill="#8ab0cc" opacity=".5"/>
      ${this._axle(50, 14, 56)}
      ${this._singleWheel(50, 35, 'L')}
      ${this._singleWheel(50, 35, 'R')}
      ${this._axle(118, 14, 56)}
      ${this._dualWheel(118, 35, 'L')}
      ${this._dualWheel(118, 35, 'R')}
      ${this._axle(158, 14, 56)}
      ${this._dualWheel(158, 35, 'L')}
      ${this._dualWheel(158, 35, 'R')}
    </svg>`;
  }

  // 8x4: single+single + dual+dual
  _svg8x4() {
    const W=220, H=70;
    return `<svg viewBox="0 0 ${W} ${H}" width="130" height="55" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="15" width="${W-16}" height="40" rx="10" fill="#b8d4e8" opacity=".45"/>
      <rect x="8" y="18" width="30" height="34" rx="5" fill="#8ab0cc" opacity=".5"/>
      ${this._axle(48, 14, 56)}
      ${this._singleWheel(48, 35, 'L')}
      ${this._singleWheel(48, 35, 'R')}
      ${this._axle(78, 14, 56)}
      ${this._singleWheel(78, 35, 'L')}
      ${this._singleWheel(78, 35, 'R')}
      ${this._axle(148, 14, 56)}
      ${this._dualWheel(148, 35, 'L')}
      ${this._dualWheel(148, 35, 'R')}
      ${this._axle(188, 14, 56)}
      ${this._dualWheel(188, 35, 'L')}
      ${this._dualWheel(188, 35, 'R')}
    </svg>`;
  }
}

window.TPMSComponent = TPMSComponent;

