import React, { forwardRef } from 'react';
import Constants from 'expo-constants';
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import LiveMap from './LiveMap';
import { Pin } from './ui';
import { INTERNET_RADIUS_METERS } from './model';

const nightMap = [
  { elementType: 'geometry', stylers: [{ color: '#211B35' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#B5ABC9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#211B35' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17383F' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3B3151' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#263C37' }] },
];

function NativeMap({ mapRef, initialRegion, places, selected, position, radius = INTERNET_RADIUS_METERS, marker, onSelect, onMapPress, dark, style, interactive }) {
  return <MapView ref={mapRef} provider={PROVIDER_GOOGLE} style={style} initialRegion={initialRegion}
    customMapStyle={dark ? nightMap : undefined} toolbarEnabled={false}
    scrollEnabled={interactive} zoomEnabled={interactive} rotateEnabled={interactive} pitchEnabled={interactive}
    onPress={event => onMapPress?.(event.nativeEvent.coordinate)}>
    {position && <Circle center={position} radius={radius} strokeColor="#A58BFF" strokeWidth={2} fillColor="#6842DB24" />}
    {marker && <Marker coordinate={marker} />}
    {places.map(place => <Marker key={place.id} coordinate={place.point} anchor={{ x: .5, y: 1 }}
      onPress={event => { event.stopPropagation?.(); onSelect?.(place); }}>
      <Pin selected={selected === place.id} />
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
