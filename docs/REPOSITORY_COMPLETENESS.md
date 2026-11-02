# Source completeness and refresh status â€” 2 November 2026

| Component | Included actual files | Current refresh |
|---|---|---|
| Operational laptop dashboard | `apps/dashboard/src`, Node backend, PHP backend, scripts, tests | Local newer camera freshness fixes copied into repository |
| Android GPS sender | `apps/android-gps`, `releases/android/PiGPS.apk` | Previously imported source and signed APK retained |
| ESP32 | `devices/pi/prototype/firmware/esp32_sensor_hub` | Previously collected actual firmware source retained; no claim of reading current flashed binary |
| Pi gateway/camera/services | `devices/pi/prototype`, `devices/pi/bridge`, `deployment/pi/installed-units` | Previously collected source retained; Pi unreachable during this refresh |
| Pi dashboards | `devices/pi/dashboard`, `devices/pi/dashboard-new`, legacy snapshot | Full source retained, not upstream links |
| Camera inference | `third_party/fatigue-engine` including models | Previously collected implementation retained |
| Specification and documentation | `SYSTEM_DEFINITION.md`, `docs/`, file index and source hashes | New hosting/data-flow/change guides added |
| cPanel live private config/custom headers | Examples/reference source plus deployment guide | Secrets deliberately excluded; installed Jameel changes not freshly exported |

The Pi at its last known address did not accept a connection during this update. Therefore this repository is complete for the saved project source snapshot, but a byte-for-byte match with current Pi files cannot be asserted. Use `PI_REFRESH_PROMPT.md` when the Pi is available to reconcile any subsequent changes. No service start/stop or firmware flash was needed for documentation.

Installed dependencies, OS image, SDKs, caches, logs, recordings, live GPS records, private credentials and signing keys are intentionally not versioned. Restore dependencies with the provided requirements/package locks and private configuration examples. Generated website builds are available through Actions artifacts rather than storing Node environments in Git.

## Checks performed for this commit

- 17 dashboard/PHP tests passed, including PHP concurrent storage and freshness contracts.
- TypeScript check and `/trk-tracking` production Vite build passed.
- 10 Pi bridge unit tests passed locally; these do not require live hardware.
- SSH deployment script passed bash syntax checking; real hosting upload was not run.
- Website artifact built with the correct path and excludes private config/router/headers.
- Tracked files scanned for known local secret values: zero matches. Package/APK hashes verified after regenerating the manifest.
