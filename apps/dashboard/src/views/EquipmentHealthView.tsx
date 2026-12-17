import { useState } from 'react';
import { Activity, ArrowLeft, ChevronRight, CircleAlert, CircleCheck, Clock3, Truck } from 'lucide-react';
import { validateEquipmentHealthPolicy } from '../services/equipmentHealth/contract';
import { demoAsOfMs, demoEquipmentHealthPolicy, demoFleet } from '../services/equipmentHealth/demoFixture';
import { evaluateVehicleHealth, sourceLabels } from '../services/equipmentHealth/evaluate';
import type { SourceResult, VehicleStatus } from '../services/equipmentHealth/evaluate';

validateEquipmentHealthPolicy(demoEquipmentHealthPolicy);
const fleet = demoFleet.map(({ title, input }) => ({ title, ...evaluateVehicleHealth(input, demoEquipmentHealthPolicy, demoAsOfMs) }));

const severityStyle: Record<VehicleStatus, string> = {
  Healthy: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  'Needs Attention': 'border-amber-300 bg-amber-50 text-amber-900',
  Critical: 'border-rose-300 bg-rose-50 text-rose-800',
};
const modes = { 'ignition-on': 'Ignition on', 'ignition-off': 'Ignition off', sleeping: 'Sleeping', unknown: 'Mode unknown' };
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

function Time({ ms }: { ms: number }) {
  return <time dateTime={new Date(ms).toISOString()}>{clock.format(ms)} UTC</time>;
}

function ReportTime({ source }: { source: SourceResult }) {
  if (source.state === 'Not configured') return <span className="text-slate-500">—</span>;
  if (source.lastValidAtMs === undefined) return <span className="text-slate-600">Never reported</span>;
  const seconds = Math.floor((demoAsOfMs - source.lastValidAtMs) / 1000);
  const age = seconds < 60 ? `${seconds} s ago` : `${Math.floor(seconds / 60)} min ${seconds % 60} s ago`;
  return <><Time ms={source.lastValidAtMs} /><span className="block text-xs text-slate-500">{age} · {source.lastValidProvenance}</span></>;
}

