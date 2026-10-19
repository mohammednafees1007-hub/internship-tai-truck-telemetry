# Laptop Codex handoff: original truck dashboard + internet GPS + Raspberry Pi

Prepared 2026-10-18. This is an implementation request for Codex on the user's laptop. Read this file and inspect the repository, then implement and verify the system. Do not stop at a plan. User intent: use the laptop as a temporary server, preserve their actual GitHub dashboard design, connect their phone and Raspberry Pi over the internet, verify real data, and move to navionrobotics.com/truck-tracking later.

## 1. Most important: use the user's actual dashboard

Repository: https://github.com/dganeshsci-commits/truck-telemetry

Clone a fresh copy, or inspect/reuse the user's existing checkout without overwriting local work:

```bash
git clone https://github.com/dganeshsci-commits/truck-telemetry.git
cd truck-telemetry
npm ci
```

Detect the laptop OS and supported Node version from package requirements; use a current compatible Node LTS. Do not assume this laptop has the Pi's Linux paths or ARM64 binaries.

The last inspected upstream revision was 2315005f96ce87cf875126a14cfcd2c03fc1c9f4. Check current origin before implementation, record the revision actually used, and follow applicable repository instructions. Preserve local changes if present.

**Keep the original `src/App.tsx`, views, sidebar, cards, charts, colours, layout, navigation and branding as the active UI.** The Pi agent created a separate `src/PiDashboard.tsx` entry for hardware bring-up; the user explicitly says that is NOT their intended dashboard. Do not import/copy that replacement or reproduce its simplified layout. On the fresh repository, keep `src/main.tsx` using the original App. Change data services and backend adapters in place. A minimal unavailable/offline badge or missing ultrasonic field is acceptable; do not redesign screens or hide entire existing views.

Capture the original dashboard before changes and compare it after integration. Retain a clearly labelled demo mode if useful, but live mode must not substitute mock fleet records, drivers, GPS positions, fatigue scores, satellite counts, ignition or speed for missing hardware data. Existing sample records can remain explicitly labelled demo data, separate from the one live prototype.

## 2. Architecture to implement

```text
Android phone on MOBILE DATA
        | HTTPS + phone write key
        v
Laptop server: original dashboard + authenticated GPS relay + telemetry ingest
        ^                                  |
        | Pi telemetry upload              | GPS latest-fix poll + receipt
        | HTTPS + Pi device key            v
Raspberry Pi gateway + separate camera/fatigue service
        ^
        | USB serial
ESP32: BNO085 IMU + RC522 RFID + SR04M-2 ultrasonic
```

Laptop should not read the ESP32 serial port or run a laptop webcam as the Pi camera. All actual acquisition/inference remains on the Pi. Phone, Pi and laptop need not share a network: Pi and phone use outbound HTTPS to the laptop's public test URL. A laptop LAN address alone does not meet this different-network requirement.

Build everything under `/truck-tracking/` NOW so later deployment to that domain subpath is tested, not deferred. Default local server port 3000; honour an environment PORT override. Local browser URL: `http://localhost:3000/truck-tracking/`.

## 3. What exists on the Pi — do not replace it

Pi user: `nafees`; last LAN address: `192.168.29.243` (discover/confirm if changed). Workspace: `/home/nafees/system design`.

- `prototype-sensors.service`: gateway on 8765, USB ESP32 at 460800 baud.
- `GET http://127.0.0.1:8765/api/v1/sensors/latest`
- `GET http://127.0.0.1:8765/health`
- `WS ws://127.0.0.1:8765/ws/sensors`: 50 Hz snapshots.
- `POST http://127.0.0.1:8765/api/v1/gps`: exactly latitude, longitude, accuracy_m, timestamp. Timestamp must include timezone. Returns `{accepted: true|false}`; 409 for rejected source times. Duplicate fixes do not refresh measurement time.
- `prototype-camera.service`: CSI Camera Module 3 Wide, ONNX inference on port 8766, 5 FPS target. It is currently stopped and boot auto-start disabled.
- `GET http://127.0.0.1:8766/api/v1/fatigue/latest`
- `GET http://127.0.0.1:8766/camera_feed`: latest JPEG, 503 when unavailable.
- `prototype-dashboard.service`: the Pi-only replacement UI on port 3000. Do not use it as the original laptop UI; do not expose this port through the laptop tunnel. Gateway and camera acquisition are independent of it.
- GPS shared-host relay worker exists but has NOT been deployed/activated against the domain. Do not accidentally run both old and new GPS workers.

