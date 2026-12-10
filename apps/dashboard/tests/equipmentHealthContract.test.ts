import assert from 'node:assert/strict';
import test from 'node:test';
import {
  reportingFreshness,
  validateEquipmentHealthPolicy,
  validateVehicleInput,
} from '../src/services/equipmentHealth/contract';
import {
  demoAsOfMs,
  demoEquipmentHealthPolicy as policy,
  healthyDemoVehicle as vehicle,
} from '../src/services/equipmentHealth/demoFixture';

const minute = 60_000;
const activeAge = { asOfMs: demoAsOfMs, expectedSinceMs: demoAsOfMs - 8 * minute };

function source(id: string) {
  const entry = vehicle.sources.find(source => source.id === id);
  assert.ok(entry);
  return entry;
}

test('V01 has a current report for every installed source and an explicitly unconfigured camera', () => {
  validateEquipmentHealthPolicy(policy);
  validateVehicleInput(vehicle, policy);
  assert.equal(vehicle.provenance, 'simulated');

  for (const entry of vehicle.sources) {
    const observation = vehicle.observations.find(item => 'sourceId' in item && item.sourceId === entry.id);
    if (entry.installed === false) {
      assert.equal(observation, undefined);
      assert.equal(reportingFreshness(entry, policy, 'ignition-on', activeAge), 'not-configured');
      continue;
    }
    assert.ok(observation, `${entry.id} must have a report`);
    assert.equal(observation.provenance, 'simulated');
    const lastReportingAtMs = observation.kind === 'heartbeat' ? observation.receivedAtMs : observation.observedAtMs;
    assert.equal(reportingFreshness(entry, policy, 'ignition-on', { ...activeAge, lastReportingAtMs }), 'current');
  }
  assert.ok(vehicle.observations.some(item => item.kind === 'operating-mode' && item.mode === 'ignition-on'));
  assert.ok(vehicle.observations.some(item => item.kind === 'device-health' && item.sourceId === 'reader' && item.state === 'ready'));
  assert.ok(!vehicle.observations.some(item => item.kind === 'measurement' && item.sourceId === 'reader'));
});

test('missing configured data is distinct from no installation, wake grace and expected silence', () => {
  const gps = source('gps');
  const observations = vehicle.observations.filter(item => !('sourceId' in item) || item.sourceId !== gps.id);
  validateVehicleInput({ ...vehicle, observations }, policy);

  const since = activeAge.asOfMs - 3 * minute;
  assert.equal(reportingFreshness(gps, policy, 'ignition-on', { ...activeAge, expectedSinceMs: since + 1 }), 'waiting');
  assert.equal(reportingFreshness(gps, policy, 'ignition-on', { ...activeAge, expectedSinceMs: since }), 'missing');
  assert.equal(reportingFreshness(source('camera'), policy, 'ignition-on', activeAge), 'not-configured');
  assert.equal(reportingFreshness(gps, policy, 'sleeping', activeAge), 'expected-silence');
  assert.equal(reportingFreshness(gps, policy, 'unknown', activeAge), 'unobservable');
});

test('an old GPS fix received now retains both times and expires independently of a current heartbeat', () => {
  const fix = vehicle.observations.find(item => item.kind === 'measurement' && item.sourceId === 'gps');
  const heartbeat = vehicle.observations.find(item => item.kind === 'heartbeat');
  assert.ok(fix && heartbeat);
  const bufferedFix = { ...fix, observedAtMs: demoAsOfMs - 3 * minute, receivedAtMs: demoAsOfMs };
  const observations = vehicle.observations.map(item => item === fix ? bufferedFix : item);
  const snapshot = structuredClone(bufferedFix);
  validateVehicleInput({ ...vehicle, observations }, policy);
  assert.deepEqual(bufferedFix, snapshot);
  assert.equal(reportingFreshness(source('gps'), policy, 'ignition-on', {
    ...activeAge, lastReportingAtMs: bufferedFix.observedAtMs,
  }), 'stale');
  assert.equal(reportingFreshness(source('tracker'), policy, 'ignition-on', {
    ...activeAge, lastReportingAtMs: heartbeat.receivedAtMs,
  }), 'current');
});

