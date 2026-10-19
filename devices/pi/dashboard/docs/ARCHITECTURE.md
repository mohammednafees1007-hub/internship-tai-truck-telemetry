# Nexmei: build-ready architecture

Date: 2026-10-06. Requirements agreed in the owner discussion; engineering defaults below are proposals to implement and validate, not measured hardware capabilities. Code baseline: `d5c5ed6`, synchronized with original upstream `212e21d`.

## 1. Product outcome and scope

One owner account, one fleet, multiple trucks and drivers. Answer three questions with traceable evidence: **how far did the truck travel, how was it driven, and how much fuel did it use?** Preserve the existing web dashboard design and adapt its data contracts. All Raspberry Pi application software is Python. The cloud API and processing workers are also Python; the existing browser remains HTML/CSS/JavaScript. Python does not run inside the browser.

**Owner constraint: reuse most of the existing Nexmei code. No greenfield dashboard, framework migration, visual redesign or replacement of working components.** Make incremental changes in this repository. Add only the missing edge/backend capabilities and required owner workflows. Prefer existing libraries and proven protocol/database implementations over custom alternatives. See [reuse and audit matrix](AUDIT_AND_REUSE.md) and [Codex build instructions](CODEX_BUILD_PROMPT.md).

Confirmed requirements:

- Raspberry Pi 5, 8 GB per truck; GPS model undecided; BNO085 IMU; DYP U02 non-contact ultrasonic fuel-level sensor; supply fuel-flow sensor, plus return sensor where applicable; RC522 RFID reader/cards.
- Pi acquires and transmits data at a target of 100 telemetry messages per second. Sensor readings retain their true acquisition rates. GPS and fuel must not be represented as 100 fresh samples/s unless verified.
- Business calculations, trips, driving scores and fuel analytics run in the cloud.
- Pi buffers data offline and uploads it after reconnection. No cloud connection is required to collect readings.
- NFC/RFID is driver identification only. No ignition interlock, engine control, speed governor or fuel-line control. Driving without an identified driver produces a dashboard alert.
- Ignition sensing is optional/unconfirmed after the interlock was removed. Do not infer engine-on merely from an NFC tap or a powered Pi.
- Owner defines one-way or round trips, or confirms automatic trip suggestions; can retrospectively define, split, merge and classify trips with an audit trail.
- Separate commercial, maintenance, other non-commercial and unclassified activity. Keep empty job-related travel inside commercial accounting when appropriate.
- Suggested meal/rest, fuel-station and other stops; uncertain stops produce owner-dashboard alerts. No driver dashboard, phone prompts or notifications.
- Per-event behavior observations, a live trip score, finalized trip score and cumulative driver average.
- One driver-facing Pi Camera for local drowsiness detection, explicitly excepted from cloud-only processing. **AI integration is on hold until the owner supplies the updated code/model and asks for review.** No persistent video or image files. Save result metadata and upload after reconnection.
- Simple evidence-based maintenance reminders; no unsupported predicted engine/tyre/battery health.
- Remove TPMS and battery-management functionality. Keep the U02 fuel sensor. Power monitoring of the Pi itself is device diagnostics, not a truck battery-management module.

Not in this version: multiple owner accounts/tenants, driver app, six-camera ADAS, paid-job invoicing/profit calculation, CAN integration, automatic actuation, safety-certified fatigue detection, cloud video streaming, or training AI on the Pi. Revenue/profit cannot be inferred from GPS alone.

## 2. System structure

```mermaid
flowchart LR
  GPS[GPS receiver] --> EDGE[Python Pi acquisition service]
  IMU[BNO085 IMU] --> EDGE
  LEVEL[U02 level sensor] --> EDGE
  FLOW[Supply / optional return flow] --> EDGE
  NFC[RC522 driver card] --> EDGE
  CAM[Pi Camera] --> AI[Local AI adapter - deferred]
  AI -->|Results only| EDGE
  EDGE --> OUTBOX[(SQLite durable outbox)]
  OUTBOX --> TX[Python MQTT publisher]
  TX -->|TLS - QoS 1| MQ[Cloud MQTT broker]
  MQ --> INGEST[Python validation + durable ingestion]
  INGEST --> DB[(PostgreSQL)]
  INGEST -->|Application acknowledgement after commit| TX
  DB --> WORK[Python trip / fuel / behavior workers]
  WORK --> DB
  DB --> API[FastAPI REST + SSE]
  API --> WEB[Existing web dashboard]
```

