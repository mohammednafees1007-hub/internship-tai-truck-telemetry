# Reproducing Integrated Truck Telemetry

> These instructions commission the original hardware system. To run the internship report, follow the [short equipment health setup](../README.md#run-from-source).

This guide describes the existing source and its commissioning assumptions. The guided launcher is designed around a Windows laptop and an already configured Pi account called `nafees`. It deliberately does not weaken SSH host verification or silently flash hardware. A complete fresh-machine installation was not re-tested during the portfolio/documentation cleanup.

## 1. Laptop dependencies and application setup

Install Git, Node.js 24 LTS and Python 3.11+ with pip/venv. Then:

```powershell
git clone https://github.com/mohammednafees1007-hub/internship-tai-truck-telemetry.git
cd internship-tai-truck-telemetry/apps/dashboard
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
python -m venv .tools/demo-venv
.tools/demo-venv/Scripts/python.exe -m pip install -r scripts/demo-requirements.txt
```

`setup.ps1` restores Node packages, builds the Node receiver and synthetic site, obtains the tunnel binary and creates `.env`/local access material when missing. Keep `.private/ACCESS.md`, generated pairing files and `.private/pi-config.json` private. Do not overwrite an existing `.env` or app signing key just to restart a demo.

The independent demonstration can be started without claiming that the real hardware is ready:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-synthetic.ps1
```

Open http://localhost:3001/truck-tracking/. The generic walkthrough is included under `releases/demo/`. A real person's recorded face clip is not in GitHub and is optional.

## 2. Restore the Pi source and runtime

On the Pi, clone this private repository using your own authorized GitHub access. From its root:

```bash
cd devices/pi/prototype
bash scripts/setup_pi.sh
../.venv/bin/python -m pip install -r requirements-camera.txt
python3 scripts/install_services.py
```

The Raspberry Pi OS `Picamera2` and `libcamera` system packages must already be available. The venv is created with system site packages. Do not substitute a laptop webcam for the CSI camera or infer that a running service proves a visible face.

`setup_pi.sh` copies `config.example.yaml` to local `config.yaml` only if missing. Edit that private file for the actual serial port, camera enable/preview, allowed origins and commissioning settings. The example camera is disabled. Installed service snapshots under `deployment/pi/installed-units/` contain original absolute paths; generate units with the installation script for your own checkout instead of copying those paths blindly.

The active camera adapter finds the included `third_party/fatigue-engine/` by default in this repository layout. `FATIGUE_ENGINE_ROOT` can explicitly select an existing matched engine installation. Keep the supplied model/preprocessing contract intact. The gateway, camera and optional Pi-local dashboard have separate services:

```bash
systemctl --user status prototype-sensors.service prototype-camera.service prototype-dashboard.service
```

Camera and sensor dependencies are separately pinned. Restore compatible OS/Python packages for the actual Pi image; checked-in package files are project records, not an automatic OS migration tool.

## 3. Install the outbound bridge at the commissioned path

The Windows cutover helper currently writes the Pi configuration at `/home/nafees/truck-laptop-bridge/config.json`. For the existing launcher, keep that account/path or deliberately adapt the helpers together.

From the repository root on the Pi:

```bash
mkdir -p /home/nafees/truck-laptop-bridge
cp -a devices/pi/bridge/. /home/nafees/truck-laptop-bridge/
cd /home/nafees/truck-laptop-bridge
cp config.example.json config.json
chmod 600 config.json
```

Populate the private device/reader keys, current public origin and `/truck-tracking` base path from the new laptop's generated `.private/pi-config.json`. Do not use old cPanel keys or an expired tunnel hostname. Keep the file off GitHub. With the sensor gateway healthy on port 8765:

```bash
sh install.sh
```

The installer verifies the gateway, creates its venv and generates `truck-laptop-bridge.service`. The start/cutover workflow enables the commissioned project services after checking the receiver. Do not run a second worker against the ESP32 serial port.

## 4. Set up trusted SSH on the laptop

The helper in `apps/dashboard/scripts/pi_connection.py` uses user `nafees`, a verified entry in `~/.ssh/known_hosts`, and optional `.private/pi-demo-key`. Verify the Pi host fingerprint independently before trusting it. The current pin lookup recognizes the commissioned `nafees.local` alias or the original `192.168.29.243` entry; a changed address is accepted only when it presents that verified key.

On a fresh laptop, establish and save that verified identity first. The helper can prompt for the existing Pi password interactively; it does not save it. A private SSH key can be installed through the normal SSH workflow. For a different account or host-key arrangement, adjust `pi_connection.py` and the Pi path in `use-local-receiver.py` together. Do not disable host verification.

## 5. Firmware and wiring

Use the root README wiring table and the actual `devices/pi/prototype/firmware/esp32_sensor_hub/pins.h`. The final path is BNO085 I2C, RC522 SPI and SR04M-2 trigger/divided echo, with USB serial at 460800 baud.

The project does not flash the ESP32 at normal startup. The Pi build flow expects an official ARM64 Arduino CLI under `devices/pi/prototype/tools/`, its board configuration and the libraries restored by `scripts/setup_esp32.sh`.

After confirming the physical board and USB by-id port, build and flash intentionally:

```bash
cd devices/pi/prototype
bash scripts/setup_esp32.sh
export ESP32_FQBN='esp32:esp32:esp32'
export ESP32_PORT='/dev/serial/by-id/REPLACE_WITH_VERIFIED_DEVICE'
bash scripts/flash_esp32.sh
```

The example port is a placeholder. Never flash an unrelated serial device. The upload script temporarily stops the sensor service if needed and restores its previous state. Verify 3.3 V logic compatibility, common grounds and divided echo before powering the assembly. Attach the CSI ribbon with Pi power off.

## 6. Phone installation and pairing

Install `releases/android/PiGPS.apk` after verifying its adjacent SHA-256. The original private signer is required for an accepted in-place app update. The [Android README](../apps/android-gps/README.md) explains the Pi ARM64 build toolchain; Java source and build instructions are included, SDK binaries/signing secrets are not.

Start the laptop's guided launcher, open its generated private pairing page and pair the phone to the current HTTPS endpoint/key. Grant precise location and the required foreground/notification permissions. Start sharing outdoors. The app must obtain a genuinely new fix; a saved location or relay receipt alone is insufficient. Check the separate Pi-confirmed delivery status.

The phone may use the hotspot or mobile data. After a temporary tunnel restart, the hostname changes: update pairing and let the launcher update the Pi receiver. The phone/Pi cannot reach the laptop by using their own `localhost` address.

## 7. Start, inspect and stop

From the repository root on Windows:

```powershell
.\Start-Integrated-Truck-Telemetry.bat
```

The real site is http://localhost:3000/truck-tracking/ and the independent demo is http://localhost:3001/truck-tracking/?recording=fatigue. Read the checklist; a source marked WAIT remains unavailable until physical/source conditions are corrected. A reader connection is not a recent tap, a JPEG is not a face, and bridge connectivity is not a fresh GPS fix.

To stop:

```powershell
.\Stop-Integrated-Truck-Telemetry.bat
```

The launcher stops the recorded laptop services/tunnel and the project's Pi services, leaving Pi power on. Stop phone sharing manually. Shut down the Pi operating system safely before removing power. Existing third-party hosted websites are not deployed or deleted by this local workflow.

## 8. Verify the package

Run the software checks in the root README and `python scripts/verify-package.py`. Review the final report for historical measured rates and the limits of those observations. New wiring, firmware, network and model readiness must be checked on the actual devices; the repository alone cannot establish them.
