export const operatingModes = ['ignition-on', 'ignition-off', 'sleeping', 'unknown'] as const;
export type OperatingMode = typeof operatingModes[number];

export type SourceKind = 'tracker' | 'gps' | 'can' | 'imu' | 'ultrasonic' | 'rfid' | 'camera';
export type Provenance = 'simulated' | 'live' | 'recorded';

export type ReportingExpectation =
  | {
      // Event-driven sources have a cadence for reader readiness, independent of scan events.
      kind: 'periodic' | 'event-driven';
      cadenceMs: number;
      staleAfterMs: number;
      criticalAfterMs?: number;
    }
  | { kind: 'expected-silence' }
  | { kind: 'unobservable' };

export interface SourcePolicy {
  kind: SourceKind;
  reporting: Record<OperatingMode, ReportingExpectation>;
  range?: { metric: 'distance'; unit: 'cm'; min: number; max: number; consecutiveSamples: number };
  gpsQuality?: { freshForMs: number; minimumSatellitesUsed: number };
}

export interface EquipmentHealthPolicy {
  version: 1;
  wakeGraceMs: number;
  sources: Record<string, SourcePolicy>;
  gapTrend: {
    windowMs: number;
    minimumEligibleMs: number;
    minimumRecentGaps: number;
    minimumIncreasePerHour: number;
    minimumRateRatio: number;
  };
}

export type SourceInventory = { id: string; kind: SourceKind } & (
  | { installed: false }
  | { installed: true; policyId: string; required: boolean; viaTrackerId?: string }
);

type Measurement =
  | { kind: 'gps'; latitudeDeg: number; longitudeDeg: number; accuracyM: number }
  | { kind: 'can'; frameId: number; bytes: readonly number[] }
  | { kind: 'imu'; linearAccelerationMps2: readonly [number, number, number] }
  | { kind: 'ultrasonic'; distanceCm: number }
  | { kind: 'rfid'; tagId: string }
  | { kind: 'camera'; frameSequence: number };

type ObservationTime = {
  // UTC epoch milliseconds on the source and collector clocks, respectively.
  observedAtMs: number;
  receivedAtMs: number;
  provenance: Provenance;
  identity?: { bootId: string; sequence: number };
};

type SourceObservation = { sourceId: string } & (
  | { kind: 'heartbeat' }
  | { kind: 'gps-quality'; satellitesUsed: number; hdop?: number }
  | { kind: 'measurement'; result: { value: Measurement } | { sourceKind: Measurement['kind']; invalidReason: string } }
  | { kind: 'device-health'; state: 'ready' | 'unavailable' }
  | { kind: 'device-health'; state: 'error'; code: string }
);

export type Observation = ObservationTime & (SourceObservation | { kind: 'operating-mode'; mode: OperatingMode });

export interface VehicleInput {
  id: string;
  trackingEnabledAtMs: number;
  provenance: Provenance;
  sources: readonly SourceInventory[];
  observations: readonly Observation[];
}

