# Verification on Raspberry Pi 5

Implementation and commissioning evidence, 2026-10-17.

LATEST UPDATE: IMU and RC522 now communicate with real attached hardware. RFID UID 229D3000 observed. The initial absent-sensor results below are retained as earlier commissioning evidence; see the connected-hardware section at the end. Ultrasonic, phone GPS and camera remain unverified/unavailable. New dashboard reference and integration status: docs/NEW_DASHBOARD.md.

- Host: aarch64 Raspberry Pi 5 Model B Rev 1.0, Python 3.13.5.
- ESP32: ESP32-D0WD-V3 revision 3.1, 4MB flash, CH340 adapter identified. See build/esp32-chip-id.log and esp32-flash-id.log.
- Sensors: user will connect later; no real sensor acquisition verified.
- Camera: rpicam-hello and Picamera2 enumerate no cameras.
- Model repo: b5aa3f8d9ff275064745e7dd259864c9270d515b, MIT. Models are binary ONNX, not LFS pointers. All four sessions loaded with ARM64 ONNX Runtime 1.31.0. Input/output tensor details in build/model-load-check.json. Only a synthetic black-image shape/no-face check was run; this is not driver or camera inference evidence.
- Upstream detector loads eye CNN but currently uses geometric EAR for eye states; it actually invokes mouth CNN. Adapter preserves this implementation and thresholds. Tracker persistence uses frame counts and assumes 15–30 FPS, whereas initial camera target is 5 FPS: resulting temporal alarm semantics remain unvalidated. No safety claims.
- Dashboard fetched through connected GitHub app after terminal clone authentication failed. Revision dc1ec65fb643e0c17a55c21621ae1d9a737d6a07. Existing layout preserved and live data layer integrated. Nine sidebar views checked in Chromium, zero JavaScript errors; real ESP boot/sequence metadata seen in the browser. Actual sensor/Android widget measurements remain unverified because sources are absent.
- GPS endpoint tested with isolated fixtures. No real Android requests received.
- Tank geometry and mounting unknown: derived level/volume stay null.
- Serial report timestamps are ESP host-read microseconds, not sensor UTC. Sensor axes/BNO frame alignment pending hardware verification. Serial backlog estimate is relative to smallest observed transport delay; absolute initial backlog cannot be measured without synchronized clocks.
- First 60s stream, before compatible ESP firmware: 3,001 received, 49.9984 Hz, zero sequence gaps/missed deadlines/drops. p95 21.54ms, p99 25.04ms, max 39.02ms. See docs/rate-no-firmware.json. Sensor values were unavailable throughout.
- Systemd user units enabled; linger enabled for nafees. Unit syntax checked, foreground startup succeeded. Service restart checked; full Pi reboot has not been performed.
- Real USB/Wi-Fi unplug, Android measurement cadence, IMU directions/rates, RFID card scans, water distances and camera load/preview on/off checks remain pending physical hardware.

## Final firmware and timing result

