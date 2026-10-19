# Single-Vehicle Prototype — System Definition

Last updated: 2026-10-17

## START HERE — handoff to Codex running on Raspberry Pi 5

Build this single-vehicle prototype on the connected Pi 5 from this document. Generate, compile and, when the attached ESP32 board and wiring are verified, upload the ESP32 firmware too. Implement and test the Pi sensor gateway, Android GPS ingestion and separate camera/fatigue service. Reuse the existing dashboard and model repositories through targeted changes. Do not stop after writing another plan: deliver runnable code, scripts, configuration, wiring documentation and measured verification results.

The user will assemble the hardware and give this file to Codex on the Pi. Inspect what is actually connected before flashing. Resolve routine software choices using the implementation defaults below. Ask only for physical facts that cannot be discovered, credentials/access that are unavailable, or a genuinely missing deployment address. Continue independent work if a component is absent. Do not call a missing sensor working, simulate its readings in live mode, or claim a remote dashboard received data without observing it.

Sections 1–12 record confirmed requirements and context. Sections 13–23 provide the concrete build contract and engineering defaults selected for this handoff. They supersede earlier draft-format/open-software-choice notes where applicable; unresolved physical dimensions and hardware verification remain unresolved. Keep this file updated with actual pins, versions, endpoints, measured rates and remaining limitations. Future explicit user corrections take priority.

This is the working record of decisions confirmed in this conversation. Update it as each part is defined. Keep proposals and unresolved questions separate from confirmed decisions. This records the intended system; it does not claim implementation or hardware testing is complete.

## 1. Confirmed scope and responsibilities

- Build one prototype system.
- Reuse the existing GitHub dashboard design; do not redesign it.
- Collect a minimal useful set of sensor readings.
- ESP32 reads the connected sensors and forwards their readings to the Raspberry Pi.
- Raspberry Pi timestamps readings and sends them to the dashboard system.
- The dashboard system performs application processing, derives additional values, and displays results.
- Define every part before finalizing the action plan.

Existing dashboard inspected: https://github.com/mohammednafees1007-hub/nexmei

The dashboard's exact division of processing between browser and backend remains to be defined. Older repository architecture documents do not override the decisions in this conversation.

## 2. Hardware inventory

| Part | User-provided identification | Definition status |
|---|---|---|
| IMU | SmartElex BNO085 | Ten measurement fields confirmed |
| Ultrasonic sensor | Board marked SR04M-2 in supplied photo | Liquid-level purpose confirmed; output mode pending |
| RFID reader | RC522, confirmed by user | Displays driver name only; no lockout or activation control |
| Microcontroller | ESP32-D, as named by user | USB serial to Pi confirmed; exact board/pins pending |
| Gateway | Raspberry Pi 5 | Role confirmed; interfaces pending |
| Camera | Raspberry Pi Camera Module 3 | On-Pi fatigue model repository supplied; camera transmission separate from sensor packets |
| GPS source | Android phone, confirmed by user | Platform confirmed; phone software and data interface pending |

## 3. IMU — confirmed measurement set

Sensor: SmartElex BNO085.

| Measurement | Field names | Agreed transport units | Count |
|---|---|---|---|
| Linear acceleration, with gravity removed | ax, ay, az | m/s² | 3 |
| Orientation quaternion | qw, qx, qy, qz | Unitless | 4 |
| Gyroscope / angular velocity | gx, gy, gz | rad/s | 3 |

Total: **10 measurement values**, plus timing and message metadata once those are defined.

The user explicitly confirmed adding all three gyroscope readings. The dashboard can convert angular velocity to degrees/second for display.

### Intended dashboard calculations

- Roll and pitch from orientation.
- Vehicle orientation display.
- Acceleration, braking, sideways motion, bumps and jerk from acceleration over time.
- Rotation-rate displays and analysis from gyroscope readings.
- Driving and tilt event logic, to be defined later.

These are intended derived outputs, not validated detection performance.

### Still to define

- IMU collection target: **50 Hz**, confirmed alongside the common stream rate; actual performance remains to be verified.
- Exact BNO085 report selection and simultaneous report timing.
- Proposed connection: I²C to ESP32, matching the notes; exact breakout wiring pending.
- Sensor-to-vehicle mounting orientation and axis mapping.
- Report status, sequence fields and handling of unavailable readings.
- Pi timestamp format and treatment of source timestamps / serial delays.

## 4. Ultrasonic sensor — tank liquid level

### Confirmed

- Purpose: measure **liquid level in a tank**.
- Prototype liquid: **water for now**, confirmed by the user. Use water-level labels; do not label these measurements as fuel.
- Container shape and dimensions are **not yet decided**, confirmed by the user. Keep them configurable rather than assuming dimensions.
- Required behavior: measure distance to the water surface and use IMU tilt in the dashboard to correct the resulting level estimate, confirmed by the user.
- Determining the module output mode is an implementation task, not a requirement the user must supply.
- Mounting: probe inside the top of the tank, pointing down toward the liquid surface, confirmed by the user.
- Supplied board photo clearly reads **SR04M-2**.
- Visible board labels include RST, 5V, RX, TX, GND and SWIM.
- The sensor is intended to connect to the ESP32, which forwards readings through the Pi.

### Identification correction

The earlier JSN-SR04T identification was inferred from a seller listing. Use the actual photographed marking, SR04M-2, for further identification. The image does not by itself establish the firmware, operating mode, usable range or pin behavior.

Do not assume trigger/echo operation from the earlier generic diagram. Verify the module's supported mode and whether RX/TX act as serial or trigger/echo in that mode before defining the payload or wiring.

### Intended processing

The dashboard system will convert the chosen sensor reading into surface distance and then liquid level using mounting dimensions. It will use timestamp-aligned IMU orientation for tilt correction. Percentage and estimated volume require additional tank dimensions or calibration.

Tilt correction must account for tank geometry, probe position and sensor-to-tank IMU alignment; no universal angle-only correction is assumed. Define and test the correction once those dimensions are available. Preserve the original uncorrected measurement alongside derived results. Tilt correction does not by itself remove water slosh or recover a missing echo.

Until mounting dimensions and reference levels are supplied, surface distance can be displayed once the sensor interface is verified; water depth, fill percentage and volume remain unconfigured. Container selection does not block defining the sensor interface and transmitted reading.

### Still to define

- Whether the tank is open or closed; top-mounted, downward-facing probe position is confirmed.
- Tank shape and dimensions; prototype liquid is confirmed as water.
- Actual module mode/interface and output format: determine during implementation; user does not need to identify the mode.
- Verified minimum measurable distance and clearance above the highest liquid level.
- Minimal transmitted value: distance or echo duration, depending on the verified mode; neither is confirmed yet.
- Sampling rate: 5 Hz was proposed, not confirmed.
- Missing/invalid reading representation.
- Level zero/full reference, percentage calculation and any volume calibration.

## 5. RFID reader — RC522

### Confirmed

- Reader model: **RC522**, supplied by the user.
- Intended connection to ESP32, as drawn in the system notes.
- Purpose: a card tap identifies the driver so the dashboard displays the driver's name only, confirmed by the user's latest correction.
- Minimal event: card UID forwarded by ESP32, timestamped by Pi and sent to the dashboard system.
- Dashboard maps the card UID to the registered driver's name.
- RFID has **no lockout, authorization gate or system activation function**. Sensor collection and system operation do not depend on a card tap.
- No registered-card tap is required to start or restart the system.
- The earlier single-card activation and restart-lock requirements are withdrawn by the user.

