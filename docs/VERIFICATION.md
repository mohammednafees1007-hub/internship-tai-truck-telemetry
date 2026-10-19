# Laptop verification — 18 October 2026 (IST)

## Result

The laptop serves the original GitHub dashboard, authenticated GPS relay, supplied APK, private pairing and Pi telemetry endpoints at `/truck-tracking/`. **Real Android mobile-data fixes reached this laptop. The controlled single-phone screen-off test passed for over two minutes.** The Raspberry Pi bridge is now **installed and running**, after the user authorized password-based SSH. Real ultrasonic readings and UID `229D3000` reach the laptop, and the registered name is `ganash`. Phone relay sequence **621** was accepted into the Pi gateway and acknowledged by the relay. GPS later became stale because the phone reported no fresh fix. A fresh position rendered in the browser, physical IMU motion (currently initialization failed), new RFID taps and camera face/no-face tests remain pending. Existing Pi acquisition services, firmware, GPIO and model files were not modified; the camera stayed stopped.

Original upstream revision checked with `git ls-remote` and cloned: `2315005f96ce87cf875126a14cfcd2c03fc1c9f4`. This was a fresh separate checkout. Synced `sources/` files and previous checkouts were not modified. `src/main.tsx` still imports the original `App.tsx`; no PiDashboard replacement exists in the active entry. The original navigation, views, cards, charts, dark styling and branding remain. Changes correct live data paths, unavailable states and misleading sample labels. Map attribution and the OSM-compatible referrer policy were corrected after a visible tile-access error; the saved final map screenshot renders correctly.

## Actual test URLs

- Dashboard: https://expenditure-thriller-had-nsw.trycloudflare.com/truck-tracking/
- Local: http://localhost:3000/truck-tracking/
- APK: https://expenditure-thriller-had-nsw.trycloudflare.com/truck-tracking/pi-gps/PiGPS.apk
- Phone endpoint: https://expenditure-thriller-had-nsw.trycloudflare.com/truck-tracking/pi-gps/ingest.php
- Pi relay base: https://expenditure-thriller-had-nsw.trycloudflare.com/truck-tracking/pi-gps
- Pi telemetry: https://expenditure-thriller-had-nsw.trycloudflare.com/truck-tracking/api/pi/telemetry

The printed temporary origin was read from the running tunnel, verified through HTTPS, and saved as PUBLIC_ORIGIN. Its hostname changes when the tunnel restarts. Keep the laptop and tunnel awake and online. Browser password is only in `.private/ACCESS.md`; phone QR and scoped Pi configuration are private files, excluded from Git. No private key appears in this document or the source-only Pi ZIP.

## Environment and commands