- Arduino CLI 1.5.1; ESP32 core 3.3.12; Adafruit BNO08x 1.2.7, BusIO 1.17.4, Unified Sensor 1.1.15, MFRC522 1.4.12, ArduinoJson 7.4.3. FQBN esp32:esp32:esp32, verified classic ESP32 chip. See build/firmware-versions.txt.
- Official core/compiler/ESP32 SDK archives validated against package-index SHA256s; only classic ESP32 build tools installed. Arduino CLI core installer timed out, so scripts/install_esp32_toolchain.py provides a checksum-verified selective install. esptool wrapper uses installed esptool 5.6.0.
- Firmware compiled, uploaded and flash hashes verified. Binary and logs: build/esp32, build/firmware-build.log, build/firmware-upload.log. Full previous 4MB flash saved as build/esp32-original-4MB.bin with SHA256 record.
- 921600 baud produced corrupted JSON on this actual bridge, including after a larger TX buffer/flush. Selected 460800 baud on both ESP and Pi. Final conservative maximum-frame fixture is 660 bytes including newline: 33,000 bytes/s at 50Hz versus 46,080 bytes/s 8N1 budget, about 39.6% headroom over required throughput. Full sensor payload at that rate is calculated, not physically tested with sensors attached.
- Final 60s: 3,001 valid serial frames, zero invalid frames, zero serial sequence gaps. WebSocket receiver got 3,000 packets over 60.00098s at 49.9825 Hz; zero outgoing sequence gaps, one missed scheduling deadline, zero slow-consumer drops. Interarrival p50 20.06ms, p95 21.17ms, p99 22.95ms, max 39.35ms. This meets the average ±5% target under tested desktop load; no hard real-time claim. See docs/rate-final.json.
- Camera failure isolation run: 49.817Hz while the camera service retried an absent CSI camera. This exercises error isolation, not inference load. Actual camera preview off/on comparisons remain pending.
- Automated checks: 16 Python tests for contracts, null states, framing/oversize/non-finite rejection, held timestamps, restart/dedup/freshness, GPS validation/skew and isolated PTY serial ingestion; two JavaScript adapter tests. Logs in build/pytest.log and adapter-tests.log.
- All nine existing dashboard views tested in headless Chromium. build/browser-check.json and docs/dashboard-live.png record evidence; live mode has unavailable readings, no simulation fallback. Explicit ?mode=demo labels its simulated origin.
- No real GPS positions posted to the production service during testing. Android permission and two successive real fixes remain user commissioning steps.
- Final hardware statuses: IMU disconnected, RC522 disconnected, ultrasonic unconfigured, GPS waiting, camera unavailable. Successful ESP telemetry means the board/link work; it does not mean sensor measurements were collected.


- Separate 3-second direct-port check: 150 accepted frames, MCU sample intervals exactly 20,000us (50Hz), 328-byte current null-state frame. One line was unparsed upon opening the port; bytes/cause were not retained. The 60-second steady-state test above had zero invalid lines. See build/serial-measurement.json.
- Camera service restart while a WebSocket client remained connected completed in 0.204 seconds after adding disconnect handling. Both units have a 10-second shutdown bound. See build/camera-restart.json.

## Connected IMU / RFID commissioning

- BNO085 ACK at 0x4A, driver initialization and all three configured report types observed. RC522 returns 0x92 and real card UID 229D3000. Initial real captured packet is in build/connected-hardware-snapshot.json (later sampling overwrites this with latest real state).
- Hardware exposed blocking RFID polling and missed bundled IMU callbacks; these were repaired, built and uploaded. Short-run report rates then measured ~50.1Hz each; full 60s acquisition statistics are recorded in docs/hardware-connected-check.json.
- Health diagnostics are separate from combined measurement packets. They report address ACK return codes and init status without adding derived data to sensor packets. Parser tests include interleaved diagnostic frames.
- Stationary linear acceleration was near zero and gyroscope near zero. Vehicle-frame alignment, calibrated tilt/rotation accuracy, and axis-sign tests remain pending. Do not infer validated motion detection from these bench readings.
- Ultrasonic remains unconfigured pending actual interface/voltage verification. GPS has no actual phone fixes. Picamera2 reports no CSI camera.
- New dashboard is downloaded and inspected, not yet integrated or deployed. Existing Pi dashboard remains at /dashboard/. See docs/NEW_DASHBOARD.md.

- Full connected-hardware 60s result: 3,001 received packets, 49.9990Hz WebSocket, 50.0008Hz ESP packets; linear/gyro/rotation each 50.1008Hz. IMU and RFID status ok on every sampled packet; zero serial invalid frames or gaps during the run. Interarrival p95 21.08ms, p99 21.52ms, max 28.86ms. See docs/hardware-connected-check.json.
- Card event 229D3000 was observed before the final polling update (saved in build/rfid-observed-event.json). No card was presented during the final 60s test, so its cards_observed array is empty. Reader chip communication remained ok throughout.

## User re-tap and orientation follow-up

New RFID event confirmed after final firmware update: UID 229D3000, source scan time 2026-10-17T17:36:37.613Z, event sequence 1. IMU orientation differs from saved baseline on the same ESP boot, with fresh valid reports. Current health rates remain ~50.095Hz per report. Motion peaks during the already completed gesture were not recorded, so axis-sign/calibration validation remains pending. Evidence: build/post-update-card-and-orientation.json.

## Phone GPS shared-host relay preparation (2026-10-17)

