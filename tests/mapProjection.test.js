const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../src/mapProjection');

test('campus coordinates round trip through Web Mercator', () => {
  const point = { latitude: 6.5158, longitude: 3.3903 };
  const result = m.unproject(m.project(point, 16), 16);
  assert.ok(Math.abs(result.latitude - point.latitude) < 1e-8);
  assert.ok(Math.abs(result.longitude - point.longitude) < 1e-8);
  assert.deepEqual(m.screenPoint(point, point, 16, 390, 800), { x: 195, y: 400 });
});

test('tiles and markers wrap across the antimeridian', () => {
  const center = { latitude: 0, longitude: 179.99 };
  const point = { latitude: 0, longitude: -179.99 };
  const screen = m.screenPoint(point, center, 10, 400, 600);
  assert.ok(screen.x > 200 && screen.x < 240);
  const tiles = m.visibleTiles(center, 10, 400, 600);
  assert.ok(tiles.some(t => t.x === 0));
  assert.ok(tiles.every(t => t.x >= 0 && t.x < 1024 && t.y >= 0 && t.y < 1024));
});

test('region zoom stays within tile server limits', () => {
  assert.equal(m.zoomForRegion({ longitudeDelta: 0.009 }, 390), 16);
  assert.equal(m.zoomForRegion({ longitudeDelta: 360 }, 390), 2);
  assert.equal(m.zoomForRegion({ longitudeDelta: 0.000001 }, 390), 19);
});
