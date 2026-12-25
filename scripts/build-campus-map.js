// Build a compact, offline vector map from the included OpenStreetMap extract.
const fs = require('node:fs');
const path = require('node:path');
const { project } = require('../src/mapProjection');
const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, 'data', file), 'utf8').replace(/^\uFEFF/, ''));
const origin = project({ latitude: 6.5158, longitude: 3.3903 }, 16);
const local = (lat, lon) => {
  const p = project({ latitude: lat, longitude: lon }, 16);
  return [p.x - origin.x, p.y - origin.y];
};
const bounds = { south: 6.510, west: 3.383, north: 6.523, east: 3.399 };
const [left, top] = local(bounds.north, bounds.west);
const [right, bottom] = local(bounds.south, bounds.east);
const round = n => +n.toFixed(2);
const inside = ([x, y]) => x >= left && x <= right && y >= top && y <= bottom;
const groups = { land: [], green: [], water: [], building: [], path: [], street: [], major: [] };
const labels = [];
const roads = new Map();
const lineLength = pts => pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function midpoint(pts) {
  let remaining = lineLength(pts) / 2;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= len && len) return [a[0] + (b[0] - a[0]) * remaining / len, a[1] + (b[1] - a[1]) * remaining / len];
    remaining -= len;
  }
  return pts[0];
}
const pathString = (pts, closed) => pts.map(([x, y], i) => (i ? 'L' : 'M') + round(x) + ' ' + round(y)).join('') + (closed ? 'Z' : '');
const elements = [...read('unilag-osm-ways.json').elements, ...read('unilag-osm-land.json').elements];
const seen = new Set();
for (const e of elements) {
  const key = e.type + '/' + e.id;
  if (seen.has(key)) continue;
  seen.add(key);
  const t = e.tags || {};
  if (e.type === 'node' && e.lat != null && t.name && t.amenity !== 'fixme') {
    const p = local(e.lat, e.lon);
    if (inside(p)) labels.push({ x: round(p[0]), y: round(p[1]), text: t.name, kind: 'place' });
    continue;
  }
  if (!e.geometry || e.geometry.length < 2) continue;
  const pts = e.geometry.map(p => local(p.lat, p.lon));
  let group;
  if (t.highway) {
    group = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(t.highway) ? 'major'
      : ['footway', 'path', 'steps', 'pedestrian', 'cycleway'].includes(t.highway) ? 'path' : 'street';
    if (t.name) {
      const length = lineLength(pts), prior = roads.get(t.name);
      if (!prior || length > prior.length) roads.set(t.name, { pts, length, group });
    }
  } else if (t.building) group = 'building';
  else if (t.natural === 'water' || t.water) group = 'water';
  else if (t.leisure || ['forest', 'grass', 'recreation_ground', 'meadow'].includes(t.landuse)) group = 'green';
  else if (t.landuse) group = 'land';
  if (!group) continue;
  const closed = !t.highway && pts.length > 2;
  groups[group].push(pathString(pts, closed));
  if (t.building && t.name) {
    const p = midpoint([...pts, pts[0]]);
    if (inside(p)) labels.push({ x: round(p[0]), y: round(p[1]), text: t.name, kind: 'building' });
  }
}
for (const [name, road] of roads) {
  const p = midpoint(road.pts);
  if (inside(p)) labels.push({ x: round(p[0]), y: round(p[1]), text: name, kind: road.group });
}
const data = {
  bounds: [round(left), round(top), round(right - left), round(bottom - top)],
  paths: Object.fromEntries(Object.entries(groups).map(([key, value]) => [key, value.join('')])),
  labels,
};
fs.writeFileSync(path.join(root, 'src', 'campusMapData.json'), JSON.stringify(data));
console.log('Built campus map with', seen.size, 'features and', labels.length, 'labels.');
