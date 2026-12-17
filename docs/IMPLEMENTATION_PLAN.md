# Equipment health implementation and validation

[Run the demo](../README.md) · [Assignment and source audit](INTERNSHIP_REQUIREMENTS.md) · [Project brief](Equipment-Health-Brief.pdf)

## Scenario results

The same ten histories run in the offline report and the synthetic dashboard. The clock stays at **8 December 2026, 09:00:00 UTC**. The scenario test checks each overall result and every source state. All ten cases matched, giving **2 Healthy, 6 Needs Attention and 2 Critical**.

| Vehicle | Expected overall | Actual and observed focus |
| --- | --- | --- |
| V01 | Healthy | Healthy. All installed sources current. Camera unconfigured. |
| V02 | Critical | Critical. One tracker incident. Dependent channels unobservable with retained last reports. |
| V03 | Needs Attention | Needs Attention. Tracker and CAN current. GPS stale with two satellites supporting a possible reception issue. |
| V04 | Needs Attention | Needs Attention. CAN missing while GPS and tracker are current. Cause unknown. |
| V05 | Needs Attention | Needs Attention. Probe error supported by three separate echo timeouts. Other sources current. |
| V06 | Needs Attention | Needs Attention. Probe current. Gap episodes increased from one to four over equal eligible hours. |
| V07 | Critical | Critical. Tracker current. GPS stale and required CAN past its critical threshold. |
| V08 | Needs Attention | Needs Attention. GPS missing. Cause unknown. |
| V09 | Healthy | Healthy. Sleeping tracker still current. The other configured sources are expected to be quiet. |
| V10 | Needs Attention | Needs Attention. Probe readings of 90, 94 and 98 cm exceed the demo limit. Cause unknown. |

## From readings to a decision

| Step | What the code does | Implementation |
| --- | --- | --- |
| 1. Define the inputs | Each test vehicle has an equipment list, a reporting policy, operating modes and timestamped observations. Every observation records its origin. | [Demo data](../apps/dashboard/src/services/equipmentHealth/demoFixture.ts) |
| 2. Validate | Check source types, installation, tracker dependencies, units, ranges and timing limits. | [Contract](../apps/dashboard/src/services/equipmentHealth/contract.ts) |
| 3. Calculate eligible time | Ignore duplicates and observations unavailable at the evaluation time. Account for sleep, wake grace and the availability of the parent tracker. | [Timeline](../apps/dashboard/src/services/equipmentHealth/timeline.ts) |
| 4. Evaluate | Check the tracker first, then each source. Attach evidence, a possible cause when supported, and a technician check. The most severe finding sets the vehicle status. | [Evaluator](../apps/dashboard/src/services/equipmentHealth/evaluate.ts) |
| 5. Present | Filter vehicles and expand a finding to inspect evidence, timestamps, units and last valid reports. | [React view](../apps/dashboard/src/views/EquipmentHealthView.tsx) |

**V03 illustrates why two clocks matter.** The last tracker heartbeat arrived at 08:59:50 UTC. The GPS receiver measured its last position at 08:54:58. A late upload cannot make that position current. A separate diagnostic at 08:59:34 reported two satellites. The suggested check is to try an open-sky fix and inspect the antenna connection. V08 has no comparable diagnostic, so the report says **Cause unknown**.

**V02 and V07 illustrate the role of the tracker.** V02 lost its shared connection. Five downstream devices become unobservable and retain their last valid reports. V07 still has a working tracker, so prolonged CAN loss and stale GPS generate separate findings. The CAN rule sets the overall priority to Critical.

## Reporting policy

These are adjustable test settings. The live prototype has separate timing rules. The fleet thresholds require validation against real reporting schedules before field use.

