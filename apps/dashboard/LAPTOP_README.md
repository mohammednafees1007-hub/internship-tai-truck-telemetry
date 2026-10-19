# Laptop dashboard and phone GPS test server

Based on original `dganeshsci-commits/truck-telemetry` revision `2315005f96ce87cf875126a14cfcd2c03fc1c9f4`. The original `src/App.tsx`, navigation and views remain active. No PiDashboard replacement is used. This copy is separate from synced project sources and existing checkouts.

Double-click `Setup-Laptop.cmd`, `Start-Laptop.cmd`, or `Stop-Laptop.cmd`. The scripts use an installed Node or the existing bundled Codex Node runtime on this laptop. From PowerShell in this folder:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stop.ps1
```

Setup uses the available Node LTS, installs locked dependencies, builds the app, runs isolated tests, generates distinct random keys once, and downloads the Windows x64 tunnel binary from Cloudflare's official GitHub release. Close any dev server before setup so Windows can replace loaded native dependencies. Run and stop launch/stop only the processes recorded by this project. Stop verifies their recorded creation times to avoid stopping a reused process ID.

Local dashboard: `http://localhost:3000/truck-tracking/`. Browser password is in `.private/ACCESS.md`. The server binds only to loopback; the tunnel provides internet reachability. PORT in `.env` can override 3000. Source builds use Vite base `/truck-tracking/`; build again when changing that prefix. All production requests use the shared base-path helper and same-origin HTTPS.

`run.ps1` prints the actual public URL after the protected server starts, stores PUBLIC_ORIGIN, restarts the backend to load it, and writes private phone and Pi configuration. It creates a new temporary hostname each run. If the tunnel's own origin request fails transiently, inspect `.private/tunnel.log` and verify the public health endpoint before using the phone. No interactive email access gate is used on machine endpoints.

Open `.private/PHONE_PAIRING.html` locally. Download the APK on the phone using the public APK URL, then scan the private QR on the laptop (or open its private link on the phone) and tap Pair installed app. The token travels in the URL fragment, is cleared on the setup page, and is not in public HTML or server access-log queries. Pairing does not start tracking. Enable precise GPS and notifications, turn PHONE WI-FI OFF, and explicitly press Start outdoors. Use the foreground notification Stop action afterward. Use one phone per test stream. Two phones paired with the same key overwrite the same latest fix and can create jumps; stop the other phone before testing. No route history is recorded. Keep private QR/config/password files out of screenshots, chat and GitHub.

Live mode uses one real prototype and null/unavailable for unmeasured speed, ignition, fuel volume, satellite count, host metrics and camera results. `?mode=demo` is an explicit simulated sample fleet. To test sensor/camera demo controls, use that separate mode; those controls cannot substitute data into live mode. GPS remains unavailable in the live map until Pi acceptance is reflected in Pi telemetry. Live Vehicle Intelligence shows relay receipt, Pi receipt, ACK and source-time evidence. No-face is unavailable for fatigue results. Ultrasonic uses echo_us × 0.343 / 2 for estimated mm only, assuming 343 m/s. It is not a calibrated fuel sensor.

Install the bridge using `PI_AGENT_HANDOFF.md`. The APK and laptop do not create SSH access to the Pi. The original ESP32 Wi-Fi firmware and laptop inference supervisor are not used. The laptop never reads Pi USB serial or requests webcam access in live mode.

The laptop and tunnel must stay awake and online. Plug in power and use your normal Windows power settings to prevent sleep during tests. The scripts do not change sleep settings automatically and do not start at Windows boot. Close the public test when finished with stop.ps1. Stop sharing explicitly on the phone too.

Private state is latest-only in `.private/data/`: relay sequence/stream and ACK, last raw canonical Pi envelope/boot sequence, driver registrations, and settings. Driver registration from the original view persists server-side. Sensor presentation settings are also synchronized with the backend. Protect this folder using normal Windows account permissions. Back it up privately before clearing it; clearing only one half of a running relay/bridge can change stream identity. No silent route-history retention is enabled.

Fixture tests use temporary directories, never `.private/data`. `VERIFICATION.md` distinguishes software tests from real-device acceptance checks. The large upstream ONNX/browser bundle remains a build-size warning; Pi live mode never initializes it.

Official tunnel documentation: https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/ . Quick Tunnels are temporary and do not support SSE, so this build uses non-overlapping bounded polling.


Operational pages now receive real readings directly. Advanced Settings contains source diagnostics and preferences. Fuel volumes require calibration; stale GPS cannot trigger geofences. See VERIFICATION.md for current limitations.


College demo: Galaxy is saved on this laptop and the configured Pi. Use Start-College-Demo.cmd to start the temporary laptop endpoint and synchronize the Pi bridge without assuming its hotspot IP stays the same. The GPS phone must join Galaxy and scan the current private QR once after a new temporary address is created. See docs/COLLEGE_DEMO.md.