If laptop Codex cannot SSH into the Pi using an existing authorised connection, do all laptop-side work and create a small `PI_AGENT_HANDOFF.md` and a transferable `pi_bridge` folder for Codex ON THE PI to install. Do not invent SSH access, credentials, reachability or test results. The same-LAN `ssh nafees@192.168.29.243` is a possible access path only if it actually works and the user has access. Never request passwords/private keys in chat. Public laptop hosting does not itself create remote SSH access to the Pi.

No firmware flash, GPIO changes or model download is needed for this laptop task. Do not run the upstream ESP32 Wi-Fi firmware or its Python model supervisor as a substitute for the commissioned USB gateway.

## 4. Pi sensor contracts and units

See `pi-reference/` in the handoff bundle for actual gateway/source code. Important fields from the canonical sensor snapshot:

```text
schema_version, device_id, vehicle_id, boot_id, seq, timestamp
imu:
  lin_accel_x/y/z: m/s², gravity removed
  gyro_x/y/z: rad/s
  quaternion: {w,x,y,z}
  received_at, status
ultrasonic:
  distance_mm: null for the current pulse-mode firmware
  echo_us: positive pulse width when valid
  received_at, status
rfid:
  card_id, last_scan_timestamp, status
gps:
  latitude, longitude, accuracy_m, timestamp (phone measurement time)
  received_at (Pi receipt time), status
source:
  esp_boot_id, esp_seq, esp_uptime_us
  imu_seq, imu_sample_us, imu_report_status
  ultrasonic_seq, ultrasonic_sample_us, rfid_event_seq
```

- IMU real report rates ~50 Hz; ultrasonic ~10 Hz; RFID is event-based.
- Status values include ok, waiting, stale, disconnected, invalid, unconfigured. Do not manufacture a fresh source timestamp for a held value or count repeated broadcasts as new scans.
- Convert gyro rad/s -> degrees/s only where the original dashboard requires degrees/s. Never double-convert. Derive roll/pitch/yaw from the normalised quaternion; retain the original quaternion. Relative yaw is not a GPS heading.
- There is no measured total acceleration including gravity: do not silently label gravity-free acceleration as a separate gravity-including sensor measurement.
- Ultrasonic estimated probe-to-surface distance: `distance_mm = echo_us * 0.343 / 2` (assumed sound speed 343 m/s). Show cm/mm and raw pulse/status. Geometry, full/empty distances and volume are NOT configured. Do not invent fuel level, litres, percentage or tilt compensation. The current five-680-ohm divider was assembled by the user; voltage has not been measured by software.
- Card `229D3000` is registered to name **ganash**. RFID is name identification only; no ignition, lockout or vehicle activation. Preserve original UI but remove those side effects from the live path.
- Unknown/disconnected values must be nullable/unavailable in types and rendering. Existing `.toFixed()` calls must guard null. Do not force defaults such as zero speed, fake coordinates, default driver John Doe, or NORMAL fatigue for no face.
- Pi camera results: schema_version, boot_id, seq, status (`ok`, `no_face`, `stale`, `unavailable`), face_detected, results, captured_at, inference_completed_at, inference_ms. Valid results include ear_left/right, mar, head_pose, left_eye_status/right_eye_status, mouth_status, fatigue_score/state, blink_rate_bpm, total_blinks, total_yawns. No face => results null. PERCLOS and eye-closure duration are NOT supplied; show unavailable unless correctly derived from real timestamped samples with stated assumptions.

