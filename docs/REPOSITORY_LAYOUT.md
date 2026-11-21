# Local system source layout

- apps/dashboard/src: complete browser UI and live/demo adapters.
- apps/dashboard/server.ts and backend/: local Node receiving backend.
- apps/dashboard/scripts: guided start/stop, local tunnel, Pi connection, recording and checks.
- apps/android-gps: native Android GPS source and builder.
- releases/android: reviewed APK and SHA256.
- releases/demo: generic synthetic walkthrough video only.
- devices/pi/prototype: ESP32 firmware, gateway, camera service, schemas and requirements.
- devices/pi/bridge: outbound HTTPS bridge and unit tests.
- devices/pi/dashboard and dashboard-new: included Pi dashboard source snapshots.
- third_party/fatigue-engine: actual ONNX model source/assets with original notices.
- hardware/fuel-calibration: A1 STLs, STEP reference, parametric source, previews and validation.
- docs: setup, implementation, verification and report source collection.
- .github/workflows/checks.yml: build/source checks only; no website deployment.

Private runtime state/dependencies, personal recordings and secrets are excluded. Older imported implementations remain under legacy with provenance; they are not silently selected as the operational entry point.
