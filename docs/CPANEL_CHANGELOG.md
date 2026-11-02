# Laptop and cPanel implementation differences

## Original and shared frontend

The original dashboard layout/navigation is retained in `apps/dashboard/src/App.tsx`. Dashboard, fleet/drivers, geofencing, monitoring, Truck Dynamics, fuel, notifications and Advanced Settings share real-data adapters. Truck Dynamics consumes fresh BNO085 quaternion orientation. Missing GPS, IMU or uncalibrated fuel stays unavailable.

## Laptop receiver

`server.ts` and `backend/` run on Node locally at `/truck-tracking`. Laptop start/stop batch files orchestrate server/tunnel and Pi user services. A temporary HTTPS tunnel allows mobile-data GPS and outbound Pi traffic. Tunnel URLs may expire and require a Pi bridge update and new phone pairing. `scripts/use-local-receiver.py` preserves the hosted config privately on the Pi before explicit local cutover.

## PHP-only shared hosting

`php_backend/public/index.php` routes authentication, GPS ingest/read/ACK, Pi telemetry/camera and dashboard APIs. `php_backend/private/core.php` validates/normalizes packets, tracks source freshness and persists atomic locked private state. No Node process runs on cPanel. React builds to static HTML/JS/CSS/WASM. Private config and data remain outside the web root.

Deployment changed the hosted prefix from `/truck-tracking` to `/trk-tracking`. Build with `APP_BASE_PATH=/trk-tracking`; production private config must use that same prefix and public origin `https://navionrobotics.com`. Pi points to that base with separate device and GPS reader keys; phone pairs to hosted ingest with its own write key. Existing hosting config is the authority for active credentials; never replace it from a laptop example.

Jameel reported adding the missing private config and adjusting CSP for maps, ONNX/WASM and camera. His live custom router/headers were not downloaded in this refresh. Automatic deployments preserve those installed files rather than overwriting them with the reference router.

## Camera status correction included in this update

Browser-to-server clock offset previously made fresh Pi inference appear offline even while JPEG frames arrived. Node and PHP adapters now return response-age metadata; `src/services/piFreshness.ts` uses monotonic observation time instead of comparing browser wall time directly with server time. Shared camera/sensor adapters use it. In Pi live mode the camera status is read-only; missing results and no-face states are explicit. Tests cover stale data, skewed clocks and disconnects. Camera capture and inference remain independent services on the Pi.

## Deployment automation added 2 November 2026

`.github/workflows/cpanel.yml` builds/tests on GitHub and creates a website artifact. Opt-in SSH deployment updates assets/APK/private core/HTML, preserves config/data/router/CSP and takes private core/HTML backups. See the setup guide. Hosting activation, a fresh phone fix and hardware end-to-end acceptance remain separate checks.
