# Nexmei: current-code audit and reuse plan

2026-10-06. Static inspection of baseline `d5c5ed6` (original upstream `212e21d`). No hardware or live-browser behavior is certified by this review. JavaScript syntax passed during synchronization. This replaces the historical report as the current requirements comparison; the historical file remains for context.

## Main finding

The repository is a reusable dashboard prototype, not yet an operational telemetry system. Preserve its presentation and build the missing Python device/cloud layers behind it. Do not discard the frontend because its data is simulated. Conversely, labels saying “AI” or “100Hz” do not establish either capability.

## Keep, adapt, remove, add

| Existing asset | Decision | Smallest necessary change |
|---|---|---|
| `index.html`, `css/styles.css`, assets | Keep | Retain layout/theme; update Nexmei branding, single owner login, scope labels and accessibility |
| `js/app.js` | Adapt | Preserve navigation/vehicle selection/controller; replace simulation access with a compatible provider, server login and persistent alerts |
| `js/simulation.js` | Keep as demo | Keep reproducible demo scenarios behind explicit demo mode; never silently use as live fallback |
| `js/components/overview.js` | Adapt | Keep cards/map; bind real summary DTO, remove unsupported claims and add freshness/coverage |
| `js/components/tracking.js` | Adapt/extend | Reuse Leaflet map, polylines, timeline, trip cards; load durable histories and add plan/confirm/retroactive trip actions |
| `js/components/dynamics.js` | Adapt | Keep charts and optional 3D view; bind BNO085-derived cloud data and evidence-based scores |
| `js/components/fuel.js` | Adapt | Keep fuel charts/cards; replace dummy values with calibration/flow results, quality and event evidence |
| `js/components/fleet.js` | Adapt | Preserve vehicle list; use server records, explicit save/cancel, NFC driver mapping and unidentified status |
| `js/components/alerts.js` | Adapt | Keep modal/filter/table; stable alert IDs, owner acknowledgement and resolution; no reset-all simulation action in live mode |
| `js/components/maintenance.js` | Simplify | Keep card presentation; use due-service/inspection reminders instead of fabricated component health |
| `js/components/cameras.js` | Hold/adapt later | Keep useful status presentation; show AI pending now. Replace simulated detection only after owner uploads and requests review |
| `js/components/tpms.js`, `battery.js` | Remove from live application | Remove navigation/imports/alerts and associated summaries; delete unused code only after references are removed |
| `js/components/hardware.js`, `tilt.js` | Review actual reachability | Reuse useful structure only; update old hardware descriptions. Do not introduce a new hardware screen just because a file exists |
| New `js/telemetry-client.js` | Add small adapter | Translate server DTOs into existing component field shapes; avoid rewriting every component at once |
| New Python edge/backend | Add | Hardware acquisition, buffering, ingestion, persistence and calculations do not exist in current frontend |

Compatibility strategy: define a provider surface similar to current `subscribe`, `getActiveVehicleData`, `getFleetList`, `setActiveVehicle`. The live implementation fetches server state; demo uses the existing simulation. Update mutation handlers to call async REST methods and show save/error state. Gradually separate view rendering from subscription updates; keep the class/component structure. Reuse Leaflet/Chart.js/Three.js where already used; do not add another chart/map framework. Record any unavoidable replacement and its reason.

## Findings against confirmed requirements