export default function EquipmentHealthView({ standalone = false }: { standalone?: boolean }) {
  const [filter, setFilter] = useState<VehicleStatus | 'All vehicles'>('All vehicles');
  const [selectedId, setSelectedId] = useState('V03');
  const visible = filter === 'All vehicles' ? fleet : fleet.filter(vehicle => vehicle.status === filter);
  const selected = visible.find(vehicle => vehicle.id === selectedId) ?? visible[0];
  const findings = selected.sources.flatMap(source => source.findings.map(finding => ({ source, finding })))
    .sort((a, b) => Number(b.finding.severity === 'Critical') - Number(a.finding.severity === 'Critical'));
  const categories = [
    { name: 'All vehicles', icon: Truck, style: 'border-slate-300 bg-slate-100 text-slate-800' },
    { name: 'Healthy', icon: CircleCheck, style: severityStyle.Healthy },
    { name: 'Needs Attention', icon: Activity, style: severityStyle['Needs Attention'] },
    { name: 'Critical', icon: CircleAlert, style: severityStyle.Critical },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950 selection:bg-teal-200">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          {standalone ? (
            <span className="text-sm font-semibold text-slate-700">TAI internship · Mohammed Nafees H</span>
          ) : (
            <a href={import.meta.env.BASE_URL} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-teal-800">
              <ArrowLeft aria-hidden="true" className="size-4" /> Truck telemetry demo
            </a>
          )}
          <span className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900">Simulated data</span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-8 sm:pt-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Equipment Health</h1>
            <p className="mt-2 text-sm text-slate-600">Reporting status, early warnings and technician checks for ten simulated vehicles.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Clock3 aria-hidden="true" className="size-4" />
            <span>Evaluated {day.format(demoAsOfMs)} · <Time ms={demoAsOfMs} /></span>
          </div>
        </div>
        <div aria-label="Filter vehicles by status" role="group" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {categories.map(({ name, icon: Icon, style }) => {
            const count = name === 'All vehicles' ? fleet.length : fleet.filter(vehicle => vehicle.status === name).length;
            return (
              <button key={name} type="button" disabled={count === 0} aria-pressed={filter === name} onClick={() => setFilter(name)}
                className={`flex items-center gap-3 rounded-xl border bg-white px-3 py-3 text-left transition disabled:opacity-60 sm:px-4 ${filter === name ? 'border-teal-700 ring-1 ring-teal-700' : 'border-slate-200 hover:border-slate-400'}`}>
                <span className={`rounded-lg border p-2 ${style}`}><Icon aria-hidden="true" className="size-4" /></span>
                <span><span className="block text-xs font-semibold text-slate-600">{name}</span>
                  <span className="block text-2xl font-bold tabular-nums">{count}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <label className="block rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold lg:hidden">
            Vehicle
            <select value={selected.id} onChange={event => setSelectedId(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm font-medium">
              {visible.map(vehicle => <option value={vehicle.id} key={vehicle.id}>{vehicle.id} · {vehicle.title}</option>)}
            </select>
          </label>
          <section aria-labelledby="vehicle-list" className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
            <h2 id="vehicle-list" className="border-b border-slate-200 px-4 py-3.5 text-sm font-bold">Vehicles <span className="ml-1 font-medium text-slate-500">{visible.length}</span></h2>
            <ul className="divide-y divide-slate-100">
              {visible.map(vehicle => (
                <li key={vehicle.id}>
                  <button type="button" aria-pressed={selected.id === vehicle.id} onClick={() => setSelectedId(vehicle.id)}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left ${selected.id === vehicle.id ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><strong className="text-sm">{vehicle.id}</strong>
                        <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${severityStyle[vehicle.status]}`}>{vehicle.status}</span>
                      </span>
                      <span className="mt-1 block text-xs text-slate-600">{vehicle.title}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section aria-label={`Equipment report for ${selected.id}`} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 className="text-2xl font-bold tracking-tight">{selected.id}</h2>
                <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${severityStyle[selected.status]}`}>{selected.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{selected.title} · {modes[selected.mode]}</p>
            </div>
            <div className="p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-bold">Findings and technician checks</h3>
              {findings.length === 0 ? <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">No active findings for the expected equipment.</p> : (
                <div className="space-y-2.5">
                  {findings.map(({ source, finding }, index) => (
                    <details key={`${selected.id}/${source.id}/${finding.problem}`} open={index === 0} className="group rounded-lg border border-slate-200">
                      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                        <ChevronRight aria-hidden="true" className="size-4 shrink-0 transition group-open:rotate-90" />
                        <span>{finding.problem}</span>
                        <span className={`ml-auto shrink-0 rounded px-1.5 py-1 text-[11px] ${severityStyle[finding.severity]}`}>
                          {finding.kind === 'early-warning' ? 'Early warning' : finding.severity}
                        </span>
                      </summary>
                      <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-700">
                        <p><strong className="text-slate-950">Possible cause</strong><span className="block">{finding.possibleCause}</span></p>
                        <div><strong className="text-slate-950">Evidence</strong>
                          <ul className="mt-1 space-y-1.5">
                            {finding.evidence.map((item, index) => <li key={index} className="rounded bg-slate-50 p-2">
                              <span className="text-xs font-semibold capitalize text-teal-800">{item.provenance}{item.timeMs !== undefined && <> · <Time ms={item.timeMs} /></>}</span>
                              <span className="block">{item.text}</span>
                            </li>)}
                          </ul>
                          {finding.gapWindows && <div className="mt-2 text-xs text-slate-600">
                            {finding.gapWindows.map((window, index) => <div key={window.start} className="mb-1">
                              <p>{index === 0 ? 'Baseline' : 'Recent'} window · <Time ms={window.start} /> to <Time ms={window.end} /></p>
                              {window.gapStartsMs.length > 0 && <p>Gap starts · {window.gapStartsMs.map((ms, position) => <span key={ms}>{position > 0 && ', '}<Time ms={ms} /></span>)}</p>}
                            </div>)}
                          </div>}
                        </div>
                        <p><strong className="text-slate-950">Technician’s next check</strong><span className="block">{finding.nextCheck}</span></p>
                      </div>
                    </details>
                  ))}
                </div>
              )}
            </div>
            <div className="border-t border-slate-200 p-4 sm:p-5">
              <h3 className="mb-3 text-sm font-bold">Source status</h3>
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-600"><tr>
                  <th scope="col" className="w-[29%] pb-2 pr-2">Equipment</th>
                  <th scope="col" className="w-[39%] pb-2 pr-2">State</th>
                  <th scope="col" className="w-[32%] pb-2">Last valid report</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.sources.map(source => <tr key={source.id} className="align-top">
                    <th scope="row" className="py-2.5 pr-2 font-semibold">{sourceLabels[source.kind]}{source.kind === 'tracker' && <span className="block text-xs font-normal text-slate-500">Heartbeat receipt</span>}</th>
                    <td className="py-2.5 pr-2"><span className={source.state === 'OK' ? 'font-semibold text-emerald-800' : 'font-semibold text-slate-800'}>{source.state}</span>
                      {source.detail && <span className="mt-0.5 block text-xs text-slate-600">{source.detail}</span>}</td>
                    <td className="py-2.5 text-xs tabular-nums sm:text-sm"><ReportTime source={source} /></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
