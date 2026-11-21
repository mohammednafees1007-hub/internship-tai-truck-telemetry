# Truck Tracking and Driver Monitoring System

## Technical source collection for the examination report

Current addendum 21 November 2026: active deployment is local-only with ports 3000 and 3001, the single Truck-Tracking.bat guided launcher, saved replay, and the 500 mL printable tank. Current hosting files/workflow have been removed. Earlier dated statements below are historical evidence. See CURRENT_SYSTEM.md and PPT_COVERAGE_CHECKLIST.md.


Collected on 2 November 2026. This is the detailed content bank for the final submission, not the college-formatted report. The cover, certificate, declaration, acknowledgements, chapter numbering and formatting will be prepared after the required format is supplied.

**Project scope:** a single-vehicle prototype integrating an ESP32 sensor hub, Raspberry Pi gateway and camera inference, Android phone GPS, an operational web dashboard, and a PHP receiving backend for cPanel hosting.

**Source repository:** https://github.com/mohammednafees1007-hub/system-design-truck-tracking-system

**Source baseline:** commit `b1d57a6e48ffc7bbf53a72fc85c6863004103924`. Subsequent changes must be reconciled before the final report is frozen. The Pi was unreachable during the latest repository refresh; its source represents the previously collected installation, not a new export of the running device. There was no new hardware test for this document collection.

**Evidence labels used throughout**

- **Implemented:** present in the collected application source.
- **Historically verified:** observed during the dated project tests; not a claim that the system is powered or connected now.
- **Manufacturer specification:** describes the product family, not a measured result of this prototype.
- **Pending confirmation:** exact board variant, rating, physical connection or test evidence still needs checking.
- **Future work:** not an implemented or validated capability.

No passwords, Wi-Fi passwords, production keys, private pairing QR codes, raw driver locations or captured faces belong in the examination report.

## Contents

1. Project problem and objectives
2. Complete system architecture
3. Hardware inventory and specifications
4. Wiring and electrical connections
5. How each sensor works
6. Firmware and Raspberry Pi processing
7. Android GPS application and acknowledgement flow
8. Detailed AI model operation
9. Every operational dashboard page and its functions
10. Data validation, freshness and calculations
11. Local operation and lifecycle
12. cPanel website architecture and modifications
13. GitHub structure and automatic deployment
14. Testing and recorded evidence
15. Limitations, future work and examiner questions
16. Figures and information still to collect
17. Sources and report assembly checklist

## 1 Project problem and objectives

### 1.1 Problem statement

A vehicle operator needs to see the vehicle's reported position, identify the presented driver card, inspect vehicle attitude and sensor health, and observe possible driver fatigue cues in one interface. Separate sensors do not provide a useful monitoring system unless their readings are timestamped, transferred, validated and presented with clear failure states. Internet connectivity and phone background restrictions also make a successful local demonstration different from reliable remote operation.

The project addresses these integration problems through an ESP32 acquisition layer, a Raspberry Pi edge layer, authenticated internet communication and an existing dashboard adapted to measured data. A PHP implementation allows the receiving backend to run on the available shared hosting plan.

### 1.2 Objectives

1. Acquire BNO085 linear acceleration, angular velocity and orientation through the ESP32.
2. Acquire ultrasonic round-trip timing and convert it into probe-to-surface distance.
3. Read RC522 RFID card identifiers and match them with an operator-maintained driver registry.
4. Obtain fresh GPS measurements from one Android phone over mobile data.
5. Run camera capture and fatigue-cue processing independently on the Raspberry Pi.
6. Send authenticated telemetry and camera frames to either the laptop test receiver or hosted PHP receiver.
7. Preserve the original dashboard design while connecting its operational pages to real readings.
8. Visualize IMU orientation with a rotating 3D truck.
9. Support assigned area geofences and planned route corridors using fresh GPS only.
10. Expose failed, stale and unavailable measurements rather than silently substituting simulated values.
11. Keep complete source, system definition, installation instructions and tests in one organized repository.

### 1.3 Scope boundaries

The operational integration is a single-vehicle prototype. Fleet-oriented interface elements do not establish a tested multi-truck deployment. It is not a certified driver safety system. The ultrasonic prototype uses water and reports distance; calibrated diesel volume, consumption and theft detection are not complete. The current telemetry adapter does not provide measured vehicle ignition, odometer, engine RPM or reliable road speed. No CAN/OBD interface is integrated in this documented implementation.

## 2 Complete system architecture

### 2.1 Responsibilities

| Layer | Responsibility | Runs on |
|---|---|---|
| Acquisition | Read IMU, ultrasonic and RFID; produce timestamped serial frames | ESP32 |
| Sensor gateway | Parse and validate serial data; maintain per-source status and canonical snapshot | Raspberry Pi |
| Vision | Capture CSI camera frames and calculate facial cues and fatigue state | Raspberry Pi |
| Internet bridge | Upload latest telemetry/JPEG; retrieve phone GPS and acknowledge Pi delivery | Raspberry Pi |
| GPS source | Acquire new phone GPS fixes and upload through HTTPS | Android phone |
| Receiver | Authenticate requests, preserve latest state, expose browser APIs | Laptop Node server or cPanel PHP |
| Presentation | Maps, driver registry, geofencing, monitoring, fuel distance, 3D dynamics and diagnostics | Browser |
| Version control | Store source, models, APK, tests and documentation | Private GitHub repository |

### 2.2 Hardware and data flow diagram

```mermaid
flowchart TD
  IMU[BNO085 IMU] -->|I2C| ESP[ESP32 sensor hub]
  SONAR[SR04M-2 ultrasonic] -->|Trigger and divided echo| ESP
  RFID[RC522 RFID reader] -->|SPI| ESP
  ESP -->|USB serial 460800 baud| GW[Pi sensor gateway]
  CAMERA[IMX708 wide CSI camera] --> VISION[Pi camera and ONNX inference]
  GW --> BRIDGE[Pi outbound HTTPS bridge]
  VISION --> BRIDGE
  PHONE[Android Pi GPS Sender] -->|GPS HTTPS upload| API[Selected receiving API]
  BRIDGE -->|Telemetry and JPEG uploads| API
  API -->|Latest phone GPS| BRIDGE
  BRIDGE -->|GPS submission| GW
  BRIDGE -->|Pi acceptance ACK| API
  API --> STATE[Private persisted state]
  API --> UI[Original operational dashboard]
```

### 2.3 Two receiver modes

**Local presentation mode:** the laptop hosts the Node application at `http://localhost:3000/truck-tracking/`. A temporary HTTPS tunnel gives the Pi and mobile-data phone a public address. A changed or expired tunnel requires a bridge destination update and potentially phone re-pairing.

**Hosted mode:** the receiving API and built React dashboard are served at `https://navionrobotics.com/trk-tracking/`. The Pi performs outbound HTTPS requests; the phone uploads to the hosted ingest endpoint. A public IP or inbound port-forward on the Pi is not required for this application flow.

Only the selected destination receives current Pi uploads. Switching to local mode does not delete the website, but hosted readings can become stale while the Pi sends to the laptop. The website continues to be hosted when the laptop is off; live values still depend on the Pi, phone and internet connection.

## 3 Hardware inventory and specifications

### 3.1 Bill of materials and verification status

