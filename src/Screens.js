import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import CampusMap from './CampusMap';
import { Action, Avatar, Badge, Card, Chip, Field, Icon, MessageImage, Recorder, T, VoiceNote } from './ui';
import { Content, Note, Page, Section, Sheet, Wrap } from './layout';
import { CAMPUS, CATEGORIES, classify } from './model';
export { AuthFlow, VerificationFlow, Profile, SettingsDetail } from './SettingsScreens';

export const emptyDraft = () => ({ title: '', category: 'Education', tags: [], point: CAMPUS });

export function Create({ c, back, draft, setDraft, onPublish }) {
  const [tag, setTag] = useState('');
  const [picking, setPicking] = useState(false);
  const [point, setPoint] = useState(draft.point);
  const [error, setError] = useState('');
  const change = patch => setDraft(old => ({ ...old, ...patch }));
  const addTag = () => {
    const value = tag.trim().replace(/^#/, '').slice(0, 30);
    if (value && !draft.tags.some(t => t.toLowerCase() === value.toLowerCase())) change({ tags: [...draft.tags, value] });
    setTag('');
  };
  const rating = classify(draft.title, draft.tags);
  if (picking) return <Page c={c} title="Pick a location" subtitle="UNILAG campus" back={() => setPicking(false)}>
    <View style={{ flex: 1, marginHorizontal: 24, borderRadius: 24, overflow: 'hidden' }}>
      <CampusMap style={{ flex: 1 }} initialRegion={{ ...point, latitudeDelta: .012, longitudeDelta: .012 }}
        marker={point} onMapPress={setPoint} dark={c.dark} />
    </View>
    <View style={{ padding: 24 }}><Action c={c} label="Use this location" onPress={() => { change({ point }); setPicking(false); }} /></View>
  </Page>;
  return <Page c={c} title="Create conversation" back={back}>
    <Content>
      <Section c={c}>Conversation topic</Section>
      <Field c={c} value={draft.title} onChangeText={title => { change({ title }); setError(''); }} maxLength={100}
        multiline placeholder="What would you like to discuss?" style={{ minHeight: 86, textAlignVertical: 'top' }} />
      <Section c={c}>Category</Section>
      <Wrap>{CATEGORIES.slice(0, 5).map(category => <Chip key={category} c={c} label={category}
        active={draft.category === category} onPress={() => change({ category })} />)}</Wrap>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Section c={c}>Custom tags</Section><Note c={c}>Optional</Note></View>
      <Field c={c} value={tag} onChangeText={setTag} placeholder="Add a tag" onSubmitEditing={addTag} returnKeyType="done" />
      {!!tag.trim() && <Action c={c} secondary label="Add tag" onPress={addTag} />}
      <Wrap>{draft.tags.map(t => <Chip key={t} c={c} label={'#' + t + ' ×'} onPress={() => change({ tags: draft.tags.filter(x => x !== t) })} />)}</Wrap>
      <Note c={c}>Tags such as Adult, Women only or Men only affect classification.</Note>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Section c={c}>Location</Section><Note c={c}>UNILAG campus</Note></View>
      <Pressable onPress={() => { setPoint(draft.point); setPicking(true); }} style={{ height: 128, borderRadius: 20, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ flex: 1 }}>
          <CampusMap style={{ flex: 1 }} interactive={false} dark={c.dark} marker={draft.point}
            initialRegion={{ ...draft.point, latitudeDelta: .003, longitudeDelta: .003 }} />
        </View>
        <View style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: c.surface, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 }}>
          <T c={c} size={12} color={c.primary} weight="medium">Change location</T></View>
      </Pressable>
      <Card c={c} tint>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T c={c} weight="medium">Auto-classification</T><Badge c={c} label="Live" tone="aqua" /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Note c={c}>Rating</Note>
          <Badge c={c} label={draft.title.trim() ? (rating.rating === 'Adult' ? 'Adult 18+' : 'PG') : 'Waiting for a topic'} tone={rating.rating === 'Adult' ? 'pink' : 'aqua'} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Note c={c}>Audience</Note>
          <Badge c={c} label={draft.title.trim() ? (rating.audience === 'Everyone' ? 'Everyone' : rating.audience + ' only') : 'Waiting for a topic'} /></View>
      </Card>
      {!!error && <T c={c} color={c.danger}>{error}</T>}
      <Action c={c} label="Publish conversation" onPress={() => {
        if (draft.title.trim().length < 3) { setError('Enter at least three characters for the topic.'); return; }
        onPublish({ ...draft, title: draft.title.trim(), ...rating });
      }} />
    </Content>
  </Page>;
}