Microsoft Windows 11 Home, 64-bit, version `10.0.26300`; Node `v24.19.0`; local npm `11.6.2`; Python `3.13.2`; Express `4.22.3`; React `19.3.0`; Vite `6.4.4`; cloudflared `2026.10.1` (official Cloudflare release). Bridge test virtual environment: httpx `0.28.1`, websockets `15.0.1`.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run.ps1
node node_modules/typescript/bin/tsc --noEmit
node node_modules/tsx/dist/cli.mjs --test tests/*.test.ts
.tools/bridge-test-venv/Scripts/python.exe -m unittest discover -s pi_bridge -p test_bridge.py -v
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/restart-server.ps1
git diff --check
```

Setup/start and backend restart were exercised on this laptop. A native dependency was initially locked by the baseline development server; closing that server and rerunning setup succeeded. Restart retained live relay state and existing browser sessions. The production build succeeds with the upstream large-bundle warning. No Python inference supervisor, webcam acquisition or ESP32 Wi-Fi firmware was started.

## Software and public access checks passed

- Five Node test groups cover strict GPS fields/types/ranges/calendar/timezone/future timestamps; old/conflicting fixes; exact duplicates; latest-only persistence; stream/sequence/monotonic ACKs including an ACK for N after N+1; canonical units; quaternion conversion; nullable unmeasured values; registered UID mapping; source staleness despite heartbeats and Pi/laptop clock offset; scoped machine auth; browser sessions and same-origin writes; closed legacy ingest/toggle paths; retired bridge boots and restart persistence.
- Nine Python tests cover valid Pi receipts; 409 and malformed/non-200 receipts never ACK; duplicate verification against the actual held Pi fix; mismatched duplicates; ACK failure; source silence; invalid camera startup not poisoning sensor uploads; rejecting insecure or credential-bearing remote URLs. Fixtures use temporary stores, never the live store.
- Real public HTTPS requests: unauthorized Pi/latest, history, camera, setup and QR return **401**. Root `/api/gps`, `/.env` and `/.private/data/relay.json` return **404**. Browser login returns **302** with **Secure**, **HttpOnly**, **SameSite=Strict** session cookie. Authenticated `/truck-tracking/fleet` reload and built JS/CSS assets return **200**, with correct content types. Private QR returns **200 image/png**. Machine auth returns JSON and does not redirect to login HTML.
- Publicly downloaded APK SHA256 matches the supplied checksum: `2edf8e4b74f8d9cd63fa5cb6e90bbc82f10ab944a7b956ec26e56a71f05cf6c1` (20,877 bytes).
- Actual configured phone/device/reader/password/session secrets were scanned against generated browser JS/CSS: **zero matches**. `.env`, `.private` and real Pi config are Git-ignored.
- Browser verified original dashboard, map, Live Intelligence, Vehicle Sensors and Driver Monitoring. The original camera view shows Pi instructions and unavailable results; it does not mount the laptop webcam component in live mode. Live sensor cards no longer show sample John Doe, 68 km/h, fabricated fuel volume or 100 Hz claims.

## Real phone evidence

The user installed the supplied APK, paired it with the actual temporary endpoint, and confirmed **Wi-Fi OFF / mobile data ON**. The server received hundreds of fresh strict four-field GPS fixes. Reported accuracy varied with the phone/GPS conditions; examples were 8.5 m, 4.4 m, and about 1.9 m. Accuracy is the phone's reported radius, not independently established positioning error. No route history was enabled.

The user initially reported using two phones roughly 50 km apart. Both used the same single-source stream, so the first screen-off observation was **inconclusive**. That first 135-second observation contained only an 86-second source-time span and later became stale. It is not evidence of a specific battery-restriction failure. The user chose one source and confirmed the other phone stopped before the controlled repeat.

**Controlled one-phone screen-off observation:** user confirmed one sharing phone on mobile data and locking its screen. Observed from `2026-10-18T13:15:37.541Z` to `13:17:52.784Z` (18:45:37–18:47:52 IST):

| Measurement | Observed |
|---|---:|
| Observation duration | 135.243 seconds |
| Relay sequence | 338 → 473 (+135) |
| Phone source-time span | 135 seconds |
| Laptop receipt-time span | 135.017 seconds |
| Accepted-fix cadence over this window | approximately 1 Hz |
| Unique latest fixes sampled by the observer | 134 (observer polls independently) |
| Source-to-laptop delay, median | 2.870 seconds |
| Source-to-laptop delay, 95th percentile | 2.923 seconds |
| Pi acknowledgement | null — bridge not installed |

Timing includes phone/laptop clock uncertainty and is **not** pure network latency. Coordinates were omitted from saved verification metadata and screenshots; only latest relay state retains them. Raw per-source Pi measurements, IMU/ultrasonic rates and phone-to-Pi end-to-end delay are not yet measured. Bridge target 10 Hz and browser target 2 Hz are labelled separately from source acquisition.

## Remaining physical acceptance

- **Phone Stop/staleness passed:** user confirmed Stop. From 13:20:30.963Z to 13:20:51.144Z, relay sequence remained 610, including the final ten independent observations. Source age increased from 24.965 to 45.144 seconds; the original Live Intelligence view visibly showed STALE / sharing stopped or phone offline. Final accepted source time was 13:20:06.000Z. No automatic tracking restart occurred.
- Compare one phone's position with a known approximate real location and accuracy circle; the two-phone distance statement is not independent validation of either fix.
- **Pi installation passed:** bridge uploaded over verified SSH/SFTP to `/home/nafees/truck-laptop-bridge`; private config mode `600`; isolated virtual environment; separate active systemd user service. No old GPS relay worker was running. Bridge boot auto-start remains disabled. The nine bridge tests also passed on the Pi itself.
- **Actual Pi counters/rates observed:** in a 12.132-second window, bridge upload 8.820 Hz, gateway snapshots 49.951 Hz, USB serial about 50.000 Hz and ultrasonic source 9.997 Hz. Echo changed from 1,629 to 2,761 μs (estimated distance 27.94 to 47.35 cm); no controlled physical-target movement was claimed. UID `229D3000` and RFID event sequence 1 remained stable, mapping to `ganash`. New taps/unknown cards and controlled target movement still need physical action. **IMU fault:** the gateway reports disconnected, current report counters null, `imu_init_ok:false` and `imu_reports_enabled:false`. Historical 50 Hz IMU rates are not treated as current readings.
- Start the Pi camera only by user action; verify preview, face/no-face, stopped/stale states and independent camera failure in the original monitoring view.
- **Pi receipt and ACK verified:** sequence 621, phone source `2026-10-18T14:00:29.721Z`, laptop relay receipt `14:00:32.475Z`, Pi gateway receipt `14:00:30.699Z` (different clock), relay ACK `14:00:33.173Z`. Matching source/sequence identifies the same fix. Laptop relay receipt → ACK is 0.698 seconds on one clock; cross-device source-to-Pi arithmetic is not pure latency. The retained measurement time was unchanged by duplicate receipt after bridge restart. At later observation the phone said no fresh fix, so the dashboard correctly withheld stale GPS coordinates. Fresh browser-position verification is still pending.
- **Bridge interruption/recovery passed:** stopped only the new bridge; gateway remained active. Authenticated laptop API reported transport disconnected, ultrasonic disconnected and distance null. Restart produced a new bridge boot ID with current gateway snapshots, transport connected and real distance again; no stale backlog replay. Actual Pi network outage remains untested.
- Production hosting capabilities, deployment and DNS changes remain out of scope for this laptop test. `DOMAIN_MIGRATION.md` describes the later subpath migration without altering the existing website.

## Saved visual evidence

- `output/playwright/original.png`: original upstream dashboard before integration (narrow viewport).
- `output/playwright/integrated-overview.png`: original layout retained; live prototype and missing Pi state; map tiles render (desktop viewport).
- `output/playwright/pi-camera-unavailable.png`: original driver-monitoring view with Pi camera instructions and honest unavailable state.
- `output/playwright/real-phone-relay.png`: real phone source/relay timestamps in the original Live Intelligence view; Pi confirmation pending.
- `output/playwright/phone-stopped-stale.png`: user-confirmed Stop, unchanged source time and visible stale state.
- `output/playwright/pi-live-readings.png`: actual connected Pi, ultrasonic pulse, registered UID/name and relay ACK; IMU fault and stale phone fix remain explicit.

Screenshots intentionally exclude the private pairing page and keys. Different viewport sizes mean these are structural/visual checks, not a pixel-identical image comparison.


## Pi follow-up deployment and clock handling

After authorized SSH access, the existing gateway was active, camera inactive/disabled, Pi-only dashboard active and unchanged. The new outbound bridge runs independently. Existing SSH host identity was checked; credentials were not saved in the project, configuration or notes.

The Pi and laptop clocks showed an offset. Freshness now compares source timestamps to bridge transmit time **within the Pi clock domain**, then ages transport since laptop receipt. Absolute source, relay and Pi timestamps are retained for inspection; unknown one-way transit and clock uncertainty are not relabelled as measured network latency. Tests cover stale held sources despite bridge heartbeats and source failure status preservation. Current failed IMU rates are masked in the presentation rather than displaying historical 50 Hz averages as live.

Pi stop/restart and laptop backend restart were exercised with persistent stream/ACK state. The camera was never started, and neither commissioned firmware nor hardware configuration was changed. Evidence files under `.private` omit GPS coordinates: `pi-live-evidence.json`, `pi-disconnect-evidence.json`, `pi-reconnect-evidence.json`, and `gps-end-to-end-evidence.json`.

Final follow-up observation: the phone explicitly reported "Waiting for a fresh GPS fix / no fresh GPS". A two-minute watch found no new dashboard-ready GPS coordinate after the accepted/ACKed sequence 621. This is retained as pending physical GPS reception; the laptop does not substitute a mock position or repeat an old fix as fresh. The original Live Intelligence view was visibly checked with Pi connected, UID/name and real changing ultrasonic readings.


## Operational navigation revision — 2026-10-18

At the user's request, removed Live Intelligence and Vehicle Sensors from navigation. Kept the original Dashboard, Fleet Management, Drivers, Geofencing, Driver Monitoring, Fuel Analysis and Notifications pages, with one Advanced Settings page for incoming source health, processing details, raw canonical data, GPS confirmation and preferences.

Real Pi readings now populate operational cards and fleet columns. The driver roster displays the observed RFID scan time; identification never implies ignition or an authenticated driving session. Failed/stale IMU, GPS and camera data remain unavailable. The real last GPS position can remain on the map with an explicit stale status, but cannot trigger geofencing.

Fuel Analysis uses only the measured distance buffer from the current browser session. No generated live fuel history, volume, percentage, speed, ignition, consumption or theft readings. Manual refueling ledger entries remain separate from sensor measurements. Live pages hide serial simulator controls and laptop camera simulation. Laptop ONNX initialization is disabled in live mode.

Geofence polygons/circles and planned route corridors evaluate only fresh GPS fixes assigned to that vehicle. Initial observation establishes a baseline; later enter/exit/deviation changes create notifications. Source health changes require five seconds of stable state before notifications. Operations configuration, recent alert history and manual ledger records save to the laptop, preserving other settings. Current prototype evaluation runs while the dashboard is open; continuous unattended alert processing and external email delivery are not implemented.

Validation: TypeScript check and production build passed. Seven Node test groups passed, including freshness/null handling, circle/polygon/route calculations, stale GPS exclusion, settings merge and persistence across server restart. Browser verified the new navigation, real 20.5 cm probe readings, RFID ganash / 229D3000, stale GPS handling, preserved driver monitoring and saved notification history. Pi IMU remains disconnected and camera remains off. Fresh geofence transitions were verified with isolated test inputs, not a real vehicle boundary crossing.


## SSH hardware recovery — 18 October 2026, 20:07 IST

User explicitly requested connecting all sensors and camera over Pi SSH. Camera service was inactive/disabled; started and enabled prototype-camera.service. The actual IMX708 wide camera produces frames at about 5 Hz and currently reports no_face because its view is the ceiling. No face or fatigue measurements are fabricated.

Found and fixed JPEG bridge failure: httpx AsyncClient was passed a bytearray, causing RuntimeError during camera upload. Convert the bounded JPEG to immutable bytes. Added a regression test and verified all 10 Python bridge tests on both Windows and Pi. Deployed the fix and restarted the bridge. Laptop authenticated JPEG endpoint returned HTTP 200 with a real 14 KB image, and browser preview displayed the live Pi frame. Enabled truck-laptop-bridge.service at boot; user linger is already enabled.

IMU: ESP32 responds at I2C 0x4A, 0x4B NACKs, SDA/SCL idle high; imu_init_attempted=true, imu_init_ok=false, imu_reports_enabled=false. A controlled ESP32 RTS reset and gateway restart did not restore initialization. No firmware, pin map or wiring was changed. Requested the user power off ESP32 USB for 10 seconds and reconnect, keeping Pi powered, then scan RFID again. RFID reader reports version 0x92 and is ready but its retained card was cleared by reset; another physical scan is needed. Ultrasonic still provides about 20.5 cm at about 10 Hz; gateway snapshots are about 50 Hz. GPS remains waiting for a fresh phone fix (last phone source fix 19:50:21 IST). These remaining physical/phone checks are pending user action.


2026-10-18 20:33 IST: User fully power-cycled ESP32 and rescanned RFID. SSH confirmed imu_init_ok=true and imu_reports_enabled=true; fresh linear/gyro/quaternion values changed across three samples, with source counters advancing approximately 50 per second. RFID UID 229D3000 was received at Pi source timestamp 2026-10-18T15:02:59.552Z. Camera remains active/no_face with JPEG HTTP 200. Phone GPS remains stale.


## Truck Dynamics and repository handoff

Added Truck Dynamics navigation with an actual perspective-projected 3D truck mesh, using the fresh canonical BNO085 quaternion. Supports current-pose display reference, source reference, camera view angle, source timestamps and numeric IMU values. Rejects invalid quaternions, holds a last valid pose when stale, and labels the initial reference model when no fresh pose has arrived. No fabricated translation or IMU-derived vehicle speed. Pure tests cover normalization, 90-degree rotations, axis mapping, reference cancellation and equivalent quaternion signs. All ten Node test groups, TypeScript and production build pass.

Browser inspected the model and correct waiting/reference state. At this check the Pi IMU had failed initialization again, so live physical rotation could not be verified this turn; earlier 50 Hz real acquisition was verified separately. This is an outstanding hardware reliability issue. Other Pi sources remain separate from the rendering code.

Prepared source-only repository layout with current Pi sources exported read-only over SSH, bridge code and dashboard code; no GitHub repository was created or pushed. Added cPanel Passenger startup template and account-specific deployment checklist; cPanel deployment is not verified or performed. Main website/DNS unchanged.


## PHP-only cPanel conversion and dynamics recovery

User selected a PHP backend to retain existing cPanel and /truck-tracking/. Implemented PHP 8.1+ receiving routes matching the Node reference: scoped keys, HMAC browser sessions, bounded JSON/JPEG input, GPS source ordering and monotonic ACK, Pi boot/sequence anti replay, canonical units/freshness, private driver/settings persistence, source timestamps and private pairing setup. Native file flock serializes operations; atomic replacement avoids partial JSON/JPEG writes. Authentication protects static frontend routes through .htaccess. Configuration, state and latest camera frame are outside the public document root.

Installed an official checksum-verified PHP 8.5.11 runtime privately for local tests. Two PHP test groups passed: HTTP/API authentication/validation/persistence/restart/retired boots/camera/stale-state parity against the Node adapter, plus eight concurrent processes performing 200 non-lost transactions and rollback of a failed transaction. PHP syntax checks pass. Shared-host Apache routing, permissions, HTTPS and actual account quotas remain untested.

The user power-cycled ESP32/IMU again. SSH confirmed real 50 Hz counters; the browser showed IMU live, measured roll/pitch/yaw and the 3D truck driven by its valid quaternion. Intermittent hardware initialization failure remains a reliability issue; no firmware or pin changes were made. The separate PHP local preview accepted 527 mirrored real Pi packets and 132 real JPEG uploads. Browser verified fresh IMU values and 3D rendering against PHP. This used the current test credentials and did not change Pi or phone destinations. The temporary mirror ends automatically and is not a production service.

Production config/QR were generated privately with NEW keys, separate from the laptop test keys. The public cPanel release contains no active configuration. Hosting deployment, private state migration, Pi endpoint switch and phone re-pairing have not been performed. PHP and source packages are prepared for review/upload; GitHub remains untouched.


## Galaxy hotspot preparation — 19 October 2026

User explicitly authorized saving Galaxy hotspot credentials on Pi/laptop for a college demo. Saved system-wide Pi NetworkManager profile for exact SSID Galaxy using D-Bus, persistent PSK flags 0, autoconnect yes, priority 100, retry forever, DHCP and Wi-Fi power saving disabled for that profile. Existing home profiles were preserved. Saved Windows current-user Galaxy profile through the native WLAN API with automatic connection and highest preference. Credentials were entered through hidden prompts and stored only by the operating systems; no plaintext Wi-Fi password was put in project source or logs. Existing unrelated profile Galaxy-with-trailing-space was left intact.

Verified saved profile properties on both systems. Galaxy did not appear in scans; a Windows connect attempt returned network unavailable, while the Pi remained on home Wi-Fi. User confirmed hotspot on/2.4 GHz/visible; physical proximity is awaiting confirmation. Successful hotspot authentication, DHCP, mobile internet and reconnect cannot yet be claimed. The GPS phone is another phone; its saved Wi-Fi setup requires user action on Android.

Prepared Start-College-Demo.cmd and supporting scripts to start the laptop endpoint, synchronize the Pi bridge using pinned SSH identity even after DHCP changes, and open current private phone QR. Smoke-tested the launcher on the current home network: new temporary origin generated, Pi bridge restarted using it, laptop received real IMU/ultrasonic/camera data. nafees.local resolved on the home network. Current temporary origin is private operational state, not a permanent domain. Phone re-pairing/Start still requires the user until hosted PHP cutover. No cPanel deployment or production keys were changed.

## Organized GitHub source import — 19 October 2026

The complete separate repository includes freshly exported Pi/Android/firmware/camera source, the laptop dashboard/PHP source, original system definition, APK and models. Local checks in the organized copy passed: 10 dashboard tests, TypeScript validation, 10 bridge tests, and 2 PHP contract/concurrency tests. Python source syntax and APK SHA256 were checked. No fresh APK rebuild, firmware flash, cPanel cutover or new hardware reliability claim is implied by source publication. The Pi export did not modify running services.
