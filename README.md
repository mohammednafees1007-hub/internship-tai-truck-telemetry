# Truck Tracking System

Complete local project source for ESP32 sensors, Raspberry Pi gateway and camera AI, Android GPS sender, and two laptop dashboards. The original dashboard design is preserved.

## Start the configured laptop

Double-click **Truck-Tracking.bat** on the Desktop. It guides power/network setup, starts the local services and checks each real input. The console closes automatically only after all checks pass, or after you explicitly choose the independent demo. Missing physical measurements remain unavailable.

- **Real hardware:** http://localhost:3000/truck-tracking/
- **Demo and replay:** http://localhost:3001/truck-tracking/?recording=fatigue

Use the same file with `stop` to stop project services: `Truck-Tracking.bat stop`. The Pi stays powered; stop phone GPS sharing manually. [Full setup guide](docs/START_HERE_DEMO.md).

## Repository map

| Component | Actual source and files |
|---|---|
| Frontend dashboard | [apps/dashboard/src](apps/dashboard/src/) with original App, pages, maps, charts and 3D truck |
| Local Node backend | [apps/dashboard/server.ts](apps/dashboard/server.ts), [backend](apps/dashboard/backend/) for authentication, GPS relay, Pi validation and persistence |
| Guided startup and stop | [Truck-Tracking.bat](apps/dashboard/Truck-Tracking.bat), [scripts](apps/dashboard/scripts/) |
| Android GPS application | [Java/manifest/build source](apps/android-gps/) and [installable PiGPS.apk](releases/android/PiGPS.apk) |
| ESP32 firmware | [sensor hub](devices/pi/prototype/firmware/esp32_sensor_hub/) and pins.h |
| Pi sensor gateway and camera | [prototype](devices/pi/prototype/), schemas, requirements and tests |
| Pi internet bridge | [bridge source](devices/pi/bridge/) |
| AI model code and ONNX files | [fatigue engine](third_party/fatigue-engine/), with upstream license/provenance |
| Included Pi dashboards | [dashboard](devices/pi/dashboard/), [dashboard-new](devices/pi/dashboard-new/) and legacy snapshots |
| Printable water calibration tank | [STLs, STEP, source, previews and print guide](hardware/fuel-calibration/) |
| Synthetic demonstration video | [prepared walkthrough](releases/demo/project-walkthrough.webm) |
| System definition | [SYSTEM_DEFINITION.md](SYSTEM_DEFINITION.md), preserved original contract |
| Complete source index | [FILE_INDEX.md](docs/FILE_INDEX.md), checksummed [source manifest](docs/SOURCE_MANIFEST.json) |

These are full included source directories, not substitutes linking to another repository. Installed SDKs/dependencies are restored separately.

## How it works

```mermaid
flowchart LR
  IMU[BNO085 IMU] --> ESP[ESP32]
  US[SR04M-2 ultrasonic] --> ESP
  RFID[RC522 identification] --> ESP
  ESP -->|USB serial 460800 baud| PI[Pi gateway]
  CAM[Pi camera and ONNX inference] --> BRIDGE[Pi HTTPS bridge]
  PI --> BRIDGE
  PHONE[Android GPS Sender] -->|HTTPS fresh fix| NODE[Laptop Node receiver]
  BRIDGE -->|Telemetry and JPEG| NODE
  NODE -->|GPS pull and Pi ACK| BRIDGE
  NODE --> REAL[Localhost 3000 real dashboard]
  FIXTURE[Synthetic fixtures and saved clips] --> DEMO[Localhost 3001 demo and replay]
```

The real receiver keeps source validity/timestamps. RFID is identification, not secure authentication. IMU supplies measured attitude/motion, not reliable vehicle speed. The ultrasonic prototype reports water-surface distance until tank calibration. Phone fixes are accepted by the relay, delivered to Pi, and acknowledged separately. Camera results with no face remain unavailable.

The demo uses clearly labelled fictional values and a deterministic walkthrough. Its APIs cannot accept Pi/phone uploads. You can play/pause/seek/loop, record a tab/scenario sequence, save/import/export it and watch the synthetic video. A separately labelled recorded Pi face clip is available only on the configured laptop; personal footage is excluded from GitHub. [Demo operation](apps/dashboard/LOCAL_DEMOS.md).

## Camera AI

Camera → UltraFace face detector → PFLD 98 landmarks → EAR/MAR and approximate head pose → temporal fatigue rules. The mouth CNN assists ambiguous mouth geometry. The eye model is loaded upstream but not called in this active decision path. The score is a prototype severity value, not a validated probability. PERCLOS is not computed by the live Pi pipeline. [Detailed project collection](docs/PROJECT_DETAILS_MASTER.md).

## Water calibration tank

The approved demo uses a **fully open cuboid tank**, 100 x 80 x 70 mm internally, with a **500 mL MAX line** and 7.5 mm headroom. Its removable split-ring holder is based on the user-measured **23.22 mm single-probe outer ring**. The holder sits 30 mm above the rim. This replaces the earlier tall mast design.

![Approved cuboid demo tank](hardware/fuel-calibration/preview.png)

[Download the 3MF](hardware/fuel-calibration/Fuel_Calibration_Tank_A1.3mf) | [Dimensions, STL files and printing instructions](hardware/fuel-calibration/README.md). Digital mesh checks passed; printed fit, leakage and ultrasonic minimum-distance performance require a bench test.

## Current scope and checks

This is a single-vehicle prototype. Current source tests cover validation, freshness, quaternion geometry, geofences, HTTP boundaries, demo session validation and repeatable motion. Bridge tests are also included. [Current implementation](docs/CURRENT_SYSTEM.md), [final checks](docs/FINAL_CHECK.md), [presentation coverage checklist](docs/PPT_COVERAGE_CHECKLIST.md).

The active tree is local-only: the cPanel workflow, web deployment helpers and selected hosted PHP backend have been removed for now. This does not remove files from the existing website. Earlier hosting work remains recoverable through Git history; historical evidence documents are dated records rather than current setup instructions.

Never commit .env, machine keys, private pairing QR, Wi-Fi/SSH passwords, signing keys, raw GPS records or real face footage. Upstream notices are retained in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The repository remains private.
