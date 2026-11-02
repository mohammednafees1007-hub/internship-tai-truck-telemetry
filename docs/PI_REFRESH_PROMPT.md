# Paste into Codex on the Pi to refresh source

Work on the existing truck-tracking installation. Clone or update the PRIVATE GitHub repository `mohammednafees1007-hub/system-design-truck-tracking-system` in a separate working directory; do not replace the running installation or stop services.

Compare actual project source under `/home/nafees/system design/prototype`, `/home/nafees/truck-laptop-bridge`, the active fatigue engine, both Pi dashboards, Android GPS source/build scripts, ESP32 firmware and the four installed user systemd units against the repository paths documented in README. Copy only changed/new important source/configuration EXAMPLES and models into their matching directories. Preserve original licenses. Do not blindly archive the home directory. Review changes individually; protect any portability changes in the repository.

NEVER upload bridge config.json, hosted-receiver.json, config.yaml, Wi-Fi profiles, passwords, tokens, `.env`, SSH keys, APK signing material, live telemetry/GPS data, camera recordings, caches, dependency environments or SDKs. Inspect source for embedded credentials and replace them with environment variables/examples. Do not print secrets. Actual machine keys stay on the Pi.

Record compared paths, hashes and any missing components in docs/PI_REFRESH_VERIFICATION.md. Make no claim about current flashed ESP32 firmware unless verifiable. Run relevant bridge/gateway tests, regenerate the file index and source manifest after staging intended files, and run scripts/verify-package.py. Inspect the staged diff and secret scan, commit and push to main. Report the commit and remaining gaps. Do not change running receiver mode, phone pairing or production configuration.
