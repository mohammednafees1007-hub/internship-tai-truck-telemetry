# Live Raspberry Pi deployment

This checkout is integrated with the existing Pi prototype in the sibling `prototype` directory. Open http://127.0.0.1:3000 or http://192.168.29.243:3000 on the same LAN.

Production entry: `src/PiDashboard.tsx`; compiled by `npm run build`. `npm run lint` checks the active Pi entry. The original application and reference views remain available as source; the Pi build excludes their sample data and alternative hardware/model supervisors.

Runtime: `../prototype/dashboard_service/app.py`, installed as `prototype-dashboard.service`. It connects to the already commissioned gateway and camera services. Full operation, architecture, source units, persistence, limitations and verification: `../prototype/docs/NEW_DASHBOARD.md`.

From the workspace root run `prototype/scripts/build_dashboard.sh` to rebuild with the local ARM64 Node runtime. `prototype/scripts/start.sh` starts the gateway and dashboard. Start the camera using Driver Monitoring. GPS and fuel are excluded. Motion alerts require mounting-axis confirmation in Settings. UID 229D3000 is registered locally to `ganash`; the live registration is stored in the Pi SQLite database, not bundled into the frontend or committed to source.
