import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import LiveMap from './LiveMap';
import { Pin } from './ui';
import { distance, INTERNET_RADIUS_METERS } from './model';
import { GOOGLE_DARK_MAP_STYLE } from './mapStyles';

function NativeMap({ mapRef, initialRegion, places, selected, position, radius = INTERNET_RADIUS_METERS, marker, hotPlaceId, onSelect, onMapPress, dark, style, interactive }) {
  const nativeMap = useRef(null);
  const [pulseTime, setPulseTime] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [radiusPerPixel, setRadiusPerPixel] = useState(0);
  const [mapRegion, setMapRegion] = useState(initialRegion);
  useImperativeHandle(mapRef, () => ({
    animateToRegion: (...args) => nativeMap.current?.animateToRegion(...args),
  }), []);
  useEffect(() => {
    if (!hotPlaceId) return undefined;
    const startedAt = Date.now();
    setPulseTime(0);
    const timer = setInterval(() => setPulseTime(Date.now() - startedAt), 40);
    return () => clearInterval(timer);
  }, [hotPlaceId]);
  const hotPlace = places.find(place => place.id === hotPlaceId);
  useEffect(() => {
    if (!mapReady || !hotPlace?.point) return undefined;
    let cancelled = false;
    const measure = async () => {
      try {
        const map = nativeMap.current;
        const point = await map.pointForCoordinate(hotPlace.point);
        const edge = await map.coordinateForPoint({ x: point.x + 22, y: point.y });
        const measured = distance(hotPlace.point, edge) / 22;
        if (!cancelled && Number.isFinite(measured) && measured > 0) setRadiusPerPixel(measured);
      } catch {}
    };
    void measure();
    return () => { cancelled = true; };
  }, [mapReady, hotPlace?.point, mapRegion]);
  const ripple = (delay, red) => {
    const phase = ((pulseTime + delay) % 3200) / 3200;
    const eased = 1 - Math.pow(1 - phase, 3);
    const scale = .55 + 1.35 * eased;
    const opacity = eased < .75 ? .95 - (.57 * eased / .75) : .38 * (1 - (eased - .75) / .25);
    const alpha = Math.max(0, Math.min(1, opacity));
    const circleRadius = 22 * scale * radiusPerPixel;
    return <>
      <Circle key={`${red}-glow`} center={hotPlace.point} radius={circleRadius}
        strokeColor={`rgba(${red},${alpha * .16})`} strokeWidth={8}
        fillColor={`rgba(240,68,68,${alpha * .12})`} />
      <Circle key={`${red}-line`} center={hotPlace.point} radius={circleRadius}
        strokeColor={`rgba(${red},${alpha})`} strokeWidth={2}
        fillColor={`rgba(240,68,68,${alpha * .12})`} />
    </>;
  };
  return <MapView ref={nativeMap} provider={PROVIDER_GOOGLE} style={style} initialRegion={initialRegion}
    customMapStyle={dark ? GOOGLE_DARK_MAP_STYLE : undefined} toolbarEnabled={false}
    scrollEnabled={interactive} zoomEnabled={interactive} rotateEnabled={interactive} pitchEnabled={interactive}
    onMapReady={() => setMapReady(true)}
    onRegionChangeComplete={setMapRegion}
    onPress={event => onMapPress?.(event.nativeEvent.coordinate)}>
    {position && <Circle center={position} radius={radius} strokeColor="#A58BFF" strokeWidth={2} fillColor="#6842DB24" />}
    {hotPlace && radiusPerPixel > 0 && <>{ripple(0, '255,138,138')}{ripple(1600, '242,38,61')}</>}
    {marker && <Marker coordinate={marker} />}
    {places.map(place => <Marker key={place.id} coordinate={place.point} anchor={{ x: .5, y: 22 / 48 }}
      tracksViewChanges={selected === place.id}
      onPress={event => { event.stopPropagation?.(); onSelect?.(place); }}>
      <View collapsable={false} style={{ width: 48, height: 48, alignItems: 'center', paddingTop: 4 }}>
        <Pin selected={selected === place.id} />
      </View>
    </Marker>)}
  </MapView>;
}

const CampusMap = forwardRef(function CampusMap({ places = [], interactive = true, ...props }, ref) {
  const useLiveMap = Constants.executionEnvironment === 'storeClient'
    || Constants.appOwnership === 'expo'
    || process.env.EXPO_PUBLIC_MAP_PROVIDER === 'live';

  if (useLiveMap) return <LiveMap ref={ref} places={places} interactive={interactive} {...props} />;
  return <NativeMap mapRef={ref} places={places} interactive={interactive} {...props} />;
});

export default CampusMap;
