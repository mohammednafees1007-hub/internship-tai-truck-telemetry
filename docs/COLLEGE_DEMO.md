# College hotspot demo

## Saved now

SSID `Galaxy` (exact spelling, no trailing space) is saved in Raspberry Pi NetworkManager with persistent Wi-Fi credentials, automatic connection, priority 100 and automatic retries. The laptop has a current-user Windows Wi-Fi profile for the same SSID with automatic connection and highest profile preference. Home Wi-Fi profiles were preserved. The ESP32 is attached by USB and does not use Wi-Fi.

Both configurations were verified without displaying their keys. At the last scan neither Pi nor laptop could see Galaxy, so successful hotspot authentication, internet access and reconnect were NOT yet verified. On the hotspot phone set band 2.4 GHz and Hidden network OFF, then check exact SSID. The current saved security profile uses WPA2-Personal; use a compatible hotspot security setting.

The other phone running Pi GPS Sender must join Galaxy once manually and enable Auto reconnect; remote Android Wi-Fi configuration has not been performed. The hotspot-providing phone itself uses mobile data and does not join its own Wi-Fi. The GPS phone can use Galaxy internet; switching its Wi-Fi off was only part of the earlier standalone mobile-data test.

## At college, until the hosted PHP dashboard is deployed

1. Turn on mobile data and the Galaxy hotspot, then power on Pi/ESP32. The Pi should select Galaxy automatically when the saved home network is unavailable. Camera, gateway and bridge user services are enabled at Pi boot.
2. Start the laptop and connect it to Galaxy (automatic profile saved). Double-click **Start-College-Demo.cmd**. It starts the laptop server/tunnel if stopped and asks for the Pi SSH password without storing it.
3. The helper reaches the Pi as `nafees.local`, checks the already-pinned Pi SSH identity, uploads the current private laptop endpoint configuration and restarts only the bridge. Hotspot DHCP may change the Pi address. If mDNS is unavailable, inspect the hotspot's connected-device list for the Pi IP and run `scripts/college-demo.ps1 -PiHost THAT_IP` from PowerShell. If the phone isolates hotspot clients, laptop-to-Pi SSH will need that setting changed or another connection.
4. Scan the newly opened private QR using the GPS phone, pair, and press Start outdoors. Temporary tunnel addresses change on each full start; the phone needs the current address. Sharing is never started automatically.
5. Open the dashboard and verify Pi/IMU, camera, ultrasonic, RFID scan and fresh GPS confirmation. Keep the laptop awake and hotspot on. If IMU initialization fails, a full ESP32/IMU power cycle has restored it before; the intermittent hardware issue remains.

Start-College-Demo.cmd was smoke-tested on the current home network: it started the laptop server/tunnel, synchronized the Pi bridge and received real Pi telemetry/camera data. This is not a claim that the hotspot workflow was tested. It requires Python/Paramiko on the laptop (already available in this installation). Source/PowerShell syntax checks pass and nafees.local resolves on the current home network; hotspot authentication/reconnection still needs live verification.

Once the PHP dashboard is verified on navionrobotics.com/truck-tracking, install the separate hosted Pi configuration and re-pair the phone once to that stable address. Then laptop server/tunnel startup and temporary-address pairing are unnecessary. The cPanel deployment has not yet been performed.

Do not publish Wi-Fi passwords, private QR links, bridge configs or login files in GitHub. This guide intentionally contains no password.
