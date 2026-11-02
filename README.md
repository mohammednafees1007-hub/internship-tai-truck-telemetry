# System Design — Truck Tracking System

A single-truck telemetry prototype connecting **ESP32 sensors → Raspberry Pi → authenticated dashboard**, with an Android GPS sender, Pi camera inference, and a 3D Truck Dynamics view.

This repository brings the actual laptop and Pi source together. It includes the installable APK, Android Java source, ESP32 firmware, Pi services and camera models, the complete React dashboard, its PHP hosting backend, and the original system definition. **Private keys/passwords, signing files, runtime telemetry and recordings are excluded.**

> **Documentation refreshed 2 November 2026:** The Pi was unreachable during this refresh, so its included source is the previously collected snapshot, not a new live export. See [repository completeness](docs/REPOSITORY_COMPLETENESS.md). Automatic website deployment is prepared but requires Jameel’s hosting setup.

> **Historical status:** prototype deployed at **https://navionrobotics.com/trk-tracking/**. On 22 October, authenticated checks confirmed advancing Pi telemetry and camera frames on that website. Hosted GPS reader authentication passed; the phone still needs fresh sharing/pairing verification. The IMU has intermittently needed a full power cycle and tank volume is not calibrated. See [current system](docs/CURRENT_SYSTEM.md) and [verification evidence](docs/VERIFICATION.md) before presenting this as production-ready.

## Start here

On the configured laptop, use **Start-Truck-Tracking.bat** and **Stop-Truck-Tracking.bat** on the Desktop. The On/Off GUI has been removed. [Batch behavior and source](docs/BATCH_LAUNCHERS.md). The complete launcher source is [here](apps/dashboard/Start-Truck-Tracking.bat); follow [next-demo instructions](docs/START_HERE_DEMO.md). The Pi reboot/autostart and real IMU/ultrasonic updates were verified; phone GPS still needs current pairing and Start. See the [final completeness and hardware check](docs/FINAL_CHECK.md).

All Pi dashboard implementations are physically included: [standalone HTML/JS dashboard](devices/pi/dashboard/), [complete Pi React dashboard](devices/pi/dashboard-new/), and [original static snapshot](legacy/pi-dashboard-upstream/). The current laptop operational dashboard remains [apps/dashboard](apps/dashboard/). These are full source directories, not links to upstream code.

## How the system fits together

```mermaid
flowchart LR
  subgraph Truck[Truck hardware]
    IMU[BNO085 orientation / linear acceleration]
    WATER[SR04M-2 probe distance]
    RFID[RC522 driver identification]
    ESP[ESP32 firmware]
    PI[Raspberry Pi sensor gateway]
    CAM[CSI camera + Pi fatigue inference]
    BRIDGE[Outbound HTTPS bridge]
    IMU --> ESP
    WATER --> ESP
    RFID --> ESP
    ESP -->|USB serial · 50 Hz packet target| PI
    PI -->|Latest canonical sensor snapshot| BRIDGE
    CAM -->|Separate results + bounded JPEG| BRIDGE
  end
  PHONE[Android Pi GPS Sender] -->|HTTPS GPS fix + accuracy + source time| API
  BRIDGE -->|HTTPS telemetry + camera| API[Receiving API]
  API -->|GPS relay pull| BRIDGE
  BRIDGE -->|GPS accepted on Pi → ACK| API
  API --> STORE[Private state + latest frame]
  API --> UI[Original React dashboard + 3D Truck Dynamics]
```

The Pi keeps hardware acquisition and camera processing. The dashboard uses source timestamps and validity to process/display readings. Repeating a 1 Hz GPS fix in a 50 Hz sensor packet does not create new GPS measurements.

## What runs where

