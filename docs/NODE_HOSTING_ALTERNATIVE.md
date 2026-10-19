# Moving the laptop dashboard to navionrobotics.com/truck-tracking/

Current status: prepared, not deployed. User has confirmed this hosting account is PHP-only. The Node/Passenger route below is therefore unavailable on the current plan; see docs/PHP_ONLY_HOSTING.md for the two supported directions. No production domain, DNS, cPanel files or existing main website were changed.

## 1. Check cPanel first

Look under Software for **Application Manager** or your provider's **Setup Node.js App**. cPanel's ability to run a persistent Node application depends on the hosting provider. Ask support to confirm all of these for this application:

- Supported Node version compatible with the package lock and build (laptop verified with Node 24).
- Persistent Passenger/Node application mounted at `https://navionrobotics.com/truck-tracking/`, preserving that prefix for every request.
- HTTPS, custom environment variables, private writable persistent storage outside public_html, and **one Node worker/process**. The prototype keeps latest telemetry state and anti-replay state in files and latest camera images in process memory; multiple workers are unsupported.
- No CDN caching for authenticated APIs; forwarding HTTPS scheme and host correctly; image requests up to 512 KB; sustained Pi uploads around 10 requests/s plus camera uploads, GPS polling and dashboard polling.
- Explicit limits for CPU, memory, concurrent requests and disk writes. Latest-only files are updated frequently; test quotas rather than assuming shared hosting can handle the load.

Official cPanel documentation: https://docs.cpanel.net/cpanel/software/application-manager/ and https://docs.cpanel.net/knowledge-base/web-services/how-to-install-a-node.js-application/

If the host does not provide this support, use a separate always-on backend/server. A path such as `/truck-tracking/` needs HTTP routing at the main website's host; DNS alone cannot route a URL path. Ask the host to proxy that path to the backend. A subdomain such as `tracking.navionrobotics.com` is an alternative if path proxying is unavailable, but changing the chosen URL should be explicit. Keep the original website intact. Do not upload a static build and expect phone/Pi ingestion to work.

## 2. Build and upload the dashboard application

Use `apps/dashboard` from the prepared repository. Create a private application root such as `/home/CPANEL_USER/apps/truck-tracking`, outside public_html. Upload source/release files without node_modules, private test configs or captured data. Install dependencies on the host or build in a compatible environment. Do not upload Windows node_modules to Linux.

Set environment variables using cPanel's application interface/private .env:

```dotenv
APP_BASE_PATH=/truck-tracking
PUBLIC_ORIGIN=https://navionrobotics.com
DATA_DIR=/home/CPANEL_USER/private/truck-tracking-data
PHONE_WRITE_KEY=NEW_RANDOM_PRODUCTION_PHONE_KEY
PI_READER_KEY=NEW_DIFFERENT_PRODUCTION_READER_KEY
PI_DEVICE_KEY=NEW_DIFFERENT_PRODUCTION_DEVICE_KEY
BROWSER_PASSWORD=NEW_PRIVATE_DASHBOARD_PASSWORD
SESSION_SECRET=NEW_RANDOM_SESSION_SECRET
```

Set APP_BASE_PATH before building (`npm run build`), since it controls asset URLs. Keep PORT as assigned by the host. Copy `deployment/cpanel/app.cjs` into the application root and select `app.cjs` as its startup file if your provider supports that setting. This adapter uses the host-assigned listening endpoint; the laptop startup remains loopback-only. Register the domain and `/truck-tracking` base URI in Application Manager. Confirm the actual prefix reaching Express; if the host strips it, its routing must be adjusted. This Passenger adapter is prepared but has not been tested on your account.

Keep one instance, configure application restart, and add a private backup of driver/settings data. Browser login cookies must be Secure, HttpOnly and SameSite; the API must continue rejecting missing/wrong machine keys. Do not place the private data directory in public_html.

## 3. Point Pi and phone to production

Keep camera, sensor gateway and ESP32 software on the Pi. Back up its existing bridge config privately, then change only these bridge fields:

```json
{
  "public_origin": "https://navionrobotics.com",
  "base_path": "/truck-tracking",
  "device_key": "NEW_PRODUCTION_PI_DEVICE_KEY",
  "reader_key": "NEW_PRODUCTION_PI_READER_KEY"
}
```

Restart the bridge and verify acceptance before retiring the laptop test endpoint. The phone endpoint becomes `https://navionrobotics.com/truck-tracking/pi-gps/ingest.php`; log into hosted `/truck-tracking/pi-gps/`, pair using its private setup link, then start sharing. No APK rebuild is required for an editable endpoint/key. The new origin must be reachable by both devices over independent internet connections.

## 4. Cutover acceptance

- Load dashboard and direct subpath reloads; check all assets and protected APIs.
- Phone Wi-Fi off/mobile data on: fresh source timestamps, correct approximate location, Pi confirmation, screen-off sharing, Stop and stale state.
- Pi remote network: real 50 Hz source IMU counters (upload/display sampling stays lower), ultrasonic readings, RFID identity, camera JPEG and valid/no-face distinction.
- Rotate the mounted IMU and verify the 3D truck's roll/pitch/yaw directions; explicitly check its assumed mounting axes. Prove stale IMU holds the last pose.
- Wrong/missing keys rejected, no public private data, secrets absent from built frontend, image unavailable when camera stops.
- Restart hosting app and Pi services; confirm latest state recovery and correct stale/disconnected behavior. Keep load within account quotas.
- After successful hosted acceptance, stop the laptop test server/tunnel and retire temporary keys. Leave the laptop as the development workstation.

## What remains prototype work

Intermittent IMU initialization/hardware reliability remains an issue when observed. Phone GPS depends on the phone acquiring fresh fixes. Fuel litres require physical tank calibration. Driver monitoring needs camera positioning and accuracy validation. Geofence/health processing currently runs while a browser dashboard is open; unattended server-side alert processing, email delivery, durable route history, multi-vehicle isolation and multi-user production operations are not implemented. Deployment does not remove these limits.