### Proposed behavior — not yet confirmed

- Driver names do not need to be stored on the card.
- Send card events rather than continuously repeating an unchanged card UID.

### Still to define

- Unknown-card display and duplicate-read handling; neither blocks system operation.
- Whether the displayed name persists after restart or shows unknown until a card is tapped.
- Exact module wiring and UID representation.

## 6. Camera — on-Pi fatigue detection

Hardware: Pi Camera Module 3.

### Confirmed

- Fatigue detection runs on the **Raspberry Pi**, confirmed by the user.
- User supplied the existing model repository: https://github.com/dganeshsci-commits/fatigue-model-for-truck
- Reuse and inspect that model; do not create a replacement model as part of this definition work.
- On-Pi camera inference is an explicit exception to dashboard-side application processing of the other sensor data.
- Camera transmission is **separate from the combined sensor stream**, explicitly requested by the user. Keep camera/fatigue traffic out of the combined non-camera packet definition; define its own transport and results later.

### Still to define after code review

- Model inputs, outputs, runtime dependencies and Pi compatibility.
- Minimal fatigue-result fields and their timestamps sent to the dashboard.
- Camera/inference rate and measured performance alongside sensor acquisition.
- Whether any images/video are transmitted or stored; this has not been agreed.

Repository README and selected firmware/Python source files inspected on 2026-10-17; see section 15 for concrete adaptation notes. The repository describes a broader combined sensor/camera hub; that architecture does not override this prototype's decisions. Runtime behavior and performance on the user's Pi are unverified. Do not adopt README performance claims as measured results.

## 7. Phone GPS — Android

### Confirmed

- GPS source is an **Android phone**, confirmed by the user.
- Android phone and Raspberry Pi connect to the **same existing Wi-Fi network**, confirmed by the user.
- Intended flow: phone location readings to Raspberry Pi; Pi adds its receipt timestamp and forwards to the dashboard system.

### Confirmed GPS data definition

- Latitude and longitude.
- Reported horizontal location accuracy, in metres.
- Source location measurement time, preserved separately from the Pi receipt timestamp.
- Target update rate: **once per second (1 Hz)**, confirmed by the user. Preserve actual measurement times; a repeated or stale fix is not a new location measurement.
- Pi adds its receipt timestamp and forwards these four fields to the dashboard system.
- Dashboard derives route, travelled distance and estimated speed from accepted positions and their measurement times.

### Still to define

- Phone-to-Pi application protocol and Pi address/discovery on the existing Wi-Fi network.
- Android location-sending software and permission/background behavior.
- Android implementation must verify the actual location update rate against the confirmed 1 Hz target.
- Phone-reported speed is not included in the agreed minimal fields; dashboard estimates speed from accepted locations and measurement times.
- Missing/stale location handling.

## 8. ESP32-to-Pi connection

### Confirmed

- Connect ESP32 to Raspberry Pi 5 using a **USB cable carrying serial data**, confirmed by the user.
- ESP32 forwards readings from the IMU, ultrasonic sensor and RFID reader over this connection.
- Pi timestamps received readings and forwards them to the dashboard system.

### Still to define

- Serial message framing, field names, units, report types and sequence fields.
- Baud rate and actual throughput with the chosen measurement rates.
- Device-port identification, reconnect behavior and invalid-message handling.
- Independent sensor update rates; no assumption that all readings are new in every message.

## 9. Common non-camera transmission rate — confirmed

- Common Pi-to-dashboard sensor transmission target: **50 packets/second (one packet every 20 ms)**, confirmed by the user.
- IMU measurement target: **50 Hz**, confirmed with the recommended common-stream configuration.
- Each combined packet contains the latest IMU values and latest water-distance, RFID and GPS state.
- Collection rate and packet transmission rate are distinct. Do not assume every field is newly measured on every packet.
- GPS retains its confirmed 1 Hz measurement target unless explicitly changed. RFID updates on card presentation. Ultrasonic acquisition rate depends on the verified module behavior; do not force 25/50 fresh ultrasonic readings per second without verification.
- Preserve each source's last measurement/update timestamp (or equivalent freshness metadata), along with packet time, so repeated values are not treated as new measurements or card events.
- Camera and fatigue traffic are separate and excluded from this stream.

## 10. Remaining definition sequence

1. Finish ultrasonic interface, mounting and minimal readings.
2. Define RFID reader, card data and event behavior.
3. Define phone GPS fields and connection.
4. Inspect supplied fatigue repository code; on-Pi processing and separate camera transmission confirmed, camera contract pending.
5. Finalize ESP32 sensor wiring and message format; USB serial to Pi is confirmed.
6. Finalize Pi timestamping and transmission.
7. Map incoming fields to existing dashboard calculations, storage and displays.
8. Produce the action plan from the confirmed definitions.

## 11. Decision log

| Date | Decision |
|---|---|
| 2026-10-17 | Scope is one prototype; reuse the existing dashboard. |
| 2026-10-17 | Pi timestamps and forwards minimal measurements; dashboard system performs application processing. |
| 2026-10-17 | IMU set includes linear acceleration (3), quaternion (4), and gyroscope (3): 10 measurement values. |
| 2026-10-17 | Create and maintain this Markdown definition record as parts are confirmed. |
| 2026-10-17 | Identify the photographed ultrasonic board by its SR04M-2 marking. |
| 2026-10-17 | Ultrasonic sensor is for liquid level in a tank. |
| 2026-10-17 | Probe mounted inside the top of the tank, pointing down toward the liquid surface. |
| 2026-10-17 | Use water for the current tank-level prototype. |
| 2026-10-17 | Container shape and dimensions are undecided; configure them later. |
| 2026-10-17 | Measure surface distance and use IMU tilt for dashboard-side level correction; determine sensor output mode during implementation. |
| 2026-10-17 | RFID reader model confirmed as RC522. |
| 2026-10-17 | Card tap identifies the current driver; send card UID with Pi timestamp and map it to the driver in the dashboard. |
| 2026-10-17 | Latest correction supersedes the earlier activation discussion: RFID displays the driver name only; no lockout, card-controlled activation or required tap after restart. |
| 2026-10-17 | GPS source confirmed as an Android phone. |
| 2026-10-17 | Android phone and Pi use the same existing Wi-Fi network for location transfer. |
| 2026-10-17 | GPS fields confirmed: latitude, longitude, horizontal accuracy and source measurement time, targeting 1 Hz; Pi adds receipt timestamp. |
| 2026-10-17 | Fatigue detection runs on Pi using the user's existing separate model; user will provide its GitHub link later. |
| 2026-10-17 | ESP32-to-Pi connection confirmed as USB serial for IMU, ultrasonic and RFID data. |
| 2026-10-17 | Fatigue repository supplied: dganeshsci-commits/fatigue-model-for-truck. |
| 2026-10-17 | Camera transmission must remain separate from non-camera telemetry. Common non-camera rate of 25 or 50 packets/second is under discussion, not yet selected. |
| 2026-10-17 | Common non-camera stream confirmed at 50 packets/second, with IMU targeting 50 Hz; slower sources retain their own update times. |

