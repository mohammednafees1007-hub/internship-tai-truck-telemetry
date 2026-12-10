import assert from 'node:assert/strict';
import test from 'node:test';
import { validateEquipmentHealthPolicy, validateVehicleInput } from '../src/services/equipmentHealth/contract';
import type { Observation, VehicleInput } from '../src/services/equipmentHealth/contract';
import { demoAsOfMs as now, demoEquipmentHealthPolicy as policy, demoFleet } from '../src/services/equipmentHealth/demoFixture';
import { evaluateVehicleHealth } from '../src/services/equipmentHealth/evaluate';
import type { SourceState, VehicleStatus } from '../src/services/equipmentHealth/evaluate';
import { gapWindowCounts, intersectAvailability, sourceReports, visibleObservations } from '../src/services/equipmentHealth/timeline';
import type { Report, ReportingInterval } from '../src/services/equipmentHealth/timeline';

const minute = 60_000;
const expectations: Array<[VehicleStatus, ...SourceState[]]> = [
  ['Healthy', 'OK', 'OK', 'OK', 'OK', 'OK', 'OK'],
  ['Critical', 'Stale', 'Unobservable', 'Unobservable', 'Unobservable', 'Unobservable', 'Unobservable'],
  ['Needs Attention', 'OK', 'Stale', 'OK', 'OK', 'OK', 'OK'],
  ['Needs Attention', 'OK', 'OK', 'Missing', 'OK', 'OK', 'OK'],
  ['Needs Attention', 'OK', 'OK', 'OK', 'OK', 'Error', 'OK'],
  ['Needs Attention', 'OK', 'OK', 'OK', 'OK', 'OK', 'OK'],
  ['Critical', 'OK', 'Stale', 'Stale', 'OK', 'OK', 'OK'],
  ['Needs Attention', 'OK', 'Missing', 'OK', 'OK', 'OK', 'OK'],
  ['Healthy', 'OK', 'Expected silence', 'Expected silence', 'Expected silence', 'Expected silence', 'Expected silence'],
  ['Needs Attention', 'OK', 'OK', 'OK', 'OK', 'Abnormal', 'OK'],
];

function input(id: string) {
  const entry = demoFleet.find(({ input }) => input.id === id);
  assert.ok(entry);
  return entry.input;
}

function evaluate(vehicle: VehicleInput, asOfMs = now) {
  return evaluateVehicleHealth(vehicle, policy, asOfMs);
}

function source(vehicle: ReturnType<typeof evaluate>, id: string) {
  const source = vehicle.sources.find(source => source.id === id);
  assert.ok(source);
  return source;
}

function stamps(at: number, received = at) {
  return { observedAtMs: at, receivedAtMs: received, provenance: 'simulated' as const };
}

test('all ten simulated inputs validate and produce the planned overall and per-source states', () => {
  validateEquipmentHealthPolicy(policy);
  assert.equal(demoFleet.length, expectations.length);
  assert.equal(new Set(demoFleet.map(({ input }) => input.id)).size, expectations.length);
  for (const [index, { input: vehicle }] of demoFleet.entries()) {
    validateVehicleInput(vehicle, policy);
    assert.equal(vehicle.provenance, 'simulated');
    assert.ok(vehicle.observations.every(observation => observation.provenance === 'simulated'));
    const actual = evaluate(vehicle);
    const [overall, ...states] = expectations[index];
    assert.equal(actual.status, overall, vehicle.id);
    assert.deepEqual(actual.sources.map(source => source.state), [...states, 'Not configured'], vehicle.id);
    for (const finding of actual.sources.flatMap(source => source.findings)) {
      assert.ok(finding.problem && finding.nextCheck && finding.possibleCause && finding.evidence.length > 0);
      assert.ok(finding.evidence.every(evidence => evidence.provenance === 'simulated' && evidence.text));
    }
  }
});

test('a lost tracker produces a single incident and retains last valid dependent measurements', () => {
  const vehicle = input('V02');
  const health = evaluate(vehicle);
  assert.equal(source(health, 'tracker').findings[0].severity, 'Critical');
  assert.equal(source(health, 'gps').state, 'Unobservable');
  assert.ok(source(health, 'gps').lastValidAtMs);
  assert.equal(health.sources.flatMap(source => source.findings).length, 1);

  const unknown = { ...vehicle, observations: vehicle.observations.filter(item => item.kind !== 'operating-mode') };
  const unknownHealth = evaluate(unknown, now + 25 * minute);
  assert.equal(unknownHealth.mode, 'unknown');
  assert.equal(unknownHealth.sources.flatMap(source => source.findings).length, 1);
});

test('critical CAN escalates at the configured elapsed loss boundary', () => {
  const vehicle = input('V07');
  const lastCan = source(evaluate(vehicle), 'can').lastValidAtMs!;
  const boundary = lastCan + 10 * minute;
  assert.equal(evaluate(vehicle, boundary - 1).status, 'Needs Attention');
  assert.equal(evaluate(vehicle, boundary).status, 'Critical');
});

test('GPS reception suggestions require a recent diagnostic and otherwise use Cause unknown', () => {
  const vehicle = input('V03');
  const diagnosis = source(evaluate(vehicle), 'gps').findings[0];
  assert.match(diagnosis.possibleCause, /sky view/);
  assert.ok(diagnosis.evidence.some(item => /2 satellites used/.test(item.text) && item.timeMs !== undefined));
  assert.equal(source(evaluate(input('V08')), 'gps').findings[0].possibleCause, 'Cause unknown');
  const oldDiagnostics = vehicle.observations.map(item => item.kind === 'gps-quality' ? { ...item, ...stamps(now - 3 * minute) } : item);
  assert.equal(source(evaluate({ ...vehicle, observations: oldDiagnostics }), 'gps').findings[0].possibleCause, 'Cause unknown');
});

