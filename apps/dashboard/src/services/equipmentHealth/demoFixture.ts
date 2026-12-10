import type { EquipmentHealthPolicy, Observation, ReportingExpectation, SourcePolicy, VehicleInput } from './contract';

const minute = 60_000;
const active: ReportingExpectation = { kind: 'periodic', cadenceMs: minute, staleAfterMs: 3 * minute };
const silence: ReportingExpectation = { kind: 'expected-silence' };
const unknown: ReportingExpectation = { kind: 'unobservable' };

function activeOnly(kind: SourcePolicy['kind'], expectation = active): SourcePolicy {
  return {
    kind,
    reporting: { 'ignition-on': expectation, 'ignition-off': silence, sleeping: silence, unknown },
  };
}

const activeTracker = { ...active, criticalAfterMs: 10 * minute };
const sleepingTracker: ReportingExpectation = { kind: 'periodic', cadenceMs: 5 * minute, staleAfterMs: 15 * minute, criticalAfterMs: 30 * minute };
export const demoEquipmentHealthPolicy = {
  version: 1,
  wakeGraceMs: 2 * minute,
  sources: {
    tracker: {
      kind: 'tracker',
      reporting: {
        'ignition-on': activeTracker,
        'ignition-off': activeTracker,
        sleeping: sleepingTracker,
        // The slower heartbeat policy still checks the tracker when sleep has not been observed.
        unknown: sleepingTracker,
      },
    },
    gps: { ...activeOnly('gps'), gpsQuality: { freshForMs: 2 * minute, minimumSatellitesUsed: 4 } },
    can: activeOnly('can'),
    criticalCan: activeOnly('can', { ...active, criticalAfterMs: 10 * minute }),
    imu: activeOnly('imu'),
    probe: { ...activeOnly('ultrasonic'), range: { metric: 'distance', unit: 'cm', min: 5, max: 80, consecutiveSamples: 3 } },
    reader: activeOnly('rfid', { ...active, kind: 'event-driven' }),
  },
  gapTrend: {
    windowMs: 60 * minute,
    minimumEligibleMs: 45 * minute,
    minimumRecentGaps: 3,
    minimumIncreasePerHour: 2,
    minimumRateRatio: 2,
  },
} satisfies EquipmentHealthPolicy;

export const demoAsOfMs = Date.parse('2026-12-08T09:00:00Z');

function simulatedTime(observedSecondsAgo: number, receivedSecondsAgo: number) {
  return {
    observedAtMs: demoAsOfMs - observedSecondsAgo * 1_000,
    receivedAtMs: demoAsOfMs - receivedSecondsAgo * 1_000,
    provenance: 'simulated' as const,
  };
}

export const healthyDemoVehicle: VehicleInput = {
  id: 'V01',
  provenance: 'simulated',
  trackingEnabledAtMs: demoAsOfMs - 20 * minute,
  sources: [
    { id: 'tracker', kind: 'tracker', installed: true, policyId: 'tracker', required: true },
    { id: 'gps', kind: 'gps', installed: true, policyId: 'gps', required: true, viaTrackerId: 'tracker' },
    { id: 'can', kind: 'can', installed: true, policyId: 'can', required: true, viaTrackerId: 'tracker' },
    { id: 'imu', kind: 'imu', installed: true, policyId: 'imu', required: false, viaTrackerId: 'tracker' },
    { id: 'probe', kind: 'ultrasonic', installed: true, policyId: 'probe', required: false, viaTrackerId: 'tracker' },
    { id: 'reader', kind: 'rfid', installed: true, policyId: 'reader', required: false, viaTrackerId: 'tracker' },
    { id: 'camera', kind: 'camera', installed: false },
  ],
  observations: [
    { kind: 'operating-mode', mode: 'ignition-on', ...simulatedTime(600, 599) },
    { kind: 'heartbeat', sourceId: 'tracker', identity: { bootId: 'v01-test-boot', sequence: 10 }, ...simulatedTime(12, 10) },
    { kind: 'measurement', sourceId: 'gps', result: { value: { kind: 'gps', latitudeDeg: 12, longitudeDeg: 77, accuracyM: 4 } }, ...simulatedTime(15, 11) },
    { kind: 'measurement', sourceId: 'can', result: { value: { kind: 'can', frameId: 0x18fef100, bytes: [0x43, 0x27] } }, ...simulatedTime(18, 13) },
    { kind: 'measurement', sourceId: 'imu', result: { value: { kind: 'imu', linearAccelerationMps2: [0.1, 0.2, 0.1] } }, ...simulatedTime(19, 13) },
    { kind: 'measurement', sourceId: 'probe', result: { value: { kind: 'ultrasonic', distanceCm: 28 } }, ...simulatedTime(14, 12) },
    { kind: 'device-health', sourceId: 'reader', state: 'ready', ...simulatedTime(16, 12) },
  ],
};

