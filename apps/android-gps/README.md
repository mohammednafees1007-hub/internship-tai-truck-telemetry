# Android GPS Sender

Native Java Android application. MainActivity.java handles pairing and permission/UI flow, Settings.java validates an HTTPS endpoint and scoped key, and GpsService.java runs foreground location delivery with notification Stop. AndroidManifest.xml declares foreground location/notification permissions and the pigps://pair deep link. Source is under src/com/prototype/pigps/.

Install the reviewed APK from ../../releases/android/PiGPS.apk. Its SHA256 is beside it. The application targets SDK 35 with minimum SDK 26. A successful APK build is separate from observed GPS delivery: real phone GPS/mobile-data and screen-locked tests were performed in the laptop project; see ../../docs/VERIFICATION.md.

The copied build_apk.py is the actual Pi ARM64 builder. It expects locally installed tool assets under tools/: OpenJDK 21 ARM64 extracted into tools/host, Android 35 android.jar, a platform33 android.jar for aapt2 linking, Android build tools/D8/apksigner, and native ARM64 aapt2/zipalign. These SDK/compiler binaries and downloaded Debian packages are not checked into this repository. Restore these tools from official Android/OpenJDK/Debian sources on the Pi before running `python3 build_apk.py`. The existing Pi already has this tool layout. A newly cloned laptop does not automatically have it.

The builder creates a private signing/password and signing/pigps.p12 when absent. Both are ignored. Keep the existing signing key in a secure private backup to sign an update accepted over the existing APK. A newly generated key produces a different app signer; do not distribute private signing files through GitHub. The signed APK contains only a public certificate, not the private key. Endpoint/key are set through the private pairing page; the source/APK has no live pairing key embedded.

The GPS phone can use the Galaxy hotspot or its own mobile data. Pairing does not start sharing; grant precise location/notifications and press Start outdoors. Source timestamps and accuracy are sent as measurements, never invented fixes.
