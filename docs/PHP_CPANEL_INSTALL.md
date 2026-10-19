# Install on your PHP-only cPanel account

The React dashboard and receiving API are now packaged for PHP 8.1+ with standard JSON/hash/date/filesystem functions. No Node server, Composer, database, GD image extension or shell access is needed on hosting. Node is used on the laptop to build the frontend and optionally generate the private pairing QR before upload. The laptop PHP CLI preview is for development; cPanel runs the application through its Apache/PHP setup.

## Upload the release

1. In cPanel choose a supported PHP version (8.1 or newer; preferably a version still actively supported by your provider). Ensure `mod_rewrite`, `.htaccess` overrides and PHP file permissions work. Ask the host whether sustained telemetry traffic is within your account's request/CPU/I/O limits. Current bridge uploads roughly 10 times/s; source IMU acquisition stays on the Pi/ESP32 at 50 Hz.
2. Extract `Navion-Truck-Tracking-PHP-cPanel.zip` locally. Copy the **contents of `public_html/truck-tracking/`** to your site's `public_html/truck-tracking/`. Include the hidden `.htaccess` file. Keep the existing main website and its root .htaccess unchanged.
3. Copy `truck-tracking-private/core.php` to `/home/YOUR_CPANEL_USER/truck-tracking-private/core.php`, outside public_html. This private folder is alongside public_html, not inside it. The default public index finds that path automatically. If your account has a different document-root arrangement, set `TRUCK_CONFIG_FILE` to the absolute private config path through the host's PHP/Apache environment configuration; do not expose configuration in a public URL.
4. New deployment credentials have been generated locally in `.private/cpanel-config/`. Upload **only `config.php`, `phone-pairing.png`, and `pairing.sha256`** from there into `/home/YOUR_CPANEL_USER/truck-tracking-private/`. Keep `ACCESS.md` and `pi-bridge-config.json` private on your laptop. The shared release ZIP intentionally contains no live credentials.
5. Make the private folder writable by your PHP account (owner-only where supported). The app creates a private `data/` folder there, containing current state, a lock and latest camera frame. Keep config/QR restricted to the account owner/PHP process. Do not put this folder under public_html.
6. Open `https://navionrobotics.com/truck-tracking/`. Use the password in `.private/cpanel-config/ACCESS.md`. A 500 response means configuration/storage/path needs checking; a plain React page with API 404s usually means .htaccess routing is not active. Do not expose PHP error details publicly.

## Pair Pi and phone after the website is verified

- Back up the Pi's existing `/home/nafees/truck-laptop-bridge/config.json` privately. Install the newly generated `pi-bridge-config.json` contents as that Pi file with permissions 600, then restart `truck-laptop-bridge.service`. Camera, gateway and ESP32 stay on the Pi/ESP32. This cutover has NOT been performed automatically.
- Sign into hosted `/truck-tracking/pi-gps/`. Install the existing APK if needed, scan its private QR or use the pairing link. The new phone endpoint is `https://navionrobotics.com/truck-tracking/pi-gps/ingest.php`. Pairing changes endpoint/key but does not start sharing. Start outdoors with mobile data on and verify a fresh source time plus Pi confirmation.
- New production keys differ from test keys, so both Pi and phone must be updated together. Updating the origin or phone key later also requires regenerating the pairing QR and SHA file. The authenticated pairing link still works if the QR has not been provisioned.
- Existing private driver/settings records are not in the source or public release. Export/transfer them through an authorized private migration. Do not overwrite a populated PHP state file with stale laptop state. Never commit private telemetry or credentials to GitHub.

## Verify before retiring the laptop test server

Check login, protected APIs, all navigation, live 3D truck orientation, measured probe distance, RFID mapping, camera frames, no-face/face status, fresh phone GPS and Pi ACK. Stop the camera/bridge and verify unavailable states. Reload/restart and confirm replay rejection and persistence. Missing/wrong keys must return 401; browser writes require same-origin requests. Private config/state must never be downloadable.

The PHP implementation uses one advisory lock shared by all reads/writes, atomic JSON replacement and atomic bounded JPEG replacement. This handles concurrent PHP workers on one host with functioning filesystem locks. It is a single-vehicle prototype, not a multi-server database. Apache rewrite behavior, TLS, storage permissions and hosting account quotas still require verification on YOUR cPanel account. A local CLI server test cannot prove them.

IMU hardware has intermittently required a full ESP32/IMU power cycle; the web host cannot repair that bus failure. The 3D model must show unavailable/held orientation when no fresh quaternion exists. Fuel volume requires tank calibration. Geofence/health decisions currently run while a browser dashboard is open; unattended server alerts and email delivery remain future work.

## Rebuild / regenerate locally

From the dashboard source folder:

```sh
npm ci
npm run build
node scripts/build-php-package.mjs
node scripts/provision-php.mjs PRIVATE_NEW_OUTPUT_FOLDER https://navionrobotics.com
```

Provisioning refuses to overwrite an existing config. Keep the resulting private folder out of Git and outside public_html. Tests: set PHP_BINARY to a local PHP executable, then run `npx tsx --test php_backend/tests/*.test.ts`. The PHP build source is under php_backend/. The Node backend is retained as the laptop reference/rollback option.

Sources: https://www.php.net/manual/en/function.flock.php and https://docs.cpanel.net/cpanel/software/application-manager/