## 12. Existing dashboard data structure — supplied by user

The user supplied a full example dashboard JSON on 2026-10-17. Treat its fields as the existing display/data structure, not as proof that every example value is measured, implemented or required in the Pi sensor packet. Preserve the existing dashboard design through an adapter between minimal input and enriched display data.

| Existing group | Minimal input / source | Dashboard-side responsibility / remaining definition |
|---|---|---|
| timestamp, device_id, vehicle_id | Pi packet time and configured identifiers | Map identifiers to the prototype; settle whether device_id identifies Pi gateway or ESP32 node |
| trip | GPS positions and source times; trip-start/end policy still pending | Calculate distance, duration, average/max speed and stationary time; GPS alone cannot establish engine idle time |
| gps | Confirmed latitude, longitude, accuracy_m and source timestamp at 1 Hz, plus Pi receipt time | Estimate speed/course where supported by movement; calculate geofence status only after route/geofence definition. Altitude, satellites and fix_status are not in the agreed phone input and must remain unavailable unless explicitly sourced |
| imu | Confirmed 3 linear acceleration, 4 quaternion and 3 gyro values, targeting 50 Hz | Derive roll/pitch/yaw using a defined orientation convention. Any gravity or acceleration-including-gravity reconstruction requires correct quaternion frame and gravity convention. Calibration/connection status must come from actual reports/health checks |
| fuel | Ultrasonic surface-distance measurement or verified echo representation, plus aligned IMU orientation | Compute tilt-corrected water level, percentage and volume after container/mounting configuration. Keep legacy fuel key only as an adapter concern; label the prototype liquid as water. Warning rules pending |
| rfid | Card UID and Pi scan timestamp | Map to driver ID/name only. No authentication gate, shift control or safety score is implied by the card reading |
| fatigue | Separate on-Pi model pipeline and separate transmission | Map only actual model outputs after source-code review. Do not assume every supplied model/confidence/pose/performance field exists |
| driving | Timestamped IMU and GPS data | Calculate events/state/counts using rules still to be defined; these do not belong in the minimal Pi sensor packet |
| system | Optional Pi health measurements | Separate optional diagnostics, not required in every 50 Hz sensor packet; scope/rate pending |
| telemetry | Actual sender/receiver counters and timing measurements | Configured target is 50 Hz; publishing_rate_hz should represent measured rate if used as a metric. Dropped messages and network latency need defined measurement methods |

### Required reconciliation with supplied example

- The example's publishing_rate_hz of 100 does not override the agreed 50-packet/second target.
- Fatigue/camera stays outside the common sensor packet; the dashboard may merge independently received state for display.
- RFID authenticated=true is not an activation requirement. Remove or leave the obsolete field unused via the adapter; no lockout logic. Shift status and safety score require separately defined sources/policies and are not RFID measurements.
- Existing fuel field names do not change the confirmed water-test scope.
- Example numbers are illustrative. Do not manufacture unavailable measurements, statuses, scores, satellite counts or latency.
- Existing IMU gyro units are not established by the supplied JSON; convert explicitly at the adapter if its displays expect degrees/second. Agreed input units are rad/s.
- Use source update times for freshness and signal calculations. Repeated GPS/card/ultrasonic state in 50 Hz packets is not newly measured data.
- Existing UI bindings must be inspected before deciding exactly how null/unavailable fields render. Keep unavailable data explicit rather than substituting zero or simulated values.

## 13. Exact Pi-to-dashboard sensor packet — version 1

Implement this contract. The example is an **illustrative valid shape**, not a captured measurement. Use real values at runtime and nulls until readings exist.

```json
{
  "schema_version": 1,
  "device_id": "truck_esp32_01",
  "vehicle_id": "veh-1",
  "boot_id": "pi-session-uuid",
  "seq": 1250,
  "timestamp": "2026-10-17T08:35:51.167Z",
  "imu": {
    "lin_accel_x": 0.24,
    "lin_accel_y": -0.11,
    "lin_accel_z": 0.0,
    "gyro_x": 0.02,
    "gyro_y": -0.01,
    "gyro_z": 0.06,
    "quaternion": { "w": 1.0, "x": 0.0, "y": 0.0, "z": 0.0 },
    "received_at": "2026-10-17T08:35:51.160Z",
    "status": "ok"
  },
  "ultrasonic": {
    "distance_mm": 184,
    "echo_us": null,
    "received_at": "2026-10-17T08:35:51.120Z",
    "status": "ok"
  },
  "rfid": {
    "card_id": "A3F892B1",
    "last_scan_timestamp": "2026-10-17T08:35:40.100Z",
    "status": "ok"
  },
  "gps": {
    "latitude": 12.9716,
    "longitude": 77.5946,
    "accuracy_m": 4.0,
    "timestamp": "2026-10-17T08:35:50.500Z",
    "received_at": "2026-10-17T08:35:50.560Z",
    "status": "ok"
  },
  "source": {
    "esp_boot_id": "esp-session-id",
    "esp_seq": 1220,
    "esp_uptime_us": 24400000,
    "imu_seq": { "linear": 1200, "gyro": 1201, "rotation": 1199 },
    "imu_sample_us": { "linear": 24397000, "gyro": 24398000, "rotation": 24396000 },
    "ultrasonic_seq": 122,
    "ultrasonic_sample_us": 24350000,
    "rfid_event_seq": 1,
    "imu_report_status": { "linear": null, "gyro": null, "rotation": null }
  }
}
```

### Field rules

- Transmission: one combined sensor packet every 20 ms, target 50 Hz. This is a soft real-time target; measure actual delivery and jitter.
- Ten IMU measurements only: linear acceleration in m/s², angular velocity in rad/s, quaternion unitless in WXYZ order. Do not also transmit Euler angles, raw acceleration or gravity as redundant measurements.
- `device_id` is a stable logical identifier configured on the Pi for this prototype sensor stream; `truck_esp32_01` preserves the existing example. `vehicle_id` is configured, not guessed from GPS.
- `boot_id` changes on Pi gateway process start; `seq` increases per outgoing packet. Use the pair to detect repeats/restarts. ESP32 has its own boot ID and counters.
- `timestamp` is UTC Pi packet creation time with millisecond precision. Use Pi monotonic time for scheduling and ages; wall-clock adjustments must not alter sampling cadence.
- `received_at` changes only when a genuinely new measurement/report arrives, not when cached state is published again. For IMU, it records arrival of the latest constituent report; preserve individual report sample times and counters in `source` to expose asynchronous updates. Do not pretend three report types arrive simultaneously.
- ESP source timestamps are MCU uptime, NOT UTC. Use 64-bit monotonic microseconds. Preserve actual sensor report timing if the driver exposes it; otherwise clearly record host-read timing. Pi receipt time remains the authoritative UTC receipt stamp. A future MCU-to-Pi clock estimate must be explicitly labeled estimated.
- Detect delayed/backlogged serial data from MCU elapsed times versus Pi receive intervals; a burst of old serial reports must not appear newly measured merely because it arrived now.
- GPS `timestamp` comes from the phone's location measurement. Preserve it separately from Pi receipt time and deduplicate by source time/coordinates. Report clock skew rather than silently replacing it.
- Ultrasonic UART mode: populate `distance_mm`, set `echo_us` null. Verified pulse mode: populate `echo_us`, set `distance_mm` null, and convert duration to distance on the dashboard side. Never fill both with conflicting independently calculated values. The fixed field shape supports either mode without requiring the user to know it.
- `status` values: `ok`, `waiting`, `stale`, `disconnected`, `invalid`, `unconfigured`. A status is supported by actual reports/health checks, not hardcoded success. RFID can be connected/ok before a card scan; in that case `card_id` and scan time are null.
- Before any valid measurement, all measurement values/times for that source are null. Never initialize them to example GPS coordinates, identity orientation, sample driver names or a full tank. At a failure keep any previous value only with explicit stale/disconnected status and original timing; calculation code excludes it from current measurements.
- Invalid quaternion: reject non-finite or near-zero norm; normalize only a plausible near-unit quaternion. Document the chosen BNO085 report frame and test axis/sign conventions.
- Individual source sequences, sample times and report statuses may be null before their first report. They are metadata, not additional sensor measurements.
- Repeated RFID state is not a new tap. A new scan updates `rfid_event_seq` and scan time. Default: show the last scanned mapped driver during this process session; show unknown before the first scan after restart. Unknown cards show Unknown driver and do not block anything. Duplicate polls while a card is held are debounced; re-presenting it can create a new event.
- Exclude `trip`, derived `driving`, fatigue/camera, calculated water percentage/volume and system diagnostics from this 50 Hz input packet.

