# Desktop Project On / Project Off

The configured laptop's existing Desktop `Start-Truck-Tracking.bat` now opens a small control window instead of running the console demo directly. Desktop `Truck Tracking.vbs` opens the same window without a console flash. The repository source is under `apps/dashboard`.

**Project On** starts/reuses the laptop receiver and HTTPS tunnel, checks the public receiver, reconnects the pinned Pi, starts/enables existing gateway/camera/dashboard/bridge units, updates its bridge configuration and checks advancing telemetry. It opens a dedicated project browser with the dashboard and private phone pairing page. Sensor, camera and GPS status are displayed and refreshed independently. Missing readings remain unavailable; startup does not repair wiring or power on a physically switched-off Pi.

**Project Off** checks the Pi's restricted shutdown permission, stops its four project units and verifies they are inactive, requests safe Pi power-off, and waits for SSH to go offline. It also stops the recorded laptop receiver/tunnel and closes the dedicated project browser. The control window closes only after successful shutdown. If Pi shutdown cannot be confirmed, it stops local resources where possible and leaves the window open with the error; it never reports unverified shutdown as success. It does not close unrelated browser profiles or switch off the laptop/Wi-Fi.

If Off is pressed during startup, shutdown is queued until the startup attempt finishes, avoiding overlapping start/stop actions. Closing the control window using X while idle closes only the controller; use Project Off to stop the system. Operations in progress must finish before X closes the window.

GPS still requires pairing and Start on the phone; press Stop in its notification when ending the demo. A temporary tunnel address change requires pairing again. After Project Off, physically power the Pi back on before the next Project On.

## Files

- `Start-Truck-Tracking.bat`: compatibility entry opening the window.
- `Project-Control.vbs`: console-free launcher using the installed local Python environment.
- `scripts/project-control.py`: responsive Tkinter window, background workers, status polling and failure feedback.
- `scripts/project_actions.py`: real startup, status, scoped browser ownership, safe Pi shutdown and local cleanup.
- `scripts/pi_connection.py`: verified Pi SSH identity and private local key; no embedded password.
- `scripts/install-controller-poweroff.py`: one-time administration helper for exactly `sudo /sbin/shutdown -h now`. It prompts for the existing sudo password, validates the rule, and stores no password. On the configured Pi this permission was installed and checked without executing shutdown.
- `scripts/test_project_control.py`: shutdown precondition/offline confirmation/cleanup tests and Windows UI button/worker failure-path integration test.

The sudo rule is `/etc/sudoers.d/nafees-truck-project-poweroff`, granting user `nafees` only the exact power-off command without a sudo password. It does not grant unrestricted sudo. The existing dedicated SSH private key remains local under `.private`, protected and ignored by Git.

## Verification

Six local lifecycle/UI tests passed, including refusing power-off if a unit remains active, not claiming success while SSH remains reachable, and cleaning up laptop resources if the Pi is unreachable. A real Project On backend check connected and checked the current receiver. The restricted shutdown permission was verified on the real Pi. The new Off action was not executed on the real Pi during installation; the running demo was left on for the user to control. Earlier safe shutdown evidence is in FINAL_CHECK.md.

Run tests from apps/dashboard: `python -m unittest discover -s scripts -p test_project_control.py -v`. Headless CI skips the Tk window integration test; the lifecycle tests still run. On Windows, use the installed helper virtualenv.
