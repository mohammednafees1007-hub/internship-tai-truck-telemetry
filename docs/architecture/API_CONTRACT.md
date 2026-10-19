# API and data contract

All routes use the `/truck-tracking` prefix. The React UI is shared by the PHP production target and Node laptop reference. Machine routes do not use browser login and require their own independent scoped key. No live keys belong in frontend assets.

| Route | Method | Caller / auth | Purpose |
|---|---|---|---|
| /pi-gps/ingest.php | POST JSON, max 4 KB | Phone write key | Exact latitude/longitude/accuracy_m/timestamp; source time must advance |
| /pi-gps/status.php | GET | Phone write key | Relay receipt and latest Pi ACK |
| /pi-gps/latest.php | GET | Pi reader key | Latest fix with stream ID and sequence |
| /pi-gps/ack.php | POST JSON | Pi reader key | Monotonic matching stream/sequence confirmation |
| /api/pi/telemetry | POST JSON, max 128 KB | Pi device key | Versioned canonical envelope with bridge boot/sequence and sent time |
| /api/pi/camera | POST JPEG, max 512 KB | Pi device key | Latest bounded frame while camera metadata is fresh |
| /api/pi/latest, /api/sensors/latest | GET | Browser session | Adapted measurements, canonical source, relay and ACK |
| /api/camera/latest | GET | Browser session | Fresh frame or explicit unavailable |
| /api/drivers | GET/PUT | Browser session + same-origin write | Persistent RFID name registry |
| /api/settings | GET/PUT | Browser session + same-origin write | Dashboard/geofence/rule/ledger configuration |
| /api/setup and /api/setup/qr | GET | Browser session | Private phone pairing only |

JSON schemas for the source side are under devices/pi/prototype/schemas. The Node reference adapter is apps/dashboard/backend/pi.ts; the PHP counterpart is apps/dashboard/php_backend/private/core.php. Bridge tests and PHP contract tests exercise the distinction between relay stored and Pi accepted.

IMU linear acceleration is m/s². Canonical gyro is rad/s; dashboard adapter converts it once to °/s. Orientation uses quaternion WXYZ and derived Euler display angles. Probe distance uses supplied millimetres or echo_us × 0.343 / 2, then converts mm to cm; 343 m/s is an assumption, not tank calibration. GPS has source time/accuracy; absent speed/heading/altitude are null.

Freshness compares Pi source timestamps in the Pi clock domain, then adds local transport age. Absolute timestamps are retained; differences between device wall clocks are not asserted to be exact network latency. Repeated or stale values never become fresh because heartbeat packets continue. Retired bridge boots and regressing sequences are rejected persistently.

The PHP backend stores state and latest camera JPEG outside public_html, serializes read/write operations with file locking and replaces files atomically. It is a bounded single-vehicle prototype, not a distributed database. Hosting quotas and filesystem behavior need account-level verification.