test('a buffered duplicate and a measurement received after the evaluation cannot refresh stale GPS', () => {
  const vehicle = input('V03');
  const old = vehicle.observations.find(item => item.kind === 'measurement' && item.sourceId === 'gps');
  assert.ok(old);
  const duplicate = { ...old, receivedAtMs: now };
  const futureArrival = { ...old, ...stamps(now - 500, now + 1) };
  const result = source(evaluate({ ...vehicle, observations: [futureArrival, duplicate, ...vehicle.observations] }), 'gps');
  assert.equal(result.state, 'Stale');
  assert.equal(result.lastValidAtMs, old.observedAtMs);
});

test('waking allows the fresh tracker to report while GPS and event-driven sources get grace', () => {
  const vehicle = input('V09');
  const wake: Observation = { kind: 'operating-mode', mode: 'ignition-on', ...stamps(now - 30_000) };
  const heartbeat: Observation = { kind: 'heartbeat', sourceId: 'tracker', ...stamps(now - 10_000) };
  const recovered = evaluate({ ...vehicle, observations: [...vehicle.observations, wake, heartbeat] });
  assert.equal(recovered.mode, 'ignition-on');
  assert.equal(source(recovered, 'tracker').state, 'OK');
  assert.equal(source(recovered, 'gps').state, 'Waiting');
  assert.equal(source(recovered, 'reader').state, 'Waiting');
  assert.equal(recovered.status, 'Healthy');
});

test('probe error, invalid sample and out-of-range streak have distinct evidence', () => {
  const error = source(evaluate(input('V05')), 'probe').findings[0];
  assert.match(error.possibleCause, /installation or connection/);
  assert.ok(error.evidence.some(item => item.text.startsWith('3 separate echo timeouts')));
  const vehicle = input('V10');
  const abnormal = source(evaluate(vehicle), 'probe').findings[0];
  assert.equal(abnormal.possibleCause, 'Cause unknown');
  assert.equal(abnormal.evidence.length, 3);
  const invalid: Observation = { kind: 'measurement', sourceId: 'probe', result: { sourceKind: 'ultrasonic', invalidReason: 'Malformed echo' }, ...stamps(now - 35_000) };
  assert.equal(source(evaluate({ ...vehicle, observations: [...vehicle.observations, invalid] }), 'probe').state, 'OK');
  const latestInvalid = { ...invalid, ...stamps(now - 1_000) };
  const result = source(evaluate({ ...vehicle, observations: [...vehicle.observations, latestInvalid] }), 'probe');
  assert.equal(result.state, 'Error');
  assert.match(result.findings[0].evidence[0].text, /Malformed echo/);
});

test('a recovered probe reports 1 then 4 gaps and a zero baseline can still warn', () => {
  const vehicle = input('V06');
  const result = source(evaluate(vehicle), 'probe');
  assert.equal(result.state, 'OK');
  const warning = result.findings[0];
  assert.equal(warning.kind, 'early-warning');
  assert.equal(warning.possibleCause, 'Cause unknown');
  assert.deepEqual(warning.gapWindows?.map(window => [window.eligibleMs, window.gapStartsMs.length]), [[60 * minute, 1], [60 * minute, 4]]);

  const fillBaseline = [98, 99, 100, 101].map((age): Observation => ({
    kind: 'measurement', sourceId: 'probe', result: { value: { kind: 'ultrasonic', distanceCm: 30 } },
    ...stamps(now - age * minute - 2_000, now - age * minute),
  }));
  const filled = evaluate({ ...vehicle, observations: [...vehicle.observations, ...fillBaseline] });
  assert.deepEqual(source(filled, 'probe').findings[0].gapWindows?.map(window => window.gapStartsMs.length), [0, 4]);

  const sleep: Observation = { kind: 'operating-mode', mode: 'sleeping', ...stamps(now - 55 * minute) };
  const wake: Observation = { kind: 'operating-mode', mode: 'ignition-on', ...stamps(now - 10 * minute) };
  const brief = evaluate({ ...vehicle, observations: [...vehicle.observations, sleep, wake] });
  assert.equal(source(brief, 'probe').findings.length, 0);
});

test('an ongoing gap is counted once and tracker-outage time removes downstream eligibility', () => {
  const expectation = { kind: 'periodic', cadenceMs: minute, staleAfterMs: 3 * minute } as const;
  const interval: ReportingInterval = { start: now - 120 * minute, end: now, expectation };
  const vehicle = input('V03');
  const observation = visibleObservations(vehicle, now).find(item => item.kind === 'measurement' && item.sourceId === 'gps');
  assert.ok(observation && observation.kind === 'measurement');
  const [report] = sourceReports([observation], false, false);
  const beforeBoundary = now - 65 * minute;
  const relevant: Report[] = [{ ...report, at: beforeBoundary, availableAt: beforeBoundary }];
  const counts = gapWindowCounts([interval], relevant, now, 60 * minute);
  assert.deepEqual(counts.map(window => window.gapStartsMs), [[interval.start + 3 * minute, beforeBoundary + 3 * minute], []]);
  const eligible = intersectAvailability([interval], [{ start: now - 30 * minute, end: now }]);
  const excluded = gapWindowCounts(eligible, [], now, 60 * minute);
  assert.deepEqual(excluded.map(window => [window.eligibleMs, window.gapStartsMs.length]), [[0, 0], [30 * minute, 1]]);
});
