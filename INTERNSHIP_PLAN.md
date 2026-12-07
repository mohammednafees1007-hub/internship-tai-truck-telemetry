# Internship TAI Truck Telemetry

Setup pending: clone mohammednafees1007-hub/integrated-truck-telemetry into this directory. This folder currently contains planning documents only, not a clone or a new GitHub repository.

Source: https://github.com/mohammednafees1007-hub/integrated-truck-telemetry
Target name: internship-tai-truck-telemetry
Keep the new repository private, matching the source.

## Assignment requirements

- Use test data for 5-10 vehicles; clearly label simulated fields.
- Evaluate tracker connectivity, GPS, CAN, and every configured sensor independently.
- Produce one overall status: Healthy, Needs Attention, or Critical.
- Detect missing/stale data, sensor errors, abnormal values, and increasingly frequent data gaps.
- Suggest possible causes using explicit evidence; never present them as confirmed faults.
- Return "Cause unknown" when evidence cannot support a suggestion.
- For each vehicle show status, problems, possible causes, supporting data, and technician checks.
- Include early warnings in the same system.
- The reference dashboard is optional; prioritize working logic and clear results.

## Implementation order

- [ ] 0. Clone source, inspect repository instructions, create separate private destination repository and configure remotes.
- [ ] 1. Audit existing telemetry fields, timestamps, storage, dashboard, and tests. Document real versus simulated inputs.
- [ ] 2. Define configurable source expectations, reporting intervals, freshness thresholds, severity rules, sensor ranges, and ignition/sleep behaviour.
- [ ] 3. Generate deterministic timestamped history for eight vehicle scenarios.
- [ ] 4. Implement independent source checks and overall status aggregation.
- [ ] 5. Add evidence-backed possible causes and technician actions.
- [ ] 6. Add early warnings from comparable historical windows.
- [ ] 7. Display results in a clear report using the existing application where appropriate.
- [ ] 8. Validate scenarios, document assumptions, and prepare demonstration instructions.

Proceed one stage at a time. No health feature has been implemented yet.

## Proposed demo scenarios

| Vehicle | Scenario |
| --- | --- |
| V01 | All expected sources healthy |
| V02 | Tracker offline; downstream source condition unknown |
| V03 | Tracker online, GPS positions stale, low satellite count |
| V04 | Tracker online, CAN missing while expected to report |
| V05 | One configured sensor reports an error |
| V06 | Increasing sensor gaps across equal time windows |
| V07 | Prolonged loss of multiple expected sources |
| V08 | Missing GPS with insufficient diagnostic evidence: Cause unknown |

## Design constraints

Not configured is not a fault. Ignition-off silence may be expected. Tracker loss must not be reported as several independently confirmed equipment failures. Fresh arrival of an old buffered measurement must not count as a fresh measurement. Severity thresholds are proposed assumptions until agreed. Critical means monitoring severity, not proof that the vehicle is unsafe. Preserve original application behaviour while adding the health module.

## Completion evidence

Each scenario must have expected and actual results. Cover threshold boundaries, unavailable diagnostics, unconfigured sources, ignition/sleep behaviour, tracker dependency, and trend calculations. Include reproducible run instructions and a report with timestamps and units.
