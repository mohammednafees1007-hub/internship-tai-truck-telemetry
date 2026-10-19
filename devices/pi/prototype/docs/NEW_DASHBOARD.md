# Truck telemetry dashboard — Pi deployment

Reference repository: https://github.com/dganeshsci-commits/truck-telemetry
Verified remote HEAD on 2026-10-18: 2315005f96ce87cf875126a14cfcd2c03fc1c9f4.
Local checkout: `/home/nafees/system design/dashboard-new`.

## Open and operate

- On the Pi: http://127.0.0.1:3000
- On the same LAN: http://192.168.29.243:3000 (use the Pi's current IP if it changes).
- Service: `systemctl --user status prototype-dashboard.service`
- Start gateway + dashboard: `prototype/scripts/start.sh`
- Start/stop camera from **Driver Monitoring**. The dashboard never requests a laptop webcam. Camera processing uses the existing isolated Pi camera service.
- Build after source edits: `prototype/scripts/build_dashboard.sh`.

The new dashboard service is enabled at login/boot using the existing user linger setup. It uses the existing ESP32 USB gateway; no second serial reader, firmware replacement, Wi-Fi ESP32 supervisor, remote inference, or external deployment is started.

## Connected functionality

The Pi React entry point is `src/PiDashboard.tsx`; the upstream `src/App.tsx` and reference views remain in the repository. The existing FleetLogix sidebar and dark visual style are reused. The active entry avoids sample fleet/driver records and the browser model supervisor. Production `npm run build` builds the React assets; `npm start` runs the local Python adapter. Reference build scripts remain explicitly named `*:reference`.

- IMU: actual gravity-free acceleration, all gyro axes, original quaternion, derived roll/pitch/yaw, live chart, per-source receipt times and source counters. Gyro conversion is rad/s to degrees/s; relative yaw is not a location heading. Source target 50 Hz; UI updates 10 Hz, charts sample 5 Hz. History in browser RAM is a 150-point moving window, not a full-rate archive.
- RFID: live RC522 readiness, UID and scan time; persistent UID/name registration, edit and removal. Unknown cards remain unassigned. Only name identification is implemented, with no ignition, speed simulation, lockout or authentication side effects. A real scan of 229D3000 was observed and mapped to ganash.
- Fatigue: Pi camera preview, actual model score/state, eye and mouth status, EAR/MAR, head pose, blink/yawn counts, session trend, explicit no-face/stopped/unavailable states, and camera start/stop controls. Target 5 FPS. No recordings. Model accuracy and threshold timing require further real-person validation; PERCLOS/closure duration are not fabricated.
- Motion events: sustained acceleration/braking, lateral acceleration plus gyro cornering, and 0.5-second mean-removed vector vibration RMS threshold. Duplicate source samples and ESP restarts are handled. Default disabled until the operator verifies +X forward/+Y lateral/+Z up in Settings; these are prototype thresholds, not validated driving classifications.
- Persistent event log with acknowledgement (maximum 1,000 records; latest 100 shown), saved settings, and JSON snapshot/chart/event export.
- Single prototype vehicle; no invented vehicle plate, ignition, engine, speed or mileage.

GPS, fuel and dependent geofencing/map routes are excluded from the active UI. GPS payloads are stripped from this dashboard's adapter output. Ultrasonic raw echo and estimated distance are now included (see the addition below). Their earlier services/files have not been activated as part of this task.

## Architecture and persistence

FastAPI `prototype/dashboard_service/app.py` serves compiled UI on port 3000. It consumes the gateway's 50 Hz WebSocket on port 8765, polls independent camera results on port 8766, and publishes latest snapshots to browser clients at 10 Hz through `/api/pi/stream`. Camera preview is proxied through the same origin. A missing source clears its values rather than refreshing old measurements. Browser transport loss clears live readings too.

Driver mappings, event history and motion settings are stored at `prototype/build/dashboard.sqlite3` (local data; do not commit it). Events preserve source receipt/capture timestamps. A fresh scan is deduplicated by ESP boot ID + RFID event sequence. Database survives service restarts. The dashboard and camera controls are for the trusted local LAN; no public hosting or GitHub deployment is claimed.

## Checks

24 distinct isolated tests pass across dashboard, gateway and prepared GPS relay. Dashboard checks cover mapping persistence, UID/name validation, source exclusion, stale masking, duplicate scan suppression, sustained motion thresholds, ESP restart handling, settings persistence, cross-origin mutation rejection and event acknowledgement. Synthetic fixtures run against temporary databases and never enter the live gateway.

Frontend TypeScript checks and production build pass. Browser checks confirm live IMU values and quaternion, actual no-face camera preview, start/stop control and clearing of stopped monitoring values. See `docs/dashboard-live-verification.json` for measured live adapter rates and `docs/dashboard-new-live.png` for the final visible page.

### Commissioning update

User tapped real card `229D3000` and requested the name `ganash`. The mapping was saved and verified in the UI and after a dashboard restart. It does not control vehicle activation. The IMU later stopped reporting during the final check while RC522/USB stayed connected; the adapter shows those statuses separately. A software EN reset did not restore BNO085 initialization. A physical ESP32/IMU power-cycle was requested; see the final verification note for its outcome. Camera was stopped after its start/stop test and its automatic boot start was disabled; use Driver Monitoring to start it when wanted.

Power-cycle recovery confirmed (2026-10-18): user unplugged/reconnected ESP32 and tapped the card. BNO085 initialization and all three reports recovered at approximately 50.1 Hz. Dashboard received fresh IMU values; UID 229D3000 resolved to ganash. A five-second observation showed only ok IMU status, zero new invalid serial packets and zero serial gaps. Earlier IMU failure is resolved; camera remains stopped.

## Ultrasonic dashboard addition — 2026-10-18

SR04M-2 trigger/echo is now enabled on ESP32 D25/D33. A GPIO edge interrupt captures echo widths without blocking the IMU/main loop. Triggers are spaced at 100 ms (10 Hz), with a 40 ms timeout. Firmware sends raw echo_us, a valid sample counter and MCU sample time. Invalid/missing echoes do not carry a new distance. The Pi gateway preserves that raw pulse. The new dashboard adapter estimates probe-to-surface distance using 343 m/s and displays centimetres, pulse duration, status and receipt time. Stale or invalid samples are blank. No tank depth, percentage, litres or fuel calculation is implemented. GPS remains excluded. The dashboard and sensor services are started for verification; camera and GPS services remain stopped. Firmware rollback binaries are in build/esp32-before-ultrasonic.