test('policy rejects missing modes, impossible threshold order, mismatched units and insufficient window size', () => {
  const missingMode = structuredClone(policy);
  Reflect.deleteProperty(missingMode.sources.gps.reporting, 'unknown');
  assert.throws(() => validateEquipmentHealthPolicy(missingMode), /Missing reporting policy for gps in unknown/);

  const invalidCadence = structuredClone(policy);
  invalidCadence.sources.tracker.reporting.sleeping.staleAfterMs = minute;
  assert.throws(() => validateEquipmentHealthPolicy(invalidCadence), /Invalid reporting thresholds for tracker in sleeping/);

  const invalidEscalation = structuredClone(policy);
  invalidEscalation.sources.tracker.reporting.sleeping.criticalAfterMs = 15 * minute;
  assert.throws(() => validateEquipmentHealthPolicy(invalidEscalation), /Invalid reporting thresholds for tracker in sleeping/);

  const invalidUnits = structuredClone(policy);
  Reflect.set(invalidUnits.sources.probe.range, 'unit', 'mm');
  assert.throws(() => validateEquipmentHealthPolicy(invalidUnits), /Invalid measurement range unit/);

  const invalidRange = structuredClone(policy);
  invalidRange.sources.probe.range.max = 4;
  assert.throws(() => validateEquipmentHealthPolicy(invalidRange), /Invalid measurement range for probe/);

  const invalidCoverage = structuredClone(policy);
  invalidCoverage.gapTrend.windowMs = minute;
  assert.throws(() => validateEquipmentHealthPolicy(invalidCoverage), /Invalid gap window coverage/);
});

test('vehicle validation checks policy links, tracker dependencies and observation identity', () => {
  assert.throws(() => validateVehicleInput({
    ...vehicle, sources: [...vehicle.sources, { id: 'bad-gps', kind: 'gps', installed: true, policyId: 'can', required: true }],
  }, policy), /Missing or mismatched source policy/);
  assert.throws(() => validateVehicleInput({
    ...vehicle, sources: [...vehicle.sources, { id: 'bad-gps', kind: 'gps', installed: true, policyId: 'gps', required: true, viaTrackerId: 'camera' }],
  }, policy), /Invalid tracker dependency/);
  const heartbeat = vehicle.observations.find(item => item.kind === 'heartbeat');
  assert.ok(heartbeat);
  assert.throws(() => validateVehicleInput({
    ...vehicle, observations: [{ ...heartbeat, receivedAtMs: NaN }],
  }, policy), /Invalid observation timestamp/);
  assert.throws(() => validateVehicleInput({
    ...vehicle, observations: [{ ...heartbeat, identity: { bootId: 'test', sequence: -1 } }],
  }, policy), /Invalid observation identity/);
  assert.throws(() => validateVehicleInput({
    ...vehicle, observations: [{ ...heartbeat, sourceId: 'camera' }],
  }, policy), /Observation has no installed source/);
});

test('an out-of-range reading, a bad sample and a device error remain distinct observations', () => {
  const time = { observedAtMs: demoAsOfMs - 2_000, receivedAtMs: demoAsOfMs, provenance: 'simulated' } as const;
  validateVehicleInput({
    ...vehicle,
    observations: [
      { ...time, kind: 'measurement', sourceId: 'probe', result: { value: { kind: 'ultrasonic', distanceCm: 90 } } },
      { ...time, kind: 'measurement', sourceId: 'probe', result: { sourceKind: 'ultrasonic', invalidReason: 'invalid echo' } },
      { ...time, kind: 'device-health', sourceId: 'probe', state: 'error', code: 'echo-timeout' },
    ],
  }, policy);
  assert.throws(() => validateVehicleInput({
    ...vehicle, observations: [
      { ...time, kind: 'measurement', sourceId: 'probe', result: { value: { kind: 'ultrasonic', distanceCm: Infinity } } },
    ],
  }, policy), /Invalid measurement payload/);
});
