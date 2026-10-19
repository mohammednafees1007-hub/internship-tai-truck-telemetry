# Domain migration: PHP-only cPanel selected

The receiving backend has been ported to PHP while preserving the React dashboard and the Pi/phone endpoint contracts. Deploy to `https://navionrobotics.com/truck-tracking/` using **docs/PHP_CPANEL_INSTALL.md** and the separate cPanel PHP release ZIP. No Node server is required on the hosting account.

The package contains public website assets and PHP entry routing, plus a private core/template folder. Real production credentials and pairing QR are generated separately in `.private/cpanel-config`; they belong outside public_html. Existing private driver/settings data requires a separate authorized transfer. The laptop's current working Node endpoint remains unchanged until hosted cutover.

Pi camera, sensor gateway, internet bridge and ESP32 source/build tools stay on the Pi. Sensor firmware runs on ESP32. Only dashboard UI and receiving PHP API move to cPanel. Change the Pi bridge origin/keys and re-pair the phone only after the hosted endpoint passes acceptance checks.

Locally verified: API contract/authentication, GPS monotonicity/confirmation, canonical IMU adaptation, camera acceptance, state persistence/replay rejection, concurrent writes, and browser rendering with mirrored real Pi telemetry. Shared-host Apache rewrite configuration, permissions, HTTPS and account quotas remain unverified until deployment. No domain/DNS/hosting files have been changed.

The original Node deployment alternative is retained in docs/NODE_HOSTING_ALTERNATIVE.md for reference only. The PHP route is the selected implementation.
