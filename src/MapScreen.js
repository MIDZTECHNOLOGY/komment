import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import CampusMap from './CampusMap';
import { Action, Avatar, Brand, Card, Icon, MessageImage, T, VoiceNote } from './ui';
import { CAMPUS, distance, groupPlaces } from './model';

const region = { ...CAMPUS, latitudeDelta: .009, longitudeDelta: .009 };
export default function MapScreen({ c, topics, position, now, playback, syncStatus, outboxCount, onOutbox, onProfile, onCreate, onOpen, onLocate }) {
  const map = useRef(null);
  const [selected, select] = useState(null);
  const [nearby, setNearby] = useState(false);
  const [list, setList] = useState(false);
  const places = groupPlaces(nearby ? topics.filter(t => distance(position, t.point) <= 10) : topics);
  const active = places.find(p => p.id === selected);
  const last = active?.latest.messages.at(-1);
  const locate = async () => {
    const point = await onLocate();
    if (point) map.current?.animateToRegion({ ...point, latitudeDelta: .003, longitudeDelta: .003 }, 500);
    select(null); setList(false);
  };
  const age = time => {
    const minutes = Math.max(0, Math.floor((now - time) / 60000));
    return minutes === 0 ? 'now' : minutes + 'm';
  };
  return <View style={{ flex: 1 }}>
    <CampusMap ref={map} style={StyleSheet.absoluteFill} initialRegion={region} dark={c.dark}
      position={position} places={places} selected={selected}
      onSelect={p => { select(p.id); setList(false); }} onMapPress={() => { select(null); setList(false); }} />
    <View style={s.top}>
      <Pressable accessibilityLabel="Open profile and sign in" onPress={onProfile} style={[s.pill, { backgroundColor: c.surface }]}>
        <Brand c={c} compact />
      </Pressable>
      <Pressable accessibilityLabel="Use current location" onPress={locate} style={[s.pill, { backgroundColor: c.surface }]}>
        <View style={s.live} /><T c={c} size={12} weight="medium">UNILAG · Akoka</T>
      </Pressable>
    </View>
    {syncStatus && syncStatus !== 'local' && <View style={[s.sync, { backgroundColor: c.surface }]}>
      <View style={[s.live, { backgroundColor: syncStatus === 'online' ? '#19D3C5' : '#E5A541' }]} />
      <T c={c} size={11} weight="medium">{syncStatus === 'online' ? 'Demo sync · online' : syncStatus === 'connecting' ? 'Connecting…' : 'Demo sync · offline'}</T>
    </View>}
    {!!outboxCount && <Pressable onPress={onOutbox} style={[s.outbox, { backgroundColor: c.surface }]}>
      <T c={c} size={11} weight="medium" color={c.primary}>Outbox · {outboxCount}</T>
    </Pressable>}
    <View style={s.tools}>
      <Pressable accessibilityLabel="Conversation list" onPress={() => { setList(!list); select(null); }} style={[s.round, { backgroundColor: c.surface }]}>
        <Icon name="list" color={c.primary} /></Pressable>
      <Pressable accessibilityLabel="Recenter map" onPress={() => { map.current?.animateToRegion({ ...position, latitudeDelta: .003, longitudeDelta: .003 }, 500); select(null); }}
        style={[s.round, { backgroundColor: c.surface }]}><Icon name="navigate-outline" color={c.primary} /></Pressable>
    </View>
    {!active && !list && <View style={s.bottom}>
      <Pressable onPress={() => { setNearby(!nearby); select(null); }} style={[s.pill, { backgroundColor: c.surface }]}>
        <Icon name="locate-outline" color={c.primary} size={18} />
        <T c={c} size={12} weight="medium">{nearby ? 'Nearby · 10 m' : 'All conversations'}</T>
      </Pressable>
      <Pressable accessibilityLabel="Start a conversation" onPress={onCreate} style={s.create}>
        <Icon name="add" color="#fff" size={24} /><T color="#fff" weight="medium">Start a conversation</T>
      </Pressable>
    </View>}
    {active && !list && <Card c={c} style={s.preview}>
      <View style={s.row}><T c={c} size={20} weight="bold" style={{ flex: 1 }}>{active.latest.title}</T>
        <Pressable accessibilityLabel="Close preview" onPress={() => select(null)} style={[s.small, { backgroundColor: c.soft }]}>
          <Icon name="close" color={c.primary} size={17} /></Pressable></View>
      <View style={s.row}><View style={s.live} /><T c={c} color={c.muted} size={12}>{active.latest.members.length} people talking</T></View>
      {active.latest.messages.slice(-2).map(m => {
        const number = Math.max(1, active.latest.members.indexOf(m.author) + 1);
        return <View key={m.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <Avatar c={c} number={number} size={34} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={s.row}><T c={c} size={12} weight="medium" style={{ flex: 1 }}>User {number}</T>
              <T c={c} size={11} color={c.muted}>{age(m.createdAt)}</T></View>
            {m.uri ? <VoiceNote uri={m.uri} c={c} volume={playback.volume} autoplay={m === last && playback.auto && !playback.muted} /> :
              m.imageUri ? <View style={{ gap: 5 }}><MessageImage uri={m.imageUri} style={{ width: 120, height: 82 }} />
                {!!m.text && <T c={c} size={14} style={{ backgroundColor: c.bg, borderRadius: 13, padding: 9 }} numberOfLines={2}>{m.text}</T>}
              </View> : <T c={c} size={14} style={{ backgroundColor: c.bg, borderRadius: 13, padding: 9 }} numberOfLines={2}>{m.text}{m.pending ? ' · ' + (m.pending === 'failed' ? 'Failed' : 'Pending') : ''}</T>}
          </View>
        </View>;
      })}
      <Action c={c} label="Open conversation" onPress={() => onOpen(active.latest.id)} />
      {active.topics.length > 1 && <Pressable onPress={() => setList(true)}>
        <T c={c} size={12} color={c.primary} weight="medium">View {active.topics.length} topics here</T></Pressable>}
    </Card>}
    {list && <Card c={c} style={s.preview}>
      <View style={s.row}><T c={c} size={20} weight="bold" style={{ flex: 1 }}>Conversations</T>
        <Pressable onPress={() => setList(false)}><Icon name="close" color={c.primary} /></Pressable></View>
      <ScrollView style={{ maxHeight: 300 }}>
        {places.flatMap(p => p.topics).map(t => <Pressable key={t.id} onPress={() => onOpen(t.id)}
          style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}>
          <T c={c} weight="medium">{t.title}</T><T c={c} size={12} color={c.muted}>{t.category} · {t.rating}</T>
        </Pressable>)}
        {!places.length && <T c={c} color={c.muted}>No eligible conversations nearby.</T>}
      </ScrollView>
    </Card>}
  </View>;
}

const s = StyleSheet.create({
  top: { position: 'absolute', top: 16, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { borderRadius: 30, paddingHorizontal: 12, paddingVertical: 7, flexDirection: 'row', gap: 7, alignItems: 'center', elevation: 4 },
  live: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#19D3C5' },
  sync: { position: 'absolute', top: 68, left: 20, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 6 },
  outbox: { position: 'absolute', top: 102, left: 20, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  tools: { position: 'absolute', right: 20, top: 76, gap: 10 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  bottom: { position: 'absolute', bottom: 24, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  create: { backgroundColor: '#6842DB', flexDirection: 'row', alignItems: 'center', borderRadius: 30, paddingHorizontal: 15, paddingVertical: 11, gap: 4, elevation: 6 },
  preview: { position: 'absolute', bottom: 20, left: 20, right: 20, elevation: 9, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