| Item | Quantity for prototype | Purpose | Identification status |
|---|---:|---|---|
| Raspberry Pi 5 | 1 | Gateway, camera inference and bridge | Project platform; exact installed RAM variant pending |
| Classic ESP32 development board | 1 | Sensor acquisition and serial output | Exact board/module revision and flash size pending |
| BNO085 IMU breakout | 1 | Acceleration, gyro and fused orientation | BNO085 documented; breakout brand/revision pending |
| SR04M-2 ultrasonic module and probe | 1 | Non-contact probe-to-surface distance | Trigger/echo mode verified in project; exact vendor datasheet pending |
| RC522 RFID module | 1 | Read presented card UID | MFRC522-compatible reader; observed register version 0x92 historically |
| Compatible RFID card/tag | At least 1 | Demonstrate driver identification | Exact card type/capacity pending |
| Raspberry Pi Camera Module 3 wide | 1 | Driver-facing camera | Historical enumeration identified IMX708 wide |
| microSD card | 1 | Pi OS, code and dependencies | Installed capacity/speed rating pending |
| Pi power supply | 1 | Stable Pi power | Exact adapter rating pending |
| USB cable | 1 | Pi to ESP32 data/power connection | Data-capable USB connection required |
| Pi 5 compatible camera ribbon | 1 | CSI connection | Exact connector/length pending photograph |
| Jumper wiring and breadboard or carrier | As fitted | Sensor interconnection | Physical assembly photograph needed |
| Echo level divider or shifter | 1 signal path | Protect ESP32 echo input | Divided echo documented; resistor values pending |
| Android GPS phone | 1 active source | Position source | Model, Android version and GNSS specification pending |
| Hotspot phone | 1 in demonstrated arrangement | Internet connectivity | Separate from GPS phone; exact model pending |
| Windows laptop | 1 | Local server, development and dashboard | CPU, RAM, OS build and storage pending |
| Water container/test surface | 1 setup | Ultrasonic demonstration | Geometry and calibration measurements pending |

Do not insert prices until purchase receipts or current quotations are supplied. Do not state an installed capacity, brand or accessory rating merely because it is common for that product.

### 3.2 Raspberry Pi 5

Manufacturer family specifications relevant to this project: Broadcom BCM2712, quad-core 64-bit Arm Cortex-A76 at 2.4 GHz; VideoCore VII graphics; LPDDR4X memory with capacity depending on the board variant; dual-band 802.11ac Wi-Fi; Bluetooth 5.0/BLE; Gigabit Ethernet; USB interfaces; microSD storage; and camera/display interfaces. The exact RAM fitted to this project has not been recorded in this collection. [H1]

The Pi supplies Linux process supervision, USB serial access, camera support and CPU inference. Its built-in Wi-Fi can join the saved Galaxy hotspot profile. Project source is stored on the Pi, but ESP32 firmware executes on the ESP32 rather than on the Pi. Adequate power and cooling must be documented from the actual assembly before quoting sustained performance.

### 3.3 ESP32

The classic ESP32 family provides a 32-bit Xtensa processor, commonly a dual-core implementation up to 240 MHz, and 520 KB on-chip SRAM. The exact SoC and board SKU determine which of these family capabilities apply. Flash capacity, USB-to-serial chip, regulator limits and exposed pin labels require inspection of the actual board. [H2]

This project uses I2C, SPI, digital trigger/echo and UART-over-USB. Its ESP32 Wi-Fi/Bluetooth capability is not used for the operational sensor transport. The MCU outputs serial at 460800 baud, targets a 20 ms packet interval and uses a separate FreeRTOS RFID worker.

### 3.4 BNO085

The BNO08X family integrates a three-axis accelerometer, gyroscope and magnetometer with a sensor-hub processor and SH-2 sensor fusion. It can deliver fused orientation and motion outputs over host interfaces. The implemented report set is linear acceleration, calibrated gyroscope and rotation vector. Exact chip supply limits must not be confused with the input range of an unspecified breakout board. [H3]

Project configuration: I2C on GPIO21/22; 400 kHz configured bus clock; probes 0x4A and 0x4B; 20000 microseconds requested report interval. Canonical units are m/s² for linear acceleration and rad/s for angular velocity, with quaternion order W, X, Y, Z. The dashboard may convert gyro display values into degrees per second. Board axes, mounting orientation and absolute heading calibration need physical verification.

### 3.5 SR04M-2 ultrasonic assembly

The actual project uses an SR04M-2 assembly with a remote ultrasonic probe. Its verified interface is a trigger on GPIO25 and a divided echo signal on GPIO33. `WATER_PULSE_VERIFIED=1` and `WATER_UART_VERIFIED=0` select this mode. The firmware targets roughly 10 measurements per second and accepts a pulse-width window from 100 to 40000 microseconds. This is a software acceptance window, not a validated sensor measuring range.

The exact manufacturer's rated voltage, acoustic frequency, dead zone, maximum range, accuracy, beam angle, ingress rating, probe cable length and operating temperature remain pending. Differently branded SR04M/JSN modules are not interchangeable evidence. No unverified internet seller rating should be printed as this unit's certified specification.

### 3.6 RC522 RFID

The NXP MFRC522 IC operates at 13.56 MHz and supports ISO/IEC 14443 A/MIFARE and NTAG communication. SPI is one supported host interface and is the one used here. NXP describes a typical working distance up to approximately 50 mm depending on antenna size/tuning; that is not a guaranteed range for the assembled prototype. [H4]

Use 3.3 V compatible logic for the ESP32/reader connection and verify the installed breakout power requirements. Reading a UID identifies a presented identifier; it is not proof of secure authentication, a non-clonable credential or the driver's continued presence.

### 3.7 Camera Module 3 wide

Manufacturer specifications include a 12-megapixel Sony IMX708 sensor, autofocus and a wide-lens option with a 120-degree diagonal field of view. Full sensor resolution is 4608 × 2592 pixels. Product capability must be separated from the project's much smaller processing stream. The installed standard versus NoIR variant must be confirmed before making night-vision claims. [H5]

The project configuration uses 640 × 480 capture and a target of 5 processed frames per second, with Picamera2/libcamera and CPU ONNX Runtime. Face detector input is separately resized to 320 × 240. Historical camera health at `no_face` means acquisition/inference were running but no valid face-based fatigue result was available.

### 3.8 Phone, laptop and network products

Android app manifest: package `com.prototype.pigps`, version 1.0, minimum Android API 26 and target API 35. This corresponds to Android 8.0 minimum SDK compatibility, not verification on every Android 8+ handset. Permissions include internet, fine/coarse location, foreground location service, notifications and wake lock. Cleartext HTTP is disabled.

The laptop runs Windows, Node-based local services and browser development tools. Exact hardware specifications must come from the actual laptop. The hotspot is an internet access device; the GPS is measured by the separate active GPS phone. Do not imply the Pi has an installed GPS HAT, cellular modem, SIM module or independent satellite receiver.

### 3.9 Software inventory

| Software or technology | Project purpose | Version evidence |
|---|---|---|
| Raspberry Pi OS and Linux systemd | Device OS and supervised user services | Exact installed OS/kernel still to capture |
| Arduino C++ and ESP32 core | MCU firmware | Exact installed core/library versions still to capture |
| Python | Gateway, camera, bridge and setup tools | Installed Pi Python version still to capture |
| FastAPI and Uvicorn | Pi HTTP/WebSocket services | Requirements declare 0.143.3 and 0.54.0 |
| pyserial and PyYAML | USB serial and gateway configuration | Requirements declare 3.5 and 6.0.3 |
| ONNX Runtime | CPU inference on Pi | Camera requirements declare 1.31.0 |
| OpenCV headless, NumPy and Pillow | Image/numerical processing | Requirements declare 5.0.0.93, 2.5.4 and 13.0.0 |
| Picamera2 and libcamera | Pi CSI camera support | Installed through Raspberry Pi OS packages |
| httpx and websockets | Bridge networking | Requirements declare 0.28.1 and 15.0.1 |
| Java and Android SDK | GPS application | Manifest version 1.0, minimum API 26, target API 35 |
| React and React DOM | Component-based browser application | package.json requests ^19.0.1 |
| TypeScript | Typed frontend/backend source | package.json requests ~5.8.2 |
| Vite and esbuild | Browser build and Node server bundle | package.json requests ^6.2.3 and ^0.25.0 |
| Tailwind CSS | Existing dashboard styling | package.json requests ^4.1.14 |
| Leaflet | Interactive map rendering | package.json requests ^1.9.4 |
| Recharts | Telemetry/history plots | package.json requests ^3.10.1 |
| Express and Node.js | Laptop receiving backend | Express ^4.21.2; GitHub workflow selects Node 24 |
| PHP | Shared-hosting receiving backend | CI checks PHP 8.3; hosting's exact installed version pending |
| QR generation | Private phone setup link encoding | qrcode ^1.5.4 in declared dependencies |
| Git and GitHub Actions | Version control, checks and release build | Workflow source included |
| PowerShell and Windows batch | Laptop startup/stop orchestration | Installed Windows versions pending |
| Cloudflare temporary tunnel | Public HTTPS access to laptop receiver | Used for local presentation, not the permanent domain backend |