Small-project deployment: one Linux cloud server running reverse proxy, MQTT broker, FastAPI, worker and PostgreSQL through Docker Compose. No Kubernetes, Redis or separate stream platform initially. Use database-backed jobs and a durable MQTT session. A cloud server is not supplied or deployed by this document.

Responsibilities:

| Location | Owns | Must not do |
|---|---|---|
| Sensor firmware | Sensor measurement and built-in compensation/fusion | Claim sensor accuracy guarantees beyond its specification |
| Pi Python services | Read/decode, timestamp, count pulses, identify card, package, buffer, transmit, diagnose device; future local camera inference | Calculate trip mileage, fuel correction, route matching or driving scores |
| Cloud Python | Validate, deduplicate, calibrate, filter, integrate, classify, score, store and serve | Treat missing readings as zero or AI outputs as verified truth |
| Browser | Display API results, map/chart rendering, owner edits | Recalculate authoritative mileage/scores or manufacture live values |

BNO085's built-in fusion is sensor output, not a Pi business calculation. Preserve its report type and calibration status. Serialization, clock alignment and cumulative pulse counting are acquisition necessities. The camera model will also require local preprocessing; that belongs to the approved camera exception.

## 3. Hardware and acquisition contracts

| Input | Pi interface plan | Data contract / unresolved item |
|---|---|---|
| GPS | USB/UART, selected after receiver choice | Latitude/longitude, fix type, UTC measurement time, reported speed/course and available horizontal/speed accuracy. Native rate remains open. Course at low speed is unavailable/unreliable, not a stable heading. |
| BNO085 | Prefer a documented supported interface on the exact breakout; verify shared bus behavior | Target 100 Hz acceleration/gyro and required orientation reports. Read sensor timestamps, report IDs, quaternion, gravity/linear acceleration if enabled, calibration state and gaps. Verify combined report throughput on the real board. |
| U02 | Select exact output variant first; prefer a digital adapter supported by Python | RS485/RS232 variants need appropriate transceivers; a 0–5 V analog variant needs a suitable ADC and input conditioning. Never wire these directly to Pi GPIO. Record height, native timestamp or Pi read time, and validity. |
| Flow | Model-specific pulse counter or digital interface | Supply and optional return cumulative counters, counter epoch/reset, timestamps, pulse calibration IDs. Prove no pulse loss at maximum rated flow under load. If Linux GPIO counting cannot meet this, use a counter/interface device; do not quietly alter the architecture. |
| RC522 | SPI plus unique chip select | Card identifier and tap timestamp, recognized/unknown status. Verify exact board pinout/logic level. Card IDs identify a driver but are not strong proof against cloning. |
| Pi Camera | CSI and Picamera2; exact module TBD | Future model-compatible frames in bounded RAM only, plus timestamped result output. No disk video, images, debug screenshots or image payloads in telemetry. |

Pi power: properly regulated vehicle-to-Pi supply, appropriate protection and thermal design. Buffering cannot preserve data after abrupt power loss unless already durably committed; test brownouts and use hold-up/shutdown support where needed. No direct vehicle-voltage wiring to Pi GPIO. Vehicle installation must follow the actual module and power-interface specifications.

### Pi Python package

```text
edge/nexmei_edge/
  main.py                 # service startup and supervision
  config.py               # device IDs, hardware ports, rates, limits
  clock.py                # UTC + monotonic + clock quality
  acquisition/{gps,imu,level,flow,rfid}.py
  camera/{adapter,disabled}.py
  drivers.py              # local versioned card-to-driver mapping
  frames.py               # 100 Hz framing, source sample IDs
  outbox.py               # SQLite WAL, durable commit, retention
  publisher.py            # TLS MQTT, reconnect, live/replay fairness
  health.py               # sensor age, queue size, disk, clock, rates
```

