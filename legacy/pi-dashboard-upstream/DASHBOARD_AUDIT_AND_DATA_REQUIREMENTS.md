# Truck Telematics Dashboard Audit and Data Requirements

> Superseded for current implementation planning by [the updated audit and reuse plan](docs/AUDIT_AND_REUSE.md) and [Nexmei architecture](docs/ARCHITECTURE.md). The original observations below are preserved as historical context, including findings fixed upstream or removed from scope.

> Historical audit: this report predates the upstream synchronization on 2026-10-06 from `dganeshsci-commits/truck-telematics` at `212e21d607b18ea6843a4cb02586c100b60c26cf`. That update includes tracking, map, vehicle-switching, and alert-rendering changes. Findings below must be revalidated against the updated code; they are not a fresh audit. The owner is defining revised requirements, and the final architecture and scope reconciliation remain pending.

## Executive summary

The dashboard is a strong visual prototype with broad simulated coverage: fleet identity, trips, GPS/routes, dynamics, fuel, tilt, TPMS, battery, cameras/ADAS, driver state, alerts, and predictive maintenance. It is not yet production telemetry. Most values are in-memory mocks or hardcoded UI claims and lack timestamps, source quality, persistence, audit history, and secure backend authorization.

The immediate product priorities are:

1. Repair and standardize the alert workflow.
2. Make navigation and dialogs keyboard/screen-reader usable.
3. Replace simulated values with timestamped, quality-scored telemetry.
4. Introduce secure authentication, device identity, and tenant-scoped RBAC.
5. Add durable alert, trip, assignment, and maintenance records.

## UI improvements completed

- Standardized the header user and role controls.
- Added visible keyboard focus rings and selection styling.
- Refined editorial spacing and dividers across non-overview pages.
- Calmed table typography and removed modal shadows.
- Improved tablet/mobile header and card behavior.
- Added reduced-motion support.

## UX findings

### Critical

- The Alerts modal is broken. `toggleAlertModal()` passes alerts as the second render argument, while `AlertsComponent.render()` reads the fourth argument. The producer and component also use incompatible alert schemas. Define one schema and render signature, then support empty, open, acknowledged, and resolved states.

### High priority

- Sidebar navigation uses anchors without `href`, so it is mouse-oriented and lacks proper link/button semantics. Use real buttons or hash links, keyboard activation, and `aria-current`.
- Modals need `role="dialog"`, `aria-modal`, accessible names, focus management, Escape handling, focus restoration, and an inert background.
- Mobile navigation hides later destinations behind horizontal scrolling with no cue. Use a More menu or clear scroll affordance.
- Fleet tables require horizontal scrolling on mobile. Use stacked vehicle cards or a detail drill-in.
- “Switch” is ambiguous. Use “Switch role / Sign out” in the prototype; production roles must come from server authorization.

### Medium priority

- Authenticate identity first and derive role instead of asking the user to select one.
- Connect labels to login controls and announce errors with `aria-live`.
- Put fleet exceptions, alerts, ETA risk, and action queues above the large brand hero.
- Announce active-truck changes and link Fleet rows to vehicle details.
- Replace auto-save plus browser alerts with explicit Edit/Save/Cancel, validation, and nonblocking confirmation.
- Validate vehicle ID uniqueness, models, locations, and numeric ranges.
- Do not rely on color alone for state and severity.
- Fix duplicated speed units in Fleet (`km/h km/h`).
- Render plain text—not disabled inputs—for view-only users.

## Data currently represented

- Vehicle and assignment: vehicle ID, model, driver.
- Trips: trip number/date, start/end, origin, destination, distance, ETA.
- Location and route: latitude/longitude, location name, route compliance, geofence state.
- Driving: speed, acceleration, braking, harsh events, driving score.
- Fuel: capacity, raw/corrected height and volume, percentage, range, consumption, theft/leak flags.
- Orientation: pitch, roll, yaw.
- Tyres: wheel position, pressure, temperature, status.
- Electrical: voltage, current, state of charge/health, temperature, status.
- Safety: ADAS state, drowsiness, distraction.
- Maintenance: overall and component health, risk, status, predicted maintenance.
- History: speed, acceleration, fuel, tyre pressure, and temperature arrays.

## Production data that must be supplied

### Vehicle, driver, and trip master data

- Immutable vehicle, tenant, driver, trip, gateway, and sensor IDs.
- VIN/registration, make/model/year, axle/tyre layout, fuel type, tank geometry, timezone, calibration and firmware versions.
- Driver assignment effective dates, licence class/expiry, and shift boundaries.
- Planned route/version, waypoints, geofences, cargo weight/type, scheduled and actual timestamps.