### Default freshness settings (configurable engineering defaults)

IMU stale after 250 ms without new reports; water distance after 1 s; GPS after 3 s. Measure source age using monotonic receipt timing and source progression where available. These are diagnostic defaults, not validated vehicle thresholds. A driver's name is last-scan state, not a continuously sampled signal; show scan time rather than expiring the name every second. Reader connectivity is a separate health property.

## 14. ESP32 firmware generation and USB serial contract

### Deliverables

Generate a complete Arduino sketch at `firmware/esp32_sensor_hub/esp32_sensor_hub.ino`, `pins.h`, a dependency/version record and build/flash scripts. A matching sketch directory and filename are required. Reuse suitable code from the supplied fatigue repository; change the incompatible behavior listed below. Do not give the user only fragments to assemble.

### Firmware jobs

1. BNO085: use a maintained BNO08x driver (Adafruit_BNO08x is already used upstream). Enable `SH2_LINEAR_ACCELERATION`, `SH2_GYROSCOPE_CALIBRATED` and a suitable `SH2_ROTATION_VECTOR` report at 20,000 microsecond intervals, checking actual driver enums and report fields. Keep WXYZ directly from the sensor; keep gyro in rad/s. Record per-report counters/timing/status. Drain available report events without starving other tasks; re-enable reports after BNO reset and retry a missing IMU without freezing all sensors. Requesting 50 Hz does not prove achieved report rates.
2. RC522: read UID bytes in order and serialize uppercase, zero-padded hex with no separators; support actual UID lengths rather than assuming four bytes. Use the SPI instance actually passed to/used by MFRC522. Report scans and connectivity; no names, authentication decision, lockout or ignition control on ESP32.
3. SR04M-2: first determine supported/current mode from actual board and matching documentation. For UART output use a nonblocking hardware-UART parser, resynchronize frames, validate length/checksum and convert only the protocol's declared units to mm. For verified pulse mode use an interrupt/RMT/nonblocking edge capture with finite timeout; forward measured echo duration. Do not use a 30–40 ms blocking pulse wait in the 20 ms IMU/serial loop.
4. Ultrasonic initial measurement default: 5 Hz (200 ms), configurable and subject to actual module behavior. This is an engineering default, not a claim of 50 new acoustic measurements/second. Repeat its last measurement in the common 50 Hz stream with unchanged source sequence/time. Matching-family documentation recommends a cycle longer than 50 ms; verify the actual module. If module UART auto-ranges, consume its valid native updates without mislabeling their rate.
5. Emit one compact JSON line every 20 ms over USB serial. No dashboard calculations or camera data. Sensor failures must not stop serialization or other sensors.
6. Detect missing reports, serial queue overflow and invalid measurements. Expose diagnostics separately. Do not send placeholder readings as real.

### Compact serial frame

Use newline-delimited UTF-8 JSON (NDJSON); one object per line. The following illustrates keys and array ordering, not measured values:

```json
{"v":1,"boot":"esp-session-id","seq":1220,"t_us":24400000,"imu":{"a":[0.24,-0.11,0.0],"g":[0.02,-0.01,0.06],"q":[1.0,0.0,0.0,0.0],"n":[1200,1201,1199],"us":[24397000,24398000,24396000],"s":[null,null,null]},"us":{"mm":184,"echo_us":null,"n":122,"t_us":24350000,"state":"ok"},"rfid":{"uid":"A3F892B1","event":1,"t_us":13300000,"state":"ok"}}
```

- `a` = linear acceleration XYZ; `g` = calibrated gyro XYZ; `q` = quaternion WXYZ.
- `imu.n`, `imu.us`, `imu.s` use report order linear acceleration, gyro, rotation. Status null means not supplied; do not turn an absent status into calibrated.
- `us` at top level is the ultrasonic object, while `imu.us` means report microseconds; document this distinction in the parser/schema.
- On an unavailable source keep the shape, use null measurement arrays/fields and explicit source state; extend the compact IMU object with `state` for waiting/stale/disconnected if needed. Validate all cases in the parser.
- Generate `boot` at every ESP32 boot and maintain a monotonically increasing packet sequence. Use a non-wrapping practical uptime source such as `esp_timer_get_time()`; cast correctly when serializing 64-bit integers.
- Default USB serial baud: **921600**, same setting on Pi. Verify bridge support; allow 460800 fallback after measuring worst-case line size and throughput. At 8N1, usable byte budget is baud/10; require at least 25% headroom over worst-case bytes/line × 50. Do not silently fall back to 115200 for oversized JSON at 50 Hz.
- Bounded line length, e.g. 2048 bytes; reject/truncate at parser boundary without unbounded memory growth. Keep ordinary steady-state frames compact. Bound firmware serialization buffers based on actual library version and worst-case data, and check serialization overflow.
- Machine-readable telemetry only on this stream. Boot ROM text may be ignored until the next valid frame. Send debug logs to an explicitly distinguishable diagnostic line type or separate interface; never interleave plain text inside JSON.

### Proposed wiring for a classic ESP32 DevKit/WROOM board

These are **engineering defaults to verify against the actual ESP32-D board and existing assembly**, not confirmed physical connections. If already assembled differently, put the actual verified pins in `pins.h` and update this table. GPIO numbers below are ESP32 GPIO labels, not Pi header pin numbers.

| Connection | Proposed ESP32 GPIO / supply |
|---|---|
| BNO085 SDA / SCL | 21 / 22 |
| BNO085 power | Verify SmartElex breakout VIN requirement; use supported 3.3 V supply/logic where appropriate |
| RC522 SCK / MISO / MOSI | 18 / 19 / 23 |
| RC522 SDA/SS / RST | 27 / 26; RC522 SDA label means SPI chip-select here |
| RC522 supply | 3.3 V and common GND; verify module labeling |
| SR04M-2 RX (or verified Trig) | 25, subject to matching mode |
| SR04M-2 TX (or verified Echo) | 33 through appropriate level conversion if output is 5 V |
| SR04M-2 supply | Verify actual module; board marked 5V; common GND |
| ESP32 to Pi | USB data cable only; no additional Pi header UART wiring required |

