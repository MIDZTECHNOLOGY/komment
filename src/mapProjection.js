// Web Mercator coordinates used by the Expo Go tile map.
const TILE_SIZE = 256;
const MAX_LATITUDE = 85.05112878;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const wrap = (n, size) => ((n % size) + size) % size;
const worldSize = zoom => TILE_SIZE * 2 ** zoom;

function project({ latitude, longitude }, zoom) {
  const size = worldSize(zoom);
  const lat = clamp(latitude, -MAX_LATITUDE, MAX_LATITUDE) * Math.PI / 180;
  return {
    x: (longitude + 180) / 360 * size,
    y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * size,
  };
}

function unproject({ x, y }, zoom) {
  const size = worldSize(zoom);
  return {
    longitude: wrap(x, size) / size * 360 - 180,
    latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, size) / size))) * 180 / Math.PI,
  };
}

function screenPoint(point, center, zoom, width, height) {
  const p = project(point, zoom);
  const c = project(center, zoom);
  const size = worldSize(zoom);
  const dx = wrap(p.x - c.x + size / 2, size) - size / 2;
  return { x: width / 2 + dx, y: height / 2 + p.y - c.y };
}

function zoomForRegion(region, width) {
  return clamp(Math.round(Math.log2(width * 360 / (TILE_SIZE * (region.longitudeDelta || .009)))), 2, 19);
}

function visibleTiles(center, zoom, width, height) {
  const c = project(center, zoom);
  const left = c.x - width / 2;
  const top = c.y - height / 2;
  const count = 2 ** zoom;
  const tiles = [];
  for (let x = Math.floor(left / TILE_SIZE); x <= Math.floor((left + width) / TILE_SIZE); x++) {
    for (let y = Math.max(0, Math.floor(top / TILE_SIZE)); y <= Math.min(count - 1, Math.floor((top + height) / TILE_SIZE)); y++) {
      tiles.push({ key: `${zoom}/${x}/${y}`, z: zoom, x: wrap(x, count), y,
        left: x * TILE_SIZE - left, top: y * TILE_SIZE - top });
    }
  }
  return tiles;
}

module.exports = { TILE_SIZE, project, unproject, screenPoint, zoomForRegion, visibleTiles, worldSize, clamp };
