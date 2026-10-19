# Single vehicle prototype on this Pi

Dashboard: http://192.168.29.243:8765/dashboard/

Sensor gateway: http://192.168.29.243:8765/health
Latest sensor state: http://192.168.29.243:8765/api/v1/sensors/latest
WebSocket: ws://192.168.29.243:8765/ws/sensors
Separate camera service: http://192.168.29.243:8766/health

The existing dashboard login is `user` / `user123` (or `admin` / `admin123`).
Its client-side login does not control sensor collection.

From this directory:
```bash
./scripts/start.sh
./scripts/status.sh
./scripts/stop.sh
./scripts/verify.sh 60
```

Configuration: config.yaml. No live simulated fallback. Sources stay null until
measured; repeated cached measurements retain timestamps. Services run as user
nafees via systemd --user with bounded journal rate. Camera enabled in the installed config and retries while no CSI camera is
attached; it reports unavailable. Set camera.enabled false to stop capture retries.
Optional single JPEG preview /camera_feed needs camera.preview: true and records
nothing. Fatigue stays on /ws/fatigue at port 8766.

Read docs/WIRING.md before connecting sensors, docs/ANDROID_GPS_SETUP.md for phone
setup, and docs/VERIFICATION.md for exactly what has been measured.

Existing nexmei dashboard fetched through the connected GitHub app, with targeted
changes in ../dashboard. Original snapshot preserved in ../dashboard.upstream.
The local dashboard shares the sensor gateway origin and consumes fatigue
separately. Add the exact origin in config.yaml before serving it elsewhere. Hosted HTTPS pages
need reachable HTTPS/WSS transport or a local commissioning copy; do not disable
browser security. Water geometry, vehicle IMU mounting and trip rules remain
unconfigured. GPS distance is session-scoped and filters are prototype defaults.

Firmware build: scripts/build_esp32.sh. Flash requires explicitly verified
ESP32_PORT and ESP32_FQBN environment variables. Existing firmware backup belongs
in build/ and should be preserved. Do not flash another serial device.
