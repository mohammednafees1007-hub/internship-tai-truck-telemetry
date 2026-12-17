# Integrated Truck Telemetry

> **Earlier team project.** This guide covers the hardware prototype and its original results. For the TAI internship, use the [equipment health demo](README.md).

**An integrated local prototype connecting truck position, vehicle orientation, water-surface distance, driver identification and camera-derived driver cues in one dashboard.**

Built as a Systems Design project at SASTRA Deemed University by **Mohammed Nafees H, S. Uma Maheswari and Ganesh D**. The work combines ESP32 acquisition, Raspberry Pi edge processing, an Android GPS sender and a Windows laptop server. The original dashboard design is retained, with measured inputs, source freshness and explicit unavailable states.

[Final report PDF](docs/portfolio/Integrated_Truck_Telemetry_Report.pdf) · [Presentation PDF](docs/portfolio/Integrated_Truck_Telemetry_Presentation.pdf) · [Editable documents](docs/portfolio/) · [Setup guide](docs/REPRODUCING_THE_PROJECT.md) · [All screenshots](docs/SCREENSHOTS.md)

![Actual local Integrated Truck Telemetry dashboard](docs/assets/portfolio/dashboard.png)

*Actual localhost capture, 21 November 2026. It records a bench session, including missing/stale inputs, rather than a simulated claim that every sensor was ready. See the report for the numbered explanations.*

## What this project demonstrates

A delivery operator needs related information in one place: where the vehicle is, how it is oriented, which card was presented, what the camera reports and whether a sensor is actually supplying current data. This project connects those independently acquired inputs into a common operator view.

| Function | Implementation | Interpretation |
|---|---|---|
| Location and route context | Android phone GPS, timestamped relay, Pi acknowledgement, map and geofence geometry | Uses accepted fresh fixes; stale positions do not create new crossings |
| Truck Dynamics | BNO085 quaternion/motion acquisition and a 3D truck display | Attitude and motion, not a calibrated speed or harsh-driving classifier |
| Water/fuel-level demonstration | SR04M-2 trigger/echo measurement | Surface distance in cm; automatic litres/percentage require calibration |
| Driver association | RC522 card UID matched against the driver registry | Identifies the presented card, not the person or ignition permission |
| Driver Monitoring | Pi CSI camera, face/landmark networks and temporal rules | Prototype eye/mouth/head cues and severity; no-face is unavailable |
| Integrated diagnostics | Separate transport, source timestamps, sequence and validity | A healthy bridge cannot make an old sensor reading fresh |

The final backend and dashboard run on the **laptop**, not cPanel or a cloud database. Public hosting was explored but deferred after configuration, storage and connectivity difficulties. The current configuration still needs internet for the temporary HTTPS tunnel and online map tiles; local hosting does not mean a completely offline deployment.

## Architecture and data flow

```mermaid
flowchart LR
  IMU[BNO085 IMU] --> ESP[ESP32 sensor hub]
  PROBE[SR04M-2 single probe] --> ESP
  CARD[RC522 RFID] --> ESP
  ESP -->|USB serial 460800 baud| GATE[Pi sensor gateway 8765]
  CSI[CSI camera] --> VISION[Pi camera inference 8766]
  GATE --> BRIDGE[Pi outbound bridge]
  VISION -->|Result JSON and separate JPEG| BRIDGE
  BRIDGE -->|HTTPS telemetry and image upload| LAPTOP[Laptop Node receiver port 3000]
  PHONE[Android Pi GPS Sender] -->|Fresh GPS fix via HTTPS tunnel| LAPTOP
  LAPTOP -->|Latest GPS pull| BRIDGE
  BRIDGE -->|Local acceptance then matching ACK| LAPTOP
  LAPTOP --> UI[Real React dashboard]
  FIXTURE[Labelled synthetic fixtures and replay] --> DEMO[Independent server port 3001]
```