| Priority | Finding / code evidence at baseline | Required change |
|---|---|---|
| P0 | `js/app.js` subscribes only to `window.telemetryEngine`; repository has no Pi Python service, ingest API or database | Add missing layers and a live provider; data origin visible |
| P0 | `js/app.js:48` onward trusts sessionStorage roles and hardcoded demo passwords | One owner server-authenticated session; UI role is not authorization |
| P0 | `js/simulation.js:104–107,704–709` uses height as volume and fixed corrected values | Calibrated U02 height-to-litres and validated tilt/slosh handling |
| P0 | No flow-counter acquisition or net supply-minus-return accounting | Add raw counters, calibration/epochs, flow topology and uncertainty handling |
| P0 | No durable device queue, cloud ACK or offline replay | Python SQLite outbox and idempotent cloud ingestion; prove no duplicate totals |
| P0 | `js/app.js:getAlertsList` manufactures always-active 100Hz/CAN and battery events | Generate alerts from evidence, remove CAN/MPU6050/battery claims and all actuation recommendations |
| P1 | `js/components/tracking.js:18–21,237–269` keeps path/events in browser memory, caps path at 500 points and events at 10 | Server history, event timestamps, bounded display downsampling without deleting stored evidence |
| P1 | Tracking progress derives from demo distance/remaining values; waypoint/timeline rendering is not a trip engine | Implement persistent planned/actual trips and real arrival evidence |
| P1 | No retrospective trip split/merge, commercial-purpose classification or overlap protection | Add owner workflows and idempotent trip revisions |
| P1 | `js/app.js:onDriverSelect` assigns a name in simulation; no RFID/session evidence | Timestamped card taps, cached mappings, driver segments and unidentified-driver alerts |
| P1 | `js/components/dynamics.js` labels MPU6050/CAN and displays provided scores | Bind BNO085 metadata, cloud event detection and versioned aggregation; AI claim only after model integration |
| P1 | `js/components/cameras.js:initCockpitCanvas` draws a face and reads simulation flags | No integrated model exists here; show pending/unavailable, not attentive/safe. Owner-supplied update remains deferred |
| P1 | Six-camera/seatbelt/blind-spot status exceeds one Pi-camera drowsiness scope | Remove unsupported camera claims from live UI |
| P1 | `js/components/maintenance.js:31,82–87,142` predicts failure-free distance/component health and displays fixed historical days | Simple service and evidence-based inspection reminders; no invented diagnosis |
| P1 | TPMS and battery components remain registered in `js/app.js` and linked in `index.html` | Remove from live scope, not just hide their buttons |
| P1 | `js/components/alerts.js` Clear calls `resetAllTriggers()` | Persist independent acknowledge/resolve actions; keep original evidence |
| P1 | No source timestamps, quality, coverage or provisional reconciliation in display contract | Add per-sensor age and explicit unknown/stale states; no default healthy/zero |
| P1 | Owner input flows into template `innerHTML` and inline handler strings in app/fleet components | Use text nodes/escaping and event listeners; validate server inputs; verify injection handling |
| P2 | Fleet fields auto-save through onchange and browser alert (`fleet.js:68,80`) | Explicit Save/Cancel, validation and nonblocking status |
| P2 | Anchors without href and custom modals (`index.html`, `app.js`) | Preserve style but add keyboard semantics, focus handling and accessible names |
| P2 | New-vehicle demo creation generates random trip/location values (`simulation.js:574–586`) | Separate demo fixture generation from real vehicle onboarding |
| P2 | Fuel UI uses fixed “nominal eco-driving” message and historical chart assumptions | Evidence-dependent status, units and aggregation labels |

Line references describe the reviewed baseline; they will shift during implementation. Function names remain useful anchors. The security findings are static code risks, not claims of an exploited deployment.

## Rechecked historical findings

- **Alert render argument mismatch is fixed in updated upstream:** `alerts.render(container, alertsArg)` matches the modal caller. Do not report the old exception as still present. Persistent alert lifecycle is still missing.
- Fleet icon and map/vehicle-switching fixes arrived upstream. Preserve them; verify live rendering in the browser during frontend integration.
- Historical report demands such as multi-tenant RBAC, TPMS and CAN are not current version-one requirements. One real owner login is still required.
- Fuel consumption, trip scores, camera detections and maintenance claims remain simulated. The new Tracking tab provides useful UI but does not establish accurate tracking calculations.

## Verification boundary

Architecture and audit are documentation deliverables. No actual distance accuracy, fuel accuracy, camera inference speed, field safety, 100 Hz throughput or production deployment has been demonstrated by this turn. Implementation gates and field validation are specified in [ARCHITECTURE.md](ARCHITECTURE.md). Preserve this distinction in progress reports.

