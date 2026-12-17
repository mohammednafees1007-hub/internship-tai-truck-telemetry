# Fleet equipment health monitor

**Mohammed Nafees H · TAI internship**

Extract the review ZIP and open **Equipment-Health.html** in Chrome or Edge. No installation, sign-in or internet connection is needed to view the report. **Equipment-Health-Brief.pdf** explains the results if your device blocks local HTML.

## Try the report

- **V03** opens first. The tracker is online, but the last GPS fix is old. See why the two-satellite reading makes reception worth investigating.
- Select **Critical**, then **V02**. A single tracker outage makes five devices unobservable.
- Return to **All vehicles** and choose **V06**. The probe is reporting again, yet its hourly gaps have risen from one to four.
- Compare **V08** with **V03**. Without an independent diagnostic, V08 correctly shows **Cause unknown**.

Use the Vehicle menu on narrow screens. Expand a finding to see the evidence and next check. The ten simulated histories are frozen at 09:00 UTC on 8 December 2026. The expected totals are 2 Healthy, 6 Needs Attention and 2 Critical. These are monitoring priorities based on test thresholds.

## Optional source review

With Node.js 24 and npm installed, open a terminal in the extracted ZIP's `source` folder. Internet access is needed to install dependencies.

```sh
npm ci
npm test
npm run lint
npm run build:review
```

The 15 tests check scenario results, timing, fault evidence and warning thresholds. Open `output/Equipment-Health.html` to view the rebuilt demo.

- `src/services/equipmentHealth/demoFixture.ts` defines test inputs, limits and the clock.
- `contract.ts` validates inputs, `timeline.ts` counts gaps and `evaluate.ts` assigns status and evidence.
- `src/views/EquipmentHealthView.tsx` presents the results. The `review` folder builds the offline version.
- `tests` contains the scenario and input checks.

The internship builds on the earlier Integrated Truck Telemetry team prototype. This package includes the simulated equipment report only. React, React DOM, Scheduler, Lucide and Tailwind CSS notices are embedded in the HTML source.
