# One-click laptop demo

On the configured laptop, double-click **Start-Truck-Tracking.bat on the Desktop**. The desktop file opens Project On / Project Off control, which calls the installed runtime under `truck-laptop-setup/dashboard`; the repository copy of the same launcher is `apps/dashboard/Start-Truck-Tracking.bat`.

1. Power the Pi with ESP32/IMU/ultrasonic/RFID and CSI camera connected as commissioned. Do not change wiring while powered.
2. Turn on the hotspot/internet and join the laptop and Pi to the same reachable network for SSH setup. Galaxy is saved; its real connection is still pending an in-person test. The GPS phone may use its own mobile data.
3. Wait for Pi boot, then double-click the launcher and click **Project On**. It starts the laptop receiver and HTTPS tunnel, reconnects the pinned Pi host, starts/enables the four installed services, updates the bridge, and checks that real telemetry advances.
4. Open the dashboard with the private password shown in `.private/ACCESS.md`. The launcher opens it and the private pairing page automatically.
5. On the GPS phone scan the current QR, tap Pair, grant precise location/notifications, enable GPS, and press Start outdoors. Pairing does not start sharing. Stop sharing on the other phone; this is one GPS source.

The temporary HTTPS address changes whenever the tunnel is restarted. Re-pair the phone each time it changes. Automatic remote phone permission/sharing is not available; the batch file cannot bypass Android controls. A verified stable hosted domain can remove repeated address changes later.

If hostname discovery fails after hotspot DHCP changes, the helper asks for the Pi address shown under hotspot Connected devices. Enter the address in the control window's Pi address box; the console alternative is `Start-College-Demo.cmd -PiHost 192.168.x.x`. The existing saved SSH host key must match; unknown Pi identities are rejected.

The configured laptop uses a dedicated restricted SSH key in `.private/pi-demo-key`; it is protected locally and excluded from GitHub. The Pi user services are enabled and user lingering is enabled, so boot does not require opening a Pi desktop. A new laptop needs verified SSH trust and its own key/password setup; private files are deliberately not in the repository.

The check prints sensor states, not location or private keys. It never substitutes fake readings. Hardware disconnected, initialization failure, GPS stale, or camera no-face/unavailable remain visible. The IMU has previously needed a full power cycle; no batch file can guarantee electrical reliability. Ultrasonic is uncalibrated distance, not fuel litres. “Sounds” was clarified by the user to mean the ultrasonic sensor; no buzzer was commissioned.

To stop: press Stop in the phone notification, then click **Project Off**. It stops the project, safely shuts down the Pi, closes its browser and then the control window. See PROJECT_CONTROL.md. The task's final safe shutdown is recorded in FINAL_CHECK.md.

## Launcher code

```bat
@echo off
setlocal
cd /d "%~dp0"
start "" wscript.exe "%~dp0Project-Control.vbs"
```

The complete work is in the committed `college-demo.ps1`, `pi_connection.py`, `sync-pi-demo.py`, and `check-demo.py` beside the launcher. No source dependency is only a link to another repository.