| Device / environment | Runs here | Source |
|---|---|---|
| ESP32 | BNO085, ultrasonic and RFID firmware; USB serial output | [firmware](devices/pi/prototype/firmware/esp32_sensor_hub/) |
| Raspberry Pi | USB gateway, independent camera AI, internet bridge | [Pi components](devices/pi/README.md) |
| GPS phone | Foreground GPS sender and notification Stop | [Android source](apps/android-gps/) · [installable APK](releases/android/PiGPS.apk) |
| Laptop now | Dashboard build, local receiving server, temporary HTTPS tunnel | [dashboard app](apps/dashboard/) |
| PHP-only cPanel now | React static assets + PHP receiving API at `/trk-tracking` | [PHP backend](apps/dashboard/php_backend/) · [original upload guide](docs/PHP_CPANEL_INSTALL.md) |
| GitHub | Source, models, APK and version history | Does not itself run the receiving API |

The ESP32 source/build tools can be kept on the Pi, but the compiled firmware runs **on the ESP32**. Wi-Fi is saved by the Pi/laptop operating systems; ESP32 uses USB and has no Wi-Fi credentials in this project.

## Repository map

```text
system-design-truck-tracking-system/
├── SYSTEM_DEFINITION.md         Original confirmed system-definition handoff
├── apps/
│   ├── dashboard/               Complete React UI + PHP and Node receiving APIs
│   │   ├── src/                 Pages, maps, camera preview, 3D truck and processing
│   │   ├── php_backend/         PHP entry router, private core/template, API tests
│   │   ├── backend/             Node reference validation, relay and adapter
│   │   ├── scripts/             Setup, college demo, packaging and provisioning
│   │   └── tests/               Protocol, freshness, orientation and HTTP tests
│   └── android-gps/             Manifest, Java source and actual Pi APK builder
├── devices/pi/
│   ├── prototype/               Gateway, camera adapter, schemas, firmware, services
│   └── bridge/                  Outbound HTTPS bridge, installer and tests
├── releases/android/            Reviewed signed APK + SHA256 + build metadata
├── third_party/fatigue-engine/  Actual Pi inference source/models and upstream license
├── legacy/dashboard-ai/        Preserved original RKNN/AI source; not active Pi inference
├── deployment/cpanel/          Node alternative only; selected hosting is PHP
├── docs/                       Architecture, file index, setup and verification
├── scripts/                    Repository checks and source-manifest helpers
└── .github/workflows/          Dashboard, bridge and PHP checks
```

For every source file and its role, see [FILE_INDEX.md](docs/FILE_INDEX.md). For source origin and the import portability changes, see [SOURCE_IMPORT.md](docs/architecture/SOURCE_IMPORT.md). The running Pi installation was read, not modified, to create this repository.

## Important files explained