Declared version ranges are not exact installed versions. For reproduction use package-lock.json and Python requirement files; capture actual device versions before the final report. Browser ONNX and Google GenAI packages also remain in the inherited dependency list, but their presence does not establish that Gemini or browser inference runs the selected Pi-live monitoring path. There is no evidence of an NPU/Coral/Hailo accelerator used by the active CPU pipeline.

## 4 Wiring and electrical connections

### 4.1 Firmware pin assignment

The authoritative source is `devices/pi/prototype/firmware/esp32_sensor_hub/pins.h`.

| Component | Component signal | ESP32 GPIO | Protocol or note |
|---|---|---:|---|
| BNO085 | SDA | 21 | I2C data |
| BNO085 | SCL | 22 | I2C clock |
| RC522 | SCK | 18 | SPI clock |
| RC522 | MISO | 19 | SPI reader output |
| RC522 | MOSI | 23 | SPI controller output |
| RC522 | SDA or SS | 27 | SPI chip select; SDA label here does not mean I2C |
| RC522 | RST | 26 | Reset |
| SR04M-2 | TRIG | 25 | Digital trigger output |
| SR04M-2 | ECHO | 33 | Input after voltage division/level protection |
| ESP32 | USB | Pi USB host | Serial data, 460800 baud |
| Camera | CSI ribbon | Pi camera connector | Picamera2 camera path |

All electrically connected sensor grounds must share the appropriate common reference. Supply connections, divider resistor values and breakout VIN ratings need a photograph/schematic check. Do not wire a potentially 5 V echo directly into a 3.3 V ESP32 input. The pin numbers above are GPIO numbers, not a physical-pin count on the header.

### 4.2 Connection diagram

```mermaid
flowchart LR
  BNO[BNO085 SDA 21 SCL 22] --> ESP[ESP32]
  RC[RC522 SCK 18 MISO 19 MOSI 23 SS 27 RST 26] --> ESP
  US[SR04M-2 TRIG 25 ECHO divider to 33] --> ESP
  ESP -->|Data USB cable| PI[Raspberry Pi 5]
  CAM[Camera Module 3 wide] -->|CSI ribbon| PI
  PI -->|Wi-Fi hotspot or internet| SERVER[Selected receiver]
```

### 4.3 Information needed for the final schematic

Record each supply rail, common ground connection, divider ratio, resistor value, actual ESP32 board labels, BNO breakout labels, camera connector and cable orientation. Photograph the full assembly and close-ups. A software pin table is not a substitute for verifying the final physical wiring.

## 5 How each sensor works

### 5.1 IMU operation

An accelerometer measures specific force, a gyroscope measures angular velocity, and a magnetometer senses the magnetic field. The BNO085 fuses its internal signals to estimate orientation and supplies a gravity-removed linear acceleration report. The ESP32 requests those reports, validates finite values and retains each report's counter, accuracy/status and MCU read time.

A quaternion `q = [w, x, y, z]` represents rotation without relying on a sequence of Euler rotations. Its norm should be close to one. Firmware rejects corrupt quaternion magnitudes; the display layer normalizes valid input. Euler roll, pitch and yaw are useful for display but are not an independent sensor reading.

The dashboard rotates the truck mesh from the measured orientation. It does not double-integrate noisy acceleration into GPS position or assume IMU motion equals a known vehicle speed. Magnetometer disturbance and mounting misalignment can affect heading/orientation interpretation.

### 5.2 Ultrasonic operation

The MCU sends a trigger and measures the returned echo pulse using an interrupt and monotonic microsecond timing. Sound travels to the surface and returns, so the distance is half the total travel path:

`distance_m = echo_time_us × 10^-6 × 343 / 2`

`distance_cm = echo_time_us × 0.01715`

343 m/s is the configured speed-of-sound assumption, not a temperature-compensated measurement. Surface tilt, foam, container edges, probe dead zone, temperature and a missing reflection can affect the reading. Missing/out-of-window echoes become invalid/unavailable rather than a fabricated zero distance.

**Future calibrated volume method:** measure sensor-to-bottom reference and usable liquid depth; derive surface height from distance; map height into volume using measured tank geometry or a calibration table. Percentage then requires the calibrated capacity. Tilt correction requires sensor mounting and tank orientation knowledge. These are proposed steps, not completed fuel measurements.

### 5.3 RFID operation

The reader produces a 13.56 MHz field and communicates with a compatible nearby card. The ESP32 reads the UID over SPI, formats it as hexadecimal, and creates an event when the UID changes or a removed card is presented again. A held card is not intentionally counted as a new scan every packet. The source tracks reader readiness separately from the last retained scan.

The receiving application matches the UID to the saved driver registry. A match can populate a driver name and assignment. Unknown cards remain unmatched. This is an identification demonstration, not biometric recognition, secure login, engine authorization or immobilizer control.

### 5.4 Phone GPS operation

The Android app requests Android GPS-provider measurements. Satellite reception is independent of whether the phone uses mobile data or Wi-Fi for internet transport. The app uploads latitude, longitude, horizontal accuracy and source UTC timestamp. It validates numeric ranges, increasing source time and fix freshness. It does not upload a new satellite measurement just because its network timer fires.

Only one phone is selected as the source for this prototype. Two distant phones writing the same stream can make the last accepted position jump between locations; they must not be described as two separately tracked vehicles.

### 5.5 Camera operation

The camera converts light into image frames; Picamera2 retrieves frames through the Pi camera stack. The frame reaches the vision algorithm, while a bounded JPEG preview can travel separately through the bridge. A visible preview proves an image path, not automatically valid fatigue inference. Camera health, model results, face presence and image delivery are separate states.

## 6 Firmware and Raspberry Pi processing

### 6.1 ESP32 firmware tasks

1. Initialize serial, I2C and SPI; create a boot identifier.
2. Check BNO085 at addresses 0x4A/0x4B and request three report streams.
3. Handle sensor reset/retry and retain valid report values with individual counters/times.
4. Capture ultrasonic echo edges without a long blocking pulse measurement.
5. Read RFID in a separate FreeRTOS worker with a 50 ms worker delay and latest snapshot queue.
6. Emit newline-delimited JSON at a 20 ms packet target.
7. Include version, boot identity, packet sequence, monotonic MCU time and each source's state.
8. Emit separate diagnostic frames approximately every two seconds.

Arduino libraries include Wire, SPI, Adafruit_BNO08x, MFRC522 and ArduinoJson. FreeRTOS and `esp_timer` provide tasking/timing. The JSON structure distinguishes report counters from serial packet count. Fifty packets per second can contain repeated values from slower sources; it does not make RFID, GPS or ultrasonic operate at 50 independent measurements per second.

### 6.2 Pi gateway

The Python gateway detects/opens the configured USB serial device, reads serial frames and validates schema, boot/sequence and source values. It produces a canonical sensor snapshot with per-source status. MCU monotonic source information and Pi receipt times remain distinct. The example gateway listens on port 8765 and exposes health, latest readings and sensor WebSocket endpoints.

Example local paths include `/health`, `/api/v1/sensors/latest` and `/ws/sensors`. Gateway defaults in `config.example.yaml` specify serial auto-detection and 460800 baud. Example freshness thresholds are IMU 0.25 s, ultrasonic 1 s and GPS 3 s. Actual installed private configuration can differ and must be recorded separately without secrets.

