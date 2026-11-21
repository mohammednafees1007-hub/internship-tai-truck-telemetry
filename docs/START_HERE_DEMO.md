# Guided local project startup

On the configured Windows laptop, use the single Desktop file **Truck-Tracking.bat**. It starts the real dashboard on port 3000 and the independent demonstration on port 3001. Old Desktop Start/Stop variants were removed.

## Every presentation

1. With Pi power off, connect the camera ribbon. Connect the ESP32/sensors and power the Pi correctly.
2. Turn on Galaxy or the same network used by the Pi. Connect the laptop and ensure internet works. A temporary HTTPS receiver is needed for mobile-data GPS and Pi upload.
3. Double-click Truck-Tracking.bat. Read the startup guide and let it prepare the local servers/tunnel and Pi services.
4. If Pi hostname discovery fails, enter its current address from the hotspot/router connected-device list. The known Pi SSH identity is verified; an unrelated host is refused.
5. Put your face in the camera view, scan/remove/re-present the RFID card, and start Pi GPS Sender outdoors. If the tunnel changed, use the newly opened private pairing QR, Pair, then Start.
6. Check each PASS/WAIT line. Select R to recheck. A reader being connected does not prove a card scan; camera JPEG does not prove a visible face; relay receipt is not a fresh Pi GPS measurement.
7. The console closes when every check passes. If hardware is unavailable, choose D explicitly to use the independent demo; the launcher does not claim all checks passed.

Local sign-in information is in `.private/ACCESS.md`. Never include it in a screenshot or repository. The private pairing page contains a key; keep it private. Keep the laptop awake and connected during the presentation.

## Stop

Run the same file with `stop`, for example from a terminal: `Truck-Tracking.bat stop`. This stops the two laptop servers/tunnel and the four project Pi services, leaving Pi power on. Stop phone sharing through the app notification. Shut down the Pi OS separately before unplugging power.

## First time on another laptop

Clone the private repository, install Node.js 24 and Python 3.11+, restore requirements, and run the scripts from `apps/dashboard`. `scripts/setup.ps1` restores Node dependencies, creates fresh local private keys only if .env is absent, builds the receiver and synthetic site, and obtains the tunnel binary. Set up the Pi SSH connection and verify its host fingerprint before saving a host key. The configured laptop's private SSH key/configs are not in GitHub. Install the bridge requirements in `.tools/demo-venv` and retain a correctly configured pinned Pi connection. The launcher deliberately reports missing prerequisites instead of weakening SSH verification.

Private recorded face clips are restored locally, never from GitHub. The generic synthetic walkthrough is included at `releases/demo` and copied into local demo output as needed. The software does not automatically flash the ESP32 or install the phone APK.

## Developer checks

From apps/dashboard run `npm test`, `npm run lint`, `npm run build` and `npm run build:synthetic`. For a read-only real hardware report use `powershell -File scripts/guided-start.ps1 -CheckOnly -NonInteractive -NoBrowser`. Exit 2 means pending checks, not success. No fake packets are injected to make acceptance pass.
