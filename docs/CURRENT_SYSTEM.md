# Current approved implementation

The root SYSTEM_DEFINITION.md preserves the original confirmed specification. Later user instructions selected the following implementation:

- Preserve/evolve the existing dashboard; operational pages remain and diagnostics live under Advanced Settings. Truck Dynamics is a separate real-quaternion 3D view.
- ESP32 reads BNO085, SR04M-2 and RC522 and outputs USB serial at a 50 Hz packet target. Pi keeps native source timestamps/counters and publishes snapshots; internet upload and browser rates are lower and must not be called 50 Hz live display.
- Camera capture/inference is an independent Pi service. Missing faces/disabled camera have unavailable results.
- Phone GPS uses an editable authenticated HTTPS endpoint. Relay storage, Pi delivery/confirmation and source freshness are separate states. One phone is the selected source for this single-vehicle prototype.
- The hosted PHP receiver is now deployed at `https://navionrobotics.com/trk-tracking`. On 22 October the Pi was switched to that receiver and authenticated browser checks confirmed advancing real telemetry and a camera image response. The older `/truck-tracking` laptop receiver remains a development/reference path; it is no longer the commissioned Pi destination.
- The Pi/ESP32 keep hardware acquisition and camera processing after hosting migration. GitHub stores the source; it does not host the receiving API simply because this code is pushed.
- RFID is identification only. Ultrasonic currently measures probe-to-surface distance in water; no calibrated fuel litres/percentage or reliable IMU-derived vehicle speed/ignition is claimed.
- Galaxy hotspot profile was saved on the configured Pi/laptop. Actual hotspot connection remained unverified because its signal was not available. GPS-phone Wi-Fi saving requires a manual first join.

The initial source export did not modify running code. The final check configured a dedicated laptop SSH key, enabled/reconnected existing services, replaced obsolete GPS tokens, verified a real reboot and then shut down safely. Firmware and production domain were not changed. Review VERIFICATION.md and component READMEs for evidence versus pending hardware/hosting work.
