# Dashboard integration pending access

Terminal Git clone required credentials, but the connected GitHub app provided
access. Fetched nexmei revision dc1ec65fb643e0c17a55c21621ae1d9a737d6a07 into
`../dashboard`; original files preserved in `../dashboard.upstream`. No remote
changes were pushed. The existing layout, styles, maps and supported charts are
reused with targeted live adapters and unavailable-state handling. Unsupported
TPMS, battery and maintenance pages show explicit unavailable cards.

Open http://192.168.29.243:8765/dashboard/. Existing dashboard login UI is retained
(user role: user / user123; admin role: admin / admin123). These are upstream
client-side demo credentials, not backend authentication. Login does not gate
ESP32, sensor services or RFID collection. Live mode is default; ?mode=demo is
explicitly labeled and is the only way to start the existing simulation engine.

`dashboard/js/live.js` maps the minimal contracts to the existing native model.
The app renders at up to 10 Hz while ingesting the 50 Hz stream. /ws/sensors is
same origin; /ws/fatigue is a separate service on port 8766. Local origins are
configured explicitly. Before sensor data arrives, all measurements remain null
and widgets show unavailable marks. Disconnects hide current numeric data; no
fallback to simulation occurs. Static map/chart/3D JavaScript dependencies are
vendored locally; map tiles/fonts/icons may still require internet.

All nine sidebar views were exercised in headless Chromium with no JavaScript
errors. Browser evidence and screenshot are in build/browser-check.json and
docs/dashboard-live.png. Real ESP32 sequence/boot metadata reaches the live client;
no sensor reading or Android fix has yet been observed, so visible actual
measurement tracing remains pending hardware/phone setup.

`deriveSnapshot` provides sensor-frame ZYX Euler, raw water distance, optional
rad/s → degrees/s, and configured UID lookup. It does not fill legacy UI fields
with fake zeroes. Echo conversion uses 343 m/s at nominal room temperature,
round trip divided by two; actual module mode remains unverified. Water depth,
percent and volume stay null until geometry/calibration is implemented and tested.
Mounting rotation remains unconfigured; Euler output is explicitly sensor-frame.

`SessionRoute` rejects duplicate/non-increasing GPS measurement times, accuracy
worse than 50m, steps faster than 60m/s, gaps over 5s and movement no larger than
the greater endpoint uncertainty. These are configurable engineering rules to
move into the actual app settings when bindings are available, not validated
vehicle thresholds. History is bounded to 3,600 points and session-scoped.
It breaks segments across missing/stale points; it never invents an interpolated
speed. Stationary time is not engine idle time.

RFID identifies the last scanned driver only. No card is required to operate.
Unknown UID maps to Unknown driver. No shifts, geofences, safety score or trip
boundaries are inferred. Fatigue measurements have their own freshness; they are
never inserted into the non-camera input stream.

A hosted HTTPS dashboard cannot simply consume a LAN ws:// endpoint. Provide a
reachable HTTPS/WSS reverse proxy or run the existing dashboard locally for
commissioning; choosing its deployment host is still pending. Do not disable
browser security or expose unrelated Pi ports.