### 6.3 Camera service

The independent Python camera service uses Picamera2 and the actual fatigue-engine implementation. It exposes camera/fatigue health on port 8766 and a JPEG preview. Source states include active face result, `no_face`, stale and failed/unavailable. A result becomes stale after more than three seconds without completed inference in the collected adapter. Camera example defaults are disabled/preview off for safe setup; they are not evidence that the previously configured Pi remained off.

### 6.4 Internet bridge

The bridge sends latest canonical telemetry and a bounded JPEG through authenticated HTTPS requests. It isolates failures so one missing source need not stop the others. It uses a bridge boot identifier and sequence for replay protection. It pulls the newest phone fix from the receiver, submits it to the Pi gateway, and sends acknowledgement only after Pi acceptance.

The bridge is latest-only rather than a complete trip-history recorder. Do not claim MQTT transport, a durable offline FIFO or lossless cloud archival for this implementation. Local gateway WebSockets do not change the fact that internet transfer uses HTTPS uploads/polling.

### 6.5 Installed user services

| Unit | Role |
|---|---|
| `prototype-sensors.service` | USB acquisition and sensor gateway |
| `prototype-camera.service` | Camera capture/inference |
| `prototype-dashboard.service` | Pi-local dashboard service |
| `truck-laptop-bridge.service` | Selected internet receiver bridge |

User-service enablement and linger were historically configured for startup. Source copies of installed units are in `deployment/pi/installed-units`. Linux service status proves process lifecycle, while advancing source counters and timestamps are needed to prove fresh measurements.

## 7 Android GPS application

### 7.1 Pairing and controls

The app accepts a validated HTTPS endpoint and scoped phone write token through settings/private pairing. Its deep link scheme is `pigps://pair`. The signed-in pairing setup is different from opening a public pairing page with no token. An APK installation alone does not establish the correct destination or key.

Start checks precise location permission, enabled GPS provider and saved endpoint/token, then creates a foreground location service. A persistent notification shows sharing state and provides Stop. Stop removes GPS updates, cancels the worker, releases wake lock and ends the service. Background operation remains subject to handset battery and permission policies.

### 7.2 Acquisition and upload behavior

- Requests GPS updates at a 1000 ms minimum interval and zero distance threshold.
- A single worker checks the latest pending fix approximately once per second.
- Accepts finite latitude/longitude/accuracy, valid geographic ranges and increasing source timestamps.
- Rejects fixes older than ten seconds by monotonic location age.
- Retains the latest fix rather than an unlimited queue of old positions.
- Uses HTTPS POST, bounded timeouts and bounded responses.
- Retries transport errors with backoff; shows pairing rejection for HTTP 401/403.
- A timing conflict can produce HTTP 409; automatic phone time should be checked.
- Reports lack of fresh GPS rather than relabelling an old coordinate as new.

### 7.3 Delivery confirmation sequence

```mermaid
sequenceDiagram
  participant Phone
  participant Receiver
  participant Bridge as Pi bridge
  participant Gateway as Pi gateway
  Phone->>Receiver: Fresh fix with source time and write key
  Receiver-->>Phone: Stored by relay and sequence
  Bridge->>Receiver: Read latest fix with reader key
  Receiver-->>Bridge: Latest valid fix
  Bridge->>Gateway: Submit received fix
  Gateway-->>Bridge: Accepted
  Bridge->>Receiver: ACK stream and sequence
  Phone->>Receiver: Poll delivery status
  Receiver-->>Phone: Pi confirmation information
```

Website receipt and Pi confirmation are different. A recent acknowledgement should also be interpreted with sequence/source timestamps; it is not proof of a new outdoor fix when the phone has stopped obtaining measurements.

## 8 Detailed AI model operation

### 8.1 What the model actually is

The system combines learned face/landmark/mouth models with geometry and a rule-based temporal fatigue tracker. It is not a single trained network that directly predicts a medically validated fatigue probability. The project integrates the collected upstream fatigue engine and adapts its camera/result delivery. Original training dataset, training hyperparameters, model ownership and independent accuracy are not established by the inference source alone.

### 8.2 Files and active roles

| Model file | Function | Actual use in collected detector |
|---|---|---|
| `version-slim-320.onnx` | Face detection | Inference called |
| `PFLD_GhostOne_112_1_opt_sim.onnx` | 98 facial landmark coordinates | Inference called |
| `mouth_model.onnx` | Mouth state classification | Inference called; output affects ambiguous MAR decision |
| `eye_model.onnx` | Eye classifier asset | Loaded, but not called for eye inference in this path |

Eye state is actually derived from landmark geometry. Do not claim four active neural inference stages merely because four files are loaded. The active implementation is in `third_party/fatigue-engine/src/detector.py`, `utils.py` and `tracker.py`; the project integration is `devices/pi/prototype/camera_service/app.py`.

### 8.3 Processing flow

```mermaid
flowchart TD
  FRAME[Camera frame] --> FACE[320 by 240 face detector]
  FACE --> FOUND{Face found}
  FOUND -->|No| NONE[no_face with null results]
  FOUND -->|Yes| CROP[Selected face crop 112 by 112]
  CROP --> LAND[98 landmark model]
  LAND --> SMOOTH[Raw and smoothed geometry]
  SMOOTH --> EAR[Eye aspect ratios]
  SMOOTH --> MAR[Mouth aspect ratio]
  SMOOTH --> HEAD[Approximate head pose]
  MAR --> MOUTH[64 by 64 mouth CNN assists ambiguous range]
  EAR --> TRACK[Temporal counters and score rules]
  MOUTH --> TRACK
  HEAD --> TRACK
  TRACK --> RESULT[State score events and timestamps]
  RESULT --> UI[Pi bridge and dashboard]
```

### 8.4 Face detection

The frame is resized to 320 × 240. BGR image data is converted to RGB; values are normalized using approximately `(pixel − 127) / 128` and arranged in NCHW format. The detector returns candidate face boxes and confidences. The implementation applies a 0.45 confidence threshold and approximately 0.3 non-maximum suppression threshold, then selects the highest-confidence remaining face.

This chooses a face region; it does not recognize an individual or guarantee that the selected face is the assigned driver when multiple people are visible. Camera placement matters.

### 8.5 Landmark inference and smoothing

The selected face is cropped/letterboxed to 112 × 112, normalized to 0–1 and passed through PFLD. Output consists of 196 scalar coordinates describing 98 two-dimensional points. Points are mapped back to image space. The implementation uses alpha 0.78 smoothing for landmark positions and resets the smoother after a large nose-position jump of about 45 pixels. Both raw and smoothed geometry participate in cue calculations.

### 8.6 Eye aspect ratio

The implementation uses eight points per eye. Let `v1`, `v2`, `v3` be the three vertical point-pair distances and `h` the horizontal eye width:

`EAR = (v1 + v2 + v3) / (3 × h)`

An eye is classified closed when its EAR is below 0.21. A separate average-eye threshold below 0.215 can mark both eyes closed. These thresholds are prototype settings; facial anatomy, camera angle, glasses and illumination can change their reliability. A loaded eye CNN is not the active decision mechanism here.

### 8.7 Mouth aspect ratio and mouth CNN

The helper combines inner-mouth and lip-adjusted outer-mouth geometry:

`effective_MAR = max(inner_MAR × 1.45, max(0, outer_MAR − 0.24) × 1.15)`

MAR above 0.36 is treated as yawn; below 0.28 is normal. In the intermediate band, the mouth CNN helps decide the state. The mouth crop is 64 × 64 and normalized to 0–1. The CNN is executed in the detector, but its effect on the final decision is restricted to that ambiguous geometric range. Talking/open-mouth actions can resemble yawning and require evaluation.

### 8.8 Head pose and distraction

