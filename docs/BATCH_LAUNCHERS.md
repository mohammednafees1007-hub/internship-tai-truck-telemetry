# Two simple Desktop batch files

The Project On / Project Off GUI has been removed at the user's request.

- **Start-Truck-Tracking.bat**: starts/reuses the laptop receiver and HTTPS tunnel, reconnects the Pi, starts the four project services, checks live data, and opens the dashboard/phone pairing instructions.
- **Stop-Truck-Tracking.bat**: stops the Pi bridge, Pi-local dashboard, camera and sensor services, then stops the recorded laptop server/tunnel. The Pi stays powered on so Start can be used again. It does not close unrelated applications or switch off Wi-Fi/the laptop.

Both are on the configured laptop's Desktop and in `apps/dashboard`. Desktop wrappers point to the installed runtime checkout; repository copies use their own adjacent scripts. Optional `-PiHost ADDRESS` is forwarded to the helper.

Power/connect the Pi and ESP32 and join a reachable network before starting. GPS sharing still needs the phone: scan the current QR after a tunnel address change, then Pair and Start outdoors. Press Stop in its notification when ending the demo.

Stop attempts laptop cleanup even when Pi connection fails and reports that the Pi stop could not be confirmed. It only stops recorded laptop processes whose IDs and start times match. Pi service units remain enabled for the next boot. This operation does not power off the Pi; shut it down separately before physically disconnecting power.

Implementation: `scripts/college-demo.ps1`, `scripts/stop-system.ps1`, `scripts/stop-pi-services.py`, `scripts/stop.ps1`, and the pinned SSH helper `scripts/pi_connection.py`. No new GUI or automatic power-off permission is required.

## Hosted receiver cutover

The configured Pi now uses `https://navionrobotics.com/trk-tracking` with `receiver_mode: hosted` in its private bridge config. Local `.private/receiver-mode.json` contains only the public URL and mode. Start uses `scripts/start-hosted.py` to start/check the Pi services and open the hosted dashboard/phone setup, without creating a new laptop tunnel. The legacy sync refuses to overwrite a Pi marked for hosted operation. Production machine keys stay on the Pi and are excluded from Git. Stop still stops Pi project services and any recorded laptop server/tunnel while leaving Pi power on.

The authenticated website API was observed receiving advancing real Pi telemetry after cutover. The camera image endpoint returned HTTP 200 and the Pi authenticated to the hosted GPS reader endpoint. A fresh phone GPS fix and visual map/browser checks remain separate acceptance checks.