Use long-running Python services under systemd, auto-restart with bounded backoff. Keep acquisition separate from slow networking; future camera inference must be a separate process with bounded CPU/RAM use. A slow sensor must not block IMU reads. Lock dependency versions after a Pi OS 64-bit compatibility check. Do not install desktop/CUDA packages on the Pi.

### 100 Hz, delivery and storage

The committed target is **100 outbound telemetry frames/s while online**, using a persistent MQTT connection, not 100 HTTP connections/s. It is a best-effort measured target on Linux, not a hard real-time guarantee. Offline collection continues at sensor rates. Each 10 ms frame includes newly available sensor samples or references to the last sample; repeating a sample never advances its measurement timestamp or counter.

Persist compact payloads in SQLite WAL before publishing. Group transactions if needed (initial 50–100 ms proposal); only committed rows may be sent. A sudden loss can discard the uncommitted acquisition window, which must be measured and disclosed. Use a bounded queue and never silently drop data.

MQTT QoS 1 allows duplicates. Delete an outbox record only after a **cloud application acknowledgement following database commit**, not merely broker PUBACK. Use acknowledgement ranges per boot/stream; never acknowledge across missing sequence numbers. Rejected records get explicit reasons and a local quarantine path, not endless retries. Reconnect with exponential backoff and jitter; replay oldest gaps with bounded bandwidth while preserving fresh live traffic. The cloud accepts out-of-order arrival and processes by event time.

Capacity example, before compression and database/network overhead:

| Payload/frame | Frames/day at 100 Hz | Payload/day/truck |
|---|---:|---:|
| 200 bytes | 8,640,000 | 1.728 GB |
| 500 bytes | 8,640,000 | 4.320 GB |
| 1,000 bytes | 8,640,000 | 8.640 GB |

Thus a nominal 16 GB queue at 500 bytes/frame holds less than 3.7 days after overhead/reserved space. Size storage from captured payloads; a “small cache” has finite outage coverage. Reserve storage for critical events, warn at configurable high-water marks, and create a permanent data-loss interval if capacity forces an explicit oldest-data policy. Never claim unlimited offline history. Set a documented disk budget during commissioning. Pausing camera results must not pause core telemetry.

If actual network costs require batching 100 samples into fewer messages, propose that separately to the owner; do not silently change the 100 messages/s requirement. UI updates are proposed at 1–2 Hz and charts use aggregates, not 100 redraws/s.

## 4. Canonical data contract

Use versioned Pydantic schemas shared by ingest and fixtures; generate JSON Schema and OpenAPI. Use UTC event time, SI units internally and explicit display conversions. Proposed envelope (JSON shown for review; compact transport can be benchmarked later):

```json
{
  "schema_version": 1,
  "device_id": "pi-001",
  "vehicle_id": "truck-001",
  "boot_id": "random-uuid-per-boot",
  "seq": 1234,
  "sampled_at": "2026-10-06T10:00:00.010Z",
  "monotonic_ns": 12340100000,
  "clock_quality": "synced",
  "config_version": "1",
  "samples": [
    {
      "sensor_id": "imu-001",
      "sample_id": "boot:sensor:counter",
      "sampled_at": "2026-10-06T10:00:00.010Z",
      "valid": true,
      "reason": null,
      "values": {"accel_m_s2": [0.1, 0.0, 9.81], "gyro_rad_s": [0.0, 0.0, 0.0]}
    }
  ]
}
```

The example acceleration includes gravity; identify `raw_accel`, `linear_accel`, coordinate frame, quaternion ordering/convention and units explicitly in the sensor-specific schema. Never interchange them. Store quaternion norm and sensor calibration status. Define vehicle axes as x forward, y left, z up; apply measured mounting rotation in the cloud. GPS course and IMU yaw are different quantities.

Cloud adds `received_at` and authenticates the allowed device/vehicle association rather than trusting payload IDs. Event uniqueness is `(device_id, boot_id, seq)`; sample uniqueness is its sensor/sample identity. Different payloads with the same identity produce an integrity error, not last-write-wins. Driver events have their own stable IDs. Unknown/missing measurements are `null` with quality reasons. Keep original raw readings immutable.