function atAge(observation: Observation, seconds: number): Observation {
  return { ...observation, ...simulatedTime(seconds + 2, seconds), identity: undefined };
}

function scenario(id: string, title: string, observations: readonly Observation[], options?: Partial<Pick<VehicleInput, 'sources' | 'trackingEnabledAtMs'>>) {
  return { title, input: { ...healthyDemoVehicle, ...options, id, observations } };
}

const healthy = healthyDemoVehicle.observations;
const reports = healthy.filter(observation => observation.kind !== 'operating-mode');

function withoutReports(...sourceIds: string[]) {
  return [
    ...healthy.filter(observation => !('sourceId' in observation) || !sourceIds.includes(observation.sourceId)),
    ...Array.from({ length: 19 }, (_, index) => atAge(reports[0], (index + 1) * 60)),
  ];
}

const trendHistory: Observation[] = [{ kind: 'operating-mode', mode: 'ignition-on', ...simulatedTime(9_000, 9_000) }];
const probeGaps = [[98, 101], [50, 53], [38, 41], [26, 29], [14, 17]];
for (let age = 149; age >= 1; age--) {
  for (const observation of reports) {
    if (observation.sourceId === 'probe' && probeGaps.some(([first, last]) => age >= first && age <= last)) continue;
    trendHistory.push(atAge(observation, age * 60));
  }
}
trendHistory.push(...reports);

export const demoFleet = [
  { title: 'All expected sources reporting', input: healthyDemoVehicle },
  scenario('V02', 'Tracker heartbeat lost', [atAge(healthy[0], 24 * 60), ...reports.map(observation => atAge(observation, 12 * 60))], {
    trackingEnabledAtMs: demoAsOfMs - 30 * minute,
  }),
  scenario('V03', 'GPS stale with low satellite count', [
    ...withoutReports('gps'), atAge(reports.find(item => item.sourceId === 'gps')!, 5 * 60),
    { kind: 'gps-quality', sourceId: 'gps', satellitesUsed: 2, ...simulatedTime(26, 24) },
  ]),
  scenario('V04', 'CAN has never reported', withoutReports('can')),
  scenario('V05', 'Probe reports repeated echo errors', [
    ...withoutReports('probe'), atAge(reports.find(item => item.sourceId === 'probe')!, 40),
    ...[29, 19, 9].map((age): Observation => ({ kind: 'device-health', sourceId: 'probe', state: 'error', code: 'echo-timeout', ...simulatedTime(age, age - 1) })),
  ]),
  scenario('V06', 'Probe reporting gaps becoming more frequent', trendHistory, { trackingEnabledAtMs: demoAsOfMs - 151 * minute }),
  scenario('V07', 'Prolonged GPS and required CAN loss', [
    ...withoutReports('gps', 'can').map(observation => observation.kind === 'operating-mode' ? atAge(observation, 20 * 60) : observation),
    ...reports.filter(item => item.sourceId === 'gps' || item.sourceId === 'can').map(item => atAge(item, 13 * 60)),
  ], { trackingEnabledAtMs: demoAsOfMs - 25 * minute,
    sources: healthyDemoVehicle.sources.map(source => source.id === 'can' && source.installed ? { ...source, policyId: 'criticalCan' } : source),
  }),
  scenario('V08', 'GPS missing with no diagnostic evidence', withoutReports('gps')),
  scenario('V09', 'Expected silence during sleep', [
    healthy[0], { kind: 'operating-mode', mode: 'sleeping', ...simulatedTime(480, 479) },
    atAge(reports[0], 4 * 60),
    ...reports.filter(item => item.kind !== 'heartbeat').map(item => atAge(item, 9 * 60)),
  ]),
  scenario('V10', 'Repeated out-of-range probe readings', [
    ...withoutReports('probe'),
    ...[90, 94, 98].map((distanceCm, index): Observation => ({
      kind: 'measurement', sourceId: 'probe', result: { value: { kind: 'ultrasonic', distanceCm } },
      ...simulatedTime(130 - index * 60, 128 - index * 60),
    })),
  ]),
];
