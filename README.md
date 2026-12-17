# Fleet equipment health monitor

**TAI internship project · Mohammed Nafees H**

A truck’s GPS position stops updating. Should the technician check the GPS receiver, the tracker that carries its data, or the vehicle’s sleep settings? This dashboard compares reports from each device, shows the evidence behind an alert and suggests what to check next.

[**Download the review ZIP**](releases/Equipment-Health-Review.zip?raw=true) · [Read the two-page brief](docs/Equipment-Health-Brief.pdf) · [Inspect the evaluation rules](docs/IMPLEMENTATION_PLAN.md)

## Try it without installing anything

Extract the ZIP and open **`Equipment-Health.html`** in a browser. The interactive report runs offline. It includes ten simulated vehicles evaluated at **09:00 UTC on 8 December 2026**. No login, hardware, server or API key is needed.

| Healthy | Needs Attention | Critical |
| --- | --- | --- |
| **2** · V01, V09 | **6** · V03, V04, V05, V06, V08, V10 | **2** · V02, V07 |

![Equipment Health showing V03 with stale GPS, two satellites and a suggested open-sky check](docs/assets/equipment-health.png)

### Three checks to try

1. **Compare V03 and V08.** V03’s last GPS fix is over five minutes old. A recent diagnostic shows only two satellites, so the report suggests checking reception. V08 has no diagnostic to support a guess and displays **Cause unknown**.
2. **Select Critical, then V02.** The tracker’s last heartbeat arrived 12 minutes ago. The report opens one incident and marks the five devices behind it **Unobservable**. Their last valid readings remain visible.
3. **Return to All vehicles and select V06.** The probe is reporting again. It had one reporting gap in the first hour and four in the second. The early warning remains visible even though its current state is **OK**.

Select any finding to expand its evidence and next check. On a phone, use the **Vehicle** menu. [See all ten expected results and how they were verified](docs/IMPLEMENTATION_PLAN.md#scenario-results).

## Run from source

Use **Node.js 24** and npm. From the root of this repository, run the following commands. Only the dependency install needs internet access.

```sh
cd apps/dashboard
npm ci
npm run test:health
npm run build:review
```

Open `apps/dashboard/output/Equipment-Health.html`. The focused suite runs 15 tests, including the expected state of every source on all ten vehicles. Run `npm test` for the full dashboard suite and `npm run lint` for the TypeScript check.

To see the report inside the larger synthetic dashboard, run `npm run build:synthetic` followed by `node scripts/synthetic-server.cjs` from `apps/dashboard`. Open [Equipment Health on port 3001](http://127.0.0.1:3001/truck-tracking/?view=equipment-health). Stop the local server with Ctrl+C. The Windows start scripts are for the separate hardware prototype.

## What the internship added

The earlier [Integrated Truck Telemetry prototype](PROTOTYPE.md) connects a single vehicle’s hardware to a dashboard. The internship work adds a TypeScript evaluator, simulated reporting histories, early warnings and a React report. It checks the tracker, GPS, the vehicle data network (CAN), the motion sensor, the ultrasonic probe and the card reader independently.

| Review question | Where to look |
| --- | --- |
| What was requested, and what data existed? | [Requirements and source audit](docs/INTERNSHIP_REQUIREMENTS.md) |
| How are operating modes, time and evidence handled? | [Rules and worked examples](docs/IMPLEMENTATION_PLAN.md) |
| Where can I change the scenarios and limits? | [Test data and policy](apps/dashboard/src/services/equipmentHealth/demoFixture.ts) |
| How does the code reach a decision? | [Time windows](apps/dashboard/src/services/equipmentHealth/timeline.ts) · [Evaluator](apps/dashboard/src/services/equipmentHealth/evaluate.ts) · [Report](apps/dashboard/src/views/EquipmentHealthView.tsx) |
| What was tested? | [Scenario tests](apps/dashboard/tests/equipmentHealth.test.ts) · [Input and policy tests](apps/dashboard/tests/equipmentHealthContract.test.ts) · [Build checks](.github/workflows/checks.yml) |

**Scope.** All fleet readings, outages and diagnostics here are simulated. The live prototype lacks CAN acquisition, satellite counts and the fleet histories used in this exercise. Thresholds are illustrative. Critical sets investigation priority. Field validation and fault confirmation require real equipment.

[Documentation index](docs/README.md) · [Original team project and attribution](PROTOTYPE.md#project-learning-and-attribution) · [Third-party notices](THIRD_PARTY_NOTICES.md)
