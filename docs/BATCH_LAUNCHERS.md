# One launcher

The configured laptop Desktop contains **Truck-Tracking.bat**. Its source is apps/dashboard/Truck-Tracking.bat and scripts/guided-start.ps1.

Default mode guides power/network setup, starts both local dashboards, verifies the public local tunnel, reconnects the Pi, opens current phone pairing when needed and prints source-by-source checks. Success closes the window automatically. A pending physical check keeps instructions available for retry; demo-only continuation is explicit.

`Truck-Tracking.bat stop` uses the same entry point to stop project services. It leaves Pi power on and does not stop phone GPS automatically. Process IDs and numerical creation times are checked before stopping recorded processes. Unknown port owners are not killed.

The former Start/Stop-Truck-Tracking and Start/Stop-Local-Demos Desktop batch files are removed. Historical handoffs are reference material; use the new entry point.