## 5. Original repository integration points

Inspect current source, rather than assuming it exactly matches the last inspection:

- Express `server.ts`, React `src/App.tsx`, `src/types.ts`.
- `src/services/esp32SensorService.ts`: originally SSE plus polling; `ingestRawPacket`, `getStandardTelemetry` and driving-event processing. It currently has sample fallbacks for missing RFID/fatigue/GPS; fix those for LIVE input.
- `src/services/driverMonitoring.ts`: adapt RASPBERRY_PI_LIVE to consume Pi results without local webcam or browser inference.
- `src/components/monitoring/LiveCameraFeed.tsx`: use laptop-proxied Pi JPEG frames for Pi mode; retain existing layout and controls. No laptop camera permission request in Pi mode.
- `src/App.tsx` and driver views: preserve the UI and registration flow, use backend-persisted real UID/name mapping; avoid local Web Serial taking over Pi acquisition or simulated IMU speed/ignition activation.
- Upstream `POST /api/sensors/telemetry` takes `X-Device-Token` or bearer auth. Its fallback token `fleetlogix-esp32-secret-2026` is public source text: replace it with required random local configuration, never use it on the internet.
- Upstream `GET /api/sensors/latest`, `/api/sensors/history`, `/api/telemetry/latest`, `/api/status`, `/api/sensors/stream` are useful existing consumer routes. Retain contracts where possible but adapt all URLs to the base path.
- Upstream GPS ingestion (`/api/gps`, `/api/sensors/gps`) originally fills absent speed/heading/satellites/accuracy with plausible defaults. Replace/redirect those handlers to strict authenticated GPS ingestion; do not leave a second unauthenticated alternate route.
- Upstream server can auto-spawn/check local Python inference on port 5000 and claims model status independently. Disable that supervisor in Pi mode; never report connected when Pi inference is stopped. Do not install the Pi camera stack or attempt to run the ARM model service on the laptop.

## 6. Laptop backend and Pi outbound bridge

Implement an authenticated canonical Pi snapshot endpoint under the existing server, e.g. `POST /truck-tracking/api/pi/telemetry`. Keep it separate from legacy dashboard-shaped packets, then map the canonical snapshot to the original view/service types. Extend nullable types and add ultrasonic fields only as needed. Preserve raw source fields, canonical units and boot/sequence metadata in storage.

Build a small Python `pi_bridge` on the Pi (can use existing venv with httpx/websockets). It must:

1. Subscribe to 8765 `/ws/sensors` at source rate. Keep only the newest snapshot in memory.
2. Poll independent camera metadata about 5 Hz without blocking sensor acquisition if the camera is stopped.
3. Upload latest telemetry to laptop at ~10 Hz with a Pi device key. Include independent per-source metadata, full GPS object and camera result. Deduplicate out-of-order/replayed bridge packets by bridge boot ID + increasing sequence. TLS verification stays enabled; no automatic redirects with credentials.
4. Poll GPS relay `/latest.php` about 1 Hz using a separate reader/ack key; validate and forward the four fields to local 8765 `/api/v1/gps`, then ACK only after a valid local 200 receipt. Pi 409 => never ACK. An already-accepted duplicate may be acknowledged without refreshing measurement time.
5. Upload the resulting Pi receipt/GPS section in telemetry so the dashboard can show phone source time, relay receipt, Pi receipt and end-to-end delay separately.
6. Bounded timeouts, reconnect/backoff, latest-only queues; no unbounded backlog of stale telemetry. Server stream silence must mark transport disconnected; source age must still account for old per-source timestamps while bridge heartbeats continue.
7. Persist only necessary configuration and a bounded diagnostics log; no raw secrets in logs, URLs, git or browser bundles. Use a separate systemd user unit and installation/start/stop/status scripts on Pi. Do not disturb the gateway's serial ownership.

