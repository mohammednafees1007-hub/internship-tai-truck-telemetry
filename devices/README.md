# Device-side source

`pi/prototype/` contains the serial gateway, independent camera service, schemas, ESP32 sensor-hub firmware and Pi setup scripts. `pi/bridge/` contains the outbound HTTPS telemetry/JPEG bridge and GPS acknowledgement loop. The ESP32 executes its flashed firmware; the Pi retains its source and build tools.

See the [main setup and architecture guide](../README.md).