Keep all sensor grounds common. ESP32 inputs must not receive 5 V. If a 5 V TX/Echo needs division, a suitable example is 10 kΩ from signal to GPIO node and 20 kΩ from node to GND (about 3.33 V for a 5 V signal); verify levels and UART/pulse performance on the actual board. A divider does not increase a 3.3 V ESP output; verify the ultrasonic input accepts it or use a suitable translator. Leave RST/SWIM pads unconnected unless matching module documentation requires otherwise. Check BNO interrupt/reset needs against the actual breakout/driver before finalizing wiring. Use a proper Pi 5 supply and suitable Pi 5 camera ribbon; connect the camera with power off. The probe is waterproof; do not assume the exposed controller board is waterproof.

### Generate, compile and upload on Pi

Prefer Arduino CLI for repeatable Linux ARM64 builds. Detect installed tools before installing. Use current official stable Arduino CLI/ESP32 core, record resolved versions and pin them in the generated build script. Inspect upstream installation scripts before use; do not run them blindly.

Illustrative commands to put into generated scripts after checking current CLI help and the actual board:

```bash
arduino-cli version
arduino-cli config init
arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32
arduino-cli lib install "Adafruit BNO08x" "MFRC522" "ArduinoJson"
arduino-cli board list
arduino-cli board listall esp32
```

Do not overwrite an existing Arduino CLI configuration with `config init`; create it only if missing and avoid duplicate URLs. The actual FQBN may be `esp32:esp32:esp32` for a classic generic ESP32, but verify the chip/board and flash settings. Preserve user firmware where feasible and record what is being replaced.

Generate `scripts/build_esp32.sh` and `scripts/flash_esp32.sh` which select verified FQBN, build into a dedicated artifact folder, stop only this prototype's serial reader during upload, open only the identified USB ESP32 port, upload and restart the reader. Use explicit arguments/environment configuration:

```bash
arduino-cli compile --fqbn "$ESP32_FQBN" --output-dir build/esp32 firmware/esp32_sensor_hub
arduino-cli upload --fqbn "$ESP32_FQBN" --port "$ESP32_PORT" --input-dir build/esp32 firmware/esp32_sensor_hub
```

Detect the USB port, preferably `/dev/serial/by-id/...`, and its VID/PID/chip identity. Do not probe or flash every serial port indiscriminately. Check dialout permissions; add the actual user to dialout if required and explain that a fresh login/service session may be needed. If bootloader entry needs a button press, provide that one concrete physical step. Firmware compiling successfully is distinct from successful upload and from real sensor acquisition.

## 15. Repositories to reuse and verified adaptation notes

Repositories:

- Dashboard: https://github.com/mohammednafees1007-hub/nexmei
- Fatigue/model/firmware starting point: https://github.com/dganeshsci-commits/fatigue-model-for-truck

On the Pi, inspect current status and record HEADs. Reuse a suitable existing checkout; otherwise clone into a user-writable prototype workspace. Never reset unrelated changes. For private dashboard access use the user's configured GitHub connection/credentials; never embed credentials in source or this document. If access fails, build the gateway and contract tests independently, then report the specific repository-access blocker.

Selected files inspected remotely on 2026-10-17 (recheck current versions before adapting):

| File | Blob SHA | Finding affecting this build |
|---|---|---|
| fatigue repo `firmware/esp32_sensor_hub.ino` | e4d1bc585fbe368e99218e71609b3b17a5708e61 | HC-SR04 assumptions, blocking pulse read, hardcoded tank dimensions/driver/sample values, gyro conversion to degrees/s, raw acceleration and Euler output, 100 Hz scheduling; replace those with sections 13–14 |
| fatigue repo `hub_server.py` | f3dd10c3615ed5278cf415900a73394877579899 | Initializes a broader sensor/camera hub and GPS route; adapt selectively, do not launch unchanged |
| fatigue repo `src/esp32_serial.py` | 1521e0e97c2a4cbb86f53065a2742cb8cf3dc0c2 | Defaults to simulated fallback and example values; remove that fallback from live mode; use identified USB serial instead of header UART |
| fatigue repo `src/sensor_fusion.py` | b230bf0595b40eeb97ac304bfef40c28bfbef3d0 | Many hardcoded enriched values; mixes fatigue, driving and sensors. Logging references `payload["events"]` while payload uses `driving`, and `fatigue.state` while payload uses `overall_status`; avoid/correct these paths when reusing |
| fatigue repo `src/camera.py` | 1c82ef1a8f3e9610c341e40672eeaeb6c611a40a | Docstring claims Picamera2 support, but inspected implementation uses OpenCV VideoCapture only; implement a real Picamera2 adapter for Pi Camera 3 |

The firmware initializes a separate SPIClass while MFRC522 initialization may use the global SPI instance. Verify the library's actual SPI routing and fix the chosen instance/pins; a successful compile will not prove RC522 wiring works.

Dashboard code inspected uses existing component objects and `window.telemetryEngine`; its UI contract can differ from the user's nested JSON. Inspect current `js/app.js`, `js/simulation.js`, `js/components/*`, scripts and configuration. Create a thin adapter, not a framework rewrite. Do not assume the supplied nested JSON can be dropped directly into every component.

## 16. Pi 5 software and services to implement

### Host discovery and setup

1. Detect OS, architecture, Python version, free space, serial device, camera enumeration and local network address. Prefer supported 64-bit Raspberry Pi OS for Pi 5. Do not reflash the OS or force a major upgrade.
2. Install only missing dependencies using the system's package manager and a project Python virtual environment. Use distribution Picamera2/libcamera packages with `python3 -m venv --system-site-packages .venv` for the camera service where needed. Do not replace the OS Python or use global `sudo pip`.
3. Keep sensor gateway imports independent of OpenCV/ONNX/Picamera2 so a camera failure cannot prevent ordinary sensors starting. Separate environments are acceptable if ONNX/numpy/camera dependencies conflict; record working versions.
4. Use one straightforward Python service framework (for example FastAPI with uvicorn and pyserial), config files and a lightweight WebSocket stream. Do not add Kubernetes, fleet provisioning, MQTT infrastructure or multiple cloud services for this local prototype.
5. Add a sample `.env` or YAML configuration for IDs, serial port/baud, stream host/port, chosen source modes, freshness thresholds and optional dashboard endpoints. No secrets in Git.

### Sensor gateway tasks

