# Repository layout and device ownership

Repository: `nafees-truck-tracking` (private). See the root README for architecture diagrams and the complete file index for every included file.

- `apps/dashboard`: original dashboard UI, Node development backend, PHP hosting backend and Windows launch scripts.
- `apps/android-gps`: Android GPS Sender Java source and Pi build script.
- `releases/android`: installable APK, checksum and original build metadata.
- `devices/pi/prototype`: actual Pi sensor gateway/camera adapter, ESP32 firmware and service/build scripts.
- `devices/pi/bridge`: outbound internet bridge, example config and tests.
- `third_party/fatigue-engine`: installed camera engine source and models, with upstream license.
- `legacy/dashboard-ai`: preserved original AI/reference files; not an extra live service.
- `deployment`: historical deployment templates; PHP-only hosting follows docs/PHP_CPANEL_INSTALL.md.
- `docs`: current decisions, API contract, original references and verification evidence.

ESP32 firmware executes on the ESP32. The Pi runs hardware acquisition/camera/bridge. The laptop runs the dashboard server today. PHP hosting later receives phone and Pi data directly, after a verified cutover. Private runtime configs and APK signing keys remain outside GitHub.

Full Pi dashboard source: devices/pi/dashboard (static), devices/pi/dashboard-new (React/Pi entry), legacy/pi-dashboard-upstream (original snapshot). Original laptop alternate APIs/firmware are preserved under legacy/laptop-original-support. See FINAL_CHECK.md for completeness and START_HERE_DEMO.md for the Desktop launcher.