| Setting | Demo value |
| --- | --- |
| Expected periodic reporting while active | Every 60 s unless a source or mode overrides it. |
| Stale or missing threshold | At `>= 3 min` of expected silence. Stale has a previously valid sample. Missing means no valid report since monitoring began. The timer starts after any grace period. |
| Wake grace and sleeping tracker | 2 min grace on wake. A sleeping tracker in the sample policy still sends a heartbeat every 5 min, with stale at 15 min and Critical at 30 min. Other policies may explicitly permit silence in sleep. |
| Critical loss | At `>= 10 min` of active-mode loss on the required tracker or a source individually configured as critical on prolonged loss. A new reporting window starts after expected silence ends. |
| Example abnormal value | Three consecutive distinct fresh probe samples outside a fixture range of `5–80 cm`. Endpoints are included in range. An explicit source error follows its own rule. |
| Example GPS diagnostic freshness | A diagnostic collected within the last 2 min, while the tracker is reachable. For one demo rule, fewer than 4 satellites used supports investigating reception if positions are stale. |
| Gap trend | Compare two adjacent 60 min windows with at least 45 eligible reporting minutes each. Flag at least 3 new-window episodes, an increase of at least 2 episodes per eligible hour and at least twice the baseline rate when the baseline is nonzero. |

The active tracker continues at the same rate with ignition off until sleep is observed. When mode is unknown, the tracker uses the slower schedule and downstream expectations are unobservable. During confirmed sleep the demo permits silent downstream devices. A card reader reports readiness independently of card scans. An uninstalled camera is **Not configured**.

**Healthy** means there are no active findings. **Needs Attention** covers an incident or early warning without a critical finding. **Critical** requires an explicit escalation rule. These labels describe monitoring priority. They cannot establish vehicle safety or confirm a failed component.

## Counting gaps

One episode starts when an expected report is overdue. A valid report arriving exactly at the deadline prevents a zero-duration gap. Count the start once, even when a gap continues into the next window. Only include time when reporting was expected and observable. Divide the episode count by eligible hours before comparing rates.

| V06 window in UTC | Eligible minutes | Starts in UTC | Gaps per eligible hour |
| --- | ---: | --- | ---: |
| 07:00 to 08:00 | 60 | 07:20:58 | 1 |
| 08:00 to 09:00 | 60 | 08:08:58, 08:20:58, 08:32:58, 08:44:58 | 4 |

Each interval includes its start and excludes its end. V06 passes all warning thresholds. Its latest distance reading is just 14 seconds old, so the probe is **OK** while the vehicle still **Needs Attention**. The next step is to compare probe and tracker logs at those five times.

## Verification

From `apps/dashboard` with Node.js 24 and npm, run the following checks.

```sh
npm ci
npm run test:health
npm run lint
npm run build:review
```

Open `output/Equipment-Health.html`. The 15 focused tests cover [vehicle results and gap calculations](../apps/dashboard/tests/equipmentHealth.test.ts) and [policy and input validation](../apps/dashboard/tests/equipmentHealthContract.test.ts). They include buffered data, duplicate identities, the exact critical boundary, insufficient history, sleep and wake grace.

The [full workflow](../.github/workflows/checks.yml) also runs the rest of the dashboard suite, builds both dashboard modes, checks the separate Pi dashboard and runs Python tests. Local verification covered 34 dashboard tests including the 15 above, 10 bridge tests and 5 startup tests. The larger dashboard builds emit bundle-size warnings. This verification uses simulated or test inputs. No vehicle, phone or Pi needs to be connected.

## Rebuild the review ZIP

From the repository root, run `python scripts/package-review.py` with Python 3.11+, Node.js 24, npm and internet access. The [packaging script](../scripts/package-review.py) copies an explicit set of source files into a temporary folder, retains the dashboard’s locked dependencies, runs the focused tests and type check, and builds the offline report. It writes [Equipment-Health-Review.zip](../releases/Equipment-Health-Review.zip?raw=true) after these checks pass.

Extract the ZIP into a fresh folder. Open `Equipment-Health.html` offline and compare V02, V03 and V06 with the results above. To reproduce the build, run `npm ci`, `npm test` and `npm run build:review` in the extracted `source` folder.

When updating a release, check the brief and screenshot against the current scenarios. Stage the intended files, run `python scripts/update-package-manifest.py`, stage the regenerated index and manifest, then run `python scripts/verify-package.py`.