1. **Acquire:** ESP32 samples its physical sensors and sends framed serial data with counters/times. The Pi gateway parses and retains those measurements.
2. **Analyse camera frames:** a separate Pi service captures the CSI camera and produces inference JSON. The latest preview JPEG travels separately from the result.
3. **Transport:** the Pi bridge publishes telemetry and JPEGs to the laptop over authenticated HTTPS. It reconnects without treating repeated cached measurements as new observations.
4. **Deliver location:** the phone uploads a newly measured GPS fix to the laptop relay. The Pi pulls the latest stream/sequence, accepts it into its gateway, then confirms the matching fix. Phone upload receipt and Pi confirmation are distinct.
5. **Present:** Node validates machine requests and serves the authenticated original React interface. The browser applies independent source-age rules, draws the map, rotates the truck and shows measured or unavailable values.
6. **Replay separately:** port 3001 serves explicitly fictional fixtures, a deterministic walkthrough and replay controls. It cannot accept real Pi/phone telemetry. The generic walkthrough is included; personal recorded face footage stays on the configured laptop.

The BNO085 performs its own inertial fusion internally. Application-level integration combines independently valid GPS, IMU, distance, card and camera observations in one view; this is not a joint GPS/IMU Kalman filter or a network trained on all sensor inputs.

## Repository structure

```text
internship-tai-truck-telemetry/
├── README.md                         # TAI internship overview and demo
├── PROTOTYPE.md                      # Original portfolio and operating guide
├── SYSTEM_DEFINITION.md               # Preserved system contract
├── Start-Integrated-Truck-Telemetry.bat
├── Stop-Integrated-Truck-Telemetry.bat
├── apps/
│   ├── dashboard/                    # React UI + Node backend + tests + scripts
│   │   ├── src/views/                # Operator pages
│   │   ├── src/services/             # Freshness, orientation, geofence and UI logic
│   │   ├── backend/                  # Pi/GPS validation and relay
│   │   ├── server.ts                 # Authenticated local HTTP receiver
│   │   └── scripts/                  # Guided start/stop, tunnel and checks
│   └── android-gps/                  # Native Java GPS app and APK builder
├── devices/pi/
│   ├── prototype/                    # Gateway, camera adapter, schemas and tests
│   │   └── firmware/esp32_sensor_hub/ # Actual ESP32 firmware and pins.h
│   └── bridge/                       # HTTPS upload and GPS delivery/ACK loop
├── deployment/pi/installed-units/     # Commissioned systemd snapshots
├── third_party/fatigue-engine/        # Active upstream model source and weights
├── hardware/fuel-calibration/         # Approved tank 3MF/STL/STEP/source
├── releases/android/                 # Reviewed installable APK + SHA-256
├── releases/demo/                    # Generic synthetic walkthrough video
├── docs/
│   ├── portfolio/                    # Final PDF/DOCX/PPTX + learning outcomes
│   ├── assets/portfolio/             # Actual annotated localhost screenshots
│   ├── architecture/                # API contracts
│   └── reference/                   # Preserved supplied handoffs/contracts
├── legacy/                          # Clearly separated historical reference code
└── scripts/                         # File index, source hashes and package verifier
```

The full dashboard, backend, app, firmware, Pi services and model code are included. Dependencies/SDKs are restored separately. Historical snapshots are identified in [legacy/README.md](legacy/README.md); they are not extra active applications. [Documentation map](docs/README.md) · [Complete file index](docs/FILE_INDEX.md).

## Hardware and software required

### Demonstration hardware and estimated cost

| Item | Connection or purpose | Estimate INR |
|---|---|---:|
| Raspberry Pi 5, storage and power | Edge gateway and camera processing | 25,000 |
| ESP32 and USB data cable | Sensor acquisition and Pi serial link | 500 |
| BNO085 IMU | Orientation/motion over I2C | 2,000 |
| SR04M-2 probe assembly | Ultrasonic surface-distance measurement | 500 |
| RC522 RFID reader/card | Driver-card association over SPI | 250 |
| Camera module and ribbon | Pi CSI capture; Camera Module 3 Wide in the report | 4,000 |
| Wires, protection and mounting | Connections and physical assembly | 200 |
| Printed tank and holder | Water demonstration fixture | 450 |
| Existing Android phone and Windows laptop | GPS source and local server | No new purchase counted |
| **Total estimated project purchases** | **Team estimate, not independently verified invoices** | **32,900** |

