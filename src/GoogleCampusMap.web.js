import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { zoomForRegion, clamp } from './mapProjection';
import { GOOGLE_DARK_MAP_STYLE } from './mapStyles';

const GOOGLE_MAPS_JS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_JS_API_KEY || '';
let googleMapsLoad;

function ensureGoogleMaps() {
  if (globalThis.google?.maps?.Map) return Promise.resolve(globalThis.google.maps);
  if (!GOOGLE_MAPS_JS_KEY) return Promise.reject(new Error('Google Maps JavaScript API key is not configured.'));
  if (googleMapsLoad) return googleMapsLoad;
  googleMapsLoad = new Promise((resolve, reject) => {
    let style = document.getElementById('komment-google-map-marker-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'komment-google-map-marker-style';
      style.textContent = '.komment-google-marker{position:absolute;width:44px;height:39px;border:0;background:transparent;cursor:pointer;isolation:isolate;overflow:visible}.komment-google-marker .marker-face{position:absolute;z-index:2;left:2px;top:0;width:40px;height:36px;border:2px solid #fff;border-radius:13px;background:linear-gradient(135deg,#6842DB,#FF70B8);box-shadow:0 2px 9px #211b3570;color:#fff;font:700 14px Arial,sans-serif;display:flex;align-items:center;justify-content:center}.komment-google-marker.is-selected .marker-face{transform:scale(1.14)}.komment-google-marker.is-hot:before,.komment-google-marker.is-hot:after{content:"";position:absolute;z-index:1;left:50%;top:50%;width:44px;height:44px;margin:-22px;border:2px solid #FF8A8A;border-radius:50%;background:#F044441A;box-shadow:0 0 12px #F2263D99;pointer-events:none;will-change:transform,opacity;animation:komment-google-ripple 2.4s ease-out infinite!important}.komment-google-marker.is-hot:after{border-color:#F2263D;animation-delay:1.2s}@keyframes komment-google-ripple{0%{transform:scale(.55);opacity:.85}75%{opacity:.18}100%{transform:scale(1.9);opacity:0}}';
      document.head.appendChild(style);
    }
    const id = 'komment-google-maps-js';
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(GOOGLE_MAPS_JS_KEY) + '&v=weekly';
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => globalThis.google?.maps?.Map
      ? resolve(globalThis.google.maps) : reject(new Error('Google Maps could not initialize.')), { once: true });
    script.addEventListener('error', () => reject(new Error('Google Maps could not load. Check the browser API key and its website restrictions.')), { once: true });
  });
  return googleMapsLoad;
}

function createMarkerOverlay(maps, map, place, selected, hot, onSelect) {
  const element = document.createElement('button');
  element.type = 'button'; element.className = 'komment-google-marker';
  const face = document.createElement('span'); face.className = 'marker-face'; face.textContent = '•••'; element.appendChild(face);
  let currentPlace = place;
  let currentSelected = selected;
  let currentHot = hot;
  let select = onSelect;
  let point = new maps.LatLng(place.point.latitude, place.point.longitude);
  const updateElement = () => {
    element.classList.toggle('is-selected', currentSelected);
    element.classList.toggle('is-hot', currentHot);
    element.setAttribute('aria-label', currentPlace.latest?.title || currentPlace.title || 'Open conversation');
  };
  updateElement();
  element.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); select?.(currentPlace); });
  class ConversationOverlay extends maps.OverlayView {
    onAdd() { this.getPanes().overlayMouseTarget.appendChild(element); }
    draw() {
      const pixel = this.getProjection().fromLatLngToDivPixel(point);
      if (!pixel) return;
      element.style.left = pixel.x + 'px';
      element.style.top = pixel.y + 'px';
      element.style.transform = 'translate(-50%,-100%)' + (currentSelected ? ' scale(1.14)' : '');
    }
    onRemove() { element.remove(); }
    update(nextPlace, nextSelected, nextHot, nextSelect) {
      currentPlace = nextPlace;
      currentSelected = nextSelected;
      currentHot = nextHot;
      select = nextSelect;
      point = new maps.LatLng(nextPlace.point.latitude, nextPlace.point.longitude);
      updateElement();
      if (this.getMap()) this.draw();
    }
  }
  const overlay = new ConversationOverlay();
  overlay.setMap(map);
  return overlay;
}