- One owner of the ESP32 serial port. Parse bounded NDJSON, validate fields/types/finite values and record sequence gaps, duplicates, MCU reboot, malformed lines and timing.
- Independent async tasks/threads for USB acquisition, phone GPS ingestion and the 50 Hz publisher; no camera inference in the sensor loop.
- Store latest per-source state atomically. Only update source receipt/scan timestamps for new source sequence values. A new ESP packet with unchanged GPS/ultrasonic/RFID is not a new measurement for those sources.
- Validate phone GPS latitude/longitude bounds, non-negative accuracy, finite numbers and parseable source time. Preserve out-of-order points for optional history handling but do not move the live marker backward in time.
- Retry USB/network loss with bounded backoff; continue serving status/null/stale data without fake values. Pi UUID/sequence and monotonic schedule distinguish restarts.
- 20 ms cadence using monotonic deadlines; if late, count misses and resume without a burst of fabricated historical ticks. Report actual publishing/receipt rate separately from the configured target.
- Bounded per-client network queues; a slow browser must not block serial acquisition. Drop old live snapshots in favor of the latest and count drops. Do not promise offline historical recovery in this prototype unless a bounded persistent queue and replay protocol are actually implemented.
- Basic diagnostics endpoint reports actual rates, source age, serial errors, queue drops, model state and clock sync; no fabricated latency. Ping RTT is not one-way sensor latency.
- No trip metrics, water-volume calculation, driver-name lookup or driving rules inside the gateway's sensor acquisition path. Those belong in the dashboard adapter/processing module.

### Default local endpoints

Implement these under one configurable LAN port, default 8765, unless a working existing transport is discovered and an equivalent contract adapter is simpler:

| Endpoint | Behavior |
|---|---|
| `GET /health` | Actual sensor/connection/rate health |
| `GET /api/v1/sensors/latest` | Latest section-13 snapshot, including waiting/null state before data arrives |
| `WS /ws/sensors` | Initial snapshot, then 50 Hz combined non-camera stream |
| `POST /api/v1/gps` | Android location ingestion; strict input validation |
| `GET /api/v1/config/public` | Non-secret identifiers/schema info needed by the adapter, if useful |

Expose the selected LAN address/hostname clearly. Use a stable DHCP reservation or hostname when possible, not a hardcoded example IP. Limit cross-origin access to the actual configured dashboard origin; if a hosted HTTPS dashboard cannot reach LAN HTTP/WS due to mixed-content or network restrictions, serve a local dashboard copy for commissioning and document/configure a proper reachable HTTPS/WSS receiver/proxy. Do not disable browser security, publicly expose all Pi ports or claim remote integration without testing it.

### Generated project layout

Adapt paths to existing repo conventions rather than creating duplicate apps, but deliver these capabilities:

```text
prototype/
  SYSTEM_DEFINITION.md
  config.example.yaml
  requirements-sensors.txt
  requirements-camera.txt
  firmware/esp32_sensor_hub/esp32_sensor_hub.ino
  firmware/esp32_sensor_hub/pins.h
  pi_gateway/serial_reader.py
  pi_gateway/gps_ingest.py
  pi_gateway/state.py
  pi_gateway/publisher.py
  pi_gateway/app.py
  camera_service/                 # adapter around supplied model, separate process
  dashboard_adapter/              # adapt current dashboard contract, preserve design
  schemas/                       # serial, Pi sensor, GPS and separate fatigue contracts
  examples/                      # explicitly labeled examples, never live fallback
  scripts/setup_pi.sh
  scripts/build_esp32.sh
  scripts/flash_esp32.sh
  scripts/start.sh
  scripts/status.sh
  scripts/stop.sh
  scripts/verify.sh
  systemd/prototype-sensors.service
  systemd/prototype-camera.service
  docs/WIRING.md
  docs/ANDROID_GPS_SETUP.md
  docs/VERIFICATION.md
  tests/                         # timing/parser/failure/adapter behavior
```

Provide a single ordinary start/status/stop interface for the user even though camera and sensor processes are isolated. Configure systemd with the actual non-root user, absolute working directory and venv paths, restart policy and needed serial/video groups. Do not hardcode `/home/pi`. Verify foreground operation first, then install/enable only these prototype services and test a restart. Unrelated services and user data must remain intact. Log with rotation and bounded queues/files; continuously saving the full repeated packet at 50 Hz is optional, not a required extra Pi database.

## 17. Android GPS sender — make setup usable

Use an existing Android sender before building a new phone app. Suggested implementation default: GPSLogger for Android's configurable Custom URL feature. It supports method/body/headers and substitutes location parameters. Verify its current parameter list in the app/docs and generate exact setup instructions with the actual Pi URL.

Target POST body:

```json
{
  "latitude": 12.9716,
  "longitude": 77.5946,
  "accuracy_m": 4.0,
  "timestamp": "2026-10-17T08:35:50.500Z"
}
```

The numbers above are fixtures only. Configure sender placeholders such as latitude/longitude/accuracy/time using the app's real syntax and timestamp format. If the app sends form/query data or a different time format, create a narrow ingestion adapter that normalizes it to this four-field contract. Do not assume a placeholder outputs ISO time or numeric JSON correctly without checking one real request.

Setup guide must include: same existing Wi-Fi, precise-location permission, location enabled, 1-second target interval, any required foreground/background settings, Pi endpoint, content type/body, how to start/stop logging and how to verify two real successive fixes. Warn in the setup instructions that Android determines actual fix availability; a 1-second request is not a guarantee of a new fix each second. Queued/delayed phone points retain original measurement time. Deduplicate retries and report delay.

Do not use a plain HTTP LAN browser page as the sole GPS source: browser geolocation commonly needs a secure context, while a native sender can support the local HTTP prototype if its configuration permits it. If the selected app is unavailable, choose and verify a suitable existing native sender or provide a properly trusted HTTPS foreground page; do not hide a non-working sender behind simulated points. Installing/authorizing the Android app is a user physical step; complete the Pi endpoint and automated validation independently.

## 18. Separate Pi Camera 3 / fatigue service

- Reuse the supplied repository's `src/detector.py`, `src/tracker.py`, model files and preprocessing after inspecting them and licenses. Do not train, replace models, or change thresholds merely to make outputs look good.
- Check real ONNX files, shapes, tensor channel order/normalization and ARM64 ONNX Runtime support for the Pi's Python version. Inspect files for Git LFS pointers rather than assuming a small pointer is a usable model.
- Capture Pi Camera 3 through Picamera2/libcamera; verify enumeration using the installed camera tools. Make color channel order explicit before feeding OpenCV/model preprocessing. The inspected upstream OpenCV-only camera class is insufficient evidence that CSI Camera 3 works.
- Process new frames once, track their frame sequence/capture time and inference completion time, and publish only real available model outputs. Face absent, camera disconnected and model unavailable are explicit states, not automatically NORMAL.
- Run independent of the 50 Hz sensor gateway; camera failure must not stop USB/GPS. Only the gateway owns ESP32 serial, and only the camera service owns the camera device.
- Provide a separate result endpoint/stream such as `WS /ws/fatigue` on its own service/port; a live image preview, if implemented for the user's separate camera transmission, uses its own endpoint such as `/camera_feed`. Never embed frames/base64/video or fatigue fields into `/ws/sensors`.
- Separate camera transmission is confirmed, but its exact video codec/rate and whether a continuous preview is desired remain unconfirmed. Default to a separately addressable optional preview with no image/video disk recording. Document its enable switch and benchmark sensor cadence both with preview off and on. Do not introduce recordings, uploads to external services or buzzers/LED/GPIO control from upstream code by default.
- The dashboard may merge independently received fatigue state with sensor-derived display state, retaining separate source freshness. Do not invent confidence, head-pose, PERCLOS or FPS values to fill the supplied enriched JSON.
- Start with conservative configurable inference settings; measure actual performance. The README's ~96 FPS claim is unverified. Record actual model throughput, resource usage and sensor loop effect on this Pi.

