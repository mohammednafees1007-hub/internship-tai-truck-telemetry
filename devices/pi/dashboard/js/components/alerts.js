/**
 * Dedicated Centralized Alerts Component
 * Categorized Telematics Events with Actionable Recommendations & Filtering
 */

class AlertsComponent {
  constructor() {
    this.currentFilter = 'ALL';
  }

  render(container, alertsArg) {
    // Safely handle passed alerts array
    const alerts = Array.isArray(alertsArg) ? alertsArg : [];
    const filteredAlerts = alerts.filter(a => {
      if (this.currentFilter === 'ALL') return true;
      return (a.severity || 'INFO').toUpperCase() === this.currentFilter;
    });

    container.innerHTML = `
      <div class="page-title-row" style="margin-bottom: 20px;">
        <div>
          <h2 style="font-size: 18px;"><i class="fa-solid fa-bell" style="color: var(--primary);"></i> Centralized Telematics Alerts & Notifications</h2>
          <div class="page-subtitle" style="font-size: 12px;">Real-time edge event hub: Overspeed, Fuel Theft, TPMS, ADAS & Maintenance</div>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="sim-btn ${this.currentFilter === 'ALL' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="window.alertsComp.setFilter('ALL')">All (${alerts.length})</button>
          <button class="sim-btn ${this.currentFilter === 'CRITICAL' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="window.alertsComp.setFilter('CRITICAL')">Critical</button>
          <button class="sim-btn ${this.currentFilter === 'WARNING' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="window.alertsComp.setFilter('WARNING')">Warning</button>
          <button class="sim-btn ${this.currentFilter === 'INFO' ? 'active' : ''}" style="padding: 4px 10px; font-size: 11px;" onclick="window.alertsComp.setFilter('INFO')">Info</button>
        </div>
      </div>

      <!-- Alerts Feed Table -->
      <div class="card custom-table-container">
        <table class="custom-table">
          <thead>
            <tr>
              <th>Severity</th>
              <th>Time</th>
              <th>Vehicle ID</th>
              <th>Location</th>
              <th>Category & Description</th>
              <th>Action Required</th>
              <th>Resolve</th>
            </tr>
          </thead>
          <tbody>
            ${filteredAlerts.length === 0 ? `
              <tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">No alerts match filter criteria.</td></tr>
            ` : filteredAlerts.map(alert => {
              const isCrit = alert.severity === 'Critical';
              const isWarn = alert.severity === 'Warning';
              const badgeClass = isCrit ? 'danger' : (isWarn ? 'warning' : 'info');
              const badgeColor = isCrit ? 'var(--danger)' : (isWarn ? 'var(--warning)' : 'var(--info)');

              return `
                <tr>
                  <td>
                    <span class="status-badge ${badgeClass}" style="border-color: ${badgeColor};">
                      <i class="fa-solid ${isCrit ? 'fa-triangle-exclamation' : (isWarn ? 'fa-circle-exclamation' : 'fa-info-circle')}"></i>
                      ${alert.severity}
                    </span>
                  </td>
                  <td style="font-family: monospace; font-size: 11px; color: var(--text-muted);">${alert.time}</td>
                  <td><strong style="color: #fff;">${alert.vehicle}</strong></td>
                  <td style="font-size: 11px; color: var(--text-muted);">${alert.location}</td>
                  <td>
                    <div style="font-weight: 700; color: #fff; font-size: 13px;">${alert.category}</div>
                    <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">${alert.desc}</div>
                  </td>
                  <td style="font-size: 12px; color: var(--primary); font-weight: 500;">
                    <i class="fa-solid fa-square-check"></i> ${alert.action}
                  </td>
                  <td>
                    <button class="sim-btn" style="padding: 4px 8px; font-size: 10px;" onclick="window.telemetryEngine.resetAllTriggers()">Clear</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  setFilter(filter) {
    this.currentFilter = filter;
    if (window.appInstance) {
      const content = document.getElementById('modal-alerts-content');
      if (content) {
        this.render(content, window.appInstance.getAlertsList());
      }
    }
  }
}

window.AlertsComponent = AlertsComponent;
window.alertsComp = new AlertsComponent();