A second phone/hotspot or suitable Wi-Fi can provide internet. The GPS phone can use Wi-Fi or its own mobile data. Use a compatible Pi 5 camera ribbon, a genuine data-capable USB cable, common grounds and the documented echo voltage divider. Keep the sensor electronics dry; the fixture is for water demonstrations.

### Software

- **Laptop:** Windows, Git, Node.js 24 LTS (setup accepts 22.12+), Python 3.11+ with venv/pip, PowerShell and a browser. Python helper requirements pin Paramiko and HTTPX.
- **Pi:** Raspberry Pi OS with CSI/Picamera2/libcamera support, Python, systemd user services, serial permissions, and the sensor/camera requirements provided with the source.
- **ESP32:** Arduino CLI and the board/core/libraries declared by the included setup/build scripts. The Pi retains this source; the ESP32 executes its flashed binary.
- **Phone:** Android 8/API 26 or later; the included app targets SDK 35. Precise location, foreground location service and notification permission are part of the workflow.
- **Network:** SSH from laptop to Pi, and outbound HTTPS from Pi/phone to the laptop's temporary tunnel. Backend and data remain on the laptop.

Pinned dependency files describe this project's environment; installed runtimes, Android SDK/compiler binaries, private signing keys and user credentials are not bundled.

## Setup and launch

### Already configured presentation laptop

1. With Pi power off, attach the camera ribbon and connect the ESP32/sensors. Power the Pi.
2. Enable the configured hotspot/Wi-Fi and connect the laptop and Pi. Ensure internet is working.
3. Run **Start-Integrated-Truck-Telemetry.bat** in the repository root, or the existing Desktop **Truck-Tracking.bat** on the commissioned laptop.
4. Follow the checklist. Enter the Pi's current address if discovery fails. The launcher verifies the pinned SSH identity before controlling the Pi.
5. Pair the GPS app with the newly generated private pairing page if the tunnel changed; grant permissions and press **Start** outdoors. Pairing alone does not start sharing.
6. Present an RFID card, gently move the IMU, aim the probe at a stable surface and place a full face in view of the Pi camera.
7. The console closes after all checks pass. If a measurement is missing, fix the source and retry; select the independent demo explicitly if needed.

| Site | URL | Data |
|---|---|---|
| Real system | http://localhost:3000/truck-tracking/ | Accepted Pi and phone observations |
| Demonstration/replay | http://localhost:3001/truck-tracking/?recording=fatigue | Labelled synthetic fixtures and optional local recorded clip |

The local login is generated privately in `apps/dashboard/.private/ACCESS.md`. No shared dashboard password or pairing key is published here. Keep the laptop awake and connected while demonstrating.

### First installation on another laptop or Pi

[Follow the full reproduction guide](docs/REPRODUCING_THE_PROJECT.md). The short laptop sequence is:

```powershell
git clone https://github.com/mohammednafees1007-hub/internship-tai-truck-telemetry.git
cd internship-tai-truck-telemetry\apps\dashboard
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
python -m venv .tools/demo-venv
.tools/demo-venv/Scripts/python.exe -m pip install -r scripts/demo-requirements.txt
```

The setup script installs Node dependencies, builds both sites, obtains the tunnel binary and generates local secrets when `.env` is absent. It does **not** commission a new Pi, flash an ESP32, install an APK, restore private SSH keys or restore personal recordings. The full guide explains the account/path and SSH-host assumptions in the existing launcher.

### Stop

Run **Stop-Integrated-Truck-Telemetry.bat**, or:

```powershell
apps\dashboard\Truck-Tracking.bat stop
```

This stops the laptop real/demo servers and tunnel and requests that the project's Pi user services stop. It does not cut Pi power. Stop phone sharing using the app notification, then shut down the Pi operating system before removing power.

## Sensor connections