## 19. Existing dashboard integration and calculations

The user already has a dashboard. Preserve layout, navigation, styling, maps and charts. Add data adapters and narrowly scoped unavailable-state fixes. Never silently switch to simulation after a live connection fails.

Implement a `TelemetryClient`/equivalent adapter that consumes the minimal sensor stream and the separate fatigue stream, preserving independent source timestamps. Inspect actual current UI field names; map section 13 to its native model. Keep simulation available only as an explicit separate demo mode, if it already exists. Live startup must not initially display demo measurements.

Processing belongs in a dashboard-side module/backend, not the sensor gateway. If the dashboard already has a backend, integrate there; if only static frontend exists, implement the initial processing adapter in its existing JavaScript architecture. If durable database/history is required but absent, supply a small optional companion receiver with SQLite and bounded retention rather than rewriting the frontend. Its deployment host is not yet confirmed. Keep it independently runnable/configurable on the user's chosen dashboard machine, and do not block Pi acquisition on that decision. Label browser-only history/session metrics as session-scoped until persistence is implemented.

### Calculations to support progressively

1. **Orientation:** quaternion to Euler with documented axes/frame; transform sensor axes to vehicle axes using configurable mounting rotation. Use gyro input rad/s and convert to degrees/s only for UI labels expecting it. Derive gravity/raw acceleration only when coordinate conventions have been tested.
2. **Water:** display measured distance immediately. For echo mode use the documented speed-of-sound assumption and round-trip factor on the dashboard side. Use configurable empty/full references, tank geometry, probe position and rigid IMU-to-tank alignment for level/percentage/volume and tilt correction. IMU must share the tank's motion. Missing dimensions means setup required, not guessed volume. Do not apply a universal `distance × cos(angle)` rule as a complete tank-volume correction; off-center probes and tank shape matter. Restrict corrected calculations to supported, tested geometry and tilt ranges; show raw distance and correction availability.
3. **RFID:** lookup UID in dashboard configuration and display name; unknown UID is Unknown driver. No authenticated/shift/lockout logic. No card tap is required for any other sensor or camera.
4. **GPS:** accepted positions yield route, geodesic distance and estimated speed using actual measurement-time deltas. Reject invalid/non-increasing intervals; filter stationary jitter/jumps using declared accuracy and documented rules. Keep GPS gaps visible rather than drawing or counting invented travel. Missing phone altitude/satellite/fix reports remain unavailable. GPS-only stopped intervals are stationary time, not confirmed engine idling.
5. **Driving:** rule-based prototype events may use aligned/calibrated IMU and GPS with configurable thresholds, hysteresis and minimum duration. Keep this module on the dashboard side. Do not count one sustained braking event once per 50 Hz packet. No safety score until a policy has been defined; display unavailable rather than fake 95.
6. **Trips:** trip start/end rules, averaging definitions and persistence are not user-confirmed. Make initial live-session route/duration clearly session-scoped. Keep unconfigured trip/shift/geofence metrics unavailable, or document proposed configurable rules before presenting them as defined behavior. Do not infer routes, true engine state or duty shifts from the sample JSON.

For all existing fields, distinguish raw source value, computed result and unavailable data. If the legacy `fuel` object must remain for UI compatibility, adapter supplies `distance_cm` from mm and configured derived levels; use water labels and never claim fuel consumption. Preserve `accel_x` versus `lin_accel_x` semantics: do not copy gravity-removed values into gravity-including fields simply to satisfy a widget.

## 20. Build order on the Pi — carry work through to runnable increments

1. **Inspect and prepare:** host/hardware inventory, repository access/HEADs, dependency checks, config, exact wiring diagram. Record unresolved hardware facts without inventing them. Ask for physical confirmation only where needed to prevent using an unverified pin/mode; do all unrelated code work meanwhile.
2. **Contracts and parsers:** schemas, recorded/example fixtures clearly marked, serial parser, GPS endpoint and null/stale state. Unit-test meaningful edge cases before depending on physical sensors.
3. **ESP32:** generate full sketch, build it, verify target/pins then flash the attached board. Test each sensor separately before combining. Record real IMU report rates, card UID and ultrasonic valid/invalid output. If a mode/pin is unresolved, complete the other adapters and report that specific limitation.
4. **Gateway:** read actual USB data, ingest Android fixes, expose latest state and a measured 50 Hz stream with source ages. Verify reconnects and time handling.
5. **Dashboard:** connect the existing design via the adapter, verify actual readings reach visible widgets. Keep unknown calculations unavailable. Verify raw distance first; tank geometry can be configured later.
6. **Camera:** adapt the existing model to Pi Camera 3 as a separate process/stream and verify its real outputs, then check combined CPU/resource load.
7. **Commission:** a 60-second rate measurement with camera off and on, cable-disconnect/reconnect checks, RFID no-lock behavior, phone fix aging, user-visible unavailable states and optional tank calibration.
8. **Daily use:** one start/status/stop interface, verified service autostart/restart, wiring/setup guide and final report listing working, untested and blocked items distinctly.

Do not require tank dimensions or deployment host just to compile firmware, run serial/GPS ingestion or prove the sensor stream. Do not deploy to a public/cloud host, push repository changes, expose private credentials or install unrelated services as part of this local build.

## 21. Verification and acceptance evidence

Generate focused automated tests plus a concise `docs/VERIFICATION.md`. Mark hardware/manual checks pending if they cannot be exercised. Required evidence:

| Area | Check |
|---|---|
| Firmware | Build log with tool/core/library versions, FQBN and output binary; separate upload result and actual boot/valid serial frame |
| Serial | Split/concatenated/malformed/oversized lines; non-finite numbers; MCU restart; duplicate/out-of-order counters; bounded buffers; measured baud headroom |
| IMU | Gravity-removed acceleration approximately zero when stationary, plausible unit-norm quaternion, rad/s units, tested axis directions and separately measured report rates; no invented reports |
| Ultrasonic | Known distances at two or more points, timeout/no-echo behavior and actual mode; source timing advances at real acoustic rate; held values remain held |
| RFID | Real card UID maps to configured name; no card and unknown card do not stop anything; holding a card does not create 50 taps/second |
| GPS | Real Android requests with source time/accuracy; deduplication, aging, reconnect and out-of-order handling; actual fix rate reported separately from request target |
| Timing | Over at least 60 s report outgoing and received packets, average Hz, inter-arrival percentiles/max, missed deadlines and drops. Target 50 Hz with average within 5% under tested conditions, plus a transparent jitter report; do not claim hard real-time guarantees |
| Repeated sources | Common packets can repeat GPS/RFID/water state while their measurement timestamps/counters stay unchanged; derived distance/events do not double-count |
| Camera | Pi Camera 3 real frames, model inference and actual output mapping; separate stream; no frames/fatigue in sensor packet; unplug/error state handled without taking down gateway |
| Dashboard | Trace a real ESP measurement and an Android fix through Pi endpoint/stream to visible existing dashboard widgets; test unavailable fields and explicit demo/live separation |
| Tank correction | With geometry pending, display raw distance and setup required. After configuration, compare fixed known water volume at level and several tested tilt angles; record residual error and echo loss, no accuracy guarantee from formulas alone |
| Operations | USB and Wi-Fi interruption/reconnect, slow consumer bounds, actual service restart and no unbounded log/disk growth |

