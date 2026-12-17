# Applications

For the **TAI equipment health demo**, follow the [offline and source instructions](../README.md#run-from-source). The [review entry point](dashboard/review/main.tsx) opens the same [report](dashboard/src/views/EquipmentHealthView.tsx) as the synthetic dashboard.

`dashboard/` contains the React interface, Node receiving backend, real and synthetic servers, tests and Windows launch scripts. `android-gps/` contains the native Java GPS sender source and build instructions. Installable APK: `../releases/android/PiGPS.apk`.

See the [hardware prototype guide](../PROTOTYPE.md).
