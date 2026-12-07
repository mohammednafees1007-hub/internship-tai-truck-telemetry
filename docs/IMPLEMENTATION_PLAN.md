# TAI internship equipment-health implementation plan

Start with a typed source contract and an executable test fixture for one vehicle. The [requirements and source audit](INTERNSHIP_REQUIREMENTS.md) defines the inputs, reporting behaviour and acceptance criteria. Everything below is proposed for implementation after the setup and audit.

## 1. Define the input and policy contract

- Use TypeScript in the dashboard app. Define vehicle and source IDs, source kind, installation status, reporting policy and dependency on a tracker or another observation path. Model `ignition on`, `ignition off`, `sleeping` and `unknown` as explicit context, with timestamped mode changes, wake grace and per-mode expectations. Support periodic measurements and event-driven devices with their own readiness signal.
- Separate tracker heartbeat, source measurement, device-health/diagnostic and operating-mode observations. Give each observation a timestamp, receipt time, optional boot/sequence identity, typed value, units and provenance. Distinguish absent observations, bad measurements and explicit device errors. Use stable fake identifiers and an injected UTC evaluation clock.
- Keep policy in one versioned test configuration. Validate units, ranges, cadence, eligible operating modes, age-limit ordering, coverage and missing required settings. Preserve provenance in computed evidence and demo output.

Proposed starting values for a reproducible demonstration. These are adjustable test settings and require calibration before field use.

| Setting | Proposed demo value |
| --- | --- |
| Expected periodic reporting while active | Every 60 s unless a source or mode overrides it. |
| Stale or missing threshold | At `>= 3 min` of expected silence. Stale has a previously valid sample. Missing has none since tracking was enabled, and starts after the first expected reporting period and any grace. |
| Wake grace and sleeping tracker | 2 min grace on wake. A sleeping tracker in the sample policy still sends a heartbeat every 5 min, with stale at 15 min and Critical at 30 min. Other policies may explicitly permit silence in sleep. |
| Critical loss | At `>= 10 min` of active-mode loss on the required tracker or a source individually configured as critical on prolonged loss. Confirmed configured-off periods stop or reset the relevant expectation timer according to the policy. |
| Example abnormal value | Three consecutive distinct fresh probe samples outside a fixture range of `5–80 cm`. Endpoints are included in range. An explicit source error follows its own rule. |
| Example GPS diagnostic freshness | A diagnostic collected within the last 2 min, while the tracker is reachable. For one demo rule, fewer than 4 satellites used supports investigating reception if positions are stale. |
| Gap trend | Compare two adjacent 60 min windows with at least 45 eligible reporting minutes each. Flag at least 3 new-window episodes, an increase of at least 2 episodes per eligible hour and at least twice the baseline rate when the baseline is nonzero. |

**First implementation step.** Add the TypeScript observation types and policy validation, then define V01 with timestamped healthy tracker/GPS/CAN/sensor observations. Add an automated contract test proving that an absent observation for an unconfigured source stays distinct from a missing configured source, and that source and receipt times survive validation separately. Finish that step before expanding the fixtures or adding dashboard UI.

## 2. Expand the deterministic test fleet

Keep the first eight scenarios in the [original plan](../INTERNSHIP_PLAN.md) and add dedicated sleep and abnormal-value cases. Document expected states and sample evidence for all ten. Evaluate a fixed as-of timestamp so results reproduce across machines.

| Vehicle | Fixture coverage | Expected overall status |
| --- | --- | --- |
| V01 | All expected data current, optional RFID or camera unconfigured. | Healthy |
| V02 | Tracker overdue past its critical limit. GPS, CAN and a probe use that path. Their current conditions are unobservable, with their last observations still visible. | Critical |
| V03 | Tracker and CAN current, GPS position stale, recent satellite diagnostic below threshold. | Needs Attention |
| V04 | Tracker and GPS current. Configured CAN has never reported during eligible active time and is beyond the missing threshold. | Needs Attention |
| V05 | One configured probe reports an explicit error. IMU, GPS and CAN remain healthy. | Needs Attention |
| V06 | A sensor is reporting normally at the evaluation time. Comparable earlier windows contain 1 and 4 separate gaps. | Needs Attention |
| V07 | Tracker is online while GPS and a required CAN source have a prolonged outage. CAN is configured to escalate. | Critical |
| V08 | GPS missing while expected. No usable diagnostic points to a cause. Show **Cause unknown**. | Needs Attention |
| V09 | Fresh sleeping-mode tracker heartbeat; expected CAN and probe silence, event-driven RFID without recent scans. | Healthy |
| V10 | Fresh probe samples repeatedly exceed the fixture range without an explicit error; other sources remain healthy. | Needs Attention |