Per-sensor data includes sample age, actual rate, validity and source. Use GPS time plus system clock synchronization where available; preserve monotonic time within a boot if wall-clock time jumps. No fabricated precise UTC for an unsynchronized boot. Defer cross-sensor fusion if clock uncertainty exceeds the configured tolerance.

Future camera result: `event_id`, `sampled_at`, `window_start/end`, `driver_session_id` if known, score/state, `model_version`, `camera_status`, face visibility/quality and inference latency. A confidence field is optional and must not be invented from an uncalibrated score. Distinguish unavailable, no-face, occluded, alert and suspected-drowsy states. Retain metadata only; disabled AI returns `not_configured`, never `safe`.

## 5. Cloud persistence and processing

Suggested tables:

| Tables | Purpose |
|---|---|
| `owner`, `fleet`, `vehicles`, `devices` | Single account/fleet; vehicles with registered device identities |
| `drivers`, `driver_cards`, `driver_sessions` | Versioned card mapping and effective-time identification |
| `telemetry_batches`, `ingest_receipts`, `sensor_samples` | Durable incoming records, deduplication, indexed queryable readings |
| `processing_jobs`, `processing_watermarks` | Retryable jobs, replay and processing state |
| `calibrations`, `rule_versions`, `model_versions` | Provenance and effective dates |
| `trip_plans`, `trips`, `trip_legs`, `trip_revisions`, `trip_driver_segments` | Planned/actual travel, purposes, retrospective edits and ownership of time intervals |
| `stops`, `geofence_events`, `behavior_events`, `fuel_events`, `camera_results` | Timestamped events with evidence and confidence/status |
| `metric_windows`, `trip_metrics`, `driver_metrics` | Versioned derived totals and scores |
| `alerts`, `alert_actions`, `service_records`, `maintenance_reminders` | Owner workflow and simple reminders |

Start with PostgreSQL partitioned raw storage by event date, indexed by vehicle and time. Do not duplicate a full GPS/fuel reading at every repeated frame in analytics tables. Persist ingest frames in small durable batches; bulk insert/extract sensor samples. Receipt deduplication must remain effective after raw-data retention expiry. Benchmark sustained 100 Hz per active truck plus replay before calling capacity sufficient.

Initial retention proposal: full-rate raw data 30 days, 1-second aggregates and events 12 months, trip/driver summaries until owner deletion. These are configurable project defaults, not a legal retention rule. Historical edits older than raw retention use retained aggregates and must show reduced precision; never imply lost raw data can be reconstructed. Back up PostgreSQL nightly and verify restore before pilot release.

Workers run in this order: normalize time/units -> validate quality -> align/calibrate -> derive motion/fuel -> detect stops/events -> associate trips/drivers -> scores/summaries -> alerts. Store calculation version and supporting sample interval. Late uploads mark affected windows dirty and recompute idempotently; user-confirmed purposes and manual boundaries survive recomputation. Show provisional vs reconciled totals. Deduplicate alerts using event identity/rule version and group updates instead of spamming repeated alerts.

MQTT topics: `nexmei/devices/{device_id}/telemetry/v1`, `/acks/v1`, `/config/v1`, `/health/v1`. Topic ACLs restrict each device. Broker credentials/certificates remain server/device secrets. Driver mapping cache has a monotonic version and effective time; revoke lost cards through owner settings.

## 6. Distance, movement and higher-quality derived data

### Location and distance

1. Retain every original valid/invalid GPS report for diagnostics. Reject impossible coordinates, missing fixes, stale duplicates and physically implausible jumps using receiver accuracy and configurable truck limits.
2. Detect stationary periods with GPS speed/displacement plus IMU evidence. Do not sum stationary GPS jitter into distance.
3. Compute a baseline geodesic distance over accepted movement segments. Apply smoothing with a documented version; keep raw and filtered paths. Report missing intervals and coverage.
4. Where a receiver supplies valid speed/accuracy, compare integrated speed with position-derived distance. Use disagreement as a diagnostic, not an excuse to average incompatible estimates.
5. Optional later enhancement: timestamp-aligned GNSS/IMU fusion validated against a reference route. Do not double-integrate IMU acceleration indefinitely to claim accurate GPS-free distance; bias accumulates quickly.
6. Map matching can improve the displayed road trace when route confidence is high, but must not force a wrong road or silently become measured mileage. Show inferred paths across GPS gaps as estimated/dashed, and exclude unsupported estimates from measured totals.

