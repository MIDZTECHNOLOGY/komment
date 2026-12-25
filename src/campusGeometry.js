const { project, unproject, clamp } = require('./mapProjection');
const { bounds } = require('./campusMapData.json');
const origin = project({ latitude: 6.5158, longitude: 3.3903 }, 16);
const [left, top, width, height] = bounds;

function toLocal(point) {
  const p = project(point, 16);
  return { x: p.x - origin.x, y: p.y - origin.y };
}
function fromLocal(p) {
  return unproject({ x: origin.x + p.x, y: origin.y + p.y }, 16);
}
function inCampus(point) {
  const p = toLocal(point);
  return p.x >= left && p.x <= left + width && p.y >= top && p.y <= top + height;
}
function clampToCampus(point) {
  const p = toLocal(point);
  return fromLocal({ x: clamp(p.x, left + 1, left + width - 1), y: clamp(p.y, top + 1, top + height - 1) });
}
function viewport(camera, size) {
  const p = toLocal(camera), scale = 2 ** (camera.zoom - 16);
  return { x: p.x - size.width / (2 * scale), y: p.y - size.height / (2 * scale),
    width: size.width / scale, height: size.height / scale, scale };
}
function pointAtScreen(camera, size, dx, dy) {
  const p = toLocal(camera), scale = 2 ** (camera.zoom - 16);
  return fromLocal({ x: p.x + dx / scale, y: p.y + dy / scale });
}
module.exports = { toLocal, fromLocal, inCampus, clampToCampus, viewport, pointAtScreen };
