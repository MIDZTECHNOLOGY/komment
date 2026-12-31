export const MAP_STYLE_URL = Object.freeze({
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
});

export const GOOGLE_DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#211B35' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#B5ABC9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#211B35' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17383F' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3B3151' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263C37' }] },
];