Display tracked distance separately from lifetime odometer; without an odometer input use an owner-entered baseline with date and provenance, plus tracked distance. A manual baseline is not CAN-measured odometer data.

Useful derived views: moving time, stopped time, stop duration, average moving speed, overspeed duration, route deviation, commercial/non-commercial/empty-leg distance, data coverage and per-trip efficiency. True engine idle time requires engine/ignition evidence; otherwise label it stationary time. ETA requires destination and routing/travel-time source; absent a selected provider show unavailable or a clearly labeled rough estimate.

### Precision validation

Higher transmission frequency is not higher accuracy. Improve mounting, time alignment, native GPS quality, calibration and filtering first. Commission with a known reference route and measured fuel transfers. Report route distance error, fuel absolute/percentage error over the tested range, event precision/recall and missing-data coverage. Do not promise a percentage before measurements. Suggested acceptance targets are set after hardware selection and a baseline run, then frozen before validation runs.

## 7. Trips and stops

Trip plan fields: truck, start geofence, destination geofence, optional waypoints, one-way/round-trip mode, purpose, optional customer/job reference and planned date. Actual trips have start/end event times, states, driver segments and revision IDs.

State machine: `candidate -> active -> arrival_pending -> completed -> confirmed`; canceled plans are separate from recorded travel. Proposed configurable starting rules: movement above 5 km/h for 10 seconds starts a candidate; below 2 km/h with stable position for 120 seconds creates a stop; destination dwell of 180 seconds suggests completion. These are initial tuning values, not user requirements or validated thresholds. Use hysteresis and uncertainty-aware geofences; poor GPS cannot prove entry/exit.

- One-way: destination arrival plus dwell completes the candidate journey.
- Round trip: require meaningful departure, destination/waypoint evidence where assigned, then return and dwell at the start. Store outbound/return legs, even though the owner sees one trip.
- Unplanned travel: stop/movement segmentation proposes boundaries; owner confirmation supplies purpose. Do not split lunch/fuel pauses into new business trips automatically.
- Stops near restaurants/rest areas suggest meal/rest; near fuel stations suggest a fuel-station stop. Confirm refuelling only with reliable level/flow evidence or owner input. Nearby POI alone is not proof.
- Unexplained prolonged stops create one dashboard alert with location and duration. No driver interaction. If internet is down, the cloud alert appears after upload and is labeled delayed.
- A trip may contain multiple drivers. Split attribution at effective-time tap/session boundaries. Unidentified intervals stay unattributed until an audited owner correction.

Two/three-click flow: select suggested journey -> choose purpose or accept prefilled plan -> confirm. Retrospective flow: choose vehicle/date and select a time interval/route segment -> set start/end/purpose -> save. Existing trip overlap offers merge/split/adjust rather than silently creating a second counted trip. Enforce non-overlapping active trip intervals for a vehicle and recompute metrics exactly once. Keep original travel untouched.

Driver session default proposal: a recognized tap starts/replaces the session; clear on explicit owner end, Pi reboot or confirmed job completion, and require a fresh tap for a new trip. Lunch/fuel stops do not expire a session. Offline taps retain event time. Unknown-card or no-card travel is unidentified. Never carry yesterday's driver forward indefinitely. Session expiry remains configurable and is tested against consecutive trips.

## 8. Driving events and driver scores

Cloud derives longitudinal/lateral acceleration, braking, cornering and filtered jerk from aligned IMU readings. Mount calibration and gravity separation precede scoring. Use GPS to sanity-check movement. Detect event onset, peak, duration and end; debounce and merge contiguous threshold crossings into one event rather than penalizing every 100 Hz sample. Include evidence windows and rule version.

Initial implementation is a transparent configurable rules engine behind a `BehaviorAnalyzer` interface; label it rule-based. The requested backend AI analyzer can replace/supplement it only when a model and evaluation data exist. Do not train or invent an AI model as part of the initial plumbing. No penalty for merely accelerating slowly; conditions and event thresholds matter.

Proposed score policy (versioned, adjustable after reference drives):

