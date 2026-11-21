# Current local implementation

Updated 21 November 2026. The laptop runs an authenticated Node receiver and the original dashboard at localhost:3000/truck-tracking. Port 3001 runs an independent synthetic demonstration and recorded-clip player. No cPanel deployment workflow remains active in the source tree.

ESP32 acquires BNO085, SR04M-2 trigger/echo and RC522 over USB serial at 460800 baud. Pi keeps gateway, independent CSI camera inference and outbound HTTPS bridge. Native source rates remain separate from upload/browser rates. Android Pi GPS Sender supplies fresh phone measurements and receives Pi confirmation through the relay.

The source includes full dashboard/Node backend, Android Java/APK, Pi gateway/bridge/camera, actual inference source/models, ESP32 firmware and installed service definitions. Machine credentials, private signing files and personal camera footage are excluded.

The guided launcher checks receiver/demo availability, advancing Pi sequence, fresh IMU/ultrasonic, reader readiness, a card scan within five minutes, valid camera frames, face/model results and fresh GPS delivered to the Pi. It does not fake absent data or fix wiring through a button.

The user recorded a separate controlled 50-second camera demonstration. It is labelled recorded, not live, and remains only on the configured laptop. A generic synthetic 2 minute 10 second walkthrough is included in the repository. See apps/dashboard/LOCAL_DEMOS.md for replay semantics.

The new 500 mL printed tank has an open rectangular cavity and removable raised sensor support. Geometry and capacity are design values; printed leakage, mount fit and sensor wall-echo performance require physical validation. Fuel litres/percentage/consumption are still not automatically calibrated.

The latest startup test observed fresh Pi telemetry, IMU and ultrasonic plus reader/JPEG readiness, while recent card scan, face detection and fresh phone GPS were pending. Those are point-in-time observations, not a current promise that every source is connected. IMU reliability has previously been intermittent.
