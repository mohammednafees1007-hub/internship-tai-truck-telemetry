# Raspberry Pi components

- prototype/pi_gateway/: ESP32 USB serial parser, canonical state, source freshness and 50 Hz WebSocket publication. GPS fixes enter here after bridge delivery.
- prototype/camera_service/: Picamera2 capture and a thin adapter around the bundled fatigue engine; independent from the 50 Hz sensor packet.
- prototype/firmware/: actual ESP32 BNO085/RC522/SR04M-2 source and pin map. Firmware runs on the ESP32; build/flash tools may live on the Pi.
- bridge/: outbound-only HTTPS telemetry, GPS relay/ACK and bounded camera upload. Source is copied from /home/nafees/truck-laptop-bridge. Real config.json and its backups are excluded.
- prototype/dashboard_service/ and dashboard_adapter/: original Pi-local UI/backend compatibility code, preserved as reference. The supported operational UI is apps/dashboard/.
- prototype/systemd/ and scripts/: original deployment templates/helpers. Review their paths before using them on a new installation. Do not overwrite active user services blindly.

For a fresh clone, prepare the sensor virtualenv under devices/pi/.venv (`python3 -m venv --system-site-packages devices/pi/.venv`), install prototype requirements-sensors.txt and requirements-camera.txt as supported by Raspberry Pi OS, and use system Picamera2/libcamera packages. The camera finds third_party/fatigue-engine automatically in this repository or accepts FATIGUE_ENGINE_ROOT. The locked requirements file records the previous environment; native package compatibility must be verified on the new OS.

Copy config.example.yaml to config.yaml (ignored), verify actual device serial path/wiring, and run `python -m pi_gateway.app` from prototype for a first controlled test. Run `python -m camera_service.app` separately after positioning the camera. Create bridge/config.json from its example with the current server origin and separate scoped keys; use bridge/install.sh only after reviewing its service name and paths. The bridge uses its own virtualenv.

Do not enable a second gateway on the same USB device, a second camera service, or another service using ports 8765/8766 while the existing prototype services run. These repository files are a source import; this task did not replace/reflash the live Pi or change its units.

Firmware build script expects the Arduino CLI/toolchain configured on the Pi, with Adafruit_BNO08x, MFRC522 and ArduinoJson installed. No Wi-Fi credentials belong in ESP32 code; its transport is USB. Flash only the connected, confirmed ESP32 with wiring/pins verified. See ../../SYSTEM_DEFINITION.md and ../../docs/CURRENT_SYSTEM.md.

Full original Pi dashboards are included in sibling dashboard/ (static) and dashboard-new/ (React/Pi build). prototype/dashboard_service serves dashboard-new/dist after npm ci and npm run build in that checkout. The original static snapshot is preserved under legacy/pi-dashboard-upstream at repository root. The current laptop UI is still apps/dashboard. See docs/FINAL_CHECK.md for observed reboot and shutdown evidence.