Yaw, pitch and roll are approximate quantities derived from two-dimensional landmarks. They are not calibrated three-dimensional camera pose estimates and are not supplied by the vehicle IMU. Looking away is flagged by absolute yaw above 28 degrees or absolute pitch above 22 degrees. The yaw/pitch interpretation depends on image geometry and camera positioning.

### 8.9 Temporal tracker

The tracker maintains consecutive eye-closure, yawn and looking-away counts. It starts with a baseline score of 10. Natural eye-open observations reduce the closure persistence counter; two consecutive yawn observations can create a rising-edge yawn event. Eye-closure rising events are stored in a 60-second window to produce the reported blink-rate count. This is not a validated measurement of complete close-and-reopen blink cycles.

For sustained both-eye closure, target scores are 22 for the first two frames; `38 + (n−2) × 5` for frames 3–5; `54 + (n−5) × 4` for frames 6–10; and `min(99, 75 + (n−10) × 3)` thereafter. Yawning and looking-away rules can raise the target. Increasing risk is applied immediately; decreasing score uses approximately `0.75 × previous + 0.25 × target`, bounded not to drop below the target.

| Score | State | Alarm label |
|---:|---|---|
| Below 30 | NORMAL | NONE |
| 30 to 49 | ATTENTION | LOW |
| 50 to 69 | DROWSY | MEDIUM |
| 70 to 99 | CRITICAL | HIGH |

**Important timing limitation:** thresholds are frame counts. The tracker accepts an FPS parameter, but the collected persistence rules do not convert counts into measured elapsed durations. At the configured 5 FPS target, eleven frames are approximately 2.2 seconds only under stable processing and continuous sampling. Source comments assuming 15–30 FPS do not justify millisecond blink/microsleep claims on this deployment. Time-based threshold calibration is future work.

### 8.10 Missing face and missing data

The upstream tracker returns NORMAL/0 for a missing face; the Pi adapter deliberately overrides that behavior with `no_face` and null results. The dashboard can therefore show an active camera/model path with NO FACE and no fatigue score. A stopped camera, disconnected bridge, stale inference and no face must not all be presented as the same condition.

The Pi pipeline does not currently calculate a validated PERCLOS value. PERCLOS means a proportion of an observation interval for which the eyes meet a closure definition; an actual time window and reliable measurements are needed. It must remain unavailable rather than being inferred from an unrelated score.

### 8.11 AI evaluation required before strong claims

Collect consented, labelled clips under day/night lighting, eyewear, different head poses, normal blinks, talking, yawns, prolonged closure and no-face conditions. Define events before testing. Report per-event precision/recall, false alarms per hour, detection delay, processing FPS and latency distributions. Split evaluation by person/session. No accuracy percentage, clinical claim, training dataset size or accident reduction percentage is currently supported.

## 9 Detailed dashboard function inventory

### 9.1 Shared application behavior

The active entry continues to use the original `src/App.tsx` dashboard. PI live mode begins with empty real-data collections instead of loading the mock fleet. The application loads the driver registry and operational settings from authenticated APIs, subscribes to sensor snapshots and constructs the current prototype vehicle from validated readings. Driver changes are saved after a short debounce; operational lists/settings are saved separately. Recent general alert history and ledger arrays are capped at 200 entries in the saved operational payload.

Common functions include navigation, responsive sidebar, search, selected vehicle details and transient feedback messages. Existing mock/demo utilities remain in source for non-live modes; their presence is not evidence that operational pages generate live telemetry.

### 9.2 Dashboard overview

| Function | Data and operation | Boundary |
|---|---|---|
| Pi connection card | Latest bridge transport and freshness | Connection alone does not validate every sensor |
| Probe distance card | Fresh measured ultrasonic distance | Not litres/percentage |
| Driver card | Matched retained RFID identification | Not a secure driving session |
| GPS card | Fresh, stale or waiting state | A held coordinate is not a new fix |
| All vehicles | Number of vehicle records and reporting state | One live prototype is integrated |
| Moving/idling/ignition cards | Intended to summarize measured speed/ignition when supplied | Current live adapter leaves these unavailable |
| No signal card | Records with unavailable telemetry | Independent of whether the web page loads |
| Fleet map | Valid last known coordinates and configured boundaries | Stale position is explicitly labelled |
| Operational activity | Recent alert and registry/operation information | Not a complete historical trip database |
| Navigation shortcuts | Open fleet, drivers, notifications and other sections | Display interaction, not hardware control |

The overview combines live health with saved administrative information. A driver status count comes from registry status, not automatic proof that a person is currently driving. Unknown fuel values are excluded from meaningful averages rather than invented.

### 9.3 Fleet Management

Search can match vehicle plate/location/driver information. Status filters select relevant records. Split/map/list display options alter layout. Selecting a vehicle shows its detail view and map selection. The live row derives connection, GPS state, assigned driver and ultrasonic/IMU fields from the shared adapter. Measured coordinates can be retained as last known position after GPS becomes stale.

The live prototype has null speed, ignition, fuel level/capacity/litres, mileage and heading where no measured source is supplied. Map markers do not animate travel from IMU acceleration. An original interface label or fleet mock record must not be used as field-test evidence.

### 9.4 Drivers

The page supports searching by name, ID, phone, RFID identifier and assigned vehicle; status filtering; adding a driver record; editing record details; changing Active/Inactive status; and assigning a vehicle. The roster exposes driver ID/name, UID, phone, assigned vehicle, status, safety-related fields, login-related fields and last RFID scan where available.

Live RFID cards show the identified name, current card identifier and last scan. Registry changes persist through `/api/drivers`. A scanned UID can be matched to a saved record. Last scan is an event timestamp and should not be presented as a secure login timestamp or vehicle ignition event. A safety score without an established measured source must be unavailable.

### 9.5 Geofencing

Area creation requires a name and at least three drawn polygon points. The operator can draw/select boundaries, adjust points, assign vehicle IDs, save zones and enable/disable/delete configured entries. The underlying geometry helper also supports circular zones represented by center/radius, although the current save-area handler creates polygons. Do not claim all supported data types have equivalent creation controls.

Route creation takes preset start/end locations, a corridor width, name and assigned vehicles. It constructs interpolated waypoints along the planned start/end path. This is not a road-network route from a navigation provider. The corridor test calculates distance to the planned polyline; its width parameter acts as the maximum centerline distance in the implementation, not necessarily a total road width.

Only enabled zones assigned to the current vehicle are evaluated. Fresh valid GPS is mandatory. Polygon membership uses point-in-polygon ray casting; circles use geographic distance; corridor membership uses point-to-segment distance with a local geographic projection. A first observation establishes baseline membership. Later state changes can create enter/exit or deviation notifications. Repeated use of the same GPS timestamp is ignored for transition processing.

Geofence calculations run in the open dashboard application. The implementation does not prove unattended alerts while every dashboard browser is closed. Simulation/test event controls are blocked in PI live mode. Test geometry passing is distinct from a real vehicle physically crossing a boundary.

### 9.6 Driver Monitoring

The live inference selection is Raspberry Pi live. Demo/webcam alternatives are disabled for that live path. Camera status/model availability is read-only; pressing a displayed status control does not start or stop the Pi camera service. The view associates saved driver/vehicle information with the available monitoring state and shows camera preview, fatigue score/state, eye/mouth/head information and history when valid measurements exist.

The service maps current Pi camera results into monitoring fields. No-face and stale results are suppressed rather than treated as safe driving. The view can create local safety-event observations for relevant states with duplicate-event throttling. These are prototype inference observations, not official violations. Session plots/event lists are not a claim of durable fleet-wide video analytics storage. PERCLOS remains unavailable in the Pi path.

The corrected status logic uses source-age metadata and browser monotonic elapsed time, so clock differences alone do not make a fresh camera appear offline. Preview image and result freshness remain separately evaluated.