- Publish one valid moving-time observation per second. Begin at 100 and subtract bounded severity penalties for agreed harsh acceleration/braking/cornering/overspeed rules; clamp to 0–100.
- Each event gets severity plus a human-readable explanation; event severity is distinct from the current driving-quality score.
- Trip score = sum(score × valid driving seconds) / sum(valid driving seconds). Exclude invalid/unobserved intervals, show coverage and withhold a score when coverage/drive duration is insufficient.
- Driver overall score = same weighted aggregation across that driver's trip segments. Preserve per-trip scores. This time-weighted average is a proposed policy that prevents a two-minute journey counting as much as a six-hour journey; also expose the simple per-trip average if needed.
- Do not compound penalties by counting the same event under several near-identical rules without a documented cap. Safety-required braking can be flagged for review; harshness does not prove driver fault.
- Fuel efficiency and camera fatigue remain separate supporting metrics initially, not hidden penalties in the behavior score.

Keep loading/road/traffic context separate where not measured. Compare similar routes/trucks and available load class for fuel trends; present correlations, not claims that one driver caused excess fuel use.

## 9. Fuel measurement and reconciliation

1. Calibrate U02 height to tank volume with measured fill increments and actual tank geometry. Store calibration version, mounting position, tank orientation, usable range and residual error. Millimetres are not litres.
2. Align BNO085 orientation to each level measurement. Use a geometry-based volume correction or measured multi-angle calibration; no universal cosine shortcut. If geometry/orientation is unreliable, mark correction unavailable. Suppress high-confidence loss detection during slosh/large motion and compare stable windows before/after.
3. Record raw cumulative flow counters on the Pi. In cloud, `supply_l = delta_supply_pulses / supply_pulses_per_litre`; similarly for return. Use matched intervals and each sensor's calibration.
4. **No return circuit:** calibrated supply volume can estimate consumed fuel. **Return circuit with both sensors:** net consumed = supply − return. **Return circuit without return sensor:** supply is throughput, not consumption; show net consumption unavailable and use stable tank-balance estimates with lower confidence. Unknown fuel-circuit topology also means consumption is unverified.
5. Detect counter reset/wrap and epoch changes explicitly. Do not interpret a reset as a negative refill or silently clamp contradictory supply/return values. Large opposing flows can make subtraction error significant; propagate/calibrate this uncertainty.
6. Tank balance: observed loss = starting volume + confirmed additions − ending volume. Residual unexplained loss = observed loss − estimated engine consumption − known removals. Compare stable windows with uncertainty bounds and duration thresholds. Never add tank loss and flow consumption together as total fuel used.
7. Classify sustained positive level changes as possible refills; GPS fuel-station evidence increases confidence but is optional. Small/large unexplained drops become suspected leak/sudden-loss events, not proven theft. Stationary engines may consume fuel; engine state is unknown without a validated signal. Show evidence and permit owner confirmation/correction.
8. Trip km/L = eligible measured km / consumed litres; L/100 km = 100 × litres / km. Return null for zero denominators or insufficient coverage. Fleet km/L = total eligible km / total matched litres, not an average of individual ratios. Display stationary fuel separately when measurable.
9. Range = usable litres × validated recent km/L, explicitly estimated; with no reliable efficiency baseline show unavailable. Do not display optimistic static range.

Charts: calibrated tank litres vs time, supply/return/net flow vs time, interval and cumulative consumption, refill/loss event overlays, consumption per trip and comparable-route baseline. Show sensor age and data gaps. Fuel level should not look perfectly precise during slosh or below the sensor's usable range.

## 10. Camera and maintenance

Camera work is deferred. Keep a disabled adapter, metadata schema and a hardware resource budget. When the owner supplies updates, inspect model files, licenses, input preprocessing, Pi runtime compatibility, measured accuracy and timing. Benchmark with 100 Hz acquisition, buffering and uploads active; a model that runs alone may starve telemetry. No continuous images/video are stored or sent. Bounded frame buffers in RAM are permitted for inference. Review debug/log/crash behavior to prevent accidental image persistence. Do not reuse the failed pilot as a working safety feature.