Optional live camera preview: have the bridge upload newest JPEG at 1–2 FPS to an authenticated bounded endpoint with a strict image byte limit, only while Pi camera is explicitly started. Laptop serves latest JPEG to authenticated browser viewers with no-store and a short freshness timeout. Do not point the laptop browser at `127.0.0.1:8766` (that would mean the LAPTOP, not the Pi). Do not claim a laptop button can start/stop a Pi service unless a real authenticated command/ack channel has been implemented and tested. Otherwise show honest instructions to start the Pi camera locally, and a functioning local stop path. Never automatically enable camera recording.

## 7. Reuse the existing Android APK

The bundle contains `Pi-GPS-Sender.apk` (Android 8+). No Android Studio or rebuild should be required just to change the server URL: its endpoint and pairing key are editable. It requests precise location and sends roughly 1 new GPS fix/second while explicitly started. It has a foreground notification/Stop action and does not store route history. Phone manufacturer battery restrictions and GPS reception affect cadence; verify on the real phone.

Request JSON is EXACTLY:

```text
latitude: finite number, -90..90
longitude: finite number, -180..180
accuracy_m: finite number >= 0
timestamp: timezone-aware ISO8601 source measurement time
```

It does not currently send speed, heading, altitude or satellites. Keep those unavailable, or implement and disclose a separately labelled derived speed later; do not fabricate them.

Headers: `Content-Type: application/json`, `X-GPS-Key: PHONE_WRITE_KEY`, and `Authorization: Bearer PHONE_WRITE_KEY`. Key format: 32–128 URL-safe letters/digits/underscore/hyphen. Generate fresh random keys; no keys are supplied in this document.

For existing APK + Pi relay worker compatibility, implement these paths in NODE/EXPRESS (the `.php` suffix is just a URL; PHP is not required on laptop):

| Method | Path below `/truck-tracking/pi-gps` | Authorisation | Meaning |
|---|---|---|---|
| GET | `/health.php` | public minimal health only | `{service:"pi-gps-relay",schema_version:1,status:"ready"}` |
| POST | `/ingest.php` | phone write key | strict four-field GPS fix, latest-only persistence |
| GET | `/latest.php` | Pi reader/ack key | latest fix + stream ID + sequence |
| POST | `/ack.php` | Pi reader/ack key | mark actual Pi delivery |
| GET | `/status.php` | phone write key | acknowledgement status, never coordinates |
| GET | `/PiGPS.apk` | download | serve attached signed APK as Android package |

`latest.php` waiting response: `{schema_version:1,status:"waiting",fix:null}`.
A populated response: `{schema_version:1,stream_id:<32 hex chars>,seq:<integer >=1>,fix:<four-field fix>,relay_received_at:<UTC ISO>}`.
`ack.php` takes exactly `{stream_id,seq}` and returns `{acknowledged:true,...ack_info}` only for an existing same-stream sequence no greater than latest; ACKs must be monotonic. ACK for N remains valid if N+1 arrived in the meantime.
`ingest.php` 200 response: `{accepted:true|false,stored_by_relay:true,seq,...ack_info}`. `status.php` returns `{stored_by_relay:true,latest_seq,...ack_info}`.
`ack_info`: `pi_last_ack_seq` (integer or null), `pi_last_ack_timestamp` (UTC ISO or null), `pi_ack_age_s` (nonnegative number or null). These names are required by the existing APK. A website receipt alone must NOT cause the APK to say the Pi confirmed delivery.

Reject malformed/range-invalid/extra-field payloads; body bound 4096 bytes; future source time >5 seconds =>409; older/non-increasing conflicting fixes =>409; exact duplicates =>200 accepted:false without refreshing timestamps/sequence. Separate phone write and Pi reader keys. Store keys/config outside public assets, hash/constant-time compare as appropriate. Latest-only relay state is sufficient for this test. Do not silently enable route history.

Add a simple download/pairing page under `/truck-tracking/pi-gps/` without redesigning the actual dashboard. It should provide the APK link, HTTPS endpoint and a private pairing QR/link. The existing APK accepts `pigps://pair?endpoint=...&token=...`; this fills settings but does not start tracking. A setup link can carry a key in the fragment (`#token=...`), clear it after reading, and avoid third-party scripts. Never put a real key into public HTML, screenshots, git, access-log query strings or this handoff file. Pairing must use the SAME newly configured write key as the server, not the prior domain's key by assumption.