| File / directory | Purpose |
|---|---|
| [SYSTEM_DEFINITION.md](SYSTEM_DEFINITION.md) | Original 17 October specification: responsibilities, signals, units, wiring and acceptance criteria. Later approved changes are in CURRENT_SYSTEM.md. |
| [src/App.tsx](apps/dashboard/src/App.tsx) | Preserves dashboard navigation and connects operational state, saved configuration and events. |
| [TruckDynamicsView.tsx](apps/dashboard/src/views/TruckDynamicsView.tsx) | Real perspective-projected 3D truck mesh following fresh BNO085 quaternion orientation. |
| [truckOrientation.ts](apps/dashboard/src/services/truckOrientation.ts) | Quaternion validation, rotation, display-reference and axis mapping. |
| [liveProcessing.ts](apps/dashboard/src/services/liveProcessing.ts) | Source freshness, operational vehicle values and GPS-only geofence evaluation. |
| [PHP index.php](apps/dashboard/php_backend/public/index.php) | Authenticated browser/API routes and protected frontend delivery for cPanel. |
| [PHP core.php](apps/dashboard/php_backend/private/core.php) | GPS/Pi validation, normalized units, stale states, locking and atomic persistence. Server source/template only; no real config. |
| [server.ts](apps/dashboard/server.ts) | Laptop Node reference backend and rollback path; the cPanel plan uses PHP instead. |
| [pi_gateway](devices/pi/prototype/pi_gateway/) | Serial frame validation, per-source timestamps, canonical state and WebSocket output. |
| [camera_service/app.py](devices/pi/prototype/camera_service/app.py) | Pi camera capture and inference adapter. Missing faces produce unavailable results, not normal driving. |
| [bridge.py](devices/pi/bridge/bridge.py) | Latest-only sensor/camera upload, strict HTTPS, GPS relay pull and Pi receipt acknowledgement. |
| [esp32_sensor_hub.ino](devices/pi/prototype/firmware/esp32_sensor_hub/esp32_sensor_hub.ino) / [pins.h](devices/pi/prototype/firmware/esp32_sensor_hub/pins.h) | Actual MCU sensor firmware and the confirmed pin assignment. Read wiring guidance before flashing. |
| [MainActivity.java](apps/android-gps/src/com/prototype/pigps/MainActivity.java) | Android pairing, permissions and screen controls. |
| [GpsService.java](apps/android-gps/src/com/prototype/pigps/GpsService.java) | Foreground location acquisition, server upload/status and Stop notification. |
| [Settings.java](apps/android-gps/src/com/prototype/pigps/Settings.java) | Strict HTTPS endpoint/key validation. |
| [build_apk.py](apps/android-gps/build_apk.py) | Pi ARM64 APK build/sign workflow; SDK/JDK assets and private signing key are restored separately. |
| [third_party/fatigue-engine/src](third_party/fatigue-engine/src/) | Actual camera model detector/tracker implementation, with its original upstream license. |

## Dashboard and Truck Dynamics

Navigation includes **Dashboard, Fleet Management, Drivers, Geofencing, Driver Monitoring, Truck Dynamics, Fuel Analysis, Notifications and Advanced Settings**.

![3D Truck Dynamics using real IMU orientation](docs/assets/truck-dynamics.png)

*Implementation screenshot from the local prototype. It is an example of a verified live view, not a claim about the current state of your hardware.*

- The truck rotates from the **measured quaternion**. It does not invent GPS movement or integrate acceleration into vehicle speed.
- **Set current pose as level** changes the visual reference, not hardware calibration. Mounting assumption: X toward nose, Y left, Z roof. Verify these axes after mounting.
- Stale/failed IMU holds the last valid pose, or labels the initial reference model. A failed sensor is never silently replaced by simulation.
- Ultrasonic values are probe-to-surface distance. The prototype uses water until actual tank calibration; litres, percentage and theft/consumption cannot be claimed from raw distance.
- RFID maps a card to a driver name only. It does not authenticate ignition, lock a vehicle, grant a shift or generate a safety score.

## GPS delivery and Pi confirmation

```mermaid
sequenceDiagram
  participant Phone as Android GPS phone
  participant Server as PHP/Node receiving API
  participant Bridge as Pi bridge
  participant Gateway as Pi gateway
  Phone->>Server: POST fix (latitude, longitude, accuracy, source timestamp)
  Server-->>Phone: Stored by relay, sequence number
  Bridge->>Server: Pull latest fix with reader key
  Server-->>Bridge: Stream ID, sequence, measured fix
  Bridge->>Gateway: Deliver strict GPS fix
  Gateway-->>Bridge: Accepted / matching existing fix
  Bridge->>Server: ACK stream + sequence
  Phone->>Server: Read confirmation status
  Server-->>Phone: Pi last ACK sequence + time
```

Source timestamps stay intact. ACK means the Pi gateway accepted that fix; it does not imply a vehicle position is still fresh forever. See [API_CONTRACT.md](docs/architecture/API_CONTRACT.md).

## Run the laptop development/demo setup

Windows, Node 24, and the existing laptop tooling were used for local verification. From `apps/dashboard/`:

```sh
npm ci
npm test
npm run lint
npm run build
```

