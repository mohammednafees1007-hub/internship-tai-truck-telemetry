import { reportingFreshness, validateVehicleInput } from './contract';
import type { EquipmentHealthPolicy, OperatingMode, Provenance, SourceInventory, SourceKind, SourcePolicy, VehicleInput } from './contract';
import { gapWindowCounts, intersectAvailability, modeIntervals, reportingIntervals, sourceReports, trackerAvailability, visibleObservations } from './timeline';
import type { Report, ReportingInterval, SourceObservation } from './timeline';

export type VehicleStatus = 'Healthy' | 'Needs Attention' | 'Critical';
type Severity = Exclude<VehicleStatus, 'Healthy'>;
export type SourceState = 'OK' | 'Waiting' | 'Stale' | 'Missing' | 'Error' | 'Abnormal' | 'Expected silence' | 'Unobservable' | 'Not configured';
type Evidence = { text: string; provenance: Provenance; timeMs?: number };
type GapWindow = ReturnType<typeof gapWindowCounts>[number];

export interface Finding {
  kind: 'incident' | 'early-warning';
  severity: Severity;
  problem: string;
  possibleCause: string;
  nextCheck: string;
  evidence: Evidence[];
  gapWindows?: GapWindow[];
}

export interface SourceResult {
  id: string;
  kind: SourceKind;
  state: SourceState;
  detail?: string;
  lastValidAtMs?: number;
  lastValidProvenance?: Provenance;
  findings: Finding[];
}

export interface VehicleHealth {
  id: string;
  status: VehicleStatus;
  mode: OperatingMode;
  asOfMs: number;
  provenance: Provenance;
  sources: SourceResult[];
}

export const sourceLabels: Record<SourceKind, string> = {
  tracker: 'Tracker', gps: 'GPS', can: 'CAN', imu: 'IMU', ultrasonic: 'Ultrasonic probe', rfid: 'RFID reader', camera: 'Camera',
};

const nextChecks: Record<SourceKind, string> = {
  tracker: 'Check tracker power, then network registration and the last connection log.',
  gps: 'Check whether the receiver reports a fix, satellite count and antenna status at the tracker.',
  can: 'Confirm the ignition state and CAN assignment. Read live frames and adapter error counters at the tracker.',
  imu: 'Check IMU power and the serial gateway status, then compare a stationary reading against a reference.',
  ultrasonic: 'Check probe placement, power and connector, then test the echo against a known target.',
  rfid: 'Check the reader readiness signal, then present a known test card at the powered reader.',
  camera: 'Check camera power and the capture service, then request a fresh frame.',
};

const hourMs = 3_600_000;
const minutes = (ms: number) => `${Number((ms / 60_000).toFixed(1))} min`;

function observationEvidence(text: string, observation: SourceObservation): Evidence {
  return { text, timeMs: observation.observedAtMs, provenance: observation.provenance };
}

function incident(kind: SourceKind, problem: string, evidence: Evidence[], severity: Severity = 'Needs Attention'): Finding {
  return { kind: 'incident', problem, evidence, severity, possibleCause: 'Cause unknown', nextCheck: nextChecks[kind] };
}

function gapWarning(kind: SourceKind, windows: GapWindow[], thresholds: EquipmentHealthPolicy['gapTrend'], provenance: Provenance): Finding | undefined {
  const [baseline, recent] = windows;
  if (windows.some(window => window.eligibleMs < thresholds.minimumEligibleMs)) return;
  const baselineGaps = baseline.gapStartsMs.length;
  const recentGaps = recent.gapStartsMs.length;
  const baselineRate = baselineGaps * hourMs / baseline.eligibleMs;
  const recentRate = recentGaps * hourMs / recent.eligibleMs;
  if (recentGaps < thresholds.minimumRecentGaps || recentRate - baselineRate < thresholds.minimumIncreasePerHour
    || (baselineRate > 0 && recentRate < baselineRate * thresholds.minimumRateRatio)) return;
  return {
    kind: 'early-warning', severity: 'Needs Attention', problem: `${sourceLabels[kind]} reporting gaps are becoming more frequent`,
    possibleCause: 'Cause unknown', nextCheck: `Compare source and tracker logs around the gap times. ${nextChecks[kind]}`,
    gapWindows: windows,
    evidence: [
      { text: `Baseline ${baselineGaps} and recent ${recentGaps} gap episodes across ${minutes(baseline.eligibleMs)} and ${minutes(recent.eligibleMs)} of eligible reporting time.`, timeMs: recent.end, provenance },
      { text: `Rate increased from ${Number(baselineRate.toFixed(2))} to ${Number(recentRate.toFixed(2))} gaps per eligible hour. Rule: at least ${thresholds.minimumRecentGaps} recent gaps, +${thresholds.minimumIncreasePerHour} per hour, and ${thresholds.minimumRateRatio}× baseline if nonzero.`, provenance },
    ],
  };
}