In the collected live mapping, yawn duration is null and `lookingAway` is set false even though Pi head-pose values are displayed and the tracker uses head-pose cues in scoring. Therefore an independent looking-away event in this view is not fully wired from Pi output. Critical fatigue can create a general `Drowsiness Detected` alert; other observations remain in the view's event list, capped at 25 with approximately ten-second throttling per event type. The yawn event label currently substitutes a minimum 1.5 s display value despite unavailable measured duration; treat this as a UI discrepancy to correct, not a measured yawn duration.

### 9.7 Truck Dynamics

| Control or field | Operation |
|---|---|
| Truck mesh | Canvas perspective projection of modeled body/cab/wheels |
| Live orientation | Rotates mesh from a validated BNO085 quaternion |
| Set current pose as level | Stores current orientation as display reference |
| Use sensor reference | Clears the display reference |
| View angle slider | Rotates the virtual camera, not the sensor |
| Axes | X toward nose, Y left, Z roof as mounting assumption |
| Roll/pitch/yaw | Derived angle display when IMU is fresh |
| Linear acceleration | X/Y/Z values in m/s² |
| Gyroscope | Display in degrees/s after canonical unit conversion |
| Source age/time | Explains measurement freshness |
| Missing source | Holds last valid pose or shows labelled initial reference model |
| Initialization warning | Distinguishes known BNO initialization failure from missing Pi feed |

Relative orientation is calculated against the stored level-reference quaternion; this is a visual zeroing operation, not sensor calibration. The view has no simulated GPS translation and does not estimate reliable speed from acceleration. The rendering is an actual 3D mesh projection using the browser Canvas API, not evidence of a Three.js integration.

![Saved Truck Dynamics implementation screenshot](assets/truck-dynamics.png)

Figure 1. Saved project implementation screenshot. This is historical interface evidence, not a live status image for the collection date.

### 9.8 Fuel Analysis

The live page has Fuel Analysis and Refueling Ledger tabs. It displays fresh probe-to-surface distance, a fuel-volume field marked not calibrated, and consumption/theft analysis awaiting calibrated fuel data. The distance chart uses actual samples received during the browser session, with gaps for missing data and no generated historical series.

Distance does not directly equal liquid height. Liquid height does not directly equal volume without the tank reference/geometry. Fuel consumption requires calibrated volume change and appropriate operating context. Theft/refuel detection requires thresholds, tilt/temperature/slosh handling and tested false-alarm control. None of these should be claimed as complete because the original UI contains fuel-themed cards.

### 9.9 Refueling Ledger

An operator can log a manual refuel event with vehicle, before/after amount, location/station, driver, odometer, receipt and cost information; browse/search records and inspect event detail. In live mode, before/after values must be finite with non-negative before and after greater than before. Added amount is derived from the entered difference. Records persist with operational settings.

These are administrative entries rather than sensor-confirmed refuels. Automatically generated record/receipt identifiers are labels, not proof of an actual receipt. Some optional fields retain application defaults if omitted; the final demonstration should deliberately enter real values or label them unrecorded.

### 9.10 Notifications

History supports type/status filters, text search and updating an event's acknowledgement/status. Rule settings support adding, editing/enabling and deleting saved rule definitions, including type, vehicle scope, threshold text, destination, frequency and description. Saving a generic rule definition does not establish a general-purpose server rule execution engine.

Implemented live event sources include stable source-health changes and fresh-GPS geofence transitions. Source-health status must persist approximately five seconds before generating its change event. Operational history is capped in the saved payload. Driver-monitoring observations also have their own view/session logic and must not be confused with an external notification service.

Email/SMS/WhatsApp dispatch is not configured. A destination email input does not send email. Simulated rule triggers are disabled in live mode. Fuel alarms cannot become valid sensor conclusions until fuel calibration and rule evaluation are implemented.

### 9.11 Advanced Settings

The incoming-health table lists Pi bridge, BNO085, ultrasonic, phone GPS, RFID and camera. It shows validity/status, source/receipt times and source age. Processing details show raw echo duration, computed distance, sound-speed assumption, fuel calibration boundary, driver UID/match, GPS state and Pi GPS acknowledgement sequence. A pairing/APK link opens the relevant setup location.

An expandable raw packet panel exposes the current normalized/canonical packet, relay information and acknowledgement state. It is intended for diagnosis; redact coordinates/identifiers before using screenshots in the report. The preferences panel provides saved dashboard options.

### 9.12 Dashboard preferences and settings boundaries

Preferences include metric/imperial speed-distance labels, litres/gallons, a GPS polling preference, idle/fuel/refuel threshold values, notification email and monitoring-related settings. Save stores dashboard preferences through `/api/settings` and updates local monitoring settings. Error/success feedback reflects the save request.

These fields do not automatically reconfigure ESP32 firmware, Pi acquisition frequency, camera service or Android GPS update interval. The collected page still contains an inherited disabled protocol label mentioning MQTT/WebSockets TLS port 8883, although the operational internet bridge uses HTTPS. This label is a documentation/UI discrepancy to correct before final screenshots; it must not be cited as proof of MQTT deployment. Similarly, a saved threshold is not proof that every associated alert is evaluated server-side.

Reset controls must be reviewed in their exact handler before demonstration; they are not a Pi factory-reset operation. No configuration change or reset is required to prepare this report.

### 9.13 Retained but non-operational views

Live Intelligence and Vehicle Sensors remain as source files but were removed from the selected navigation at the user's request. Older demo, AI and Pi-dashboard implementations are preserved separately for provenance. The report should explain the active dashboard, not present every legacy view as a deployed feature.

## 10 Data validation and freshness

### 10.1 Important fields and units

| Signal | Canonical interpretation | Avoid confusing with |
|---|---|---|
| Linear acceleration XYZ | Gravity-removed motion in m/s² | Raw accelerometer including gravity |
| Gyroscope XYZ | Angular velocity in rad/s | Display values in degrees/s |
| Quaternion WXYZ | Rotation representation | Euler-angle triplet |
| Ultrasonic echo | Round-trip microseconds | One-way distance |
| Distance | Sensor/probe-to-surface distance | Fuel litres or depth without reference |
| GPS latitude/longitude | Geographic coordinate in degrees | IMU-integrated position |
| GPS accuracy | Phone-reported horizontal accuracy in metres | Measured geofence certainty |
| RFID UID | Presented identifier | Secure authentication |
| Camera score | Rule-based prototype fatigue severity | Neural probability or validated risk percentage |
| Packet sequence | Transport/source ordering | Number of distinct GPS fixes |

### 10.2 Freshness by layer

The gateway has source-level thresholds; the receiver and UI have additional presentation thresholds. In the collected operational browser logic, connected transport must be younger than three seconds; IMU younger than two seconds; ultrasonic younger than three seconds; GPS younger than ten seconds; and camera younger than two seconds. Source status must also be valid. These are not all the same as gateway defaults.

The shared freshness helper receives server response-age metadata and adds browser monotonic elapsed time and measured request duration. Pi source age is calculated within the Pi's clock domain before receiver aging. This avoids directly subtracting independently offset browser/server wall clocks. Timestamps remain available for inspection. Unknown network transit is not renamed as an accurately measured one-way latency.

### 10.3 Failure states

`waiting` means no accepted measurement yet; `stale` means a previously valid measurement is too old; `disconnected` indicates unavailable transport/device state; `invalid` means malformed/out-of-range content; `unconfigured` means setup/calibration is missing; and `no_face` is active camera processing without a valid face result. Unknown numerical outputs are null/unavailable, not fabricated zeroes.

### 10.4 Persistence

The receiving backend maintains latest Pi/relay state and saved operational data. PHP uses locking and atomic persistence in a private data directory. This supports consistency across requests/restarts; it does not imply a time-series database containing every raw 50 Hz sample. Browser chart buffers are session-local unless a separate explicit persistence path is implemented.

### 10.5 Authentication and communication design

