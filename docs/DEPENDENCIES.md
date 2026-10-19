# Project dependencies and provenance

- Dashboard base: https://github.com/dganeshsci-commits/truck-telemetry at 2315005f96ce87cf875126a14cfcd2c03fc1c9f4, followed by local laptop/telemetry integration. Preserve upstream license/attribution. This source snapshot contains local changes, not an upstream release.
- Pi camera inference: https://github.com/dganeshsci-commits/fatigue-model-for-truck.git at b5aa3f8d9ff275064745e7dd259864c9270d515b, read from the installed Pi checkout. The actual engine source and ONNX weights are bundled under `third_party/fatigue-engine`; the camera adapter finds this monorepo location or accepts `FATIGUE_ENGINE_ROOT`. Respect upstream code/model licensing. Installed SDKs/toolchains are excluded.
- Pi prototype: source snapshot exported via authenticated SSH from the active installation. Real `config.yaml`, bridge config, GPS relay keys, state, logs and recordings are excluded. It includes legacy Pi dashboard adapters for compatibility with existing scripts/tests; use apps/dashboard as the supported operational dashboard.
- Laptop dependency versions: apps/dashboard/package-lock.json. Build and tests verified on Node 24.19.0. Browser renderer uses native Canvas perspective projection and quaternion math, with no new 3D package or external model downloads.
- Bridge dependencies: devices/pi/bridge/requirements.txt; Python tests verified on Windows and Raspberry Pi.
- Pi camera uses Raspberry Pi OS Picamera2/libcamera system packages and a virtualenv with system-site-packages; do not replace these with laptop dependencies. Pi-specific requirements files are included as recorded source, not proof of a fresh install on every OS version.

The ESP32 firmware remains deployed on ESP32. Its source is versioned under devices/pi/prototype/firmware and may be edited/built/flashed from the Pi. Dashboard UI changes never require reflashing the ESP32.

- Full Pi dashboards are bundled under devices/pi/dashboard and devices/pi/dashboard-new; the original static snapshot is under legacy/pi-dashboard-upstream. Pi React package-lock.json is included; its active Pi entry passed TypeScript/Vite build. The alternate laptop Vercel/hash-demo API is preserved only under legacy/laptop-original-support and is not the real receiving backend.