function outOfRangeReports(reports: Report[], range: NonNullable<SourcePolicy['range']>, window: ReportingInterval, lastInvalidAt: number): Evidence[] {
  const evidence: Evidence[] = [];
  let previousAt: number | undefined;
  const newest = [...reports].sort((a, b) => b.at - a.at);
  for (const report of newest) {
    if (report.at < window.start || report.at <= lastInvalidAt
      || (previousAt !== undefined && previousAt - report.at >= window.expectation.staleAfterMs)) break;
    const observation = report.observation;
    if (observation.kind !== 'measurement' || !('value' in observation.result) || observation.result.value.kind !== 'ultrasonic') break;
    const value = observation.result.value.distanceCm;
    if (value >= range.min && value <= range.max) break;
    evidence.push(observationEvidence(`${value} ${range.unit} outside the configured ${range.min}–${range.max} ${range.unit} range.`, observation));
    previousAt = report.at;
    if (evidence.length === range.consecutiveSamples) return evidence;
  }
  return [];
}

export function evaluateVehicleHealth(vehicle: VehicleInput, policy: EquipmentHealthPolicy, asOfMs: number): VehicleHealth {
  validateVehicleInput(vehicle, policy);
  const observations = visibleObservations(vehicle, asOfMs);
  const modes = modeIntervals(observations, vehicle.trackingEnabledAtMs);
  const mode = modes.at(-1)!.mode;
  const observedBySource = new Map<string, SourceObservation[]>();
  for (const observation of observations) {
    if (!('sourceId' in observation)) continue;
    const current = observedBySource.get(observation.sourceId) ?? [];
    current.push(observation);
    observedBySource.set(observation.sourceId, current);
  }
  const availability = new Map<string, ReturnType<typeof trackerAvailability>>();
  const sources = new Map<string, SourceResult>();

  function evaluateSource(source: SourceInventory): SourceResult {
    const result: SourceResult = { id: source.id, kind: source.kind, state: 'Not configured', findings: [] };
    if (source.installed === false) return result;

    const name = sourceLabels[source.kind];
    const sourcePolicy = policy.sources[source.policyId];
    const tracker = source.kind === 'tracker';
    const samples = observedBySource.get(source.id) ?? [];
    const timed = reportingIntervals(modes, sourcePolicy, policy.wakeGraceMs);
    const eventDriven = Object.values(sourcePolicy.reporting).some(expectation => expectation.kind === 'event-driven');
    const reports = sourceReports(samples, tracker, eventDriven);
    const last = reports.reduce<Report | undefined>((latest, report) => !latest || report.at > latest.at ? report : latest, undefined);
    result.lastValidAtMs = last?.at;
    result.lastValidProvenance = last?.observation.provenance;
    if (tracker) availability.set(source.id, trackerAvailability(reportingIntervals(modes, sourcePolicy, 0), reports));
    const via = source.viaTrackerId ? availability.get(source.viaTrackerId) ?? [] : undefined;
    const eligible = via ? intersectAvailability(timed, via) : timed;
    const expectation = sourcePolicy.reporting[mode];

    if (expectation.kind === 'expected-silence') {
      result.state = 'Expected silence';
      result.detail = 'Reporting is paused by the policy for this operating mode.';
    } else if (source.viaTrackerId && !via?.some(interval => interval.start <= asOfMs && asOfMs < interval.end)) {
      result.state = 'Unobservable';
      result.detail = `The tracker (${source.viaTrackerId}) is unavailable. Last valid data is retained below.`;
      const parent = sources.get(source.viaTrackerId);
      if (source.required && parent && ['Expected silence', 'Unobservable'].includes(parent.state) && parent.findings.length === 0) {
        result.findings.push(incident(source.kind, `${name} has no currently observable path`, [{ text: result.detail, provenance: vehicle.provenance }]));
      }
    } else if (expectation.kind === 'unobservable') {
      result.state = 'Unobservable';
      result.detail = 'The operating mode or reporting expectation is unknown.';
      if (source.required) result.findings.push(incident(source.kind, `${name} reporting expectation unknown`, [{ text: result.detail, provenance: vehicle.provenance }]));
    } else {
      const active = eligible.find(interval => interval.start <= asOfMs && asOfMs < interval.end);
      const fresh = reportingFreshness(source, policy, mode, { asOfMs, lastReportingAtMs: last?.at, expectedSinceMs: active?.start ?? Infinity });
      if (fresh === 'missing' || fresh === 'stale') {
        result.state = fresh === 'missing' ? 'Missing' : 'Stale';
        const ageMs = asOfMs - Math.max(active.start, last?.at ?? active.start);
        const critical = source.required && expectation.criticalAfterMs !== undefined && ageMs >= expectation.criticalAfterMs;
        const evidence: Evidence[] = [{
          text: last ? `Last valid ${tracker ? 'heartbeat receipt' : 'source report'} was ${minutes(asOfMs - last.at)} ago.` : 'No valid report has been observed since monitoring began.',
          timeMs: last?.at, provenance: last?.observation.provenance ?? vehicle.provenance,
        }, {
          text: `${minutes(ageMs)} of overdue reporting time. Stale or missing limit ${minutes(expectation.staleAfterMs)}${critical ? `, critical limit ${minutes(expectation.criticalAfterMs)}` : ''}.`,
          timeMs: asOfMs, provenance: vehicle.provenance,
        }];
        const finding = incident(source.kind, tracker ? 'Tracker heartbeat overdue' : `${name} data ${fresh}`, evidence, critical ? 'Critical' : 'Needs Attention');
        const quality = sourcePolicy.gpsQuality;
        if (quality) {
          const diagnostic = samples.filter(sample => sample.kind === 'gps-quality').sort((a, b) => b.observedAtMs - a.observedAtMs)[0];
          if (diagnostic && asOfMs - diagnostic.observedAtMs <= quality.freshForMs && diagnostic.satellitesUsed < quality.minimumSatellitesUsed) {
            finding.evidence.push(observationEvidence(`${diagnostic.satellitesUsed} satellites used. The demo reception threshold is ${quality.minimumSatellitesUsed}.`, diagnostic));
            finding.possibleCause = 'Poor sky view or a possible GNSS antenna-path problem';
            finding.nextCheck = 'Try a fix under open sky. Check receiver mounting and the antenna connector if the unit uses an external antenna.';
          }
        }
        result.findings.push(finding);
      } else {
        result.state = fresh === 'current' ? 'OK' : 'Waiting';
        if (result.state === 'Waiting') result.detail = 'Waiting for the first report or for the reporting grace period to expire.';
      }

      if (active && !tracker) {
        const latestRelevant = samples.filter(sample => sample.kind === 'device-health' || sample.kind === 'measurement')
          .filter(sample => sample.observedAtMs >= active.start && asOfMs - sample.observedAtMs < expectation.staleAfterMs)
          .sort((a, b) => b.observedAtMs - a.observedAtMs);
        const health = latestRelevant.find(sample => sample.kind === 'device-health');
        const invalid = latestRelevant.find(sample => sample.kind === 'measurement' && 'invalidReason' in sample.result);
        const error = latestRelevant.find(sample => (sample === health && health.state !== 'ready') || sample === invalid);
        if (error && error.observedAtMs >= (last?.at ?? -Infinity)) {
          const findings: Evidence[] = [];
          let problem = `${name} reported invalid data`;
          if (error.kind === 'device-health') {
            problem = error.state === 'error' ? `${name} reported a device error` : `${name} reported itself unavailable`;
            findings.push(observationEvidence(error.state === 'error' ? `Device error code: ${error.code}.` : 'Device health reported unavailable.', error));
          } else if (error.kind === 'measurement' && 'invalidReason' in error.result) findings.push(observationEvidence(error.result.invalidReason, error));
          const finding = incident(source.kind, problem, findings);
          if (error.kind === 'device-health' && error.state === 'error' && source.kind === 'ultrasonic' && error.code === 'echo-timeout') {
            const lastReady = latestRelevant.find(sample => sample.kind === 'device-health' && sample.state === 'ready');
            const repeated = latestRelevant.filter(sample => sample.kind === 'device-health' && sample.state === 'error' && sample.code === 'echo-timeout'
              && sample.observedAtMs >= (last?.at ?? -Infinity) && sample.observedAtMs > (lastReady?.observedAtMs ?? -Infinity));
            if (repeated.length > 1) {
              finding.possibleCause = 'Possible probe installation or connection problem';
              finding.evidence.push(observationEvidence(`${repeated.length} separate echo timeouts since the last valid sample.`, repeated.at(-1)!));
            }
          }
          result.state = error.kind === 'device-health' && error.state === 'unavailable' ? 'Unobservable' : 'Error';
          result.findings.push(finding);
        } else if (result.state === 'OK' && sourcePolicy.range) {
          const evidence = outOfRangeReports(reports, sourcePolicy.range, active, invalid?.observedAtMs ?? -Infinity);
          if (evidence.length > 0) {
            result.state = 'Abnormal';
            result.findings.push(incident(source.kind, `${name} reads outside its configured range`, evidence));
          }
        }
      }
    }

    const windows = gapWindowCounts(eligible, reports, asOfMs, policy.gapTrend.windowMs);
    const warning = gapWarning(source.kind, windows, policy.gapTrend, vehicle.provenance);
    if (warning) result.findings.push(warning);
    return result;
  }

  for (const source of vehicle.sources.filter(source => source.kind === 'tracker')) sources.set(source.id, evaluateSource(source));
  for (const source of vehicle.sources.filter(source => source.kind !== 'tracker')) sources.set(source.id, evaluateSource(source));
  const ordered = vehicle.sources.map(source => sources.get(source.id)!);
  const findings = ordered.flatMap(source => source.findings);
  const status = findings.some(finding => finding.severity === 'Critical') ? 'Critical' : findings.length > 0 ? 'Needs Attention' : 'Healthy';
  return { id: vehicle.id, status, mode, asOfMs, provenance: vehicle.provenance, sources: ordered };
}