GPIO numbers below refer to the **classic ESP32**, not Raspberry Pi header pins. The executable definitions are in [pins.h](devices/pi/prototype/firmware/esp32_sensor_hub/pins.h).

| Device | ESP32 signal pins | Interface |
|---|---|---|
| BNO085 | SDA 21, SCL 22 | I2C, configured 400 kHz |
| RC522 | SCK 18, MISO 19, MOSI 23 | SPI |
| RC522 selection/reset | SS 27, RST 26 | 3.3 V reader interface |
| SR04M-2 | Trigger 25, divided echo 33 | Trigger/echo; configured 100 ms spacing |
| ESP32 to Pi | USB data cable | 460800-baud framed serial |
| Camera to Pi | Compatible CSI ribbon | Pi camera pipeline |

The firmware's trigger/echo path is enabled; its alternative UART parser is disabled. Earlier dated wiring notes record the investigation of the module mode. Do not treat those intermediate notes as a reason to feed a 5 V echo directly into an ESP32 input. Verify the physical divider and module ratings. No ignition relay, battery-protection subsystem or TPMS is implemented in this final prototype.

## Driver-monitoring model

```text
CSI image -> face detector -> 98 facial landmarks
          -> eye/mouth geometry + approximate head cues
          -> temporal counters and severity smoothing
          -> result JSON and independently delivered preview JPEG
```

| Model | Role in the checked-in pipeline |
|---|---|
| `version-slim-320.onnx` | UltraFace-style face detector on the resized full frame |
| `PFLD_GhostOne_112_1_opt_sim.onnx` | 98 facial landmark coordinates from a face crop |
| `mouth_model.onnx` | Assists the ambiguous mouth-ratio decision |
| `eye_model.onnx` | Loaded upstream; not called by the active eye-decision path |

Eye aspect ratio (EAR), mouth aspect ratio (MAR), estimated head angles and frame counters drive the prototype result. The report documents normalization, thresholds, counters and the exact formulas. The Pi pipeline does not supply measured PERCLOS or average yawn duration. Its severity score is a rule-based indicator, not a calibrated fatigue probability. This project integrates existing ONNX weights; it does not claim to have trained those networks or established population-level accuracy.

No detected face produces a no-face/unavailable result. A fresh JPEG does not prove a valid inference, and a valid inference does not prove a current preview. [Inference source](third_party/fatigue-engine/src/) · [Pi adapter](devices/pi/prototype/camera_service/app.py) · [Report, Chapter 6](docs/portfolio/Integrated_Truck_Telemetry_Report.pdf).

## Dashboard pages

| Page | Purpose |
|---|---|
| Dashboard | Connection summary, vehicle map, source state and operating context |
| Fleet Management | Search the configured prototype and inspect its details |
| Drivers | Maintain driver records and match presented RFID UIDs |
| Geofencing | Configure zones/route corridors and evaluate fresh GPS fixes |
| Driver Monitoring | Inspect camera/result freshness and available driver cues |
| Truck Dynamics | View valid IMU attitude on a 3D truck; set a visual reference |
| Fuel Analysis | Inspect measured probe gap, distance trend and manual refuel ledger |
| Notifications | Review source-health/geofence records and acknowledge/resolve them |
| Advanced Settings | Inspect independent source validity, raw packet context and pairing setup |

The map can retain a labelled old position. The truck model can retain a reference pose while IMU is unavailable. Neither should be interpreted as a new physical measurement. The final report explains the numbered controls in each screenshot.

![Driver monitoring with honest no-face state](docs/assets/portfolio/driver-monitoring.png)

## Water demonstration tank

![Approved open cuboid tank CAD preview](hardware/fuel-calibration/preview.png)

Internal cavity: **100 × 80 × 70 mm**. Working limit: **500 mL at 62.5 mm depth**, leaving 7.5 mm headroom. The removable holder was designed from a **23.22 mm measured single-probe outer ring**. The split-ring bore is nominally 23.10 mm; test fit before use. The lower holder face sits 30 mm above the rim, which is not automatically the probe's acoustic-face reference.

