import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { showAppAlert } from './AppDialog';
import projection from './mapProjection';
import { INTERNET_RADIUS_METERS } from './model';
import { MAP_STYLE_URL } from './mapStyles';

const { clamp, zoomForRegion } = projection;

function number(value, fallback) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function pageFor(region, dark, interactive) {
  const latitude = number(region?.latitude, 6.5158);
  const longitude = number(region?.longitude, 3.3903);
  const zoom = clamp(Math.max(15, zoomForRegion(region || { longitudeDelta: .009 }, 390)), 2, 19);
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.css">
<style>
html,body,#map{height:100%;width:100%;margin:0;overflow:hidden;background:transparent}
.comment-marker{width:44px;height:39px;border:0;border-radius:0;background:transparent;box-shadow:none;color:white;font:700 21px/28px Arial,sans-serif;text-align:center;cursor:pointer;position:relative;z-index:0;isolation:isolate;overflow:visible;user-select:none}
.comment-marker .marker-face{position:absolute;z-index:2;left:50%;top:50%;width:44px;height:39px;box-sizing:border-box;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:13px;background:linear-gradient(135deg,#6842DB,#FF70B8);box-shadow:0 2px 9px #211b3570;color:white;font:700 21px/28px Arial,sans-serif;text-align:center}
.comment-marker .marker-face:after{content:"";position:absolute;bottom:-6px;left:calc(50% - 5px);width:10px;height:10px;transform:rotate(45deg);background:#b04bd5;border-right:1px solid white;border-bottom:1px solid white}
.comment-marker.is-selected .marker-face{transform:translate(-50%,-50%) scale(1.14)}
.comment-marker.is-hot .hot-ripple{position:absolute;z-index:1;left:50%;top:50%;width:44px;height:44px;box-sizing:border-box;margin:-22px;border:2px solid #FF8A8A;border-radius:50%;background:#F044441A;box-shadow:0 0 12px #F2263D99;pointer-events:none;will-change:transform,opacity;animation:komment-hot-ripple 2.4s ease-out infinite!important}
.comment-marker.is-hot .hot-ripple.second{border-color:#F2263D;animation-delay:1.2s}
@keyframes komment-hot-ripple{0%{transform:scale(.55);opacity:.85}75%{opacity:.18}100%{transform:scale(1.9);opacity:0}}
.user-marker{width:19px;height:19px;border-radius:50%;background:#6842DB;border:3px solid #fff;box-shadow:0 1px 8px #211b3580}
.selected-marker{width:20px;height:20px;border-radius:50%;background:#FF70B8;border:3px solid #fff;box-shadow:0 1px 8px #211b3580}
.maplibregl-canvas{outline:none}
</style>
<script>
function send(value){try{window.ReactNativeWebView.postMessage(JSON.stringify(value))}catch(e){}}
function mapError(){send({type:"error",message:"The live map could not load. Check your internet connection."})}
</script>
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.2/dist/maplibre-gl.js" onerror="mapError()"></script>
</head><body><div id="map"></div><script>
(function(){
if(!window.maplibregl){mapError();return}
var styleUrl=${JSON.stringify(dark ? MAP_STYLE_URL.dark : MAP_STYLE_URL.light)};
var map=new maplibregl.Map({container:"map",style:styleUrl,center:[${longitude},${latitude}],zoom:${zoom},
  attributionControl:false,dragRotate:false,touchPitch:false,scrollZoom:${interactive},dragPan:${interactive},
  doubleClickZoom:${interactive},touchZoomRotate:${interactive}});
var ready=false,markers=new Map(),userMarker=null,selectionMarker=null,payload={places:[],selected:null,position:null,radius:${INTERNET_RADIUS_METERS},marker:null,hotPlaceId:null,dark:${dark ? 'true' : 'false'}};
function circle(center,radius){var coords=[];for(var i=0;i<=64;i++){var angle=i*360/64*Math.PI/180,lat=center.latitude,latRad=lat*Math.PI/180;
var dLat=radius/111320, dLon=radius/(111320*Math.max(.15,Math.cos(latRad)));coords.push([center.longitude+dLon*Math.cos(angle),lat+dLat*Math.sin(angle)])}
return {type:"Feature",properties:{},geometry:{type:"Polygon",coordinates:[coords]}}}
function syncRadius(){if(!ready)return;var feature=payload.position?circle(payload.position,payload.radius||${INTERNET_RADIUS_METERS}):{type:"FeatureCollection",features:[]};
var source=map.getSource("komment-radius");if(source)source.setData(feature);else{map.addSource("komment-radius",{type:"geojson",data:feature});
map.addLayer({id:"komment-radius-fill",type:"fill",source:"komment-radius",paint:{"fill-color":"#6842DB","fill-opacity":0.16}});
map.addLayer({id:"komment-radius-line",type:"line",source:"komment-radius",paint:{"line-color":"#6842DB","line-width":2}})}}
(payload.places||[]).forEach(function(place){if(!place||!place.point)return;var id=String(place.id),item=markers.get(id),el;
if(!item){el=document.createElement("div");el.className="comment-marker";el.setAttribute("role","button");var face=document.createElement("span");face.className="marker-face";face.textContent="•••";el.appendChild(face);el.addEventListener("click",function(event){event.stopPropagation();send({type:"select",id:place.id})});
item={element:el,marker:new maplibregl.Marker({element:el,anchor:"bottom"}).addTo(map)};markers.set(id,item)}
el=item.element;el.classList.toggle("is-selected",payload.selected===place.id);el.classList.toggle("is-hot",payload.hotPlaceId===place.id);
el.setAttribute("aria-label",place.title||"Open conversation");var ripples=el.querySelectorAll(".hot-ripple");if(payload.hotPlaceId===place.id&&!ripples.length){var first=document.createElement("span"),second=document.createElement("span");first.className="hot-ripple";second.className="hot-ripple second";el.appendChild(first);el.appendChild(second)}else if(payload.hotPlaceId!==place.id&&ripples.length){ripples.forEach(function(ripple){ripple.remove()})}
item.marker.setLngLat([place.point.longitude,place.point.latitude])});
var activeIds=new Set((payload.places||[]).filter(function(place){return place&&place.point}).map(function(place){return String(place.id)}));markers.forEach(function(item,id){if(!activeIds.has(id)){item.marker.remove();markers.delete(id)}});
if(userMarker){userMarker.remove();userMarker=null}if(selectionMarker){selectionMarker.remove();selectionMarker=null}
if(payload.position){var dot=document.createElement("div");dot.className="user-marker";userMarker=new maplibregl.Marker({element:dot}).setLngLat([payload.position.longitude,payload.position.latitude]).addTo(map)}
if(payload.marker){var pin=document.createElement("div");pin.className="selected-marker";selectionMarker=new maplibregl.Marker({element:pin}).setLngLat([payload.marker.longitude,payload.marker.latitude]).addTo(map)}syncRadius()}
function apply(message){if(!message)return;if(message.type==="update"){var changeStyle=payload.dark!==message.dark;payload=message;
if(changeStyle){map.setStyle(message.dark?${JSON.stringify(MAP_STYLE_URL.dark)}:${JSON.stringify(MAP_STYLE_URL.light)});map.once("style.load",function(){syncMarkers()})}
else syncMarkers();return}
if(message.type==="camera"){var center=[message.region.longitude,message.region.latitude],zoom=Math.max(2,Math.min(19,message.zoom||zoom));map.flyTo({center:center,zoom:zoom,duration:message.duration||450})}
if(message.type==="zoom"){map.zoomTo(Math.max(2,Math.min(19,map.getZoom()+message.delta)),{duration:180})}}
function handle(event){try{apply(JSON.parse(event.data))}catch(e){}}
document.addEventListener("message",handle);window.addEventListener("message",handle);
map.on("style.load",function(){if(!ready){ready=true;syncMarkers();map.resize();send({type:"ready"})}});
map.on("click",function(event){send({type:"mapPress",latitude:event.lngLat.lat,longitude:event.lngLat.lng})});
map.on("error",function(event){if(!ready&&event&&event.error)mapError()});
window.addEventListener("resize",function(){map.resize()});
window.__kommentMap={apply:apply};
})();
</script></body></html>`;
}

const LiveMap = forwardRef(function LiveMap({
  initialRegion, places = [], selected, position, radius = INTERNET_RADIUS_METERS, marker, hotPlaceId, onSelect, onMapPress, style, interactive = true, dark,
}, ref) {
  const web = useRef(null);
  const startRegion = useRef(initialRegion || {
    latitude: 6.5158, longitude: 3.3903, latitudeDelta: .015, longitudeDelta: .015,
  }).current;
  const camera = useRef(startRegion);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [size, setSize] = useState({ width: 390, height: 844 });
  const send = value => {
    const message = JSON.stringify(JSON.stringify(value));
    web.current?.injectJavaScript(`window.__kommentMap&&window.__kommentMap.apply(JSON.parse(${message}));true;`);
  };
  const zoom = delta => send({ type: 'zoom', delta });
  useImperativeHandle(ref, () => ({
    animateToRegion(region, duration = 450) {
      camera.current = region;
      send({ type: 'camera', region, zoom: zoomForRegion(region, size.width), duration });
    },
  }), [size.width]);
  useEffect(() => {
    if (!loaded) return;
    send({ type: 'update', places: places.map(p => ({
      id: p.id, title: p.latest?.title || p.title || 'Conversation', point: p.point,
    })), selected, position: position || null, radius, marker: marker || null, hotPlaceId: hotPlaceId || null, dark });
  }, [loaded, places, selected, position, radius, marker, hotPlaceId, dark]);
  useEffect(() => {
    if (loaded || failed) return;
    const timeout = setTimeout(() => setFailed(true), 25000);
    return () => clearTimeout(timeout);
  }, [loaded, failed, retry]);
  const handleMessage = event => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type === 'ready') { setLoaded(true); setFailed(false); }
      else if (message.type === 'error') setFailed(true);
      else if (message.type === 'select') {
        const place = places.find(p => p.id === message.id);
        if (place) onSelect?.(place);
      } else if (message.type === 'mapPress' && Number.isFinite(message.latitude) && Number.isFinite(message.longitude)) {
        onMapPress?.({ latitude: message.latitude, longitude: message.longitude });
      }
    } catch {}
  };
  const start = () => { setLoaded(false); setFailed(false); setRetry(value => value + 1); };
  const source = React.useMemo(() => ({ html: pageFor(startRegion, dark, interactive), baseUrl: 'https://komment.app' }),
    [startRegion, dark, interactive]);
  return <View style={[s.base, style]} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  }}>
    <WebView key={retry} ref={web} source={source}
      originWhitelist={['https://komment.app']} javaScriptEnabled domStorageEnabled={false} cacheEnabled
      allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
      onShouldStartLoadWithRequest={request => request.url === 'about:blank' || request.url.startsWith('https://komment.app/')}
      mixedContentMode="never" setSupportMultipleWindows={false} scrollEnabled={false} bounces={false}
      onMessage={handleMessage} onError={() => setFailed(true)} onHttpError={() => { if (!loaded) setFailed(true); }}
      style={[StyleSheet.absoluteFill, { backgroundColor: 'transparent' }]} />
    {interactive && <View style={s.zoom}>
      {[-1, 1].map(delta => <Pressable key={delta} accessibilityRole="button"
        accessibilityLabel={delta > 0 ? 'Zoom in' : 'Zoom out'} onPress={() => zoom(delta)} style={s.zoomButton}>
        <Text style={s.zoomText}>{delta > 0 ? '+' : '−'}</Text>
      </Pressable>)}
    </View>}
    {failed && <View style={s.notice}>
      <Text style={s.noticeTitle}>Live map unavailable</Text>
      <Text style={s.noticeText}>Check your internet connection and try again.</Text>
      <Pressable onPress={start} style={s.retry}><Text style={s.retryText}>Retry map</Text></Pressable>
    </View>}
    <Pressable accessibilityRole="button" accessibilityLabel="Map data credits" onPress={() => showAppAlert(
      'Map data credits',
      'OpenFreeMap · © OpenMapTiles · Data from OpenStreetMap contributors. OpenStreetMap data is available under the Open Database License (ODbL).',
      [
        { text: 'OpenFreeMap', onPress: () => Linking.openURL('https://openfreemap.org/') },
        { text: 'OpenStreetMap license', onPress: () => Linking.openURL('https://www.openstreetmap.org/copyright') },
        { text: 'Close', style: 'cancel' },
      ],
    )} style={s.credit}>
      <Text style={s.creditText}>ⓘ</Text>
    </Pressable>
    {!loaded && !failed && <View pointerEvents="none" style={s.loading}>
      <ActivityIndicator size="small" color="#6842DB" />
      <Text style={s.loadingText}>Loading live map…</Text>
    </View>}
  </View>;
});

const s = StyleSheet.create({
  base: { flex: 1, overflow: 'hidden', backgroundColor: '#E6E3DA' },
  zoom: { position: 'absolute', right: 12, top: '43%', borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff', elevation: 3 },
  zoomButton: { width: 36, height: 34, alignItems: 'center', justifyContent: 'center' },
  zoomText: { color: '#302448', fontSize: 22, fontWeight: '600' },
  credit: { position: 'absolute', left: 10, bottom: 8, width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#211B35E8', borderWidth: 1, borderColor: '#665A83' },
  creditText: { color: '#F5F0FF', fontSize: 16, fontWeight: '600', lineHeight: 20 },
  loading: { position: 'absolute', alignSelf: 'center', top: '46%', flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFFFFFE8', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  loadingText: { color: '#302448', fontSize: 12 },
  notice: { position: 'absolute', alignSelf: 'center', top: '38%', maxWidth: 270, alignItems: 'center', gap: 7,
    backgroundColor: '#fff', borderRadius: 16, padding: 16, elevation: 5 },
  noticeTitle: { color: '#302448', fontWeight: '700', fontSize: 16 },
  noticeText: { color: '#514B42', textAlign: 'center', fontSize: 13 },
  retry: { backgroundColor: '#6842DB', borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8, marginTop: 3 },
  retryText: { color: '#fff', fontWeight: '600' },
});

export default LiveMap;