Or use its `Setup-Laptop.cmd` and `Start-Laptop.cmd`. Configuration is generated privately from `.env.example`; never commit `.env`. A new clone must restore its runtime/dependency tools rather than copying another computer's node_modules or Python environment.

For college, use [Start-College-Demo.cmd](apps/dashboard/Start-College-Demo.cmd) and read [COLLEGE_DEMO.md](docs/COLLEGE_DEMO.md). Galaxy was saved on the configured laptop/Pi, but hotspot authentication was not verified because its signal was unavailable during setup. The GPS phone must join/save that Wi-Fi itself. A new temporary tunnel address requires bridge synchronization and phone pairing; the helper handles the Pi update and opens the current private QR. Keep the laptop awake. None of this replaces stable hosted deployment.

## Install and build the phone app

Download [PiGPS.apk](releases/android/PiGPS.apk), verify [its SHA256](releases/android/PiGPS.apk.sha256), and install on the Android demo phone. Pair through the authenticated server's `/truck-tracking/pi-gps/` page, grant precise location/notifications, and press Start outdoors. It can use Galaxy hotspot internet or its own mobile data.

The APK is the same reviewed build retrieved from the Pi; source and the Pi ARM64 build script are in [apps/android-gps](apps/android-gps/README.md). SDKs/compiler executables are external dependencies. Signing keys/password files are private: keep them in a separate secure backup if you need to sign an in-place update.

## Raspberry Pi setup

Read [devices/pi/README.md](devices/pi/README.md) before starting services or flashing. It explains virtualenvs, Picamera2/libcamera, model paths, original scripts and avoiding conflicts with the currently installed services. The import includes the actual camera inference models. [Dependency provenance](docs/DEPENDENCIES.md) records the upstream commit.

A new repository layout is not an instruction to overwrite the running Pi. Camera, gateway and bridge are separate processes. Hardware wiring, stable power and IMU reliability still need real checks. A reusable [Pi ChatGPT update prompt](docs/PI_CHATGPT_UPDATE_PROMPT.md) is provided for future source-only updates; no separate Pi upload is needed for this initial import.

## PHP-only cPanel deployment

Use [PHP_CPANEL_INSTALL.md](docs/PHP_CPANEL_INSTALL.md). PHP 8.1+ and Apache `.htaccess` routing are required. No Node process or Composer is required on hosting.

```mermaid
flowchart TB
  subgraph Public[public_html / truck-tracking]
    HTML[Built React assets]
    ENTRY[PHP index.php + .htaccess]
  end
  subgraph Private[Private account folder OUTSIDE public_html]
    CONFIG[config.php + pairing QR]
    CORE[core.php]
    STATE[Locked atomic state + latest JPEG]
  end
  ENTRY --> CORE
  CORE --> CONFIG
  CORE --> STATE
```

From `apps/dashboard/`, build and prepare files:

```sh
npm run build
node scripts/build-php-package.mjs
node scripts/provision-php.mjs PRIVATE_OUTPUT_FOLDER https://navionrobotics.com
```

Provisioning generates NEW scoped keys and private pairing QR and refuses to overwrite an existing config. Upload public files under `public_html/truck-tracking/`; put config/core/state **outside** public_html. Update Pi origin/keys and re-pair the phone only after hosted acceptance checks. These production secrets are not in this repository. Existing private driver/settings records need a separate authorized transfer.

Local API tests and real-data PHP preview passed. The website was subsequently deployed separately at `/trk-tracking`; login, assets, protected APIs, advancing Pi telemetry and camera image delivery were checked. Hosting account quotas, sustained load and a fresh hosted phone-GPS test remain to be verified. Earlier upload examples use `/truck-tracking`; the commissioned hosted path is now `/trk-tracking`.

## Tests and evidence

