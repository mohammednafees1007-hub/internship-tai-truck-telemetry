# Third-party code and model notices

- `third_party/fatigue-engine` is a read-only source/model snapshot of `https://github.com/dganeshsci-commits/fatigue-model-for-truck.git`, commit `b5aa3f8d9ff275064745e7dd259864c9270d515b`, copied from the actual Pi installation. Its original LICENSE and model README are retained. The MIT notice applies to that upstream code as stated there; model-specific provenance/conditions remain as documented upstream.
- `legacy/dashboard-ai` preserves the original bundled RKNN-oriented AI project. Its original MIT LICENSE and README remain in that folder. It is not the active Pi camera adapter. Do not mix its GPIO/board assumptions with the current Pi 5 setup.
- `apps/dashboard` derives from `dganeshsci-commits/truck-telemetry` at `2315005f96ce87cf875126a14cfcd2c03fc1c9f4`, plus local integration work. No new blanket license is asserted for upstream files lacking a supplied license.
- Dashboard JavaScript dependencies remain declared in package.json/package-lock.json. Python dependencies remain in per-component requirements files. SDK/compiler binaries are not bundled; obtain them from their official distributors under their own terms.
- APK private signing keys are excluded. The APK contains its public signing certificate only. Retain private signing keys separately for accepted in-place updates.

This repository is created private for the user's project. Review all upstream attribution and redistribution terms before changing visibility or distributing binaries commercially.
