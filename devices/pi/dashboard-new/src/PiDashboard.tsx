import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Camera,
  Users,
  Truck,
  Bell,
  Settings,
  Menu,
  RefreshCw,
  Download,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Sidebar } from "./components/Sidebar";
import type { ActiveNavTab } from "./types";

type Driver = { uid: string; name: string };
type Audit = {
  id: number;
  timestamp: string;
  kind: string;
  message: string;
  severity: string;
  ack: number;
};
type Config = {
  braking: number;
  acceleration: number;
  cornering: number;
  rotation: number;
  vibration: number;
  persistence_ms: number;
  calibrated: boolean;
};
type Packet = {
  gateway_connected: boolean;
  sensor: any;
  fatigue: any;
  motion: string;
  health: any;
  server_time: string;
};
const panel = "rounded-xl border border-slate-800 bg-slate-900/70 p-5";
const button =
  "rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-40";
const input =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100";
const numeric = (v: unknown, n = 3) =>
  typeof v === "number" && Number.isFinite(v) ? v.toFixed(n) : "—";
const stamp = (v: string) => (v ? new Date(v).toLocaleString() : "—");
async function api(path: string, method = "GET", body?: unknown) {
  const r = await fetch("/api/pi/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!r.ok) throw Error(`Request failed (${r.status})`);
  return r.json();
}
export function orientation(q: any) {
  if (
    !q ||
    !["w", "x", "y", "z"].every(
      (k) => typeof q[k] === "number" && Number.isFinite(q[k]),
    )
  )
    return null;
  let { w, x, y, z } = q;
  const norm = Math.hypot(w, x, y, z);
  if (norm < 0.1) return null;
  w /= norm;
  x /= norm;
  y /= norm;
  z /= norm;
  return {
    roll:
      (Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y)) * 180) /
      Math.PI,
    pitch:
      (Math.asin(Math.max(-1, Math.min(1, 2 * (w * y - z * x)))) * 180) /
      Math.PI,
    yaw:
      (Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z)) * 180) /
      Math.PI,
  };
}
function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className={panel}>
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-100">{value}</div>
      {hint && <p className="mt-2 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
export default function PiDashboard() {
  const [tab, setTab] = useState<ActiveNavTab>("dashboard"),
    [mobile, setMobile] = useState(false),
    [p, setP] = useState<Packet | null>(null),
    [linked, setLinked] = useState(false),
    [rows, setRows] = useState<any[]>([]),
    [drivers, setDrivers] = useState<Driver[]>([]),
    [events, setEvents] = useState<Audit[]>([]),
    [config, setConfig] = useState<Config | null>(null),
    [name, setName] = useState(""),
    [uid, setUid] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [fatigueRows, setFatigueRows] = useState<any[]>([]),
    [cameraUrl, setCameraUrl] = useState(""),
    [frameOk, setFrameOk] = useState(false);
  const packet = useRef<Packet | null>(null),
    lastSample = useRef(""),
    lastRender = useRef(0),
    cameraBusy = useRef(false);
  useEffect(() => {
    let closed = false,
      ws: WebSocket | undefined,
      retry: ReturnType<typeof setTimeout>;
    function connect() {
      ws = new WebSocket(
        `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/pi/stream`,
      );
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        lastRender.current = Date.now();
        packet.current = data;
        setLinked(true);
        setP(data);
      };
      ws.onclose = () => {
        setLinked(false);
        packet.current = null;
        setP(null);
        if (!closed) retry = setTimeout(connect, 1000);
      };
    }
    connect();
    return () => {
      closed = true;
      clearTimeout(retry);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, []);
  useEffect(() => {
    let done = false;
    async function load() {
      try {
        const [d, e, c] = await Promise.all([
          api("drivers"),
          api("events"),
          api("settings"),
        ]);
        if (!done) {
          setDrivers(d);
          setEvents(e);
          setConfig((prev) => prev ?? c);
        }
      } catch {
        if (!done) setNotice("Dashboard service unavailable");
      }
    }
    load();
    const timer = setInterval(load, 2000);
    return () => {
      done = true;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    const timer = setInterval(() => {
      if (Date.now() - lastRender.current > 1500) {
        setLinked(false);
        setP(null);
        packet.current = null;
      }
      const current = packet.current,
        s = current?.sensor;
      if (!s) {
        setRows((prev) =>
          prev.length
            ? [
                ...prev.slice(-149),
                {
                  time: new Date().toLocaleTimeString(),
                  x: null,
                  y: null,
                  z: null,
                },
              ]
            : prev,
        );
        return;
      }
      const key = s.source.esp_boot_id + ":" + s.source.imu_seq.linear;
      if (key === lastSample.current && s.imu.status === "ok") return;
      lastSample.current = key;
      const i = s.imu;
      setRows((prev) => [
        ...prev.slice(-149),
        {
          time: new Date().toLocaleTimeString(),
          timestamp: i.received_at,
          x: i.status === "ok" ? i.lin_accel_x : null,
          y: i.status === "ok" ? i.lin_accel_y : null,
          z: i.status === "ok" ? i.lin_accel_z : null,
        },
      ]);
    }, 200);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (tab !== "monitoring") return;
    let done = false,
      lastUrl = "";
    async function frame() {
      if (cameraBusy.current) return;
      cameraBusy.current = true;
      try {
        const r = await fetch("/api/pi/camera/frame", { cache: "no-store" });
        if (!r.ok) throw Error();
        const url = URL.createObjectURL(await r.blob());
        if (done) {
          URL.revokeObjectURL(url);
          return;
        }
        setCameraUrl(url);
        setFrameOk(true);
        if (lastUrl) URL.revokeObjectURL(lastUrl);
        lastUrl = url;
      } catch {
        if (!done) setFrameOk(false);
      } finally {
        cameraBusy.current = false;
      }
    }
    frame();
    const timer = setInterval(frame, 200);
    return () => {
      done = true;
      clearInterval(timer);
      if (lastUrl) URL.revokeObjectURL(lastUrl);
    };
  }, [tab]);
  useEffect(() => {
    const f = p?.fatigue;
    if (!f?.seq) return;
    setFatigueRows((prev) => [
      ...prev.slice(-149),
      {
        time: new Date(f.captured_at).toLocaleTimeString(),
        score: f.status === "ok" ? f.results?.fatigue_score : null,
      },
    ]);
  }, [p?.fatigue?.boot_id, p?.fatigue?.seq]);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const s = p?.sensor,
    i = s?.imu,
    r = s?.rfid,
    f = p?.fatigue,
    result = f?.status === "ok" ? f.results : null,
    imuOk = linked && i?.status === "ok",
    q = imuOk ? i.quaternion : null,
    angles = orientation(q),
    lastCard = r?.card_id,
    activeDriver = r?.status === "ok" ? r.driver_name : null;
  const freshFace = linked && f?.status === "ok" && f.face_detected;
  const titles: Partial<Record<ActiveNavTab, string>> = {
    dashboard: "Fleet Overview",
    intelligence: "Live Vehicle Intelligence",
    fleet: "Vehicle Management",
    drivers: "Driver Management",
    monitoring: "AI Driver Fatigue Monitoring",
    sensors: "BNO085 Vehicle Sensors",
    notifications: "Alerts & Notifications",
    settings: "Pi Configuration",
  };
  const unread = events.filter((e) => !e.ack && e.severity !== "info").length;
  const recent = events.slice(0, 8);
  const audit = (items: Audit[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-slate-400">
          <tr>
            {["Time", "Source", "Event", "Status", ""].map((x, j) => (
              <th className="p-3" key={j}>
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id} className="border-t border-slate-800">
              <td className="p-3 whitespace-nowrap text-slate-400">
                {stamp(e.timestamp)}
              </td>
              <td className="p-3">{e.kind}</td>
              <td className="p-3">{e.message}</td>
              <td className="p-3">{e.ack ? "Acknowledged" : e.severity}</td>
              <td>
                {!e.ack && (
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        await api("events/" + e.id + "/ack", "POST");
                        setEvents(await api("events"));
                      })
                    }
                  >
                    Acknowledge
                  </button>
                )}
              </td>
            </tr>
          ))}
          {!items.length && (
            <tr>
              <td colSpan={5} className="p-8 text-center text-slate-400">
                No recorded events yet
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
  const ultrasonic = s?.ultrasonic;
  const distanceMm =
    linked && ultrasonic?.status === "ok"
      ? ultrasonic.estimated_distance_mm
      : null;
  const metrics = (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="ESP32 / Pi gateway"
          value={linked && p?.gateway_connected ? "Connected" : "Offline"}
          hint="USB serial • 460800 baud"
        />
        <Stat
          label="BNO085 IMU"
          value={imuOk ? "Live" : i?.status || "Unavailable"}
          hint={`Source: ${numeric(p?.health.source_rates_hz?.linear, 1)} Hz • dashboard 10 Hz`}
        />
        <Stat
          label="Driver identification"
          value={
            activeDriver || (lastCard ? "Unassigned card" : "No card scanned")
          }
          hint={
            lastCard
              ? `Last UID: ${lastCard} · ${r?.status}`
              : "Tap a card on RC522"
          }
        />
        <Stat
          label="Ultrasonic distance"
          value={
            typeof distanceMm === "number"
              ? numeric(distanceMm / 10, 1) + " cm"
              : "—"
          }
          hint={
            "Status: " +
            (ultrasonic?.status || "Unavailable") +
            " • 10 Hz target"
          }
        />
        <Stat
          label="Fatigue model"
          value={
            freshFace
              ? result?.fatigue_state
              : f?.status || "Stopped / unavailable"
          }
          hint={
            freshFace
              ? `Model score ${result?.fatigue_score}/100`
              : f?.status === "no_face"
                ? "Camera running • no face detected"
                : "Start the camera in Driver Monitoring"
          }
        />
      </div>
    </>
  );
  const ultrasonicPanel = (
    <section className={panel}>
      <h2 className="text-lg font-semibold">
        Ultrasonic probe · distance to surface
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs uppercase text-slate-400">Distance</p>
          <p className="mt-2 text-3xl font-bold text-cyan-300">
            {typeof distanceMm === "number"
              ? numeric(distanceMm / 10, 1) + " cm"
              : "—"}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-400">Echo pulse</p>
          <p className="mt-2 font-mono">{ultrasonic?.echo_us ?? "—"} µs</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-400">Source status</p>
          <p className="mt-2">{ultrasonic?.status || "Unavailable"}</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">
        Pi receipt: {stamp(ultrasonic?.received_at)} • Valid sample:{" "}
        {s?.source.ultrasonic_seq ?? "—"} • ESP32 D25 trigger / D33 echo
      </p>
      <p className="mt-2 text-xs text-slate-400">
        Estimated using 343 m/s sound speed. This is probe-to-surface distance,
        not liquid depth or litres. Tank dimensions and reference distances are
        not configured. An absent or invalid echo is blank, not zero.
      </p>
    </section>
  );
  const imu = (
    <>
      <section className={panel}>
        <div className="flex flex-wrap justify-between gap-3">
          <h2 className="text-lg font-semibold">Linear acceleration</h2>
          <span className="text-xs text-slate-400">
            m/s² • gravity removed • sampled chart, 30-second window
          </span>
        </div>
        <div className="mt-5 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows}>
              <CartesianGrid stroke="#243449" strokeDasharray="3 3" />
              <XAxis dataKey="time" minTickGap={60} stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{
                  background: "#0f172a",
                  border: "1px solid #334155",
                }}
              />
              <Legend />
              {["x", "y", "z"].map((axis, j) => (
                <Line
                  key={axis}
                  type="linear"
                  dataKey={axis}
                  name={axis.toUpperCase() + " (m/s²)"}
                  stroke={["#38bdf8", "#34d399", "#a78bfa"][j]}
                  dot={false}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={panel}>
          <h2 className="font-semibold">Acceleration · m/s²</h2>
          {["x", "y", "z"].map((axis) => (
            <div className="mt-3 flex justify-between font-mono" key={axis}>
              <span>{axis.toUpperCase()}</span>
              <span>{numeric(imuOk ? i["lin_accel_" + axis] : null)}</span>
            </div>
          ))}
        </section>
        <section className={panel}>
          <h2 className="font-semibold">Angular velocity · °/s</h2>
          {["x", "y", "z"].map((axis) => (
            <div className="mt-3 flex justify-between font-mono" key={axis}>
              <span>{axis.toUpperCase()}</span>
              <span>
                {numeric(imuOk ? (i["gyro_" + axis] * 180) / Math.PI : null)}
              </span>
            </div>
          ))}
          <p className="mt-3 text-xs text-slate-400">
            Source rad/s converted explicitly to °/s.
          </p>
        </section>
        <section className={panel}>
          <h2 className="font-semibold">Orientation · degrees</h2>
          {["roll", "pitch", "yaw"].map((axis) => (
            <div className="mt-3 flex justify-between font-mono" key={axis}>
              <span>{axis}</span>
              <span>{numeric(angles?.[axis as keyof typeof angles], 1)}</span>
            </div>
          ))}
          <p className="mt-3 text-xs text-slate-400">
            Relative sensor orientation; yaw is not a GPS heading.
          </p>
        </section>
      </div>
      <section className={panel}>
        <h2 className="font-semibold">Quaternion and source timing</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {["w", "x", "y", "z"].map((axis) => (
            <div className="font-mono" key={axis}>
              {axis}: {numeric(q?.[axis], 5)}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-400">
          Pi receipt: {stamp(i?.received_at)} • ESP packet:{" "}
          {s?.source.esp_seq ?? "—"} • IMU status: {i?.status || "Unavailable"}
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Prototype motion state:{" "}
          <span className="text-amber-300">
            {linked ? p?.motion : "Unavailable"}
          </span>
          . Confirm mounting axes in Settings before enabling motion alerts.
        </p>
      </section>
    </>
  );
  function download() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exported_at: new Date().toISOString(),
            snapshot: p,
            chart_samples: rows,
            events,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pi-telemetry.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">
      <Sidebar
        activeTab={tab}
        liveConnected={linked && !!p?.gateway_connected}
        onTabChange={setTab}
        vehicles={[]}
        unreadAlertsCount={unread}
        isMobileOpen={mobile}
        onCloseMobile={() => setMobile(false)}
      />
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              className="lg:hidden"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </button>
            <div>
              <h1 className="text-xl font-bold">
                {titles[tab] || "Pi Dashboard"}
              </h1>
              <p className="text-xs text-slate-400">
                Single vehicle prototype • Raspberry Pi 5 • Live local hardware
              </p>
            </div>
          </div>
          <span
            className={
              "flex items-center gap-2 text-sm " +
              (linked ? "text-emerald-400" : "text-amber-400")
            }
          >
            {linked ? <Wifi size={17} /> : <WifiOff size={17} />}{" "}
            {linked ? "Pi connected" : "Reconnecting"}
          </span>
        </header>
        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-slate-400">
            GPS and fuel calculations are excluded. Ultrasonic distance is live.
            Vehicle speed, mileage, ignition, and engine values are unavailable. RFID
            identifies a driver; it does not activate the vehicle.
          </div>
          {notice && (
            <div
              role="status"
              className="rounded-lg border border-blue-800 bg-blue-950/40 p-3 text-blue-200"
            >
              {notice}
            </div>
          )}
          {(
            ["dashboard", "intelligence", "sensors", "fleet"] as string[]
          ).includes(tab) && metrics}
          {(["dashboard", "intelligence", "sensors"] as string[]).includes(
            tab,
          ) && (
            <>
              {ultrasonicPanel}
              {imu}
            </>
          )}
          {tab === "fleet" && (
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                Vehicle prototype · veh-1
              </h2>
              <p className="mt-4 text-slate-300">
                Device: {s?.device_id || "truck_esp32_01"}
              </p>
              <p className="mt-3">Driver: {activeDriver || "Not identified"}</p>
              <p className="mt-3 text-sm text-slate-400">
                Vehicle plate and specifications have not been supplied. No
                sample fleet records are presented as live vehicles.
              </p>
            </section>
          )}
          {tab === "monitoring" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    Camera Module 3 · local inference
                  </h2>
                  <p className="text-sm text-slate-400">
                    Status: {f?.status || "Unavailable"} • 5 FPS target • no
                    video recording
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        await api("camera", "POST", { enabled: true });
                        setNotice(
                          "Camera service started. Waiting for a fresh frame.",
                        );
                      })
                    }
                  >
                    Start camera
                  </button>
                  <button
                    className={button}
                    disabled={busy}
                    onClick={() =>
                      action(async () => {
                        await api("camera", "POST", { enabled: false });
                        setFrameOk(false);
                        setNotice("Camera and fatigue inference stopped.");
                      })
                    }
                  >
                    Stop camera
                  </button>
                </div>
              </div>
              <div className="grid gap-6 xl:grid-cols-2">
                <section className={panel}>
                  {frameOk && linked ? (
                    <img
                      className="aspect-[4/3] w-full rounded-lg object-contain"
                      src={cameraUrl}
                      alt="Live Pi camera"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-slate-950 text-slate-400">
                      <Camera className="mr-3" />
                      Camera stopped or unavailable
                    </div>
                  )}
                  <p className="mt-3 text-xs text-slate-400">
                    Captured: {stamp(f?.captured_at)} • Frame {f?.seq ?? "—"}
                  </p>
                </section>
                <section className={panel}>
                  <h2 className="text-lg font-semibold">
                    {freshFace
                      ? "Face detected"
                      : f?.status === "no_face"
                        ? "No face detected"
                        : "Monitoring unavailable"}
                  </h2>
                  <p className="my-4 text-3xl font-bold text-amber-300">
                    {freshFace ? result.fatigue_state : "—"}
                  </p>
                  <dl className="grid grid-cols-2 gap-3">
                    {Object.entries({
                      "Model score": freshFace
                        ? result.fatigue_score + "/100"
                        : "—",
                      "Left eye": freshFace ? result.left_eye_status : "—",
                      "Right eye": freshFace ? result.right_eye_status : "—",
                      Mouth: freshFace ? result.mouth_status : "—",
                      "Left EAR": numeric(result?.ear_left),
                      "Right EAR": numeric(result?.ear_right),
                      "Mouth ratio": numeric(result?.mar),
                      "Blink count": result?.total_blinks ?? "—",
                      Yawns: result?.total_yawns ?? "—",
                      Inference:
                        numeric(freshFace ? f.inference_ms : null, 1) + " ms",
                      "Head yaw": numeric(result?.head_pose?.yaw, 1) + "°",
                      "Head pitch": numeric(result?.head_pose?.pitch, 1) + "°",
                      "Head roll": numeric(result?.head_pose?.roll, 1) + "°",
                    }).map(([k, v]) => (
                      <React.Fragment key={k}>
                        <dt className="text-slate-400">{k}</dt>
                        <dd>{v}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                  <p className="mt-5 text-xs text-slate-400">
                    Model predictions can be incorrect. PERCLOS and eye-closure
                    duration are not supplied by this model. No face or a
                    stopped feed is unavailable, not a normal fatigue result.
                  </p>
                </section>
              </div>
              <section className={panel}>
                <h2 className="font-semibold">
                  Fatigue score trend · current session
                </h2>
                <div className="mt-4 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={fatigueRows}>
                      <CartesianGrid stroke="#243449" strokeDasharray="3 3" />
                      <XAxis dataKey="time" stroke="#94a3b8" minTickGap={60} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" />
                      <Tooltip contentStyle={{ background: "#0f172a" }} />
                      <Line
                        dataKey="score"
                        stroke="#fbbf24"
                        dot={false}
                        isAnimationActive={false}
                        connectNulls={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
          {tab === "drivers" && (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <Stat
                  label="RC522 reader"
                  value={r?.status || "Unavailable"}
                  hint="SPI via ESP32 USB gateway"
                />
                <Stat
                  label="Last scanned UID"
                  value={lastCard || "—"}
                  hint={stamp(r?.last_scan_timestamp)}
                />
                <Stat
                  label="Driver"
                  value={activeDriver || "Unassigned"}
                  hint="Name lookup only; no vehicle lockout"
                />
              </div>
              <section className={panel}>
                <h2 className="mb-4 text-lg font-semibold">
                  Register or update a driver card
                </h2>
                <form
                  className="grid gap-3 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    action(async () => {
                      setDrivers(
                        await api("drivers", "PUT", {
                          uid: uid.toUpperCase().replace(/[\s:]/g, ""),
                          name,
                        }),
                      );
                      setNotice("Driver card saved on the Pi.");
                      setName("");
                      setUid("");
                    });
                  }}
                >
                  <label className="text-sm text-slate-400">
                    Driver name
                    <input
                      className={input + " mt-2"}
                      value={name}
                      maxLength={80}
                      required
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label className="text-sm text-slate-400">
                    RFID UID
                    <input
                      className={input + " mt-2"}
                      value={uid}
                      maxLength={40}
                      required
                      onChange={(e) => setUid(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className={button}
                    disabled={!lastCard}
                    onClick={() => setUid(lastCard)}
                  >
                    Use last scanned card
                  </button>
                  <button className={button} disabled={busy}>
                    Save driver card
                  </button>
                </form>
              </section>
              <section className={panel}>
                <h2 className="mb-4 font-semibold">Saved cards</h2>
                {drivers.length ? (
                  drivers.map((d) => (
                    <div
                      key={d.uid}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 py-4"
                    >
                      <div>
                        {d.name}
                        <span className="ml-4 font-mono text-sm text-slate-400">
                          {d.uid}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          className={button}
                          onClick={() => {
                            setName(d.name);
                            setUid(d.uid);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className={button}
                          disabled={busy}
                          onClick={() =>
                            action(async () => {
                              setDrivers(
                                await api("drivers/" + d.uid, "DELETE"),
                              );
                            })
                          }
                        >
                          Remove mapping
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400">
                    No driver names registered yet. Scan a card and enter its
                    driver's name.
                  </p>
                )}
              </section>
            </>
          )}
          {tab === "notifications" && (
            <section className={panel}>
              <h2 className="mb-4 text-lg font-semibold">
                Hardware and model event log
              </h2>
              <p className="mb-4 text-sm text-slate-400">
                Persistent Pi log • latest 100 shown • maximum 1,000 retained •
                timestamps in your browser's local time
              </p>
              {audit(events)}
            </section>
          )}
          {tab === "settings" && config && (
            <section className={panel}>
              <h2 className="text-lg font-semibold">Motion event thresholds</h2>
              <p className="my-4 text-sm text-slate-400">
                Prototype detector uses gravity-free acceleration and sustained
                samples. Verify sensor +X points forward, +Y sideways and +Z up
                before enabling. Thresholds do not establish driving safety.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  action(async () => {
                    setConfig(await api("settings", "PUT", config));
                    setNotice("Motion settings saved on the Pi.");
                  });
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries({
                    braking: "Braking magnitude (m/s²)",
                    acceleration: "Acceleration (m/s²)",
                    cornering: "Cornering acceleration (m/s²)",
                    rotation: "Cornering rotation (°/s)",
                    vibration: "Vibration RMS alert (m/s²)",
                    persistence_ms: "Minimum persistence (ms)",
                  }).map(([k, label]) => (
                    <label className="text-sm text-slate-400" key={k}>
                      {label}
                      <input
                        className={input + " mt-2"}
                        type="number"
                        min={k === "persistence_ms" ? 100 : 0.1}
                        max={
                          k === "persistence_ms"
                            ? 10000
                            : k === "rotation"
                              ? 1000
                              : 100
                        }
                        step={k === "persistence_ms" ? 1 : 0.1}
                        required
                        value={config[k as keyof Config] as number}
                        onChange={(e) =>
                          setConfig({ ...config, [k]: Number(e.target.value) })
                        }
                      />
                    </label>
                  ))}
                </div>
                <label className="my-5 flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={config.calibrated}
                    onChange={(e) =>
                      setConfig({ ...config, calibrated: e.target.checked })
                    }
                  />
                  Mounting axes verified; enable motion event detection
                </label>
                <button className={button} disabled={busy}>
                  Save motion settings
                </button>
              </form>
              <div className="mt-6 border-t border-slate-800 pt-5 text-sm text-slate-400">
                <p>
                  Pi gateway: 50 Hz source target • dashboard updates: 10 Hz •
                  charts: 5 Hz • camera: 5 FPS target
                </p>
                <p className="mt-2">
                  Source receipt times and counters are retained. Missing data
                  stays unavailable. Driver mappings, settings and event history
                  survive restart.
                </p>
                <button className={button + " mt-4"} onClick={download}>
                  <Download className="mr-2 inline h-4 w-4" />
                  Export snapshot and event log
                </button>
              </div>
            </section>
          )}
          {(["dashboard", "intelligence"] as string[]).includes(tab) && (
            <section className={panel}>
              <div className="mb-4 flex justify-between">
                <h2 className="font-semibold">Recent events</h2>
                <button
                  className="text-sm text-blue-400"
                  onClick={() => setTab("notifications")}
                >
                  View all
                </button>
              </div>
              {audit(recent)}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