### Telemetry envelope

Every event needs `schemaVersion`, `eventId`, `tenantId`, `vehicleId`, `gatewayId`, `sampledAt`, `receivedAt`, monotonic `seq`, source, firmware version, and a quality object containing validity, accuracy, and reason.

### GPS and dynamics

- Latitude, longitude, altitude, accuracy, heading, speed, ignition/engine state, odometer.
- Longitudinal/lateral/vertical acceleration, yaw rate, pitch, roll, and harsh-event threshold/version.

### Fuel

- Sensor height in millimetres, calibrated volume in litres, tilt-corrected volume, flow rate, tank temperature, calibration-table version, refill/theft/leak event confidence.
- Raw fuel height and volume must remain separate; current mock values incorrectly treat them as interchangeable.

### TPMS

- Stable wheel-position enum, sensor ID, canonical pressure in kPa, temperature, sensor battery, RSSI, last-seen time, leak rate, and status.

### Engine and electrical

- Battery/alternator data plus J1939/CAN engine RPM, coolant temperature, oil pressure, engine hours, DTC/SPN/FMI, brake wear/air pressure, DEF/AdBlue, transmission, and gear when available.

### Cameras and ADAS

- Camera ID/placement, connection/recording state, health, last frame time, and separate short-lived stream authorization.
- Event type, confidence, timestamp, duration, and model version for seatbelt, phone use, eyes closed, yawning, distraction, lane departure, collision, blind-spot, and object events.
- Raw video must not travel inside normal telemetry JSON.

### Maintenance and device health

- Service history, work orders, measured components, DTCs, last/next service date and odometer.
- Prediction model version, generation time, horizon, failure probability, confidence, and evidence.
- Gateway heartbeat, network strength, GPS fix, storage, CPU state, sensor last-seen, firmware, and configuration versions.

## Update and retention guidance

- IMU: acquire 50–100 Hz at the edge; upload event windows or 1–10 Hz aggregates.
- GPS: 1 Hz moving, 10–30 seconds idling, 1–5 minutes parked.
- Engine/fuel/battery: acquire 1–10 Hz; stream dashboard updates at about 1 Hz; persist 10–30 second aggregates.
- TPMS: normal broadcasts every 30–60 seconds, immediate anomaly events.
- ADAS events: immediate; camera health every 5–10 seconds; gateway heartbeat every 30 seconds.
- Retain detailed telemetry about 90 days and aggregates 2–5 years, subject to law and business policy. Keep video clips 7–30 days unless an incident/legal hold applies.

## Backend contracts

- REST resources for fleets, vehicles, latest telemetry, historical metrics, trips, routes, alerts, maintenance, geofences, assignments, and policy administration.
- MQTT ingest topic: `tenants/{tenantId}/vehicles/{vehicleId}/telemetry/v1`, QoS 1, schema validation, idempotent event IDs, and sequence handling.
- HTTPS batch ingest fallback.
- WebSocket/SSE stream for latest telemetry, alert lifecycle, vehicle status, and trip updates with heartbeat/reconnect cursor.
- Store canonical units and expose unit metadata in OpenAPI/schema definitions.

## Security and privacy

- Replace hardcoded passwords and `sessionStorage` roles with OIDC/OAuth2, MFA for admins, secure HttpOnly sessions, and tenant/object-scoped RBAC.
- Give every gateway a unique mTLS certificate with rotation/revocation; use TLS, encryption at rest, secure boot, and signed firmware.
- Audit login, assignments, threshold changes, alert acknowledgement, exports, and video access.
- Treat driver location, behaviour, and cabin video as personal/sensitive data with limited purpose, access, retention, deletion, and human review.

## Recommended delivery order

### P0

- Schemas, enums, canonical units, timestamps, freshness, and quality.
- Vehicle/device/trip master data.
- Secure authentication and RBAC.
- Real latest telemetry and offline/stale handling.
- Durable alerts with acknowledgement and audit history.
- Remove or label hardcoded UI claims.

### P1

- Historical time-series ingestion/query.
- Route/geofence service and configurable alert policies.
- Camera/device health and service records.

### P2

- Validated KPI aggregation and explainable maintenance/ADAS predictions after sufficient labelled data exists.

## Important limitation

Do not present the current maintenance predictions, camera detections, fuel-theft events, or 30-day trends as measured production facts. They remain simulated or hardcoded until real sources, timestamps, quality indicators, persistence, and model provenance are connected.