[3MF file](hardware/fuel-calibration/Fuel_Calibration_Tank_A1.3mf) · [CAD/STL/source and print notes](hardware/fuel-calibration/README.md).

Digital geometry/mesh checks do not establish printed fit or leakage. The compact mount can put water inside the sensor's blind zone. Test the actual printed assembly, reference liquid heights and sensor range before treating distance as calibrated volume. Water-surface distance and manual refuel entries remain separate sources.

## Results and boundaries

These are retained **historical bench observations**, not current hardware status or sustained field-performance guarantees:

| Observation | Recorded result | Boundary |
|---|---|---|
| Gateway/bridge/probe rates | 49.951 / 8.820 / 9.997 Hz over 12.132 s | Source/transport rates, not browser refresh guarantees |
| One-phone screen-off delivery | 135 accepted sequence advances over 135.243 s, approximately 1 Hz | Does not establish positioning accuracy |
| Matching Pi delivery acknowledgement | 0.698 s laptop relay receipt-to-ACK interval | One-clock observation, not a general latency bound |
| Local software checks in the final report | 19 Node tests, 10 bridge tests, 5 commissioning checks; builds passed | Software checks do not prove physical readiness |
| Actual report screenshot session | Bridge/probe present; GPS stale; IMU unavailable; camera no-face | No complete all-inputs-ready claim |

The final report records intermittent IMU initialization and the remaining need for reliable mounting, fuel calibration, physical tank tests, a mounted road trial and quantified fatigue evaluation. Speed/ignition are unavailable without their own measured input. Route-deviation logic was exercised with synthetic fixtures; those tests do not establish a physical road crossing. Tyre monitoring, battery theft protection, ignition control, predictive maintenance and dependable public hosting are outside this submission.

## Checks and troubleshooting

From `apps/dashboard`:

```powershell
npm test
npm run lint
npm run build
npm run build:synthetic
```

From `devices/pi/bridge`, after restoring its requirements:

```bash
python -m unittest -v test_bridge
python -m unittest discover -s ../../../apps/dashboard/tests -p 'test_*.py'
```

From the repository root:

```powershell
python scripts/verify-package.py
```

[GitHub Actions](.github/workflows/checks.yml) runs the declared source checks. It does not connect to the real Pi. For a read-only commissioned-system check:

```powershell
cd apps/dashboard
powershell -File scripts/guided-start.ps1 -CheckOnly -NonInteractive -NoBrowser
```

Exit 2 means checks are pending, not that the hardware passed.

| Symptom | Inspect |
|---|---|
| Pi unreachable | Power, same network, current DHCP address, SSH user/key and independently verified host fingerprint |
| Bridge healthy but GPS stale | Phone precise location, outdoor fix, sharing Start, current pairing URL and matching Pi confirmation |
| IMU unavailable | Power/wiring, initialization diagnostics and mounting; power-cycle the ESP32/IMU if appropriate |
| Probe unavailable | Trigger/echo wiring, divided echo voltage, stable target and usable range |
| RFID connected but no driver | Present/remove/re-present a card; register its UID in Drivers |
| JPEG present but no fatigue score | Check full face visibility and independent inference state, not just camera transport |
| Tunnel restarted | Re-pair the phone to the current endpoint; let the launcher update the Pi receiver |
| New clone fails startup | Complete the Pi/SSH/private configuration steps in the reproduction guide |

## Project learning and attribution

The project strengthened modular system design, hardware/software integration, debugging, local/network deployment, timestamped data handling, model mathematics, Android application integration and CAD demonstration design. [Full approved learning outcomes](docs/portfolio/LEARNING_OUTCOMES.md).

| Team member | Register number |
|---|---|
| Mohammed Nafees H | 128179030 |
| S. Uma Maheswari | 128179048 |
| Ganesh D | 128179005 |

Read [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dashboard/model provenance and retained licences. No blanket licence is asserted over upstream code without one. Machine secrets, private app-signing keys, pairing QR codes, raw GPS stores and personal face recordings are excluded. The repository retains its private visibility.