The phone write key authorizes GPS writes/status requests; the Pi reader key authorizes GPS pull/ACK; and the Pi device key authorizes telemetry/camera uploads. Dashboard users use a separate password/session. HTTPS protects internet transport. Scoped keys help separate machine responsibilities but are bearer credentials and must remain private. Incoming payload types, numeric bounds, timestamp ordering, retired boot sequences and request size are validated. Camera uploads are bounded JPEG data; private storage lives outside the public web root. Source tests exercise these boundaries; a full penetration test has not been performed.

The security model is different from RFID identification: a known card UID does not grant server credentials or prove cryptographic driver identity. No real credential, QR token, private SSH key or APK signing key is required in the examiner's appendix.

## 11 Local operation and lifecycle

The configured laptop provides one Truck-Tracking.bat guided entry point; use the same file with stop to stop services. The start workflow prepares/starts the local server and tunnel, connects to the Pi using a pinned SSH identity, synchronizes the selected receiver and verifies advancing telemetry. The current setup is local-only and retains private prior configuration only on the Pi when needed.

The stop workflow attempts to stop the four project services on the Pi and cleans up recorded laptop server/tunnel processes. It does not turn off the website or automatically remove laptop Wi-Fi. The ordinary stop batch leaves the Pi powered. Explicit relocation shutdown is a separate safe sequence: stop project services, request operating-system shutdown, verify the Pi is no longer reachable, then remove power after shutdown indication. Phone GPS sharing should be stopped through its app/notification.

Saved hotspot credentials belong to operating-system/private configuration, never the report. DHCP can change the Pi's IP; a last known address is not a permanent product specification. An expired temporary tunnel can cause a disconnected dashboard even while the Pi sensor gateway is functioning normally.

## 12 Local backend and presentation deployment

The laptop Node backend in apps/dashboard/server.ts and backend/ authenticates GPS/Pi/browser scopes, validates source data and serves the real dashboard. A separate loopback-only static server serves the synthetic dashboard and explicitly labelled recordings. No selected PHP hosting backend or cPanel deployment workflow remains in the current tree. Earlier hosting work is retained in Git history rather than the active setup.

## 13 Repository and automatic deployment

### 13.1 Structure

```text
system-design-truck-tracking-system/
├── SYSTEM_DEFINITION.md
├── apps/dashboard/                  Full operational UI Node and PHP code
├── apps/android-gps/                Java source manifest and APK builder
├── devices/pi/prototype/            Gateway camera firmware schemas and tests
├── devices/pi/bridge/               Internet bridge and tests
├── devices/pi/dashboard/            Included Pi dashboard source
├── devices/pi/dashboard-new/        Included alternative Pi React source
├── third_party/fatigue-engine/      Actual inference source and models
├── releases/android/               Reviewed installable APK and checksum
├── deployment/                     Hosting helpers and installed Pi units
├── docs/                           System guides evidence and manifests
├── legacy/                         Preserved prior implementations
└── .github/workflows/               Source checks and website release workflow
```

The repository physically includes the important collected source rather than merely linking to external projects. Dependencies/SDK installations, private signing material, runtime captures and secrets are deliberately excluded. Upstream licenses/provenance are preserved. Main source origins are recorded in README and THIRD_PARTY_NOTICES; integration must not be described as original training of all pretrained networks.

### 13.2 Local build and source checks

GitHub runs source/build checks only. Build the local Node receiver and synthetic frontend separately; the configured Desktop launcher starts/checks them. Pi firmware, phone APK installation and physical calibration remain separate device procedures. Private face footage stays local.

## 14 Testing and evidence

### 14.1 Software checks recorded on 2 November 2026

| Check | Recorded result | What it establishes |
|---|---|---|
| Dashboard and PHP test run | 17 passed | Protocol/freshness/orientation/geometry/HTTP and PHP consistency checks |
| TypeScript | Passed | Static type validation of operational source |
| Hosted-path Vite build | Passed | Frontend compiles for `/trk-tracking` |
| Pi bridge tests on laptop | 10 passed | Bridge behavior under tested inputs |
| Deployment script syntax | Passed | Bash syntax only; no real hosting upload |
| Source/package hashes | 532 verified entries | Included package integrity at that baseline |
| APK checksum | Matched recorded package | Exact included APK artifact identity |
| Known local secret scan | No matches found | Bounded check against known local values; not a universal security proof |
| GitHub website workflow | Passed build/tests/artifact creation | Clean-runner website package generation |
| Hosting upload step | Skipped | Automatic connection still needs administrator setup |

### 14.2 Historical hardware observations

- 18 October: real phone GPS fixes reached the laptop over mobile data; a controlled single-phone screen-off sharing interval exceeded two minutes. Later GPS became stale; this must not be presented as continuous all-day verification.
- 18 October: a phone relay fix was accepted by the Pi gateway and acknowledged by the relay. Website receipt and Pi delivery were separately observed.
- 18 October: camera startup and JPEG delivery were checked; the observed `no_face` state produced unavailable fatigue results.
- 18 October: BNO initialization failed, then a full ESP32/IMU power cycle restored fresh linear acceleration/gyro/quaternion reports. Report counters advanced at about 50/s. Recurrence remained a reliability issue.
- 19 October: organized source audit recorded actual Pi services/firmware/dashboards/models/APK included, reboot/autostart checks and safe shutdown behavior. Source collection is different from reading the current flashed firmware back from the MCU.
- 22 October: historical website checks confirmed authenticated login, advancing Pi telemetry and camera image delivery at `/trk-tracking`. Fresh hosted-phone GPS still needed renewed verification.
- 27 October: local reconnect addressed an expired temporary tunnel; recorded statuses included advancing telemetry, connected IMU/ultrasonic, RFID ready, camera `no_face` and stale GPS.
- 2 November refresh: Pi unreachable at last known address. No claim of a fresh physical sensor or GPS test is made for this collection.

### 14.3 Acceptance test plan for the final demonstration

1. Record receiver mode and time; verify Pi service states and advancing source counters.
2. Tilt IMU separately around each known axis; record numeric orientation and matching 3D truck rotation.
3. Check known probe distances with a ruler at several points outside the confirmed dead zone; record error and invalid cases.
4. Scan known/unknown RFID cards and remove/re-present the same card; verify timestamps and matching behavior.
5. Start one phone outdoors on mobile data; verify increasing fix timestamps, reported accuracy, receiver sequence and Pi ACK.
6. Lock the phone for a measured interval; verify continued source progression; press Stop and confirm staleness without further uploads.
7. Test camera face/no-face, ordinary blink, prolonged closure, talking, yawn and looking away; record observations without overstating accuracy.
8. Cross a defined geofence with fresh measured GPS if feasible; distinguish this physical test from synthetic geometry tests.
9. Disconnect one source and verify other sources keep working while missing data becomes unavailable.
10. Stop/restart project services; inspect retained administrative state and source freshness after recovery.
11. Confirm website behavior from an independent internet connection after deployment; check API/authentication/image requests and browser console.

Each result should include date, setup, procedure, expected result, observation, supporting image/log, pass/fail and limitation. Do not invent numerical errors, screenshots or successful outcomes before these tests occur.

## 15 Limitations and future work

### 15.1 Current limitations

Intermittent BNO initialization; physical axis/calibration uncertainty; no validated tank volume; phone GPS dependence on reception/permissions; temporary tunnel expiry in local mode; latest-only transport rather than complete offline history; browser-dependent geofence/health alert processing; no configured external notifications; approximate camera head pose; frame-based fatigue persistence; no verified PERCLOS; no independent AI accuracy study; single-vehicle integration; and incomplete synchronization of live hosting customizations.

### 15.2 Engineering improvements

Use measured-time fatigue rules; evaluate model false alarms and demographic/environmental coverage; improve camera mounting/light; calibrate IMU and tank geometry; add tested tilt/slosh compensation; acquire measured speed/ignition through a suitable interface; add durable time-series storage and an offline outbox if required; move unattended alert processing to a server worker; introduce appropriate multi-device identities/access controls; and perform sustained thermal/power/network reliability testing.

