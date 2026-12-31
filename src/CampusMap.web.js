import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { zoomForRegion, clamp } from './mapProjection';
import { INTERNET_RADIUS_METERS } from './model';
import { MAP_STYLE_URL } from './mapStyles';
import GoogleCampusMap from './GoogleCampusMap.web';

const DEFAULT_CENTER = { latitude: 6.5158, longitude: 3.3903 };
let mapLibreLoad;

function ensureMapLibre() {
  if (globalThis.maplibregl) return Promise.resolve(globalThis.maplibregl);
  if (mapLibreLoad) return mapLibreLoad;
  mapLibreLoad = new Promise((resolve, reject) => {
    let css = document.getElementById('komment-maplibre-css');
    if (!css) {
      css = document.createElement('link'); css.id = 'komment-maplibre-css'; css.rel = 'stylesheet';
      css.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css';
      document.head.appendChild(css);
    }
    let markerStyle = document.getElementById('komment-map-marker-style');
    if (!markerStyle) {
      markerStyle = document.createElement('style'); markerStyle.id = 'komment-map-marker-style';
      markerStyle.textContent = '#komment-map-host,#komment-map-host.maplibregl-map,#komment-map-host>.maplibregl-map{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;touch-action:none!important}#komment-map-host canvas{pointer-events:auto!important;touch-action:none!important}.maplibregl-marker{position:absolute!important;top:0!important;left:0!important;will-change:transform}.komment-map-marker{width:44px;height:39px;border:0;border-radius:0;background:transparent;box-shadow:none;color:#fff;cursor:pointer;position:absolute;top:0;left:0;isolation:isolate;overflow:visible}.komment-map-marker .marker-face{position:absolute;z-index:2;left:2px;top:0;width:40px;height:36px;border:2px solid #fff;border-radius:13px;background:linear-gradient(135deg,#6842DB,#FF70B8);box-shadow:0 2px 9px #211b3570;color:#fff;font:700 14px Arial,sans-serif;display:flex;align-items:center;justify-content:center}.komment-map-marker.is-selected .marker-face{transform:scale(1.14)}.komment-map-marker.is-hot:before,.komment-map-marker.is-hot:after{content:"";position:absolute;z-index:1;left:50%;top:50%;width:44px;height:44px;margin:-22px;border:2px solid #FF8A8A;border-radius:50%;background:#F044441A;box-shadow:0 0 12px #F2263D99;pointer-events:none;will-change:transform,opacity;animation:komment-hot-ripple 2.4s ease-out infinite!important}.komment-map-marker.is-hot:after{border-color:#F2263D;animation-delay:1.2s}@keyframes komment-hot-ripple{0%{transform:scale(.55);opacity:.85}75%{opacity:.18}100%{transform:scale(1.9);opacity:0}}.komment-user-dot,.komment-selected-pin{width:20px;height:20px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 8px #211b3580}.komment-user-dot{background:#6842DB}.komment-selected-pin{background:#FF70B8}';
      document.head.appendChild(markerStyle);
    }
    let script = document.getElementById('komment-maplibre-js');
    if (!script) {
      script = document.createElement('script'); script.id = 'komment-maplibre-js';
      script.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js';
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => globalThis.maplibregl ? resolve(globalThis.maplibregl) : reject(new Error('Map engine unavailable.')), { once: true });
    script.addEventListener('error', () => reject(new Error('Map engine could not load.')), { once: true });
    if (globalThis.maplibregl) resolve(globalThis.maplibregl);
  });
  return mapLibreLoad;
}

function radiusFeature(center, radius) {
  const coordinates = [];
  const latitudeRadians = center.latitude * Math.PI / 180;
  const latitudeRadius = radius / 111320;
  const longitudeRadius = radius / (111320 * Math.max(.15, Math.cos(latitudeRadians)));
  for (let i = 0; i <= 64; i++) {
    const angle = i * 2 * Math.PI / 64;
    coordinates.push([center.longitude + longitudeRadius * Math.cos(angle), center.latitude + latitudeRadius * Math.sin(angle)]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coordinates] } };
}