If the 50 Hz target fails, measure whether acquisition, serial size/baud, scheduler, camera or network is responsible. Tune bounded buffers, scheduling, serialization and camera settings, then remeasure. Do not silently change the agreed rate or add fake intermediate sensor samples.

## 22. What Codex should deliver to the user on Pi

- Working source code and exact locations for gateway, complete ESP32 sketch, camera adapter and dashboard integration.
- A single generated setup/build/flash/start/status/stop workflow with actual local paths, port, URL and selected versions.
- `docs/WIRING.md` showing verified pins/modes/voltages and an explicitly marked unverified item if something could not be confirmed.
- Android setup instructions with the actual Pi endpoint and verified sender parameter syntax.
- Final schemas/example packets and measured rate/freshness evidence.
- Clear statement of what was compiled, uploaded, executed, seen in the dashboard and not yet verified.
- Remaining user steps limited to physical assembly/actions, entering container dimensions, granting phone permissions, supplying any unavailable access or selecting the dashboard host when needed. Do not ask the user to write the ESP32 code themselves.

### Prompt the user can send with this one file

> Read SYSTEM_DEFINITION.md and build this prototype on this Raspberry Pi 5. Follow the confirmed requirements and implementation defaults. Inspect the connected hardware and existing repositories, generate and compile the ESP32 firmware, flash it after verifying the attached board/wiring, and implement the Pi gateway plus Android GPS ingestion and separate Pi Camera 3 fatigue service. Reuse my dashboard without redesigning it. Run the checks and give me one simple start/status/stop workflow. Keep working on independent parts if hardware, tank dimensions or a remote endpoint is unavailable, and state precisely what remains untested. Do not substitute simulated values for missing sensors.

## 23. Reference links for implementation

These references support capabilities and setup, not proof of tested hardware. Recheck the actual module/library version on the Pi.

- [BNO08X manufacturer datasheet](https://www.ceva-ip.com/wp-content/uploads/BNO080_085-Datasheet.pdf)
- [Adafruit BNO08x driver and multi-report example](https://github.com/adafruit/Adafruit_BNO08x/blob/master/examples/more_reports/more_reports.ino)
- [SR04M-2 family documentation supplied by Mantech](https://www.mantech.co.za/Datasheets/Products/JSN-SR04M-200427.pdf): corroborates alternate pulse/UART functions; actual board revision/mode still needs verification. Its range table extraction is ambiguous; do not adopt a range blindly.
- [Espressif GPIO voltage FAQ](https://docs.espressif.com/projects/esp-faq/en/latest/esp-faq-en-master.pdf)
- [MFRC522 manufacturer datasheet](https://www.nxp.com/docs/en/data-sheet/MFRC522.pdf)
- [Arduino CLI documentation](https://arduino.github.io/arduino-cli/latest/)
- [ESP32 Arduino installation](https://docs.espressif.com/projects/arduino-esp32/en/latest/installing.html)
- [Raspberry Pi camera software](https://www.raspberrypi.com/documentation/computers/camera_software.html)
- [Picamera2 manual](https://datasheets.raspberrypi.com/camera/picamera2-manual.pdf)
- [Official camera installation and Pi 5 connector notes](https://github.com/raspberrypi/documentation/blob/master/documentation/asciidoc/accessories/camera/install.adoc)
- [GPSLogger Custom URL method/body/parameter documentation](https://github.com/mendhak/gpslogger/blob/master/assets/text/faq/faq16-custom-url.md)

## 24. Implementation record on this Pi — 2026-10-17

- Source: /home/nafees/system design/prototype; existing dashboard adapted in /home/nafees/system design/dashboard, original snapshot in dashboard.upstream.
- ESP32-D0WD-V3 rev 3.1, 4MB verified via esptool. Firmware compiled and uploaded, flash hash verified, previous flash backed up. Classic GPIO defaults remain proposed until user wiring.
- Arduino CLI 1.5.1 / ESP32 core 3.3.12; exact dependency versions and logs under prototype/build. USB bridge CH340 1a86:7523; selected 460800 baud after observed 921600 corruption. Both source and installed config match.
- Sensors and camera not connected yet, per user. Firmware streams null/unavailable states at 50Hz. Ultrasonic acquisition disabled until physical mode/logic levels can be verified; do not enable an assumed UART/pulse mode.
- Sensor service http://192.168.29.243:8765; dashboard /dashboard/; GPSLogger POST /api/v1/gps/gpslogger with URL-encoded %TIME normalization. Plain canonical POST /api/v1/gps remains strict ISO UTC. Phone requests not yet observed.
- Separate fatigue service port 8766, retries missing camera, preview disabled. All four real ONNX sessions load on ARM64; no actual camera-frame inference verified. Upstream thresholds retained; frame-count temporal assumptions documented in docs/VERIFICATION.md.
- nexmei dc1ec65fb643e0c17a55c21621ae1d9a737d6a07 retrieved through GitHub app and locally adapted. Fatigue repo b5aa3f8d9ff275064745e7dd259864c9270d515b cloned. No remote changes pushed or cloud deployment made.
- Final 60s: 49.9825Hz dashboard stream; 3,001 valid serial frames, zero invalid/serial gaps; one missed publisher deadline. See prototype/docs/rate-final.json. Sensor/camera-on performance remains untested.
- Services installed as nafees systemd user units with linger/startup enabled. One start/status/stop interface in prototype/scripts. Full verification and remaining hardware steps in prototype/docs/VERIFICATION.md, WIRING.md and ANDROID_GPS_SETUP.md.

## 25. Hardware connected and dashboard reference updated — 2026-10-17

User confirmed BNO085 wiring to D21/D22/3V3/GND. BNO085 initialized at I2C
0x4A; linear acceleration, calibrated gyro and WXYZ orientation are real reports.
RC522 chip version 0x92 detected and card UID 229D3000 observed. UID/name mapping
remains unconfigured. Axis/mounting/calibration and known-motion validation are
not established by successful communication.

Firmware was corrected after hardware testing: RFID polling moved to a separate
FreeRTOS worker with a bounded snapshot queue, preventing SPI card timeouts from
blocking IMU/serialization. A public SH2 callback now consumes every constituent
report, rather than losing reports bundled in a single SHTP packet. IMU rates
then measured approximately 50.1Hz per report in a short live test; full evidence
is in docs/hardware-connected-check.json. Health includes separate bounded ESP
diagnostics for address ACKs, initialization and RFID chip version.

User selected a new dashboard reference:
https://github.com/dganeshsci-commits/truck-telemetry
Cloned in dashboard-new at 2315005f96ce87cf875126a14cfcd2c03fc1c9f4. Its HTTP
ingestion/SSE and degree/s model need adaptation to this USB/Pi WebSocket and
rad/s/quaternion contract. It is not connected to the Pi yet; the previous local
dashboard is still served. No cloud publication or remote repository writes made.

Final connected-hardware measurement: WebSocket 49.9990Hz, ESP packets 50.0008Hz,
linear/gyro/rotation reports each 50.1008Hz over 60 seconds. All 3,001 sampled
IMU/reader statuses ok, zero steady-state serial invalid/gaps. RFID UID was
observed before the final update; re-presentation during the final run did not
occur. See docs/hardware-connected-check.json and build/rfid-observed-event.json.