const GoogleCampusMap = forwardRef(function GoogleCampusMap({
  initialRegion, places = [], selected, position, radius, marker, hotPlaceId, onSelect, onMapPress, dark, style, interactive = true,
}, ref) {
  const host = useRef(null);
  const map = useRef(null);
  const callbacks = useRef({ onSelect, onMapPress });
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  callbacks.current = { onSelect, onMapPress };
  const start = initialRegion || { latitude: 6.5158, longitude: 3.3903, latitudeDelta: .03, longitudeDelta: .03 };

  useImperativeHandle(ref, () => ({
    animateToRegion(region) {
      if (!map.current) return;
      map.current.panTo({ lat: region.latitude, lng: region.longitude });
      map.current.setZoom(clamp(zoomForRegion(region, 390), 2, 20));
    },
  }), []);

  useEffect(() => {
    let disposed = false;
    ensureGoogleMaps().then(maps => {
      if (disposed || !host.current || map.current) return;
      const instance = new maps.Map(host.current, {
        center: { lat: start.latitude, lng: start.longitude },
        zoom: clamp(zoomForRegion(start, 390), 2, 20),
        styles: dark ? GOOGLE_DARK_MAP_STYLE : undefined,
        disableDefaultUI: true, clickableIcons: false,
        gestureHandling: interactive ? 'greedy' : 'none',
        keyboardShortcuts: interactive, mapTypeControl: false, streetViewControl: false,
        fullscreenControl: false, zoomControl: false,
        backgroundColor: dark ? '#211B35' : '#F8F6FF',
      });
      map.current = instance;
      instance.addListener('click', event => callbacks.current.onMapPress?.({
        latitude: event.latLng.lat(), longitude: event.latLng.lng(),
      }));
      setLoaded(true);
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => {
      disposed = true;
      map.current?.__kommentOverlays?.forEach(overlay => overlay.setMap(null));
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !loaded) return;
    instance.setOptions({ styles: dark ? GOOGLE_DARK_MAP_STYLE : undefined });
  }, [dark, loaded]);

  useEffect(() => {
    const instance = map.current;
    const maps = globalThis.google?.maps;
    if (!instance || !maps || !loaded) return;
    let overlays = instance.__kommentOverlays;
    if (!(overlays instanceof Map)) {
      if (Array.isArray(overlays)) overlays.forEach(overlay => overlay?.setMap?.(null));
      overlays = new Map();
    }
    const activeOverlayIds = new Set();
    places.filter(place => place?.point).forEach(place => {
      const id = String(place.id);
      activeOverlayIds.add(id);
      let overlay = overlays.get(id);
      const onSelectPlace = value => callbacks.current.onSelect?.(value);
      if (!overlay) {
        overlay = createMarkerOverlay(maps, instance, place, selected === place.id, hotPlaceId === place.id, onSelectPlace);
        overlays.set(id, overlay);
      } else overlay.update(place, selected === place.id, hotPlaceId === place.id, onSelectPlace);
    });
    for (const [id, overlay] of overlays) if (!activeOverlayIds.has(id)) {
      overlay.setMap(null); overlays.delete(id);
    }
    instance.__kommentOverlays = overlays;
    const circle = position ? new maps.Circle({ map: instance,
      center: { lat: position.latitude, lng: position.longitude }, radius: radius || 1000,
      strokeColor: '#A58BFF', strokeOpacity: 1, strokeWeight: 2,
      fillColor: '#6842DB', fillOpacity: .15, clickable: false,
    }) : null;
    const pointMarker = position ? new maps.Marker({ map: instance,
      position: { lat: position.latitude, lng: position.longitude },
      icon: { path: maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#6842DB', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3 },
      clickable: false,
    }) : null;
    const selectedMarker = marker ? new maps.Marker({ map: instance,
      position: { lat: marker.latitude, lng: marker.longitude },
      icon: { path: maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#FF70B8', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 3 },
      clickable: false,
    }) : null;
    return () => { circle?.setMap(null); pointMarker?.setMap(null); selectedMarker?.setMap(null); };
  }, [loaded, places, selected, position, radius, marker, hotPlaceId]);

  return <View style={[styles.base, style]}>
    <View ref={host} nativeID="komment-google-map-host" style={StyleSheet.absoluteFill} />
    {!loaded && !failed && <View pointerEvents="none" style={styles.loading}><ActivityIndicator size="small" color="#A58BFF" /><Text style={styles.loadingText}>Loading Google Maps…</Text></View>}
    {interactive && loaded && <View style={styles.zoom}>
      <Pressable accessibilityRole="button" accessibilityLabel="Zoom in" onPress={() => map.current?.setZoom((map.current.getZoom() || 14) + 1)} style={styles.zoomButton}><Text style={styles.zoomText}>+</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Zoom out" onPress={() => map.current?.setZoom((map.current.getZoom() || 14) - 1)} style={styles.zoomButton}><Text style={styles.zoomText}>−</Text></Pressable>
    </View>}
    {failed && <View pointerEvents="none" style={styles.notice}><Text style={styles.noticeText}>Google Maps is unavailable. Check the browser API key and its website restrictions.</Text></View>}
  </View>;
});

const styles = StyleSheet.create({
  base: { flex: 1, width: '100%', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden', backgroundColor: '#211B35' },
  loading: { position: 'absolute', alignSelf: 'center', top: '48%', flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#211B35D9' },
  loadingText: { color: '#B5ABC9', fontSize: 12 },
  zoom: { position: 'absolute', zIndex: 3, right: 12, top: '43%', borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff', elevation: 3 },
  zoomButton: { width: 42, height: 38, alignItems: 'center', justifyContent: 'center' },
  zoomText: { color: '#302448', fontSize: 22, fontWeight: '600' },
  notice: { position: 'absolute', zIndex: 4, alignSelf: 'center', top: 12, backgroundColor: '#211B35E8', borderRadius: 12, padding: 10 },
  noticeText: { color: '#fff', fontSize: 12, textAlign: 'center' },
});

export default GoogleCampusMap;
