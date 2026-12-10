import type { Observation, OperatingMode, ReportingExpectation, SourcePolicy, VehicleInput } from './contract';

export type Interval = { start: number; end: number };
type ModeInterval = Interval & { mode: OperatingMode };
type TimedExpectation = Extract<ReportingExpectation, { cadenceMs: number }>;
export type ReportingInterval = Interval & { expectation: TimedExpectation };
export type SourceObservation = Extract<Observation, { sourceId: string }>;
export type Report = { at: number; availableAt: number; observation: SourceObservation };

export function visibleObservations(vehicle: VehicleInput, asOfMs: number) {
  const seen = new Set<string>();
  return [...vehicle.observations].sort((a, b) => a.receivedAtMs - b.receivedAtMs).filter(observation => {
    if (observation.receivedAtMs > asOfMs || observation.observedAtMs > asOfMs) return false;
    if (observation.kind !== 'operating-mode' && (observation.kind === 'heartbeat' ? observation.receivedAtMs : observation.observedAtMs) < vehicle.trackingEnabledAtMs) return false;
    const sourceId = 'sourceId' in observation ? observation.sourceId : '';
    const key = observation.identity
      ? JSON.stringify([sourceId, observation.kind, observation.identity.bootId, observation.identity.sequence])
      : JSON.stringify([sourceId, observation.kind, observation.observedAtMs]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function modeIntervals(observations: readonly Observation[], trackingStart: number): ModeInterval[] {
  const transitions = observations.filter(observation => observation.kind === 'operating-mode')
    .sort((a, b) => Math.max(a.observedAtMs, a.receivedAtMs) - Math.max(b.observedAtMs, b.receivedAtMs));
  const intervals: ModeInterval[] = [];
  let mode: OperatingMode = 'unknown';
  let start = trackingStart;
  let newestModeAt = -Infinity;
  for (const observation of transitions) {
    if (observation.observedAtMs < newestModeAt) continue;
    newestModeAt = observation.observedAtMs;
    if (observation.mode === mode) continue;
    const effectiveAt = Math.max(trackingStart, observation.receivedAtMs, observation.observedAtMs);
    if (effectiveAt > start) intervals.push({ start, end: effectiveAt, mode });
    start = effectiveAt;
    mode = observation.mode;
  }
  return [...intervals, { start, end: Infinity, mode }];
}

export function reportingIntervals(modes: ModeInterval[], policy: SourcePolicy, wakeGraceMs: number): ReportingInterval[] {
  const windows: ReportingInterval[] = [];
  for (const mode of modes) {
    const expectation = policy.reporting[mode.mode];
    if (expectation.kind !== 'periodic' && expectation.kind !== 'event-driven') continue;
    const previous = windows.at(-1);
    if (previous && previous.end === mode.start && previous.expectation.kind === expectation.kind
      && previous.expectation.cadenceMs === expectation.cadenceMs && previous.expectation.staleAfterMs === expectation.staleAfterMs
      && previous.expectation.criticalAfterMs === expectation.criticalAfterMs) {
      previous.end = mode.end;
      continue;
    }
    const start = mode.start + (mode.mode === 'ignition-on' ? wakeGraceMs : 0);
    if (start < mode.end) windows.push({ start, end: mode.end, expectation });
  }
  return windows;
}

export function sourceReports(observations: SourceObservation[], tracker: boolean, eventDriven: boolean): Report[] {
  const reports: Report[] = [];
  for (const observation of observations) {
    const reportsHealth = observation.kind === 'device-health' && observation.state === 'ready';
    const validMeasurement = observation.kind === 'measurement' && 'value' in observation.result;
    if (tracker ? observation.kind !== 'heartbeat' : !(eventDriven ? reportsHealth : validMeasurement)) continue;
    const at = tracker ? observation.receivedAtMs : observation.observedAtMs;
    reports.push({ at, availableAt: Math.max(at, observation.receivedAtMs), observation });
  }
  const seen = new Set<number>();
  return reports.sort((a, b) => a.availableAt - b.availableAt).filter(report => {
    if (seen.has(report.at)) return false;
    seen.add(report.at);
    return true;
  });
}

export function trackerAvailability(windows: ReportingInterval[], reports: Report[]): Interval[] {
  const intervals: Interval[] = [];
  for (const { start, end, expectation } of windows) {
    for (const report of reports) {
      const from = Math.max(start, report.availableAt);
      const to = Math.min(end, report.at + expectation.staleAfterMs);
      if (from >= to) continue;
      const last = intervals.at(-1);
      if (last && from <= last.end) last.end = Math.max(last.end, to);
      else intervals.push({ start: from, end: to });
    }
  }
  return intervals;
}

export function intersectAvailability(windows: ReportingInterval[], availability: Interval[]): ReportingInterval[] {
  const eligible: ReportingInterval[] = [];
  for (const window of windows) {
    for (const interval of availability) {
      const start = Math.max(window.start, interval.start);
      const end = Math.min(window.end, interval.end);
      if (start < end) eligible.push({ start, end, expectation: window.expectation });
    }
  }
  return eligible;
}

export function gapWindowCounts(eligible: ReportingInterval[], reports: Report[], asOfMs: number, windowMs: number) {
  const windows = [
    { start: asOfMs - 2 * windowMs, end: asOfMs - windowMs, eligibleMs: 0, gapStartsMs: [] as number[] },
    { start: asOfMs - windowMs, end: asOfMs, eligibleMs: 0, gapStartsMs: [] as number[] },
  ];
  const recordGap = (start: number) => windows.find(window => window.start <= start && start < window.end)?.gapStartsMs.push(start);
  for (const interval of eligible) {
    const end = Math.min(interval.end, asOfMs);
    if (interval.start >= end) continue;
    for (const window of windows) {
      window.eligibleMs += Math.max(0, Math.min(end, window.end) - Math.max(interval.start, window.start));
    }
    const staleAfter = interval.expectation.staleAfterMs;
    let due = interval.start + staleAfter;
    for (const report of reports) {
      if (report.availableAt < interval.start || report.availableAt >= end || report.availableAt >= report.at + staleAfter) continue;
      if (report.availableAt > due) recordGap(due);
      due = Math.max(due, report.at + staleAfter);
    }
    if (due < end) recordGap(due);
  }
  return windows;
}
