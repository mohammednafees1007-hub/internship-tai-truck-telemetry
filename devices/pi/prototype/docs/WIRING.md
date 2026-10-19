# Wiring and physical status
Pi 5 Rev 1.0 confirmed. ESP32 USB adapter: CH340 VID:PID 1a86:7523,
`/dev/serial/by-id/usb-1a86_USB_Serial-if00-port0`.
Chip verified: ESP32-D0WD-V3 rev 3.1, 4MB. Firmware built and uploaded.
921600 produced corrupted frames on this bridge; selected 460800 after measurement.
User connected IMU and RC522 using the listed pins. BNO085 communication at 0x4A and RC522 version 0x92 verified; a real RFID UID 229D3000 was read. Sensor rail voltage has not been measured with a meter. Ultrasonic wiring/mode remain unverified.

Classic ESP32 GPIO defaults in pins.h (GPIO labels, not Pi header pins):

| Sensor | Pin | Supply / notes |
|---|---|---|
| BNO085 SDA/SCL | 21/22 | Verify SmartElex VIN and reset/interrupt needs; 3.3 V logic |
| RC522 SCK/MISO/MOSI | 18/19/23 | 3.3 V |
| RC522 SDA(SS)/RST | 27/26 | SPI chip select; no activation function |
| SR04M-2 RX/TX | 25/33 | Disabled until mode and voltages verified |
| ESP32 → Pi | USB data | No header UART connection |

Keep common grounds. Never feed 5 V into ESP32 GPIO. For a verified 5 V TX,
10 kohm signal-to-node plus 20 kohm node-to-ground gives about 3.33 V; verify
signal levels and the board input requirements. SR04M-2 board says 5V; actual
mode, ranges, UART protocol and input compatibility are unverified. Leave
RST/SWIM unconnected. Only enable WATER_UART_VERIFIED after confirming the
FF/high/low/checksum millimetre protocol on this actual module; otherwise adapt
the parser to the verified protocol. No assumed trigger/echo behavior.

Power off before attaching Camera Module 3 using a Pi 5 compatible ribbon.
Camera enumeration currently reports no cameras. Keep exposed sensor boards dry.

## Ultrasonic bench check — 2026-10-18

User reports wiring 5V/VIN, common GND, TRIG/RX -> ESP32 GPIO25 and ECHO/TX -> GPIO33 via five 680-ohm resistors (two above the node, three below: nominal 5 V -> 3 V). Wiring and voltage have not been independently inspected/measured.

Temporary isolated test firmware: no valid automatic 9600-baud FF/high/low/checksum UART frames observed during a 15-second listening interval. In trigger/echo testing, all 133 attempts returned a nonzero pulse; observed 3468–15204 us, median 3518 us. At an assumed 343 m/s sound speed, the median corresponds to approximately 603 mm. This supports trigger/echo operation, not measured distance accuracy or electrical-voltage validation. Result: docs/ultrasonic-first-check.json. Raw capture: build/ultrasonic-probe-serial.txt.

Existing commissioned sensor firmware was restored with upload hash verification after the test. Its ultrasonic input remains unconfigured (UART parser disabled); pulse-mode production integration has not yet been enabled. Pi gateway, dashboard, camera and GPS receiver remain stopped as requested. Do not enable the UART parser for this observed pulse output.

## Ultrasonic dashboard addition — 2026-10-18

SR04M-2 trigger/echo is now enabled on ESP32 D25/D33. A GPIO edge interrupt captures echo widths without blocking the IMU/main loop. Triggers are spaced at 100 ms (10 Hz), with a 40 ms timeout. Firmware sends raw echo_us, a valid sample counter and MCU sample time. Invalid/missing echoes do not carry a new distance. The Pi gateway preserves that raw pulse. The new dashboard adapter estimates probe-to-surface distance using 343 m/s and displays centimetres, pulse duration, status and receipt time. Stale or invalid samples are blank. No tank depth, percentage, litres or fuel calculation is implemented. GPS remains excluded. The dashboard and sensor services are started for verification; camera and GPS services remain stopped. Firmware rollback binaries are in build/esp32-before-ultrasonic.