## 8. Public HTTPS test server on the laptop

After the laptop backend works locally and authentication is implemented, install `cloudflared` from its official source for the detected OS. For a temporary test:

```bash
cloudflared tunnel --url http://localhost:3000
```

Record the actual printed HTTPS origin as PUBLIC_ORIGIN. Do not guess its hostname. The laptop and tunnel must stay on; hostname changes when the temporary tunnel restarts. No DNS/domain change or router port forwarding is required for this test. Do not start the tunnel before read/control endpoints are protected.

**Quick Tunnels do not support SSE.** The original dashboard uses EventSource, so implement an explicit polling transport/fallback for this test, e.g. latest snapshot requests every 500 ms, latest-only and non-overlapping. Keep source timestamps; polling is not sensor acquisition rate. Use ordinary latest-JPEG HTTP polling rather than a long MJPEG stream. A named tunnel may support other transports later, but do not require Cloudflare account/DNS changes for the initial test.

Do NOT use `--allowed-mail` on the machine API tunnel: its interactive email login blocks the Android APK and Pi bridge. Protect browser dashboard/coordinates/history/camera with app login/session auth; protect machine endpoints independently with scoped keys. It is not sufficient to hide a URL. Ensure browser auth does not redirect machine requests to HTML login. Restrict/disable existing unprotected legacy ingest/read/toggle/history-delete routes too. No broad public remote-exec/systemctl endpoints.

Test URLs after the actual tunnel is running:

- Dashboard: `PUBLIC_ORIGIN/truck-tracking/`
- APK: `PUBLIC_ORIGIN/truck-tracking/pi-gps/PiGPS.apk`
- Phone endpoint: `PUBLIC_ORIGIN/truck-tracking/pi-gps/ingest.php`
- Pi relay base: `PUBLIC_ORIGIN/truck-tracking/pi-gps`
- Pi telemetry endpoint: `PUBLIC_ORIGIN/truck-tracking/api/pi/telemetry`

Centralise `APP_BASE_PATH=/truck-tracking`, `PUBLIC_ORIGIN`, server PORT, separate device/phone/reader keys and browser auth configuration. Use Vite base `/truck-tracking/`, Express router mounting, a single frontend API URL helper and correct asset paths. Fix every root-hardcoded fetch/EventSource/model/preview URL that the active UI uses. Test direct page reload under the subpath. No HTTPS page may call plaintext Pi LAN URLs or laptop localhost from a remote phone.

Official tunnel reference (checked 2026-10-18): https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/ . Confirm current installation instructions there; do not bypass TLS checks or use unknown binaries.

## 9. Real end-to-end acceptance checks

Run isolated fixture/unit tests against temporary stores only, never inject fake GPS/IMU into the live dashboard to make it appear successful. Then perform and record these checks:

1. Original dashboard still matches upstream design; all assets/routes load at `/truck-tracking/`. No PiDashboard replacement is active.
2. Invalid keys, malformed bodies, old/future GPS fixes and unauthorised dashboard/camera/history reads are rejected. Repeated GPS source times do not become fresh. Bad Pi receipts never produce GPS ACKs. Keys are absent from browser JS and public files.
3. Connect bridge to real Pi. Observe actual counters, source receipt times, 50 Hz IMU source, approximately 10 Hz ultrasonic source, and lower upload/browser rates labelled separately. Tilt the IMU and move a flat target; verify actual values change. No stale value is displayed as live.
4. Tap RFID: 229D3000 resolves to ganash, no ignition/activation side effect. Unknown cards are not assigned invented names. Duplicate broadcast packets do not produce repeat scan events.
5. Start Pi camera only with user action. Show live preview/results in the ORIGINAL driver-monitoring view. Test face/no-face and stop/offline state. No face is not NORMAL. Do not equate model labels with validated detection accuracy.
6. Install APK on phone, set the actual HTTPS endpoint + correct private write key, grant precise location and notifications, enable GPS, press Start outdoors. Turn PHONE WI-FI OFF and use MOBILE DATA. The Pi and laptop can remain on Wi-Fi; that already verifies a different-network phone path.
7. Verify the chain: phone source time -> laptop relay receipt -> Pi local GPS acceptance -> relay ACK -> laptop dashboard position. A server 200 alone is insufficient. Compare location with a known approximate real position and accuracy radius. Record end-to-end delays with source clock uncertainty.
8. Screen-off phone test for at least two minutes; then Stop sharing, and verify GPS becomes stale. Never silently restart phone tracking.
9. Disconnect bridge/Pi network and verify dashboard stale/disconnected state while laptop remains online. Reconnect and verify latest-only recovery without stale backlog. Test camera failure independently of IMU and ultrasonic.
10. Restart laptop backend and bridge: driver registration/settings survive; relay sequence/stream identity remain consistent or change safely. Confirm no duplicated card/ACK events from replay.

Write a concise `VERIFICATION.md` with actual URLs, commands, OS/runtime versions, measured rates, screenshots of original UI with real data, tests passed, and anything still awaiting physical/user access. If the phone or Pi is unavailable, complete all independent code and tests, then clearly leave those checks pending. Do not claim them passed.

## 10. Deliverables required from laptop Codex

- Original dashboard with targeted data integration and a clear live/demo separation, not a redesigned app.
- Laptop backend/relay, browser authentication, machine keys, persistence and validation.
- Existing APK served for download and a private pairing mechanism.
- Pi outbound bridge source + requirements + systemd user installer/start/stop/status/uninstall scripts, or a complete Pi-agent handoff if SSH is unavailable.
- One-command laptop setup/run/stop scripts for the actual detected OS; document keeping laptop/tunnel awake for tests.
- `.env.example` with placeholders only; actual secrets excluded from git. No credentials in this bundle.
- Subpath-ready build at `/truck-tracking/`, documented public origin update steps if tunnel restarts.
- Evidence of real phone-to-Pi-to-dashboard delivery where access is available.
- A later-domain migration guide. Do NOT change production DNS, website files or domain hosting in this laptop test stage.

## 11. Moving to navionrobotics.com/truck-tracking later

The user owns navionrobotics.com on shared hosting; Node/PHP/reverse-proxy capability has not been confirmed. A React static build by itself cannot ingest/store live phone/Pi data.

After successful laptop tests, inspect hosting capabilities with the user. If it supports persistent Node, deploy the tested backend under the same prefix. If it only supports PHP/static files, keep the original React build but port the minimal authenticated relay/telemetry endpoints to PHP with bounded polling and private storage, OR choose an appropriate always-on backend and configure authenticated cross-origin access. A VPS or stable tunnel is another choice requiring a separate deployment decision. Do not claim an Express server will run on arbitrary shared hosting or silently leave the laptop as the permanent server.

Preserve the existing main website. Only then set stable HTTPS URLs, update Pi configuration and phone endpoint, and repeat different-network/freshness/ACK tests. Endpoint/key fields are editable in the APK, so a hostname change alone does not require rebuilding it. Retire test URLs and keys deliberately after the final move.

## Quick prompt the user can paste into laptop Codex

> Read LAPTOP_CODEX_HANDOFF.md and implement it in a fresh clone of dganeshsci-commits/truck-telemetry. Preserve my original dashboard UI; do not use the PiDashboard replacement. Make this laptop serve the original dashboard, GPS APK download, authenticated GPS relay and Pi telemetry under /truck-tracking/, with a temporary HTTPS URL for a phone on mobile data. Build the Pi outbound bridge, reuse the supplied APK, test real data when my devices are available, and document domain migration later. Inspect what is actually available, do all independent work, and ask only for missing physical actions or access. Do not claim hardware/phone tests passed without observing them.