function mapZoom(region, width, height, radius) {
  if (region?.longitudeDelta) return zoomForRegion(region, Math.max(1, Math.min(width || 390, height || 844)));
  const latitude = region?.latitude ?? DEFAULT_CENTER.latitude;
  const desiredRadiusPixels = Math.max(1, Math.min(width || 390, height || 844) * .45);
  return clamp(Math.log2(40075016.686 * Math.cos(latitude * Math.PI / 180) * desiredRadiusPixels /
    (256 * Math.max(1, radius))), 12, 19);
}

const OpenFreeMapCampusMap = forwardRef(function OpenFreeMapCampusMap({
  initialRegion, places = [], selected, position, radius = INTERNET_RADIUS_METERS, marker,
  onSelect, onMapPress, dark, style, interactive = true, hotPlaceId,
}, ref) {
  const host = useRef(null);
  const map = useRef(null);
  const callbacks = useRef({ onSelect, onMapPress, places });
  const camera = useRef(initialRegion || { ...DEFAULT_CENTER, latitudeDelta: .03, longitudeDelta: .03 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  callbacks.current = { onSelect, onMapPress, places };

  useImperativeHandle(ref, () => ({
    animateToRegion(region, duration = 450) {
      camera.current = region;
      map.current?.easeTo({ center: [region.longitude, region.latitude], duration });
    },
  }), []);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;
    let disposed = false;
    let instance;
    ensureMapLibre().then(maplibregl => {
      if (disposed || !host.current || map.current) return;
      const start = camera.current;
      instance = new maplibregl.Map({
        container: host.current,
        style: dark ? MAP_STYLE_URL.dark : MAP_STYLE_URL.light,
        center: [start.longitude ?? DEFAULT_CENTER.longitude, start.latitude ?? DEFAULT_CENTER.latitude],
        zoom: mapZoom(start, size.width, size.height, radius),
        attributionControl: true,
        dragPan: interactive,
        scrollZoom: interactive,
        doubleClickZoom: interactive,
        touchZoomRotate: interactive,
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.current = instance;
      instance.on('styleimagemissing', event => {
        if (event.id !== 'wood-pattern' || instance.hasImage(event.id)) return;
        instance.addImage(event.id, { width: 1, height: 1, data: new Uint8Array(4) });
      });
      instance.on('style.load', () => { if (!disposed) { setLoaded(true); setFailed(false); } });
      const placeDomMarkers = () => {
        const placeElement = (element, coordinates, anchor, selected = false) => {
          if (!element || !coordinates) return;
          const point = instance.project(coordinates);
          if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
          element.style.position = 'absolute';
          element.style.left = '0px';
          element.style.top = '0px';
          element.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, ${anchor === 'bottom' ? '-100%' : '-50%'})${selected ? ' scale(1.14)' : ''}`;
        };
        const markers = instance.__kommentMarkers;
        if (markers instanceof Map) markers.forEach(item => placeElement(item.element, item.coordinates, 'bottom', item.selected));
        placeElement(instance.__kommentPositionElement, instance.__kommentPositionCoordinates, 'center');
        placeElement(instance.__kommentSelectedElement, instance.__kommentSelectedCoordinates, 'center');
      };
      instance.on('render', placeDomMarkers);
      instance.__kommentPlaceDomMarkers = placeDomMarkers;
      instance.on('click', event => callbacks.current.onMapPress?.({
        latitude: event.lngLat.lat, longitude: event.lngLat.lng,
      }));
      instance.on('error', event => {
        if (!instance.isStyleLoaded()) {
          console.warn('OpenFreeMap reported a tile or style resource error:', event?.error || event);
        }
      });
    }).catch(error => {
      if (!disposed) {
        console.error('OpenFreeMap initialization failed:', error);
        setFailed(true);
      }
    });
    return () => {
      disposed = true;
      if (instance) {
        const previousMarkers = instance.__kommentMarkers;
        if (previousMarkers instanceof Map) previousMarkers.forEach(item => item?.marker?.remove?.());
        else if (Array.isArray(previousMarkers)) previousMarkers.forEach(item => (item?.marker || item)?.remove?.());
        instance.__kommentPosition?.remove();
        instance.__kommentSelected?.remove();
        instance.remove();
      }
      if (map.current === instance) map.current = null;
      setLoaded(false);
    };
  }, [size.width, size.height, interactive]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !loaded) return;
    try {
      let markers = instance.__kommentMarkers;
      if (!(markers instanceof Map)) {
        if (Array.isArray(markers)) markers.forEach(item => (item?.marker || item)?.remove?.());
        markers = new Map();
      }
      const activeMarkerIds = new Set();
      callbacks.current.places.forEach(place => {
        if (!place?.point) return;
        const id = String(place.id);
        activeMarkerIds.add(id);
        let item = markers.get(id);
        if (!item) {
          const element = document.createElement('button');
          element.type = 'button'; element.className = 'komment-map-marker';
          const face = document.createElement('span'); face.className = 'marker-face'; face.textContent = '•••'; element.appendChild(face);
          element.addEventListener('click', event => {
            event.stopPropagation();
            const current = callbacks.current.places.find(value => String(value.id) === id);
            if (current) callbacks.current.onSelect?.(current);
          });
          const mapMarker = new globalThis.maplibregl.Marker({ element, anchor: 'bottom' })
            .setLngLat([place.point.longitude, place.point.latitude]).addTo(instance);
          item = { element, marker: mapMarker };
          markers.set(id, item);
        }
        item.element.classList.toggle('is-selected', selected === place.id);
        item.element.classList.toggle('is-hot', hotPlaceId === place.id);
        item.selected = selected === place.id;
        item.coordinates = [place.point.longitude, place.point.latitude];
        item.element.setAttribute('aria-label', place.latest?.title || place.title || 'Open conversation');
        item.marker.setLngLat(item.coordinates);
      });
      for (const [id, item] of markers) if (!activeMarkerIds.has(id)) {
        item.marker.remove(); markers.delete(id);
      }
      instance.__kommentMarkers = markers;

      const source = instance.getSource('komment-radius');
      if (source) source.setData(position ? radiusFeature(position, radius) : { type: 'FeatureCollection', features: [] });
      else {
        instance.addSource('komment-radius', { type: 'geojson', data: position ? radiusFeature(position, radius) : { type: 'FeatureCollection', features: [] } });
        instance.addLayer({ id: 'komment-radius-fill', type: 'fill', source: 'komment-radius',
          paint: { 'fill-color': '#6842DB', 'fill-opacity': .15 } });
        instance.addLayer({ id: 'komment-radius-line', type: 'line', source: 'komment-radius',
          paint: { 'line-color': '#A58BFF', 'line-width': 2 } });
      }
      instance.__kommentPosition?.remove();
      instance.__kommentPosition = null;
      if (position) {
        const dot = document.createElement('div'); dot.className = 'komment-user-dot';
        instance.__kommentPositionElement = dot;
        instance.__kommentPositionCoordinates = [position.longitude, position.latitude];
        instance.__kommentPosition = new globalThis.maplibregl.Marker({ element: dot })
          .setLngLat(instance.__kommentPositionCoordinates).addTo(instance);
      } else {
        instance.__kommentPositionElement = null;
        instance.__kommentPositionCoordinates = null;
      }
      instance.__kommentSelected?.remove();
      instance.__kommentSelected = null;
      if (marker) {
        const pin = document.createElement('div'); pin.className = 'komment-selected-pin';
        instance.__kommentSelectedElement = pin;
        instance.__kommentSelectedCoordinates = [marker.longitude, marker.latitude];
        instance.__kommentSelected = new globalThis.maplibregl.Marker({ element: pin })
          .setLngLat(instance.__kommentSelectedCoordinates).addTo(instance);
      } else {
        instance.__kommentSelectedElement = null;
        instance.__kommentSelectedCoordinates = null;
      }
      instance.__kommentPlaceDomMarkers?.();
    } catch (error) {
      console.error('OpenFreeMap update failed:', error);
      setFailed(true);
    }
  }, [loaded, places, position, radius, marker, selected, hotPlaceId]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !loaded) return;
    setLoaded(false);
    try {
      instance.setStyle(dark ? MAP_STYLE_URL.dark : MAP_STYLE_URL.light);
      instance.once('style.load', () => { setLoaded(true); setFailed(false); });
    } catch (error) {
      console.error('OpenFreeMap theme update failed:', error);
      setFailed(true);
    }
  }, [dark]);

  useEffect(() => {
    const instance = map.current;
    const element = host.current;
    if (!instance || !element) return;
    let frame;
    const resize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => instance.resize());
    };
    window.addEventListener('resize', resize);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(element);
    if (element.parentElement) observer?.observe(element.parentElement);
    resize();
    return () => {
      window.removeEventListener('resize', resize);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [loaded]);

  return <View style={[styles.base, { backgroundColor: dark ? '#211B35' : '#F7F5FC' }, style]} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  }}>
    <View ref={host} nativeID="komment-map-host" style={[StyleSheet.absoluteFill, styles.mapHost]} />
    {!loaded && !failed && <View pointerEvents="none" style={styles.loading}>
      <ActivityIndicator size="small" color="#A58BFF" />
      <Text style={[styles.loadingText, { color: dark ? '#B5ABC9' : '#706780' }]}>Loading map…</Text>
    </View>}
    {interactive && <View style={styles.zoom} pointerEvents="box-none">
      <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={() => map.current?.zoomIn()} style={styles.zoomButton}>
        <Text style={styles.zoomText}>+</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={() => map.current?.zoomOut()} style={styles.zoomButton}>
        <Text style={styles.zoomText}>−</Text>
      </Pressable>
    </View>}
    {failed && !loaded && <View pointerEvents="none" style={styles.notice}><Text style={styles.noticeText}>Live map unavailable. Check your internet connection.</Text></View>}
  </View>;
});

const styles = StyleSheet.create({
  base: { flex: 1, width: '100%', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden', backgroundColor: '#302C40' },
  mapHost: { width: '100%', height: '100%', minWidth: 0, minHeight: 0 },
  zoom: { position: 'absolute', zIndex: 3, right: 12, top: '43%', borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff', elevation: 3 },
  zoomButton: { width: 42, height: 38, alignItems: 'center', justifyContent: 'center' },
  zoomText: { color: '#302448', fontSize: 22, fontWeight: '600' },
  notice: { position: 'absolute', zIndex: 4, alignSelf: 'center', top: 12, backgroundColor: '#211B35E8', borderRadius: 12, padding: 8 },
  noticeText: { color: '#fff', fontSize: 12 },
  loading: { position: 'absolute', alignSelf: 'center', top: '48%', flexDirection: 'row', alignItems: 'center', gap: 9,
    borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#211B35D9' },
  loadingText: { fontSize: 12 },
});

class MapRenderBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) { console.error('Browser map component failed:', error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <View style={[styles.base, { alignItems: 'center', justifyContent: 'center', gap: 10 }]}>
      <Text style={styles.noticeText}>The map couldn’t start.</Text>
      <Pressable accessibilityRole="button" onPress={() => this.setState({ failed: false })} style={styles.zoomButton}>
        <Text style={styles.zoomText}>Retry map</Text>
      </Pressable>
    </View>;
  }
}

const CampusMap = forwardRef(function CampusMap(props, ref) {
  if (process.env.EXPO_PUBLIC_GOOGLE_MAPS_JS_API_KEY) {
    return <MapRenderBoundary><GoogleCampusMap ref={ref} {...props} /></MapRenderBoundary>;
  }
  return <MapRenderBoundary><OpenFreeMapCampusMap ref={ref} {...props} /></MapRenderBoundary>;
});

export default CampusMap;
