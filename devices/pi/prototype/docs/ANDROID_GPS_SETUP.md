# Android sender
Connect phone and Pi to the same existing Wi-Fi. Pi currently has address
192.168.29.243; prefer a DHCP reservation, or test nafees.local from the phone.

Use GPSLogger for Android. Enable precise location permission, device location,
and foreground logging; allow background location/battery exemption if logging
with the screen off. Set the target interval to 1 second.

Custom URL:
`http://192.168.29.243:8765/api/v1/gps/gpslogger`
Method POST. Header `Content-Type: application/json`.
Body:
```json
{"latitude":%LAT,"longitude":%LON,"accuracy_m":%ACC,"timestamp":"%TIME"}
```
Enable Log to custom URL. Start logging; Stop ends logging. Upstream source
confirms %LAT/%LON/%ACC numeric substitution and %TIME as URL-encoded UTC
ISO-8601 milliseconds. The dedicated /gps/gpslogger adapter URL-decodes only
this timestamp before strict validation. The canonical /gps route accepts plain
ISO-8601. Verify the installed app version with two actual requests; none have
yet been observed. Never replace measurement time with send time. Disable auto-send of historical CSV unless
wanted; retries are deduplicated and older measurements rejected.

Official syntax references (inspected during implementation):
https://github.com/mendhak/gpslogger/blob/master/assets/text/faq/faq16-custom-url.md

A 1-second request interval does not guarantee a new location every second.
Actual sender requests have NOT yet been observed. App installation and granting
permissions are phone steps. After two real fixes, visit
http://192.168.29.243:8765/api/v1/sensors/latest and /health: check source times
advance, accuracy is present and gps_accepted increases. Compare measurement
time spacing with 1 Hz. Stop sender and check GPS becomes stale after 3 seconds.
Queued fixes keep original time and therefore can already be stale on arrival.
Negative gps_delay_s exposes clock skew rather than silently changing time.

This is a trusted-LAN commissioning endpoint. It has no internet exposure or
phone authentication. CORS origins remain empty until the actual dashboard
origin is known; native phone POSTs do not need browser CORS permission.

Source checks for exact substitutions and UTC format:
https://github.com/mendhak/gpslogger/blob/master/gpslogger/src/main/java/com/mendhak/gpslogger/senders/customurl/CustomUrlManager.java
https://github.com/mendhak/gpslogger/blob/master/gpslogger/src/main/java/com/mendhak/gpslogger/common/Strings.java