export function Created({ c, topic, onChat, onMap }) {
  return <Page c={c} title="Create conversation" back={onMap}><Content>
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
      <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: '#19D3C5', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="checkmark" color="#fff" size={46} /></View>
      <T c={c} size={24} weight="bold">Conversation created</T>
      <Note c={c}>“{topic.title}” is live now. It runs for 24 hours, and you're the admin.</Note>
    </View>
    <Card c={c}>
      {[['Time left', '24:00:00'], ['Audience', topic.audience === 'Everyone' ? 'Everyone' : topic.audience + ' only'], ['Your role', 'Admin']].map(([a, b]) =>
        <View key={a} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Note c={c}>{a}</Note><T c={c} weight="medium">{b}</T></View>)}
    </Card>
    <Action c={c} label="Open conversation" onPress={onChat} /><Action c={c} secondary label="View on map" onPress={onMap} />
  </Content></Page>;
}

export function ConversationMessages({ c, topic, personId }) {
  return <View style={{ gap: 14 }}>
    {topic.messages.map(m => {
      const index = topic.members.indexOf(m.author);
      const n = index + 1;
      return <View key={m.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <Avatar c={c} number={n || 1} size={32} />
        <View style={{ flex: 1, gap: 4, alignItems: 'flex-start' }}>
          <T c={c} size={12} color={c.muted} weight="medium">{n ? 'User ' + n : 'Former member'}{m.author === personId ? ' · You' : ''}</T>
          {m.uri ? <VoiceNote uri={m.uri} c={c} /> : m.imageUri ? <View style={{ gap: 6 }}>
            <MessageImage uri={m.imageUri} />
            {!!m.text && <T c={c} size={14} style={{ backgroundColor: c.surface, borderRadius: 17, paddingHorizontal: 13, paddingVertical: 9 }}>{m.text}</T>}
          </View> : <T c={c} size={14} style={{ backgroundColor: c.surface, borderRadius: 17, paddingHorizontal: 13, paddingVertical: 9 }}>{m.text}</T>}
          {!!m.pending && <T c={c} size={11} color={m.pending === 'failed' ? c.danger : c.muted}>
            {m.pending === 'failed' ? 'Not sent · open Outbox to retry' : 'Pending · sends when online'}
          </T>}
        </View>
      </View>;
    })}
  </View>;
}

export function Outbox({ c, items, topics, back, onRetry, onDiscard }) {
  return <Page c={c} title="Outbox" subtitle="Messages saved on this phone" back={back}>
    <Content>
      {!items.length && <Note c={c}>Your outbox is empty.</Note>}
      {items.map(item => <Card c={c} key={item.action.data.id}>
        <T c={c} weight="medium">{topics.find(t => t.id === item.action.topicId)?.title || 'Conversation'}</T>
        <T c={c}>{item.action.data.text}</T>
        <Note c={c}>{item.status === 'failed' ? 'Not sent · ' + (item.error || 'Try again') : 'Pending · sends when online'}</Note>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Action c={c} secondary label="Retry" onPress={() => onRetry(item.action.data.id)} />
          <Action c={c} secondary label="Discard" onPress={() => onDiscard(item.action.data.id)} />
        </View>
      </Card>)}
    </Content>
  </Page>;
}

export function Chat({ c, topic, personId, back, onSend, onMembers, onVote, onLeave, onExtend, syncStatus, outboxCount = 0, onOutbox }) {
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [editingImage, setEditingImage] = useState(false);
  const [recording, setRecording] = useState({ active: false, paused: false, durationMillis: 0, metering: -60 });
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState(false);
  const [dismissed, setDismissed] = useState(null);
  const recorder = React.useRef(null);
  const sendingRef = React.useRef(false);
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: .85 });
      if (!result.canceled && result.assets?.[0]) {
        const image = result.assets[0];
        setAttachment({ uri: image.uri, mimeType: image.mimeType || null, width: image.width, height: image.height });
      }
    } catch { Alert.alert('Image attachment', 'Could not open your image library.'); }
  };
  const rotateImage = async () => {
    if (!attachment || sending) return;
    setSending(true);
    setEditingImage(true);
    try {
      const context = ImageManipulator.manipulate(attachment.uri);
      context.rotate(90);
      const rendered = await context.renderAsync();
      const result = await rendered.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: .88 });
      setAttachment(current => current && ({ ...current, uri: result.uri, width: result.width, height: result.height, mimeType: 'image/jpeg' }));
    } catch { Alert.alert('Image edit', 'Could not rotate this image.'); }
    finally { setEditingImage(false); setSending(false); }
  };
  const cropImage = async ratio => {
    if (!attachment || sending) return;
    setSending(true);
    setEditingImage(true);
    try {
      const width = attachment.width || 1;
      const height = attachment.height || 1;
      const target = ratio === 'square' ? 1 : ratio === 'landscape' ? 16 / 9 : 3 / 4;
      const cropWidth = width / height > target ? Math.round(height * target) : width;
      const cropHeight = width / height > target ? height : Math.round(width / target);
      const originX = Math.round((width - cropWidth) / 2);
      const originY = Math.round((height - cropHeight) / 2);
      const context = ImageManipulator.manipulate(attachment.uri);
      context.crop({ originX, originY, width: cropWidth, height: cropHeight });
      const rendered = await context.renderAsync();
      const result = await rendered.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: .88 });
      setAttachment(current => current && ({ ...current, uri: result.uri, width: result.width, height: result.height, mimeType: 'image/jpeg' }));
      setCropOpen(false);
    } catch { Alert.alert('Image edit', 'Could not crop this image.'); }
    finally { setEditingImage(false); setSending(false); }
  };
  const sendMessage = async () => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    try {
      if (!attachment) {
        const voiceResult = await recorder.current?.sendIfReady();
        if (voiceResult !== null && voiceResult !== undefined) return;
      }
      const text = draft.trim();
      if (!text && !attachment) return;
      const payload = {
        ...(text ? { text } : {}),
        ...(attachment ? { imageUri: attachment.uri, imageMimeType: attachment.mimeType } : {}),
      };
      if (await onSend(payload)) { setDraft(''); setAttachment(null); setCropOpen(false); }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };
  const elapsedSeconds = Math.floor(recording.durationMillis / 1000);
  const recordingTime = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  const meterLevel = Math.max(0, Math.min(1, (recording.metering + 60) / 60));
  return <Page c={c} title={topic.title} subtitle={topic.closed ? 'Closed · final vote' : topic.members.length + ' members'} back={back}>
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 24 }}>
      <Pressable onPress={() => setMenu('options')} accessibilityLabel="Conversation options" style={{ padding: 8 }}>
        <Icon name="ellipsis-horizontal-circle-outline" color={c.primary} size={25} /></Pressable>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 18, gap: 14 }}>
      <ConversationMessages c={c} topic={topic} personId={personId} />
      {topic.ballot && <Card c={c}>
        <T c={c} size={19} weight="bold">Continue or close?</T>
        <Note c={c}>Voting ends in 10 minutes. One vote per participant.</Note>
        <Action c={c} label="Open community vote" onPress={onVote} />
      </Card>}
      {topic.closed && <Card c={c}><T c={c} weight="bold">Conversation closed</T>
        <Note c={c}>Messaging is disabled for this conversation.</Note>
        <Action c={c} label="Back to map" onPress={back} /></Card>}
    </ScrollView>
    {syncStatus && syncStatus !== 'local' && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 4 }}>
      <T c={c} size={11} color={syncStatus === 'online' ? c.live : c.danger}>
        {syncStatus === 'online' ? 'Demo sync · online' : syncStatus === 'connecting' ? 'Demo sync · connecting' : 'Demo sync · offline'}
      </T>
      {!!outboxCount && <Pressable accessibilityRole="button" onPress={onOutbox}>
        <T c={c} size={12} color={c.primary} weight="medium">Outbox · {outboxCount}</T>
      </Pressable>}
    </View>}
    {!topic.closed && <View style={{ padding: 16, paddingHorizontal: 24, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Attach image" onPress={pickImage} disabled={sending || recording.active}
          style={{ width: 38, height: 44, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center', opacity: recording.active ? .5 : 1 }}>
          <Icon name="add" size={24} color={c.primary} /></Pressable>
        {recording.active ? <View accessibilityRole="timer" accessibilityLabel={`${recording.paused ? 'Recording paused' : 'Recording'} ${recordingTime}`}
          style={{ flex: 1, minWidth: 0, height: 46, borderRadius: 23, backgroundColor: c.surface, paddingHorizontal: 11,
            flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: recording.paused ? c.muted : '#D64568' }} />
          <T c={c} size={11} weight="medium" color={recording.paused ? c.muted : c.text}>{recording.paused ? 'Paused' : 'Recording'}</T>
          <T c={c} size={11} color={c.muted}>{recordingTime}</T>
          <View style={{ flex: 1, height: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, overflow: 'hidden' }}>
            {Array.from({ length: 14 }, (_, index) => {
              const variation = .35 + Math.abs(Math.sin(index * 1.6 + recording.durationMillis / 280)) * .65;
              const height = recording.paused ? 5 : 4 + meterLevel * 17 * variation;
              return <View key={index} style={{ width: 3, height, borderRadius: 2, backgroundColor: recording.paused ? c.muted : '#D64568' }} />;
            })}
          </View>
        </View> : <TextInput value={draft} onChangeText={setDraft} placeholder="Message anonymously" placeholderTextColor={c.muted} maxLength={1000}
          style={{ flex: 1, minWidth: 0, backgroundColor: c.surface, color: c.text, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Poppins_400Regular' }} />}
        <Recorder ref={recorder} c={c} onSend={uri => onSend({ uri })} onStateChange={setRecording} />
        <Pressable accessibilityLabel="Send message" onPress={sendMessage} disabled={sending}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center', opacity: sending ? .65 : 1 }}>
          <Icon name="send" size={18} color="#fff" /></Pressable>
      </View>
    </View>}
    <Modal visible={!!attachment} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { setAttachment(null); setCropOpen(false); }}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#08080C' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <StatusBar barStyle="light-content" backgroundColor="#08080C" />
        <View style={{ height: 62, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityLabel="Cancel image" onPress={() => { setAttachment(null); setCropOpen(false); }} disabled={sending} style={s.editTool}>
            <Icon name="close" color="#fff" size={22} />
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityLabel="Rotate image" onPress={rotateImage} disabled={sending} style={s.editTool}>
            <Icon name="reload" color="#fff" size={21} />
          </Pressable>
          <Pressable accessibilityLabel="Crop image" onPress={() => setCropOpen(value => !value)} disabled={sending}
            style={[s.editTool, cropOpen && { backgroundColor: c.button }]}>
            <Icon name="crop" color="#fff" size={20} />
          </Pressable>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 }}>
          {!!attachment && <Image source={{ uri: attachment.uri }} accessibilityLabel="Image preview before sending"
            resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
          {sending && <View style={s.editingShade}><T color="#fff" weight="medium">{editingImage ? 'Applying edit…' : 'Sending…'}</T></View>}
        </View>
        {cropOpen && <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}>
          {[['square', '1:1'], ['portrait', '3:4'], ['landscape', '16:9']].map(([ratio, label]) =>
            <Pressable key={ratio} accessibilityRole="button" onPress={() => cropImage(ratio)} disabled={sending}
              style={{ borderRadius: 18, borderWidth: 1, borderColor: '#FFFFFF55', paddingHorizontal: 12, paddingVertical: 8 }}>
              <T color="#fff" size={12} weight="medium">{label}</T>
            </Pressable>)}
        </View>}
        <View style={{ paddingHorizontal: 13, paddingTop: 10, paddingBottom: 18, gap: 11 }}>
          <View style={{ minHeight: 48, maxHeight: 110, flexDirection: 'row', alignItems: 'center', gap: 9,
            backgroundColor: '#1C1D22', borderRadius: 25, paddingHorizontal: 14, paddingVertical: 5 }}>
            <Icon name="image-outline" color="#D8D8DE" size={21} />
            <TextInput value={draft} onChangeText={setDraft} placeholder="Add a caption…" placeholderTextColor="#A6A6AF"
              multiline maxLength={1000} style={{ flex: 1, color: '#fff', fontSize: 15, paddingVertical: 8 }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T color="#E5E3EA" size={13} style={{ flex: 1 }} numberOfLines={1}>Send to {topic.title}</T>
            <Pressable accessibilityLabel="Send image" onPress={sendMessage} disabled={sending}
              style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center', opacity: sending ? .65 : 1 }}>
              <Icon name="send" color="#fff" size={22} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    {menu === 'options' && <Sheet c={c}>
      <T c={c} size={19} weight="bold">Conversation options</T>
      <Action c={c} secondary label="Conversation members" onPress={onMembers} />
      <Action c={c} secondary label={topic.ballot ? 'View community vote' : 'Start closure vote'} onPress={onVote} disabled={topic.closed} />
      <Action c={c} secondary label="Leave conversation" onPress={() => setMenu('leave')} disabled={topic.closed} />
      <Action c={c} label="Cancel" onPress={() => setMenu(null)} />
    </Sheet>}
    {menu === 'leave' && <Sheet c={c}><T c={c} size={20} weight="bold">Leave this conversation?</T>
      <Note c={c}>{topic.admin === personId && topic.members.length > 1 ? 'User 2 will become the new admin.' : 'You will leave this conversation.'}</Note>
      <Action c={c} label="Leave conversation" onPress={onLeave} />
      <Action c={c} secondary label="Stay" onPress={() => setMenu(null)} /></Sheet>}
    {topic.ballot?.automatic && topic.admin === personId && dismissed !== topic.ballot.endsAt && !menu &&
      <Sheet c={c}><T c={c} size={21} weight="bold" style={{ textAlign: 'center' }}>Your conversation expires soon</T>
        <Note c={c}>Continue this conversation for another 24 hours? Your choice extends the conversation immediately.</Note>
        <Action c={c} label="Continue for 24h" onPress={onExtend} />
        <Action c={c} secondary label="Let it expire" onPress={() => setDismissed(topic.ballot.endsAt)} /></Sheet>}
  </Page>;
}

export function Members({ c, topic, personId, people, back, onRemove, onAdd, onLeave }) {
  const [dialog, setDialog] = useState(null);
  const admin = topic.admin === personId;
  const number = id => topic.members.indexOf(id) + 1;
  return <Page c={c} title="Conversation members" subtitle={topic.title + ' · ' + topic.members.length + ' members'} back={back}>
    <Content>
      {admin && <Action c={c} label="+ Add member" onPress={() => setDialog('add')} />}
      {!admin && <Note c={c}>Only the admin can add or remove members. You can see who is here and who runs the chat.</Note>}
      <Card c={c} style={{ paddingVertical: 3 }}>
        {topic.members.map(id => <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderBottomWidth: 1, borderColor: c.line }}>
          <Avatar c={c} number={number(id)} /><T c={c} weight="medium" style={{ flex: 1 }}>User {number(id)}</T>
          {id === topic.admin && <Badge c={c} label="Admin" tone="pink" />}
          {id === personId && <Badge c={c} label="You" tone="aqua" />}
          {admin && id !== personId && <Pressable onPress={() => setDialog(id)} style={{ padding: 8 }}><Icon name="ellipsis-horizontal" color={c.primary} /></Pressable>}
        </View>)}
      </Card>
      <Note c={c}>Numbers follow join order and update when a member leaves.</Note>
      <Action c={c} secondary label="Leave conversation" onPress={() => setDialog('leave')} />
    </Content>
    {dialog && <Sheet c={c}>
      {dialog === 'add' ? <>
        <T c={c} size={20} weight="bold">Add member</T><Note c={c}>Eligible participants are shown anonymously.</Note>
        {people.filter(p => !topic.members.includes(p.id)).map(p => <Action key={p.id} c={c} secondary label={p.label} onPress={() => { onAdd(p.id); setDialog(null); }} />)}
        {!people.some(p => !topic.members.includes(p.id)) && <Note c={c}>No more demo members are available.</Note>}
      </> : dialog === 'leave' ? <>
        <T c={c} size={20} weight="bold">Leave this conversation?</T>
        <Note c={c}>{admin && topic.members.length > 1 ? 'User 2 will become the new admin. Remaining members are renumbered.' : 'You will leave the conversation.'}</Note>
        <Action c={c} label="Leave conversation" onPress={onLeave} />
      </> : <>
        <T c={c} size={20} weight="bold">Remove User {number(dialog)}?</T>
        <Note c={c}>This person will lose access to this conversation.</Note>
        <Action c={c} label="Remove member" onPress={() => { onRemove(dialog); setDialog(null); }} />
      </>}
      <Action c={c} secondary label="Cancel" onPress={() => setDialog(null)} />
    </Sheet>}
  </Page>;
}

export function Result({ c, topic, back }) {
  const result = topic.lastResult;
  const closed = result?.outcome === 'closed' || topic.closed;
  return <Page c={c} title={closed ? 'Conversation closed' : 'Conversation continued'} back={back}>
    <Content>
      <View style={{ alignItems: 'center', paddingVertical: 26, gap: 12 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={closed ? 'close' : 'arrow-forward'} color="#fff" size={40} /></View>
        <T c={c} size={21} weight="bold">{closed ? 'Conversation closed' : 'Conversation continued'}</T>
        <Note c={c}>{closed ? 'The conversation is now closed.' : 'The conversation will remain open for another 24 hours.'}</Note>
      </View>
      <Card c={c}><Note c={c}>{result?.source || 'Conversation status'}</Note>
        {result && <><T c={c}>Continue · {result.continue} votes</T><T c={c}>Close · {result.close} votes</T></>}
        {!closed && <T c={c} color={c.dark ? '#19D3C5' : '#08786E'} weight="medium">Time left · 24:00:00</T>}
      </Card>
      <Action c={c} label={closed ? 'Back to map' : 'Return to conversation'} onPress={back} />
    </Content>
  </Page>;
}

export function Voting({ c, topic, personId, now, back, onStart, onVote, onExtend }) {
  const [confirm, setConfirm] = useState(false);
  const ballot = topic.ballot;
  const votes = Object.values(ballot?.votes || {});
  const seconds = Math.max(0, Math.ceil(((ballot?.endsAt || now + 600000) - now) / 1000));
  const clock = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  return <Page c={c} title={topic.title} subtitle={topic.members.length + ' members'} back={back}>
    <Content>
      <ConversationMessages c={c} topic={{ ...topic, messages: topic.messages.slice(-2) }} personId={personId} />
      <Card c={c} style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T c={c} size={19} weight="bold">Continue or close?</T><Badge c={c} label={clock} tone="pink" /></View>
        <Note c={c}>{ballot ? 'Voting ends in 10 minutes.' : 'One ballot is allowed per 24-hour cycle.'}</Note>
        {ballot ? <>
          {ballot.automatic && topic.admin === personId ? <Action c={c} label="Continue for 24h" onPress={onExtend} /> : <>
            <Action c={c} label="→ Continue" onPress={() => onVote('continue')} />
            <Action c={c} secondary label="× Close" onPress={() => onVote('close')} />
            <T c={c} size={13}>Continue {votes.filter(v => v === 'continue').length} · Close {votes.filter(v => v === 'close').length}</T>
            {!!ballot.votes[personId] && <Note c={c}>Your vote: {ballot.votes[personId]}</Note>}
          </>}
          <Note c={c}>One vote per participant. Results are confirmed at the deadline.</Note>
        </> : <Action c={c} label="Start a closure vote" disabled={topic.ballotUsed || topic.closed} onPress={() => setConfirm(true)} />}
      </Card>
      {topic.admin === personId && !topic.closed && topic.expiresAt - now <= 600000 && !ballot?.automatic &&
        <Action c={c} secondary label="Admin: continue for 24 hours" onPress={onExtend} />}
      {topic.lastResult?.outcome === 'tie' && !ballot && <Note c={c}>The last vote tied or received no votes. The existing expiry remains in effect.</Note>}
    </Content>
    {confirm && <Sheet c={c}><T c={c} size={20} weight="bold">Start a closure vote?</T>
      <Note c={c}>Participants have 10 minutes to vote Continue or Close. One ballot is allowed per 24-hour cycle.</Note>
      <Action c={c} label="Start vote" onPress={() => { onStart(); setConfirm(false); }} />
      <Action c={c} secondary label="Cancel" onPress={() => setConfirm(false)} /></Sheet>}
  </Page>;
}

const s = StyleSheet.create({
  editTool: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1C1D22', alignItems: 'center', justifyContent: 'center' },
  editingShade: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009',
    borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
});