function requireValid(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const nonNegativeInteger = (value: number) => Number.isSafeInteger(value) && value >= 0;
const positiveInteger = (value: number) => Number.isSafeInteger(value) && value > 0;
const validTime = (value: number) => nonNegativeInteger(value) && Number.isFinite(new Date(value).getTime());

export function validateEquipmentHealthPolicy(policy: EquipmentHealthPolicy): void {
  requireValid(policy.version === 1, 'Unsupported equipment-health policy version');
  requireValid(nonNegativeInteger(policy.wakeGraceMs), 'Invalid wake grace');

  const trend = policy.gapTrend;
  requireValid(trend && positiveInteger(trend.windowMs) && positiveInteger(trend.minimumEligibleMs)
    && trend.minimumEligibleMs <= trend.windowMs, 'Invalid gap window coverage');
  requireValid(positiveInteger(trend.minimumRecentGaps)
    && Number.isFinite(trend.minimumIncreasePerHour) && trend.minimumIncreasePerHour > 0
    && Number.isFinite(trend.minimumRateRatio) && trend.minimumRateRatio > 1, 'Invalid gap trend thresholds');
  requireValid(policy.sources && Object.keys(policy.sources).length > 0, 'Missing source policies');

  for (const [id, source] of Object.entries(policy.sources)) {
    let reportingKind: 'periodic' | 'event-driven' | undefined;
    for (const mode of operatingModes) {
      const expectation = source.reporting?.[mode];
      requireValid(expectation, `Missing reporting policy for ${id} in ${mode}`);
      requireValid(mode !== 'unknown' || expectation.kind !== 'expected-silence', `Unknown mode cannot establish expected silence for ${id}`);
      if (expectation.kind === 'expected-silence' || expectation.kind === 'unobservable') continue;
      requireValid(expectation.kind === 'periodic' || expectation.kind === 'event-driven', `Invalid reporting type for ${id} in ${mode}`);
      requireValid(reportingKind === undefined || reportingKind === expectation.kind, `Inconsistent reporting type for ${id}`);
      reportingKind = expectation.kind;
      requireValid(positiveInteger(expectation.cadenceMs)
        && positiveInteger(expectation.staleAfterMs) && expectation.staleAfterMs >= expectation.cadenceMs
        && (expectation.criticalAfterMs === undefined || (positiveInteger(expectation.criticalAfterMs)
          && expectation.criticalAfterMs > expectation.staleAfterMs)), `Invalid reporting thresholds for ${id} in ${mode}`);
    }

    if (source.range) {
      const { metric, unit, min, max, consecutiveSamples } = source.range;
      requireValid(source.kind === 'ultrasonic' && metric === 'distance' && unit === 'cm', `Invalid measurement range unit for ${id}`);
      requireValid(Number.isFinite(min) && Number.isFinite(max) && min >= 0 && max > min
        && positiveInteger(consecutiveSamples), `Invalid measurement range for ${id}`);
    }
    if (source.gpsQuality) {
      requireValid(source.kind === 'gps' && positiveInteger(source.gpsQuality.freshForMs)
        && positiveInteger(source.gpsQuality.minimumSatellitesUsed), `Invalid GPS quality thresholds for ${id}`);
    }
  }
}

function validMeasurement(value: Measurement): boolean {
  switch (value.kind) {
    case 'gps':
      return Number.isFinite(value.latitudeDeg) && Math.abs(value.latitudeDeg) <= 90
        && Number.isFinite(value.longitudeDeg) && Math.abs(value.longitudeDeg) <= 180
        && Number.isFinite(value.accuracyM) && value.accuracyM >= 0;
    case 'can':
      return nonNegativeInteger(value.frameId) && value.frameId <= 0x1fffffff
        && value.bytes.length <= 64 && value.bytes.every(byte => nonNegativeInteger(byte) && byte <= 255);
    case 'imu':
      return value.linearAccelerationMps2.length === 3 && value.linearAccelerationMps2.every(Number.isFinite);
    case 'ultrasonic':
      return Number.isFinite(value.distanceCm);
    case 'rfid':
      return value.tagId.trim().length > 0;
    case 'camera':
      return nonNegativeInteger(value.frameSequence);
  }
}

export function validateVehicleInput(vehicle: VehicleInput, policy: EquipmentHealthPolicy): void {
  requireValid(vehicle.id.trim() && validTime(vehicle.trackingEnabledAtMs), 'Invalid vehicle identity or tracking start');
  const sources = new Map(vehicle.sources.map(source => [source.id, source]));
  requireValid(sources.size === vehicle.sources.length, `Duplicate source ID for ${vehicle.id}`);

  for (const source of vehicle.sources) {
    requireValid(source.id.trim(), `Missing source ID for ${vehicle.id}`);
    if (source.installed === false) continue;
    requireValid(Object.hasOwn(policy.sources, source.policyId) && policy.sources[source.policyId].kind === source.kind,
      `Missing or mismatched source policy for ${source.id}`);
    if (source.viaTrackerId !== undefined) {
      const tracker = sources.get(source.viaTrackerId);
      requireValid(source.kind !== 'tracker' && tracker?.installed && tracker.kind === 'tracker', `Invalid tracker dependency for ${source.id}`);
    }
  }

  for (const observation of vehicle.observations) {
    requireValid(validTime(observation.observedAtMs) && validTime(observation.receivedAtMs), 'Invalid observation timestamp');
    if (observation.identity) {
      requireValid(observation.identity.bootId.trim() && nonNegativeInteger(observation.identity.sequence), 'Invalid observation identity');
    }
    if (observation.kind === 'operating-mode') {
      requireValid(operatingModes.includes(observation.mode), 'Invalid operating mode');
      continue;
    }
    const source = sources.get(observation.sourceId);
    requireValid(source?.installed, `Observation has no installed source: ${observation.sourceId}`);
    switch (observation.kind) {
      case 'heartbeat':
        requireValid(source.kind === 'tracker', 'Heartbeat must identify a tracker');
        break;
      case 'gps-quality':
        requireValid(source.kind === 'gps' && nonNegativeInteger(observation.satellitesUsed)
          && (observation.hdop === undefined || (Number.isFinite(observation.hdop) && observation.hdop >= 0)), 'Invalid GPS diagnostic');
        break;
      case 'measurement': {
        const result = observation.result;
        requireValid(('value' in result ? result.value.kind : result.sourceKind) === source.kind, `Measurement kind does not match ${source.id}`);
        requireValid('value' in result ? validMeasurement(result.value) : result.invalidReason.trim(), `Invalid measurement payload for ${source.id}`);
        break;
      }
      case 'device-health':
        if (observation.state === 'error') requireValid(observation.code.trim(), `Missing error code for ${source.id}`);
        break;
    }
  }
}

type ReportingAge = {
  asOfMs: number;
  expectedSinceMs: number;
  lastReportingAtMs?: number;
};

// Pass the start of eligible reporting time after any wake grace. The caller selects
// a report visible at the evaluation time and uses receipt time for tracker connectivity.
export function reportingFreshness(source: SourceInventory, policy: EquipmentHealthPolicy, mode: OperatingMode, age: ReportingAge) {
  if (source.installed === false) return 'not-configured';
  const expectation = policy.sources[source.policyId].reporting[mode];
  if (expectation.kind !== 'periodic' && expectation.kind !== 'event-driven') return expectation.kind;
  const { asOfMs, expectedSinceMs, lastReportingAtMs } = age;
  const hasReport = lastReportingAtMs !== undefined && lastReportingAtMs <= asOfMs;
  if (hasReport && asOfMs - lastReportingAtMs < expectation.staleAfterMs) return 'current';
  if (asOfMs - expectedSinceMs < expectation.staleAfterMs) return 'waiting';
  return hasReport ? 'stale' : 'missing';
}