Maintenance remains simple: owner-entered service date/distance intervals; due/overdue reminders based on tracked distance and baseline quality; fuel-system inspection suggestions after persistent anomalies; sensor-check reminders for repeated failures. Unknown maintenance history shows setup required. Random reminders only belong in labeled demo fixtures. Remove claims about predicted failure distance, engine health, brake wear and cooling without measurements/model evidence.

## 11. API, dashboard and alerts

REST endpoints under `/api/v1`:

| Resource | Behavior |
|---|---|
| `POST /session`, `DELETE /session`, `GET /me` | One owner login and secure session |
| `GET/PATCH /vehicles/{id}` | Vehicle settings; safe partial updates and revision checks |
| `GET /vehicles/{id}/latest` | Latest measurements, freshness, quality and processing lag |
| `GET /vehicles/{id}/history?from=&to=&resolution=` | Server-limited aggregates and explicit gap/coverage fields |
| `POST/GET /trip-plans`, `GET /trips/suggestions` | Planned work and automatic candidates |
| `POST /trips/confirm`, `PATCH /trips/{id}`, `POST /trips/{id}/split`, `/merge` | Idempotent owner edits, conflict detection and recalculation |
| `GET /trips/{id}`, `/route`, `/events`, `/metrics` | Recorded evidence and versioned results |
| `GET/POST /drivers`, `/driver-cards` | Driver/card registration and revocation |
| `GET /drivers/{id}/scores` | Per-trip and cumulative scores with coverage |
| `GET /alerts`, `POST /alerts/{id}/actions` | Acknowledge/resolve/reopen, never reset sensor data |
| `GET/POST /service-records`, `GET /maintenance-reminders` | Simple service workflow |
| `GET /stream` | SSE with cursor/reconnect and snapshot fallback |

Trip mutation requests include an idempotency key and expected revision. Conflicting edits return 409. Histories are paginated/bounded; no full raw-data dump into a chart. SSE updates carry vehicle/trip IDs and revision so stale replay cannot move the live marker backwards. Keep historical replay separate from current state.

Frontend `TelemetryClient` replaces direct `window.telemetryEngine` access in live mode. Keep a separately selected demo adapter. No fallback from failed API calls to believable simulation. Display Online, Delayed, Offline, Sensor unavailable and Processing pending separately, with last sample time. Load a snapshot first, then SSE. Preserve map/chart objects and update their data instead of recreating every component on each packet.

Navigation: Overview; Tracking & Trips; Driving & Drivers; Fuel; Camera status (disabled/pending until supplied); Fleet & Devices; Maintenance; Alerts. Remove TPMS/battery navigation, scripts, widgets and alerts from live UI. Replace DYP-L02/MPU6050 labels with configured U02/BNO085 metadata. Remove six-camera and CAN claims. A 3D orientation view is optional presentation of real IMU data, never additional measurement precision.

Overview prioritizes distance, fuel used, efficiency, trip/driver score, current location and unresolved exceptions. Owner can filter by truck, date and purpose. Show coverage beside totals. Truck identifiers, dates, destinations and limits must come from records rather than default demo strings.

Alerts persist with stable ID, rule, occurrence time, detection/upload time, vehicle, trip/driver if known, severity, evidence and state. Owner acknowledgement is distinct from resolution. Historical uploads generate delayed events rather than pretending an old incident is happening now. No buzzer, driver message, ignition action or automatic security dispatch.

Login: one server-authenticated owner, password hash, HTTPS, HttpOnly/Secure/SameSite cookie, CSRF protection for mutations and login throttling. Never trust `sessionStorage` roles. Render owner/device strings safely using text nodes or escaping; raw interpolation into HTML/onclick is not acceptable. Protect device credentials and environment files with `.gitignore`; no API keys inside published frontend bundles unless explicitly public and restricted.

## 12. Build sequence and acceptance gates

Each phase produces a runnable increment and its evidence. Do not rewrite the frontend framework or add out-of-scope services.