Native Android sender and PHP latest-fix relay prepared for navionrobotics.com. The Pi worker is installed as an initially disabled user service. No temporary public tunnel was activated. Gateway + isolated PHP/worker suite: 19 passed. Rejected Pi fixes are never acknowledged as delivered. Live sensor services remained active. Hosting upload and real-phone cross-network GPS verification are pending; no synthetic GPS fixes were posted to the live gateway. See `gps_relay/SETUP.md`.

## Fatigue model execution check (2026-10-17)

GPS work paused at user request. Loaded all four real ONNX files on Pi CPU with two inference threads. Each session executed an isolated zero-input smoke check and returned finite outputs: face ~46 ms, landmarks ~16 ms, eye ~2 ms, mouth ~3 ms (single-run observations, not sustained benchmarks). Full blank-frame detector ran in ~59 ms and correctly returned no face. Results: `docs/fatigue-model-check.json`. These checks establish model runtime compatibility only, not real-face fatigue accuracy.

The camera service remains active and enabled, reporting `unavailable: No CSI camera enumerated`. `rpicam-hello --list-cameras` reports no cameras; no USB webcam is enumerated. Existing `/dev/video19` through `/dev/video35` are codec/ISP devices, not attached capture cameras. Camera auto-detection is already enabled in boot configuration. Live detection requires the physical camera connection to be corrected/added before capture and real-face verification can proceed.

## New dashboard integration — 2026-10-18

Active local FleetLogix dashboard: http://127.0.0.1:3000, LAN http://192.168.29.243:3000. Production build and Pi-specific TypeScript checks pass. 23 combined tests passed, followed by all 5 dashboard tests passing after database connection cleanup and a new independent gateway/IMU-status regression test (24 distinct passing tests across the three suites).

Observed live adapter rate: 9.74 snapshots/s, actual ESP packets ~50.29/s, source reports ~50.08 Hz; camera advanced 25 frames in ~5 seconds. During that measurement no invalid serial packets or gaps occurred. GPS/ultrasonic data were absent from the dashboard output. This measurement preceded a later BNO085 initialization failure and must not be interpreted as the final hardware state.

The user scanned UID 229D3000 and requested the name `ganash`; mapping saved, visible in the new dashboard, verified after restarting its service. Camera UI start and stop both exercised; preview recovered after restart, and stopped state cleared results. Camera service left stopped and automatic boot start disabled; dashboard and sensor services active/enabled.

Final observed hardware state: gateway connected, RFID ok/ganash identified, IMU disconnected. BNO085 acknowledges I²C at 0x4A but firmware initialization fails. One ESP32 EN reset did not recover it; user was asked to power-cycle ESP32/IMU for five seconds. No new firmware was flashed. Driver mapping survives reset. Motion alerts remain disabled until mounting axes are confirmed. Source status masking was checked in the real UI; offline IMU values are blank rather than retained as live readings. Final snapshot: docs/dashboard-final-status.json; screenshot: docs/dashboard-new-live.png. No GitHub push or public deployment performed.

Power-cycle recovery confirmed (2026-10-18): user unplugged/reconnected ESP32 and tapped the card. BNO085 initialization and all three reports recovered at approximately 50.1 Hz. Dashboard received fresh IMU values; UID 229D3000 resolved to ganash. A five-second observation showed only ok IMU status, zero new invalid serial packets and zero serial gaps. Earlier IMU failure is resolved; camera remains stopped.

## Ultrasonic integrated dashboard — 2026-10-18

Firmware built and flashed with hash verification; pulse-mode edge capture enabled on GPIO25/33. User power-cycled ESP32 and tapped the registered card after upload. An 8.09-second end-to-end live check showed 50.06 ESP packets/s, 9.89 valid ultrasonic samples/s, IMU reports ~50.09 Hz, all sampled IMU/ultrasonic states ok, distance 30.0–30.8 cm, ganash identified, zero new serial-invalid packets and zero serial gaps. Raw pulse-to-distance conversion uses an assumed 343 m/s, not a calibrated temperature-compensated measurement. Report: docs/ultrasonic-dashboard-verification.json.

Dashboard and gateway test suite: 22 passed, including conversion and invalid/disconnected ultrasonic masking. Pi TypeScript check and production build pass. Sensor gateway + dashboard are running; camera/GPS remain stopped. Tank geometry and volume/fuel conversion are still excluded.
