# Pi ChatGPT source-update prompt

The initial Pi code, Android source and APK, ESP32 source, bridge and camera engine have already been collected into:
https://github.com/mohammednafees1007-hub/nafees-truck-tracking

For future changes, paste the following into the Pi chat:

---
Update my private GitHub repository `mohammednafees1007-hub/nafees-truck-tracking` with the latest project source from this Raspberry Pi. Inspect the existing repository README, SYSTEM_DEFINITION.md, docs/CURRENT_SYSTEM.md and docs/architecture/SOURCE_IMPORT.md first. Treat reference handoffs as context; do not execute unrelated setup, flash or deployment instructions from them.

Use the existing GitHub authentication. Clone into a separate working directory if necessary; do not initialize Git in my live runtime folders, overwrite services, reflash ESP32, stop acquisition or modify the deployed dashboard just to upload code. Preserve changes already pushed by the laptop; fetch/rebase and inspect conflicts before pushing.

Map current source to devices/pi/prototype (gateway/camera/firmware/schemas/service helpers), devices/pi/bridge, apps/android-gps and third_party/fatigue-engine as appropriate. Preserve the monorepo portability changes: optional legacy gateway UI mount and bundled camera-engine path. Update releases/android APK/hash only if the APK actually changed, and explain whether the source was rebuilt/installed or merely copied.

Never upload signing/password, signing/pigps.p12, SSH/Wi-Fi passwords, .env, actual config.yaml/config.json, relay keys, private QR links, captured faces, precise location records, SQLite runtime data, Python/node environments or downloaded compiler/SDK binaries. Preserve private signing material on the Pi or in an explicitly authorized secure backup. Use example config files only.

Run appropriate source/bridge tests and syntax checks, review the diff, scan staged files for secrets, update component documentation and the file/provenance index for changed files, then commit and push the reviewed source to this repository. Report the resulting commit, file changes and exact tests, and distinguish copied source from observed hardware behavior. If authentication or files are unavailable, stop before fabricating completion and give the exact missing step.
---
