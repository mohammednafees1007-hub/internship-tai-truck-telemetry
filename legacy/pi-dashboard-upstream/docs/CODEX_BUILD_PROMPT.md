# Codex implementation handoff

Paste the request below into a coding chat opened on this Nexmei repository. It is a build instruction, not a claim that the system already exists.

---

Build Nexmei incrementally in this existing repository using `docs/ARCHITECTURE.md` as the specification and `docs/AUDIT_AND_REUSE.md` as the reuse map. Read both completely before implementation. The owner explicitly requires maximum practical reuse of the existing Nexmei code. Do not scaffold a replacement dashboard, migrate to React/Next.js, redesign the theme, or replace working map/chart components. Preserve original upstream fixes and the Nexmei README.

The product serves one owner and one fleet with multiple trucks. Prioritize measured distance, driving behavior and fuel use. Keep raw evidence and show freshness/coverage. All Pi application software must be Python. Add a Python cloud backend and storage behind the existing HTML/CSS/JavaScript frontend. Use established libraries for MQTT, SQLite, HTTP, validation, PostgreSQL migrations and camera interfaces; do not implement custom network protocols or storage engines.

The Pi collects GPS, BNO085 IMU, DYP U02 fuel level, flow counters and RC522 card taps. It targets 100 telemetry messages/s online, retains each sensor's native timestamps/rate, buffers data offline and deletes buffered records only after cloud durable acknowledgement. Do not fake fresh GPS/fuel samples to meet 100 Hz. Cloud does trip detection, distance, fuel calibration/net flow, driving analysis and scoring. NFC identifies the driver only; there is no ignition interlock. Unidentified driving alerts appear only in the owner's web dashboard.

Remove TPMS and truck battery management from live scope. Keep ultrasonic fuel monitoring. Preserve one-way/round-trip and retrospective owner trip workflows, commercial/maintenance/other classification, driver sessions and durable alerts. Use simple evidence-based maintenance reminders, not random production predictions.

Camera AI is specifically on hold: the owner will upload updated code/model and explicitly ask for review. Until then implement only a disabled adapter/status and result schema if needed for plumbing. Do not start training, fetch a substitute model, deploy the failed pilot, save videos/images or claim drowsiness detection works. Future approved local camera inference saves metadata only and buffers it offline.

Proceed through the architecture's phases 0–8 and the applicable infrastructure/pilot checks. Phase 9 is deferred. Hardware-dependent checks may be blocked by unavailable devices; complete emulator/contracts and all independent software work and state what remains unverified. Do not mark simulated tests as hardware proof. Do not buy hardware or deploy to an unspecified cloud account.

At the start inspect repository instructions, current Git changes and latest code. Do not overwrite other people's work. Identify the current frontend provider/component interfaces and implement a thin live adapter first. Keep demo mode explicitly labeled and isolated. Use small commits where authorized, and explain which existing files were reused rather than claiming a wholesale rewrite is necessary.

Suggested additions, leaving existing frontend files in place:

```text
edge/nexmei_edge/              # Python acquisition, SQLite outbox, publisher
backend/nexmei_api/            # FastAPI, owner auth, REST/SSE
backend/nexmei_workers/        # ingestion, calculations, replay jobs
backend/migrations/           # PostgreSQL schema
shared/schemas/               # versioned messages, fixtures and units
js/telemetry-client.js         # small compatibility adapter
tests/{contracts,ingest,trips,fuel,behavior}/
deploy/{compose.yaml,broker/,proxy/,systemd/}
docs/{SETUP.md,VALIDATION.md,DECISIONS.md}
```

Exact filenames may follow existing conventions. Choose compatible supported versions from official documentation, pin them and record why. Put credentials only in ignored local environment files; provide safe `.env.example`. Configure missing hardware models via interfaces, not invented pinouts/protocol details. Keep threshold defaults and score-policy choices visible/versioned.

Required demonstrations before declaring the software increment complete:

1. Start the small local stack using documented commands; migrations and single-owner login work.
2. Python emulator sends real contract messages through ingestion to browser, with visible demo/emulator labels.
3. Disconnect/reconnect, duplicate frames, reboot, delayed uploads and clock changes do not double-count trips, fuel or driver scores.
4. Trip confirmation and retrospective split/merge recalculate metrics and preserve owner decisions.
5. Stationary GPS jitter, stale GPS, flow-counter reset, missing return sensor, slosh and missing driver produce correct unknown/quality states.
6. API outage never switches to silent fake data; owner names/device strings cannot inject HTML; live mutations require server authentication.
7. Browser navigation, maps, charts, vehicle switching, alerts and mobile layout still work after adapting the existing components.
8. Record measured ingestion/publisher rate, queue size, replay behavior and tests actually run. Hardware performance, camera validation and field accuracy remain pending until measured.

At completion provide changed-file summary, reuse summary, commands to run, test evidence, limitations and outstanding hardware decisions. Keep the audit and README synchronized with actual implementation. Never label the entire system production-ready just because unit tests pass.

---

This handoff does not authorize creation of another Codex chat automatically; the owner can paste it into the desired chat when ready.