| Check | Scope |
|---|---|
| Dashboard Node tests | Protocols, source freshness, null handling, geofence geometry, HTTP boundary and 3D quaternion math |
| PHP contract/concurrency tests | Authentication, GPS ordering/ACK, units, camera, restart/replay protection, atomic persistence, 200 concurrent updates |
| Pi bridge Python tests | GPS delivery/ACK semantics, missing-source isolation and async JPEG upload |
| TypeScript + production build | Dashboard source/build validation |
| APK SHA256 comparison | Pi APK matches reviewed local APK |
| Historical live checks | Real 50 Hz IMU acquisition, ultrasonic/RFID, mobile-data phone sharing, camera frames and PHP preview |

For PHP tests, install local PHP and set `PHP_BINARY` if needed, then run `npx tsx --test php_backend/tests/*.test.ts` from `apps/dashboard`. For bridge tests, install its requirements and run `python -m unittest -v test_bridge` from `devices/pi/bridge`. Pi-specific historical tests/scripts require their documented Pi runtime/dependencies; they are not proof of a fresh installation or every hardware behavior.

The [GitHub checks](.github/workflows/checks.yml) test supported source components, not electrical wiring or hosted deployment. See [VERIFICATION.md](docs/VERIFICATION.md) for measured evidence and limitations.

## Remaining work / boundaries

- Resolve recurring BNO085 initialization/communication failure; a full power cycle restored it, but long-run reliability is not established.
- Complete phone pairing/fresh GPS confirmation and visual map checks on the deployed domain; regenerate its private pairing QR for the current keys/path if it still returns 503.
- Verify Galaxy hotspot connection/reconnection in person.
- Calibrate tank geometry/volume before litres, percentage, tilt correction or consumption/theft analysis.
- Position/validate the camera; model outputs are prototype observations, not validated safety decisions.
- Geofence/health processing currently runs while a dashboard browser is open. Unattended server-side alerts, email delivery, durable route history and multi-user/multi-vehicle production design are future work.

## Provenance and credentials

Original dashboard design/source: `dganeshsci-commits/truck-telemetry` base commit `2315005f96ce87cf875126a14cfcd2c03fc1c9f4`, followed by local integration. Camera engine: `dganeshsci-commits/fatigue-model-for-truck` commit `b5aa3f8d9ff275064745e7dd259864c9270d515b`. Upstream licenses are preserved where supplied; this import does not invent a license for code whose upstream did not provide one. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Do not commit real Wi-Fi passwords, SSH credentials, `.env`, `config.yaml`, bridge `config.json`, private APK signing files, raw location records or captured faces. Use the example configurations and private provisioning scripts. The initial repository is private; changing visibility deserves a separate review of provenance and data.

## Package integrity

Run `python scripts/verify-package.py` from the repository root to check the included files and APK. `docs/SOURCE_MANIFEST.json` hashes source text with CRLF normalized to LF so the check works across Windows/Linux; binary files retain exact byte hashes. The manifest excludes itself. `docs/PI_SOURCE_MANIFEST.json` separately preserves the original Pi export hashes before the documented portability edits. Regenerate the package manifest when intentionally editing source.

Additional preserved original laptop API/firmware support is under [legacy/laptop-original-support](legacy/laptop-original-support/). Its old payload-derived/sample vision routes are reference source and are not used for live telemetry or real camera inference. The complete Pi React checkout includes its own original AI tools/source and models. Installed SDKs and dependency environments are restored separately.

## GitHub → cPanel updates

[Jameel: setup and automatic deployment](docs/CPANEL_GITHUB_DEPLOYMENT.md) · [local-to-hosted changes](docs/CPANEL_CHANGELOG.md) · [Pi refresh prompt](docs/PI_REFRESH_PROMPT.md).

The workflow builds for `/trk-tracking` and publishes a downloadable website artifact. When hosting SSH secrets and the enable variable are configured, main-branch pushes deploy frontend assets and private PHP core without overwriting the website config, data, PHP router or CSP.
