# Nexmei — Connected Clarity for Truck Owners

**Nexmei is a truck telemetry system built around connected clarity: collecting scattered data, bringing it together, and turning it into a clear, transparent view for truck owners.**

Truck information is often spread across separate sensors, tracking devices, alerts, and operational records. Nexmei's vision is to connect these sources in one place so owners can understand where their trucks are, how they are being driven, and what needs attention.

## What connected clarity means

- **Collect scattered data:** Bring together information such as GPS location, driving behavior, fuel levels, tyre pressure, battery health, and maintenance signals.
- **Connect the information:** Organize related readings around each truck and its activity, giving individual measurements useful context.
- **Make operations transparent:** Present understandable dashboards and alerts so owners can see vehicle condition, follow operations, and make informed decisions.

The goal is simple: give truck owners a clear picture of their trucks through connected, understandable data.

## Current project

### Architecture and next build

The agreed direction is one owner and one fleet, with Python acquisition on Raspberry Pi 5 and cloud processing behind this existing web dashboard. Priorities are distance travelled, driving behavior and fuel consumption. Reuse the current frontend; do not rebuild it from scratch.

- [Final architecture and phased implementation plan](docs/ARCHITECTURE.md)
- [Current audit and file-by-file reuse plan](docs/AUDIT_AND_REUSE.md)
- [Ready-to-paste Codex build instructions](docs/CODEX_BUILD_PROMPT.md)

These documents specify the next implementation; they do not claim that the Python edge service or cloud backend has already been built. TPMS and battery management are excluded from the new scope but still exist in this prototype pending implementation. Camera AI integration is on hold until the owner supplies the updated model/code; future local inference stores results only, not video.

Upstream code synchronized on 2026-10-06 from [the original truck-telematics repository](https://github.com/dganeshsci-commits/truck-telematics) at commit `212e21d`. The Nexmei introduction and historical audit are retained. Completion lists and audit findings below predate this synchronization; use the current audit and architecture linked above for the agreed scope and remaining work.

This repository is a copy of [truck-telematics-command-center](https://github.com/mohammednafees1007-hub/truck-telematics-command-center), continued under the Nexmei name. The current implementation is a dependency-free HTML, CSS, and JavaScript dashboard prototype with simulated fleet telemetry and interactive operational views. Live sensor connections, a production backend, and secure authentication remain future integration work, as detailed below.

## Run locally

From the repository folder:

```powershell
python -m http.server 4173
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/).

Demo credentials:

- Administrator: `admin123`
- Operator: `user123`

These credentials are only suitable for this local prototype.

## What has been completed

### Visual redesign

- Implemented the Ferrari-inspired design specification from `DESIGN-ferrari.md`.
- Added a near-black editorial canvas with restrained Rosso Corsa accents.
- Created a cinematic split-screen authentication gateway.
- Added an editorial fleet-command hero and stronger dashboard hierarchy.
- Standardized sharp cards, controls, buttons, badges, tables, and modals.
- Improved typography, spacing, responsive behavior, and mobile bottom navigation.
- Added visible keyboard focus and reduced-motion support.

### Dashboard capabilities

- Vehicle and driver overview.
- Live GPS map and route tracking.
- Truck dynamics and driving behavior.
- Fuel monitoring with tilt-corrected measurements.
- TPMS pressure and temperature monitoring.
- Multi-camera/ADAS prototype views.
- Battery and electrical health.
- Fleet management and vehicle registration.
- Predictive-maintenance prototype.
- Admin and view-only operator modes.
- Simulated events for fuel theft, tyre leakage, incline, and driver fatigue.

### Reliability fixes

- Corrected admin controls remaining read-only after login.
- Hardened Leaflet initialization when planned-route data is absent.
- Replaced an unavailable Fleet icon.
- Verified successful HTTP serving, map loading, admin permissions, and clean browser startup after the redesign.

### Review and documentation

- Completed dedicated UI, UX, and production-data audits.
- Added [DASHBOARD_AUDIT_AND_DATA_REQUIREMENTS.md](DASHBOARD_AUDIT_AND_DATA_REQUIREMENTS.md), covering current fields, missing production inputs, update frequencies, validation, retention, APIs, security, privacy, and delivery priorities.

## What is still left

### Immediate product fixes

- Repair the Alerts modal and standardize its data schema and render contract.
- Make primary navigation fully keyboard accessible with correct link/button semantics.
- Add complete dialog behavior: accessible names, focus trapping, Escape handling, focus restoration, and inert backgrounds.
- Improve mobile access to navigation items that currently require horizontal scrolling.
- Replace the mobile Fleet table with stacked cards or a vehicle detail drill-in.
- Replace automatic Fleet saves with explicit Edit, Save, Cancel, validation, and undo feedback.
- Correct duplicated speed units in the Fleet view.

### Real telemetry integration

- Replace simulated values with timestamped telemetry carrying source, sequence, freshness, accuracy, and quality.
- Add real vehicle, driver, gateway, sensor, trip, route, geofence, and calibration records.
- Connect GNSS, fuel sensors, IMU, TPMS, battery, camera/ADAS, and preferably J1939/CAN data.
- Separate raw fuel height from calibrated and tilt-corrected volume.
- Add device and sensor heartbeats with stale/offline handling.
- Add historical time-series storage and query APIs.

### Backend and operations

- Build REST APIs for fleets, vehicles, trips, telemetry, routes, alerts, maintenance, assignments, and policies.
- Add MQTT or HTTPS batch ingestion with validation and idempotency.
- Add WebSocket/SSE delivery for live telemetry and alert updates.
- Implement durable alert states: Open, Acknowledged, Resolved, and Suppressed.
- Add service history, work orders, DTCs, and explainable maintenance predictions.

### Security and privacy

- Replace hardcoded demo passwords and client-side roles with OIDC/OAuth2 and tenant-scoped RBAC.
- Use secure HttpOnly sessions and MFA for administrators.
- Give each gateway a unique mTLS identity with certificate rotation and revocation.
- Audit logins, assignments, rule changes, alert actions, exports, and video access.
- Apply limited access and retention to driver location, behavior, and cabin-video data.

## Current architecture

- Frontend: HTML5, CSS3, vanilla JavaScript.
- Mapping: Leaflet.
- Charts: Chart.js.
- 3D/visualization: Three.js.
- Icons: Font Awesome.
- Data source: in-memory simulation engine in `js/simulation.js`.

## Important prototype limitation

Maintenance predictions, camera detections, theft warnings, and trend values are simulated or hardcoded. They must not be presented as measured production facts until real sources, timestamps, persistence, sensor quality, and model provenance are connected.

## Main files

- `index.html` — application shell and dialogs.
- `css/styles.css` — complete responsive design system.
- `js/app.js` — application coordination and roles.
- `js/simulation.js` — simulated fleet and telemetry data.
- `js/components/` — dashboard views.
- `DESIGN-ferrari.md` — visual-design specification.
- `DASHBOARD_AUDIT_AND_DATA_REQUIREMENTS.md` — implementation roadmap and data contract guidance.

