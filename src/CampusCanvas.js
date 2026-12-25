import React, { memo } from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import data from './campusMapData.json';
import geometry from './campusGeometry';

const { viewport } = geometry;
const [left, top, width, height] = data.bounds;
const palettes = {
  light: { outside: '#E1E1DA', ground: '#EEF0DF', land: '#E9E9D8', green: '#CFE5BB', water: '#A7D7E8',
    building: '#D3C8B9', edge: '#BEB3A4', casing: '#D7CDBE', street: '#FFFFF8', major: '#FFF4C5',
    path: '#E4D9C9', text: '#514B42', halo: '#F8F7ED' },
  dark: { outside: '#282437', ground: '#302C40', land: '#353047', green: '#344B43', water: '#234654',
    building: '#494158', edge: '#514961', casing: '#211D30', street: '#625573', major: '#746087',
    path: '#514960', text: '#E6DEF4', halo: '#302C40' },
};

const MapShapes = memo(function MapShapes({ palette: c, scale }) {
  const roadWidth = n => n / Math.sqrt(scale);
  const roads = [['path', 1.3], ['street', 3.2], ['major', 5.5]];
  return <G clipPath="url(#campusClip)">
    <Rect x={left} y={top} width={width} height={height} fill={c.ground} />
    <Path d={data.paths.land} fill={c.land} />
    <Path d={data.paths.green} fill={c.green} />
    {!!data.paths.water && <Path d={data.paths.water} fill={c.water} />}
    <Path d={data.paths.building} fill={c.building} stroke={c.edge} strokeWidth={roadWidth(.35)} />
    {roads.map(([kind, w]) => <Path key={'case-' + kind} d={data.paths[kind]} fill="none"
      stroke={c.casing} strokeWidth={roadWidth(w + 1.4)} strokeLinejoin="round" strokeLinecap="round" />)}
    {roads.map(([kind, w]) => <Path key={kind} d={data.paths[kind]} fill="none"
      stroke={c[kind]} strokeWidth={roadWidth(w)} strokeLinejoin="round" strokeLinecap="round" />)}
  </G>;
});

const priority = { place: 0, building: 1, major: 2, street: 3, path: 4 };
const sortedLabels = [...data.labels].sort((a, b) => priority[a.kind] - priority[b.kind]);
function visibleLabels(v, size, zoom) {
  const placed = [];
  for (const label of sortedLabels) {
    if ((label.kind === 'street' || label.kind === 'path') && zoom < 18) continue;
    const x = (label.x - v.x) * v.scale, y = (label.y - v.y) * v.scale;
    const text = label.text.length > 27 ? label.text.slice(0, 25) + '…' : label.text;
    const half = text.length * 3 + 4;
    if (x - half < 0 || x + half > size.width || y < 12 || y > size.height - 10) continue;
    if (placed.some(p => Math.abs(p.x - x) < p.half + half && Math.abs(p.y - y) < 17)) continue;
    placed.push({ ...label, x, y, half, text });
  }
  return placed;
}

export default function CampusCanvas({ camera, size, dark }) {
  const c = dark ? palettes.dark : palettes.light;
  const v = viewport(camera, size);
  const labels = visibleLabels(v, size, camera.zoom);
  const viewBox = [v.x, v.y, v.width, v.height].join(' ');
  return <Svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="none">
    <Defs><ClipPath id="campusClip"><Rect x={left} y={top} width={width} height={height} /></ClipPath></Defs>
    <Rect x={v.x} y={v.y} width={v.width} height={v.height} fill={c.outside} />
    <MapShapes palette={c} scale={v.scale} />
    <G clipPath="url(#campusClip)">
      {labels.map((l, i) => {
        const x = v.x + l.x / v.scale, y = v.y + l.y / v.scale;
        const props = { x, y, fontSize: 10.5 / v.scale, textAnchor: 'middle' };
        return <G key={i}>
          <SvgText {...props} fill={c.halo} stroke={c.halo} strokeWidth={3 / v.scale}>{l.text}</SvgText>
          <SvgText {...props} fill={c.text}>{l.text}</SvgText>
        </G>;
      })}
    </G>
  </Svg>;
}
