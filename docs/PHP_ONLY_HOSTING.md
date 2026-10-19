# Confirmed PHP-only hosting

The current cPanel account cannot run the existing Express backend. React and the 3D truck can still run in a browser when built as static assets; hardware acquisition stays on the Pi/ESP32. PHP hosting does not cause the current IMU initialization failure.

The user selected path 1. Its PHP port is now implemented and locally verified; use PHP_CPANEL_INSTALL.md. The following alternatives explain the choice:

1. Keep the exact `/truck-tracking/` URL and current hosting: port the receiving API to PHP, preserving the existing frontend design and endpoint contracts. Implement private configuration, browser sessions, scoped machine keys, strict GPS validation and Pi acknowledgement, telemetry validation/normalization, camera JPEG handling, replay rejection, driver/settings persistence, source freshness and atomic concurrent storage. Verify backend parity, wrong-key rejection and independent internet devices before cutover. Shared-host request/CPU limits still need load testing; PHP compatibility alone does not guarantee it can sustain the present rates. This port is implemented under php_backend/ and has passed local contract, concurrency and mirrored real-telemetry checks.
2. Keep the existing Node backend: deploy the complete dashboard plus receiving server to Node-capable hosting and use a tracking subdomain. Keep the main cPanel website as-is. To retain the exact main-domain `/truck-tracking/` path instead of a subdomain, the existing host must provide reverse-proxy routing to that backend; DNS cannot select an individual URL path. No service has been purchased or selected.

A laptop backend exposed through a temporary tunnel remains a test arrangement and stops working when the laptop is off. GitHub is source storage, not a replacement for the receiving backend.

The current dynamics page requires fresh real IMU orientation. The latest SSH check reports BNO085 initialization failure while Pi transport, ultrasonic and camera remain active. A full ESP32/IMU power cycle previously restored it; repeated failure needs physical communication/power reliability diagnosis. Software display fallback must not claim fake live rotation.

Sources: https://www.php.net/manual/en/function.flock.php and https://docs.cpanel.net/cpanel/software/application-manager/