| Phase | Deliverables | Required acceptance evidence |
|---|---|---|
| 0. Contracts | Schemas, units, clock model, enums, calibration IDs, example fixtures, decisions file | Valid/invalid/null/repeated/out-of-order fixtures behave as specified; simulated data explicitly marked |
| 1. Backend foundation | Compose, migrations, single owner login, device registration, durable MQTT ingestion/ACK | Duplicate/reordered messages store once; spoofed device rejected; broker ACK without DB commit cannot clear outbox |
| 2. Python edge emulator | 100 Hz frame generator, SQLite outbox, publisher, health, configuration | Recorded actual rates and payload bytes; network outage/reconnect; queue survival after restart; bounded memory |
| 3. Hardware adapters | GPS, BNO085, U02 and flow adapters, NFC mapping | Known reference readings, timestamp alignment, sensor disconnects, no fake zeroes; max-rate flow pulse test |
| 4. Live dashboard | REST/SSE adapter, freshness indicators, removed TPMS/battery, single owner UI | Real ingest fixture reaches browser; unavailable API stays unavailable; switching trucks isolates histories; escaping and keyboard workflows checked |
| 5. Trips & drivers | Plans, stops, one-way/round trips, retroactive edits, driver sessions | Lunch does not split a confirmed job; round trip closes once; missing tap stays unidentified; split/merge/retry does not double-count |
| 6. Distance & behavior | Quality-filtered paths, event rules, score aggregation | Stationary jitter adds no meaningful distance; gaps reported; one braking event not 100 penalties; low coverage withholds scores |
| 7. Fuel | Calibration, supply/return balance, tilt/slosh gating, refills/loss and efficiency | Known volumes; no return-sensor assumption; counter resets; parked idle vs loss ambiguity; zero-distance guards; no double-counting |
| 8. Owner workflow | Alert lifecycle, simple maintenance, summaries/export | Delayed events clearly labeled; manual edits audited; reminders based on evidence; exported totals match database |
| 9. Camera later | Owner-provided model adapter and results-only upload | Explicit owner trigger; on-Pi benchmark and held-out evaluation; telemetry remains healthy; no video/image files saved |
| 10. Pilot | Field references, retention job, backup restore, deployment instructions | End-to-end Pi-to-dashboard run, outage replay and field error report; document unmet gates, never claim production accuracy from unit tests |

Useful automated tests: duplicate ingestion, transactional ACK failure, clock reset, GPS jump and stationary drift, sample-gap segmentation, flow reset and supply/return alignment, trip overlap correction, score recomputation, stale-data state, malicious labels and unauthorized API actions. Use deterministic input recordings; keep demonstration scenarios separate from validation evidence.

## 13. Decisions still requiring hardware or field evidence

Do not block the emulator/backend on these; keep adapters configurable and prominently report limitations:

- Exact GPS model/rate/accuracy fields, U02 output variant, flow model/calibration/range and return-line topology, Pi Camera model.
- Mobile network link and data budget; outage storage duration; measured Pi performance and electrical installation.
- Sensor mounting, tank geometry, calibration files and acceptable errors established with reference measurements.
- POI/routing provider and usage terms; geofence tolerances and stop thresholds tuned using actual routes.
- Optional ignition/engine-state input. Without it, report engine state as unknown.
- Updated camera AI code/model and Pi benchmark; behavior AI model remains unspecified.
- Final score weights, coverage gates and retention settings. All defaults above remain visible/versioned engineering choices.

## 14. Source notes

- [DYP U02 manufacturer specifications](https://www.dypcn.com/high-precision-non-contact-ultrasonic-fuel-level-sensor-dyp-u02-product/): non-contact level sensor; range and interface variants need matching to the purchased SKU. Resolution does not establish calibrated tank-volume accuracy.
- [CEVA BNO08X datasheet](https://www.ceva-ip.com/wp-content/uploads/BNO080_085-Datasheet.pdf): report types, sensor fusion and configurable rates. Verify the exact breakout/driver and simultaneous-report configuration.
- [Raspberry Pi camera documentation](https://www.raspberrypi.com/documentation/computers/camera_software.html): camera software and Picamera2 integration.
- [Existing separate fatigue project](https://github.com/mohammednafees1007-hub/driver-fatigue-ai): inspected earlier in this discussion; failed pilot and deferred hardware deployment must not be substituted for validated AI.

These sources support hardware capabilities, not end-to-end field performance. Architecture choices, scoring rules and timing defaults are proposed project design.