### 15.3 Examiner questions and precise answers

**Where does AI run?** On the Raspberry Pi using ONNX Runtime CPU inference. The website displays received results.

**Did this project train all the neural models?** The collected implementation integrates pretrained upstream models. Training provenance and a new training experiment are not established.

**Is the fatigue score a percentage probability?** No. It is a rule-based severity score derived from temporal eye/mouth/head cues.

**Why not use the laptop camera?** The selected deployment keeps the driver-facing camera/inference at the vehicle edge; laptop webcam/demo paths are not the live source.

**Can the IMU give GPS location or reliable vehicle speed?** Not in this implementation. Position comes from the phone; IMU primarily provides attitude and motion measurements.

**Does RFID authenticate the driver securely?** It matches a presented UID to a registry. Strong identity/security mechanisms are outside this prototype.

**Why PHP?** The available shared hosting plan supports PHP; the receiving backend was adapted accordingly.

**Does the website stop when the laptop is off?** The hosted website remains hosted independently. If the system is in hosted mode, the Pi/phone can send directly; if it is in local mode, stopping the laptop stops that receiver.

**Why does an old map position remain?** It is retained as explicitly stale last-known information and excluded from fresh geofence decisions.

**Does Fuel Analysis already detect theft?** No. Current measured input is ultrasonic distance; volume/consumption/theft require calibration and validated processing.

**Why can a camera preview show while results are unavailable?** Image transfer and face/inference validity are independent; no-face, stale results or status/clock handling can affect the result panel.

**Why does 50 Hz not apply to everything?** It is the IMU/serial packet target. Ultrasonic is about 10 Hz, phone GPS about 1 Hz requested, camera about 5 FPS target, and internet/browser update rates are separate.

## 16 Images and remaining collection

### 16.1 Existing visual material

- `assets/truck-dynamics.png`: copied saved project screenshot, used above as historical evidence.
- Architecture, wiring/data-flow, GPS acknowledgement and AI diagrams are defined in Mermaid above for later rendering in the college report.
- Do not reuse generic promotional fleet illustrations as photographs or screenshots of the actual prototype.

### 16.2 Images to capture before final submission

1. Full physical prototype with labelled Pi, ESP32, IMU, reader, ultrasonic board/probe and camera.
2. Board close-ups showing model/revision and power connections.
3. Electrical schematic with supplies, ground and echo-divider values.
4. Sensor mounting axes and camera view/mounting position.
5. Overview page with real current source status and map; location redacted if necessary.
6. Fleet page, driver registry and a physical RFID scan outcome.
7. Geofence creation and a separately evidenced transition.
8. Driver Monitoring with valid face result and a no-face comparison; obtain consent for any face image.
9. Truck Dynamics in level/tilted poses with corresponding sensor readings.
10. Fuel distance chart with known-distance reference; no invented volume labels.
11. Notifications and Advanced Settings raw-source health, with secrets/locations redacted.
12. Phone application paired/running/stopped and confirmation status, without a visible private token or QR.
13. GitHub organization/workflow success and hosted login, without account secrets.

### 16.3 Exact missing specifications

Obtain Pi RAM variant, ESP32 board/module/flash identification, BNO breakout manufacturer, ultrasonic original datasheet, reader/card model, camera standard/NoIR variant, microSD capacity/class, adapter ratings, cooling hardware, camera cable, divider resistor values, laptop specifications, both phone models/Android versions, costs and test-tank dimensions. Read these from labels/system information/receipts rather than guessing. An examiner-facing hardware table should explicitly separate rated specifications, configured rates and measured performance.

## 17 Sources and final report assembly

### 17.1 Project source references

Paths below are relative to the private repository root. They are code/document references, not public links containing credentials.

| Topic | Source |
|---|---|
| Original system contract | `SYSTEM_DEFINITION.md` |
| Implementation/evidence boundaries | `docs/CURRENT_SYSTEM.md`, `docs/VERIFICATION.md`, `docs/FINAL_CHECK.md`, `docs/REPOSITORY_COMPLETENESS.md` |
| Main UI state and persistence | `apps/dashboard/src/App.tsx` |
| Page implementations | `apps/dashboard/src/views/` |
| Shared sensor processing | `apps/dashboard/src/services/liveProcessing.ts`, `piTelemetry.ts`, `esp32SensorService.ts` |
| Source freshness | `apps/dashboard/src/services/piFreshness.ts`, `apps/dashboard/backend/pi.ts` |
| 3D orientation | `apps/dashboard/src/views/TruckDynamicsView.tsx`, `src/services/truckOrientation.ts` |
| Driver monitoring mapping | `apps/dashboard/src/services/driverMonitoring.ts` |
| Camera inference integration | `devices/pi/prototype/camera_service/app.py` |
| Actual model algorithms | `third_party/fatigue-engine/src/detector.py`, `utils.py`, `tracker.py` |
| Sensor firmware and wiring | `devices/pi/prototype/firmware/esp32_sensor_hub/esp32_sensor_hub.ino`, `pins.h` |
| Gateway | `devices/pi/prototype/pi_gateway/`, `config.example.yaml` |
| Bridge | `devices/pi/bridge/bridge.py`, example config and tests |
| Android behavior | `apps/android-gps/AndroidManifest.xml`, `src/com/prototype/pigps/MainActivity.java`, `GpsService.java`, `Settings.java` |
| Included source index | `docs/FILE_INDEX.md`, `docs/SOURCE_MANIFEST.json`, `docs/PI_SOURCE_MANIFEST.json` |
| Licenses and origins | `THIRD_PARTY_NOTICES.md`, upstream license files |

### 17.2 Manufacturer references

Accessed 2 November 2026. These references describe product capabilities; the installed model and operating conditions still need matching.

- **H1:** Raspberry Pi, [Raspberry Pi 5 product specifications](https://www.raspberrypi.com/products/raspberry-pi-5/).
- **H2:** Espressif, [ESP32 Series Datasheet](https://documentation.espressif.com/esp32_datasheet_en.pdf).
- **H3:** CEVA, [BNO08X Datasheet](https://www.ceva-ip.com/wp-content/uploads/BNO080_085-Datasheet.pdf).
- **H4:** NXP, [MFRC522 Datasheet](https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf).
- **H5:** Raspberry Pi, [Camera Module 3 specifications](https://www.raspberrypi.com/products/camera-module-3/) and [Camera Module 3 documentation](https://www.raspberrypi.com/documentation/accessories/camera-module-3.html).
- **H6:** cPanel, [Guide to Git deployment](https://docs.cpanel.net/knowledge-base/web-services/guide-to-git-deployment/).

No matched primary SR04M-2 manufacturer specification has been established. The final report should retain that gap until the actual module's documentation is obtained.

### 17.3 Content to place into the college format later

- Required title/cover, student and guide details, institution/department/year.
- Certificate/declaration/acknowledgements using the institution's supplied wording; no invented signature or approval.
- Abstract summarizing problem, implemented architecture and measured/prototype scope.
- Introduction, objectives and scope.
- Related work/literature review with actual reviewed papers if required; not fabricated citations.
- Requirements and hardware/software specifications.
- Architecture, wiring and data contracts.
- Sensor/firmware/gateway/Android implementation.
- Detailed model methodology and limitations.
- Dashboard page-by-page operation.
- Local/hosted deployment and version-control workflow.
- Test procedures, measured results, figures and discussion.
- Limitations, conclusion and future scope.
- References, code/repository appendix and user operation guide.
- Bill of materials/costs and project schedule only when actual values are supplied.

### 17.4 Final claim check

Before submission, reconcile any newer Pi files, confirm installed product variants, update the dates/results, remove obsolete temporary URLs, obtain image consent, redact private data, verify each figure against the actual system and apply the examiner's format. Do not convert planned capabilities or inherited UI labels into completed-project claims.