## 3. Implement source evaluation and severity

- Evaluate the tracker from its heartbeat first. Evaluate installed sources against their own current expectations and observation paths. Expose `OK`, `Stale`, `Missing`, `Error`, `Abnormal`, `Expected silence`, `Unobservable` and `Not configured`, with any uncertainty in the explanation. An undelivered observation after a shared outage is unobservable through that path. Preserve independently received information and time-stamp prior incidents without treating them as new failures.
- Use source time for measurement freshness and collector receipt time for connectivity. Ignore duplicates and avoid regressing the latest valid measurement when older data arrives. Freeze the applicable clock at the deterministic as-of time. In unknown mode, apply the explicit fallback reporting policy or show unobservable when the policy cannot establish an expectation. Loss of observability for a required source needs attention unless subsumed by a parent outage.
- Compute overall status by taking the highest active severity. Use **Critical** for a configured critical rule such as prolonged loss of the required tracker or required CAN. Use **Needs Attention** for actionable stale/missing data, errors, abnormal values, required observability gaps or early warnings without a critical condition. Use **Healthy** when all currently observable, expected sources are clear and remaining sources are legitimately quiet or unconfigured. Severity describes monitoring priority.

## 4. Attach evidence and technician checks

Return structured findings with source, status, severity, problem, evidence timestamp/value/unit, possible cause, suggested next check and provenance. Examples for acceptance:

| Problem and evidence | Possible cause | Technician's next check |
| --- | --- | --- |
| Tracker current, GPS fix stale and only 2 satellites used in a recent independent diagnostic | Poor sky view or a GNSS antenna-path problem | Try an open-sky fix and verify the receiver or antenna mounting. Inspect cable/connector if this unit has an external antenna. |
| Probe gives three explicit echo-timeout errors and the tracker and IMU remain current | Problem localized to the probe installation or its connection | Check physical probe placement, power and connector, then test echo against a known target. |
| No CAN frames while expected and the tracker is current, with no other CAN diagnostics | Cause unknown | Verify CAN assignment and ignition context, then check for frames and adapter errors at the tracker. |
| Tracker heartbeat missing beyond its active limit, with no independent power or network observation | Cause unknown | Check tracker power, then connectivity and local logs. |

For missing GPS without quality measurements and out-of-range readings without corroboration, show **Cause unknown** with the specific diagnostic check most likely to resolve the uncertainty. Avoid inferring a sensor or wiring fault solely from a threshold breach. Record the evidence for the symptom even where no cause is suggested.

## 5. Add and display early warnings

Start a gap episode when eligible silence first reaches the configured gap duration. End it on the next distinct, timely measurement or when the expectation stops. Count each episode once in the half-open UTC window containing its onset. Do not count an ongoing episode again in the next window. Compare episode rates per eligible hour, excluding planned silence, startup grace, downstream tracker-outage time and intervals with unknown expectations. Require minimum coverage and report counts, eligible observation time, threshold and boundaries. This warning can stay visible after a source recovers. Its evidence supports worsening continuity. A proposed cause still requires additional diagnostics.

Expose the same results in a synthetic Equipment Health view in the existing React demo. Display overall vehicle status and one row per configured source, with expandable findings for evidence and technician checks. Make the simulation label visible at the fleet and evidence level. Preserve the isolated synthetic server and keep fixture traffic away from the live receiver. Build from the committed fixtures so the example needs no hardware, tunnel, new backend service or external telemetry source. [Existing demo entry point](../apps/dashboard/LOCAL_DEMOS.md)

## 6. Verify the worked example

- Test every vehicle's expected overall and per-source states, cause/evidence behaviour and early-warning results. Cover threshold equality, missing vs stale, mode transitions and wake grace, unconfigured sources, required-source uncertainty, old or duplicate arrivals, tracker dependency, several simultaneous faults, zero-baseline gaps, cross-window gaps and insufficient trend coverage.
- Run the dashboard tests, type check and both builds. Check the synthetic view with the fixed scenario clock. Record actual versus expected outputs and give the reproducible local demo command. Keep current live routes and dashboard operation covered by the existing regression tests.
