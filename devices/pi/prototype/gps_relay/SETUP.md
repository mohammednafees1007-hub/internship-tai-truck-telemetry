# Phone GPS over different networks

Prepared for https://navionrobotics.com on shared hosting. No DNS change is needed.

## Upload using your hosting File Manager

1. Sign into the company where you purchased hosting. Open its hosting control panel, then File Manager.
2. Open the website's document root, normally `public_html`. If you host several domains, choose the folder for navionrobotics.com.
3. Upload `dist/pi-gps-upload.zip` and extract it there. The result must be `public_html/pi-gps/health.php`, with the other files inside the same `pi-gps` folder. Leave the existing website files in place. Delete the uploaded ZIP after extraction.
4. Visit https://navionrobotics.com/pi-gps/health.php . Expected JSON includes `service: pi-gps-relay` and `status: ready`. Requires PHP 8+ and permission to create a private data folder one directory above the document root. If the page shows PHP source, remove the folder and enable PHP through your hosting provider before continuing.
5. On the Pi run:

   ```bash
   cd '/home/nafees/system design'
   .venv/bin/python prototype/scripts/activate_gps_relay.py
   ```

   This checks HTTPS and the private reader key before enabling the receiver service. The service is installed but initially disabled.

## Install and pair the phone

1. On Android 8 or newer open https://navionrobotics.com/pi-gps/ and download the APK. Allow installation from that browser when Android asks.
2. Scan the private pairing QR on your Pi (`gps_relay/private/pairing-qr.png`). Keep this QR private. It opens the setup page with the key in a URL fragment; use its Open pairing button after installing the APK.
3. In the app choose Save connection, then Start sharing. Allow precise location while using the app and notifications. Enable device GPS. Starting from the visible app creates a location foreground service that can continue with the screen off; the notification has a Stop action. Phone power management can still restrict operation, so check your phone's app battery settings if delivery stops.
4. Use an outdoor location for the first satellite fix. The target is one new fix per second; GPS reception, Android scheduling, hosting latency and internet affect actual cadence.
5. Switch phone Wi-Fi off and use mobile data while the Pi stays on Wi-Fi/Ethernet. Wait for `Pi confirmed delivery through website`. This is a different-network test; a website receipt alone does not confirm arrival at the Pi.
6. Check the dashboard and local `http://127.0.0.1:8765/api/v1/sensors/latest`. Stop sharing and verify the GPS becomes stale.

## Operation and limits

Phone -> HTTPS PHP relay -> Pi polls every second -> existing local GPS API -> relay acknowledgement -> phone. The Pi requires outbound internet only. Original phone measurement times are preserved; Pi receipt time is assigned on the Pi. Existing RFID/IMU services are independent.

Separate random write and read keys prevent phone credentials from downloading stored coordinates. Only hashes of keys are in the upload ZIP. Keys are absent from the APK. The relay retains only the latest fix in a private folder outside the website root, protected by file locks and atomic replacement. No route history or offline backlog is implemented. A Pi outage loses intermediate fixes. Source times must increase and clocks must be automatic; future fixes and invalid coordinates are rejected. An old fix fetched after an outage remains visibly stale according to source time.

The hosting account owner can access its stored data. Rotate keys and replace config/phone pairing if exposed. Back up the private Android signing key for future compatible app updates; do not upload the `android_app/signing` folder or private pairing files.

Status: `systemctl --user status prototype-gps-relay.service`; local status: `gps_internet/relay-status.json`. Stop receiver: `systemctl --user disable --now prototype-gps-relay.service`. Stop phone sharing separately in the app.

## Verification completed on Pi

19 isolated tests pass across the gateway and new relay. Tests run PHP locally in a temporary document root and check authentication, payload limits, malformed/future/duplicate/older fixes, private storage permissions, Pi forwarding, and acknowledgement behavior on success/rejection. Synthetic fixtures never enter the running gateway.

APK build, alignment and signature are checked locally. Phone installation, permissions, screen-off behavior, real GPS, actual shared-host PHP compatibility and different-network delivery still require deployment and a phone test.
