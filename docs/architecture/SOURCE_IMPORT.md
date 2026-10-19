# Source import and portability changes

Pi code was copied read-only over pinned-key SSH from the active installation. Android source and its exact signed APK were retrieved from the Pi; APK signing private files were deliberately excluded. The actual Pi sources and original SHA256 values are listed in PI_SOURCE_MANIFEST.json.

Two portability changes are applied only in this new repository, not on the running Pi: pi_gateway/app.py mounts the legacy local dashboard only when that optional directory exists; camera_service/app.py accepts FATIGUE_ENGINE_ROOT and can locate the bundled third_party/fatigue-engine in this repository. The original installed layout remains supported. All other imported source/model hashes can be compared with the original import manifest.

The canonical system definition at repository root is the original 17 October specification copied from the laptop Downloads file without modifying that source. The Pi's copy is retained under docs/reference. Current approved implementation/corrections and observed limitations are documented in docs/CURRENT_SYSTEM.md; those supersede outdated deployment assumptions in the reference handoffs.

Installed SDKs, compiler binaries, Python/node environments, private configuration, login material, APK signing files and actual camera/location recordings are not source code and are not uploaded. Rebuild/download dependencies as described in each component guide. Legacy dashboard AI is preserved separately and is not used by the live Pi camera service.

The dashboard PHP packager now reads the installation guide from the monorepo docs directory and permits a clean clone without a local .env when packaging public code. Known-secret scanning still runs when local secrets are present. Runtime secrets must be generated privately before deployment.
