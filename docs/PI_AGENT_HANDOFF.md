# Install the outbound bridge on the commissioned Pi

Initial key-only SSH authentication failed on 18 October 2026. A subsequent user-authorized password connection succeeded, verified against the existing host key. The bridge was installed at `/home/nafees/truck-laptop-bridge` and is running as `truck-laptop-bridge.service` (not enabled at boot). Gateway, firmware, GPIO, models and camera configuration were not changed. This remains an installation/recovery guide; current evidence is in `VERIFICATION.md`.

Transfer `pi_bridge/` to a new folder on the Pi, for example `/home/nafees/truck-laptop-bridge`. Keep its scripts as UTF-8 with LF line endings. Transfer `.private/pi-config.json` separately and privately, renaming it to `config.json` inside that folder. It contains only scoped device/reader keys, never the browser password or phone write key. Do not commit it or paste it into chat.

Before starting, inspect `systemctl --user list-units --all` and running processes for the old `gps_internet/relay_worker.py`. Stop only that old relay worker if active; never run two GPS relay workers. Confirm the commissioned gateway is healthy at `http://127.0.0.1:8765/health`. Do not change `prototype-sensors.service`, port 8765, USB serial ownership, or commissioned firmware.

Run from the bridge folder:

```sh
sh install.sh
sh start.sh
sh status.sh
```

The installer creates its own Python virtual environment and a separate `truck-laptop-bridge.service` user unit. It does not start the camera, enable recording, or enable the bridge at boot. It opens outbound HTTPS to the laptop and local HTTP/WebSocket to the existing gateway and camera. TLS verification is enabled; remote redirects are never followed with keys.

Check laptop authenticated `/truck-tracking/api/pi/latest` and Pi `bridge.log`. Logs contain error class names only, rotate at 256 KB with two backups, and omit locations, faces, keys and request URLs. Health metadata reports the gateway's measured source rates. Browser refresh is 2 Hz target; upload is 10 Hz target. A source timestamp is never replaced with bridge receipt time.

Use the real phone outdoors on mobile data. Verify phone source -> laptop relay -> Pi gateway receipt -> relay ACK -> dashboard GPS. Invalid or 409 Pi receipts never generate ACKs. `accepted:false` is checked against the actual held Pi GPS before ACK. After restart, a duplicate fix can be confirmed without changing its measurement time.

Only on user action, start the camera on the Pi:

```sh
systemctl --user start prototype-camera.service
```

Use Enable preview in the original laptop Driver Monitoring view. A no-face result is unavailable for fatigue scoring, never NORMAL. The laptop button controls only local preview; it does not claim to control the Pi service. Stop inference locally:

```sh
systemctl --user stop prototype-camera.service
```

Camera failure must leave sensor upload running. Tilt the IMU, move a flat ultrasonic target, and tap UID `229D3000` to identify `ganash`. RFID has no ignition or activation effects. Record source counter deltas, measured rates, independent timestamps and physical observations in laptop `VERIFICATION.md`. Do the two-minute screen-off phone test, phone Stop/staleness test, Pi disconnection/recovery and independent camera failure test. No tests using generated fixtures belong in the live store.

Stop/uninstall only this bridge:

```sh
sh stop.sh
sh uninstall.sh
```

When the temporary tunnel restarts, use the laptop's newly generated `.private/pi-config.json`. Update `config.json` privately and restart this bridge. No production DNS or `navionrobotics.com` changes are part of this task.


2026-10-18 recovery update: camera and bridge user services are now active and enabled following explicit user request to connect all sources. Camera previews verified end to end. JPEG upload requires bytes(data), not bytearray. IMU initialization failure remains pending a full ESP32 power cycle; rescan RFID afterward. See VERIFICATION.md.
