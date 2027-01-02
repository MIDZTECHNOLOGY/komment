import React, { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import CampusMap from './CampusMap';
import { Action, Avatar, Brand, Card, Icon, MessageImage, T, VoiceNote } from './ui';
import { INTERNET_RADIUS_METERS, groupPlaces } from './model';
import mentionTools from './mentions';

export default function MapScreen({ c, topics, position, now, playback, syncStatus, actor, readPositions = {},
  blockedUsers = [], mobileLayout = Platform.OS !== 'web', onProfile, onOpen, onLocate }) {
  const map = useRef(null);
  const [selected, select] = useState(null);
  const places = useMemo(() => groupPlaces(topics), [topics]);
  const isHotGistTopic = topic => topic.id === 'hot-gist' || topic.placeId === 'hot-gist'
    || String(topic.title || '').trim().toLowerCase() === 'campus hot gist';
  const demoHotPlaceId = places.find(place => place.id === 'hot-gist'
    || place.latest?.id === 'hot-gist' || place.latest?.placeId === 'hot-gist'
    || String(place.latest?.title || '').trim().toLowerCase() === 'campus hot gist'
    || place.topics?.some(isHotGistTopic))?.id;
  const active = places.find(p => p.id === selected);
  const activeMessages = active?.latest.messages.filter(message => !blockedUsers.includes(message.author)) || [];
  const last = activeMessages.at(-1);
  const locate = async () => {
    const point = await onLocate();
    if (point) map.current?.animateToRegion({ ...point, latitudeDelta: .03, longitudeDelta: .03 }, 500);
    select(null);
  };
  const age = time => {
    const minutes = Math.max(0, Math.floor((now - time) / 60000));
    return minutes === 0 ? 'now' : minutes + 'm';
  };
  return <View style={Platform.OS === 'web'
    ? { flex: 1, minWidth: 0, minHeight: 0, width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }
    : { flex: 1 }}>
    <CampusMap ref={map} style={StyleSheet.absoluteFill}
      initialRegion={{ ...position, latitudeDelta: .03, longitudeDelta: .03 }} dark={c.dark} radius={INTERNET_RADIUS_METERS}
      position={position} places={places} selected={selected} hotPlaceId={demoHotPlaceId}
      onSelect={p => select(p.id)} onMapPress={() => select(null)} />
    <View pointerEvents="box-none" style={s.top}>
      <Pressable accessibilityLabel="Open profile and sign in" onPress={onProfile} style={[s.pill, { backgroundColor: c.surface }]}>
        <Brand c={c} compact />
      </Pressable>
      <Pressable accessibilityLabel="Use current location" onPress={locate} style={[s.pill, { backgroundColor: c.surface }]}>
        <View style={s.live} /><T c={c} size={12} weight="medium">UNILAG · Akoka</T>
      </Pressable>
    </View>
    {syncStatus && syncStatus !== 'local' && <View pointerEvents="box-none" style={[s.sync, { backgroundColor: c.surface }]}>
      <View style={[s.live, { backgroundColor: syncStatus === 'online' ? '#19D3C5' : '#E5A541' }]} />
      <T c={c} size={11} weight="medium">{syncStatus === 'online' ? 'Demo sync · online' : syncStatus === 'connecting' ? 'Connecting…' : 'Demo sync · offline'}</T>
    </View>}
    <View pointerEvents="box-none" style={s.tools}>
      <Pressable accessibilityLabel="Recenter map" onPress={() => { map.current?.animateToRegion({ ...position, latitudeDelta: .03, longitudeDelta: .03 }, 500); select(null); }}
        style={[s.round, { backgroundColor: c.surface }]}><Icon name="navigate-outline" color={c.primary} /></Pressable>
    </View>
    {active && <Card c={c} style={Platform.OS === 'web' && !mobileLayout ? s.webPreview : s.preview}>
      <View style={s.row}><T c={c} size={20} weight="bold" style={{ flex: 1 }}>{active.latest.title}</T>
        {mentionTools.hasUnreadMention(active.latest, actor, readPositions[`${actor}:${active.latest.id}`], blockedUsers) && <T c={c} color={c.primary} weight="bold">@</T>}
        <Pressable accessibilityLabel="Close preview" onPress={() => select(null)} style={[s.small, { backgroundColor: c.soft }]}>
          <Icon name="close" color={c.primary} size={17} /></Pressable></View>
      <T c={c} color={c.muted} size={12}>{[active.latest.category, active.latest.rating].filter(Boolean).join(' · ')}</T>
      <View style={s.row}><View style={s.live} /><T c={c} color={c.muted} size={12}>{active.latest.members.length} people talking</T></View>
      {activeMessages.slice(-2).map(m => {
        const number = Math.max(1, active.latest.members.indexOf(m.author) + 1);
        return <View key={m.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Avatar c={c} number={number} size={34} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={s.row}><T c={c} size={12} weight="medium" style={{ flex: 1 }}>User {number}</T>
              <T c={c} size={11} color={c.muted}>{age(m.createdAt)}</T></View>
            {m.uri ? <VoiceNote uri={m.uri} c={c} volume={playback.volume} autoplay={m === last && playback.auto && !playback.muted} /> :
              m.imageUri ? <View style={{ gap: 5 }}><MessageImage uri={m.imageUri} style={{ width: 120, height: 82 }} />
                {!!m.text && <T c={c} size={14} style={{ backgroundColor: c.bg, borderRadius: 13, padding: 9 }} numberOfLines={2}>{m.text}</T>}
              </View> : <View style={{ backgroundColor: c.bg, borderRadius: 13, padding: 9, flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
                <T c={c} size={14} style={{ flex: 1 }} numberOfLines={2}>{m.text}</T>
                {!!m.pending && <Icon name="time-outline" color={c.muted} size={13} />}
              </View>}
          </View>
        </View>;
      })}
      <Action c={c} label="Open conversation" onPress={() => onOpen(active.latest.id)} />
    </Card>}
  </View>;
}

const s = StyleSheet.create({
  top: { position: 'absolute', top: 16, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { borderRadius: 30, paddingHorizontal: 12, paddingVertical: 7, flexDirection: 'row', gap: 7, alignItems: 'center', elevation: 4 },
  live: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#19D3C5' },
  sync: { position: 'absolute', top: 68, left: 20, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tools: { position: 'absolute', right: 20, top: 76, gap: 10 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  preview: { position: 'absolute', bottom: 78, left: 20, right: 20, elevation: 9, gap: 10 },
  webPreview: { position: 'absolute', bottom: 24, right: 24, width: 460, maxWidth: '90%', maxHeight: 380,
    padding: 16, elevation: 9, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
