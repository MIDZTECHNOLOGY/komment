const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../src/campusGeometry');
const campus = { latitude: 6.5158, longitude: 3.3903 };

test('campus coordinates round trip and map to screen offsets', () => {
  const p = m.fromLocal(m.toLocal(campus));
  assert.ok(Math.abs(p.latitude - campus.latitude) < 1e-8);
  assert.ok(Math.abs(p.longitude - campus.longitude) < 1e-8);
  const v = m.viewport({ ...campus, zoom: 17 }, { width: 400, height: 800 });
  assert.equal(v.scale, 2);
  assert.equal(v.width, 200);
  assert.equal(v.height, 400);
  const center = m.pointAtScreen({ ...campus, zoom: 17 }, { width: 400, height: 800 }, 0, 0);
  assert.ok(Math.abs(center.latitude - campus.latitude) < 1e-8);
});

test('panning is restricted to the bundled map area', () => {
  assert.equal(m.inCampus(campus), true);
  const outside = { latitude: 10, longitude: 5 };
  assert.equal(m.inCampus(outside), false);
  assert.equal(m.inCampus(m.clampToCampus(outside)), true);
});
