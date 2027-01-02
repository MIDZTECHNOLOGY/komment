import React, { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Keyboard, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StatusBar, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { showAppAlert } from './AppDialog';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import CampusMap from './CampusMap';
import { Action, Avatar, Badge, Card, Chip, Field, Icon, MessageImage, Recorder, T, VoiceNote } from './ui';
import { Content, Note, Page, Section, Sheet, Wrap } from './layout';
import { CAMPUS, CATEGORIES, CREATE_RADIUS_METERS, distance, PEOPLE, classify } from './model';
import { ALL_EMOJI, EMOJI_CATEGORIES } from './emojiData';
export { AuthFlow, AgeEligibilityScreen, WelcomeScreen, LoadingScreen, VerificationFlow, Profile, WebProfilePane, SettingsDetail } from './SettingsScreens';

export const emptyDraft = () => ({ title: '', category: 'Education', tags: [], point: CAMPUS });

function formatMessageTime(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
}

function formatCountdown(value) {
  const seconds = Math.max(0, Math.ceil(value / 1000));
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

const webMenuItemStyle = { minHeight: 38, paddingHorizontal: 10, borderRadius: 9,
  flexDirection: 'row', alignItems: 'center', gap: 11 };
const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const EMOJI_SEARCH_ALIASES = {
  '😀': 'grinning smile happy face', '😃': 'smile happy face', '😄': 'smile laugh happy face',
  '😁': 'grin smile happy face', '😂': 'laugh tears joy funny', '🤣': 'rolling laugh tears funny',
  '🥹': 'face holding back tears moved', '😊': 'smile blush happy', '😍': 'heart eyes love',
  '🥰': 'love hearts affection', '😘': 'kiss love', '😎': 'cool sunglasses', '😭': 'cry sad tears',
  '😢': 'cry sad tear', '😮': 'surprised shocked wow', '😡': 'angry mad', '🤔': 'thinking question',
  '👍': 'thumbs up like approve', '👎': 'thumbs down dislike', '👏': 'clap applause', '🙏': 'pray thanks please',
  '❤️': 'heart love red', '💔': 'broken heart sad', '🔥': 'fire hot', '🎉': 'party celebrate',
  '✅': 'check yes done', '❌': 'cross no cancel', '💯': 'hundred perfect', '🤝': 'handshake deal',
  '🧡': 'orange heart love', '💛': 'yellow heart love', '💚': 'green heart love', '💙': 'blue heart love',
  '💜': 'purple heart love', '🖤': 'black heart love', '🤍': 'white heart love', '🤎': 'brown heart love',
  '💖': 'sparkling heart love', '💘': 'heart arrow love', '💝': 'heart gift love', '💕': 'two hearts love',
  '💓': 'beating heart love', '💗': 'growing heart love', '💞': 'revolving hearts love', '💟': 'heart decoration love',
  '🐶': 'dog puppy animal', '🐱': 'cat kitten animal', '🐭': 'mouse animal', '🐹': 'hamster animal',
  '🐰': 'rabbit bunny animal', '🦊': 'fox animal', '🐻': 'bear animal', '🐼': 'panda animal',
  '🐨': 'koala animal', '🐯': 'tiger animal', '🦁': 'lion animal', '🐮': 'cow animal',
  '🐷': 'pig animal', '🐸': 'frog animal', '🐵': 'monkey animal', '🐔': 'chicken bird',
  '🐧': 'penguin bird', '🐦': 'bird', '🦋': 'butterfly insect', '🐝': 'bee insect',
  '🌹': 'rose flower', '🌻': 'sunflower flower', '🌳': 'tree plant', '🌈': 'rainbow weather',
  '🍕': 'pizza food', '🍔': 'burger hamburger food', '🍟': 'fries food', '🌭': 'hot dog food',
  '🍿': 'popcorn food', '🍩': 'donut doughnut food', '🍰': 'cake dessert', '🍫': 'chocolate dessert',
  '🍎': 'apple fruit', '🍌': 'banana fruit', '🍉': 'watermelon fruit', '🍓': 'strawberry fruit',
  '☕': 'coffee drink', '🍵': 'tea drink', '🥤': 'drink cup', '🍺': 'beer drink',
  '⚽': 'football soccer sport', '🏀': 'basketball sport', '🏈': 'american football sport', '🎾': 'tennis sport',
  '🚗': 'car vehicle', '🚕': 'taxi vehicle', '🚌': 'bus vehicle', '🚲': 'bicycle bike',
  '✈️': 'airplane plane travel', '🚀': 'rocket space', '🚆': 'train travel', '🏠': 'house home',
  '📱': 'phone mobile', '💻': 'computer laptop', '📷': 'camera photo', '🎧': 'headphones music',
  '🎵': 'music note', '🎁': 'gift present', '💡': 'light bulb idea', '🔒': 'lock security',
  '⭐': 'star favorite', '🌟': 'glowing star', '☀️': 'sun sunny weather', '🌙': 'moon night',
  '☁️': 'cloud weather', '⚡': 'lightning electricity', '💧': 'water drop', '🎂': 'birthday cake',
  '😴': 'sleep tired', '🤒': 'sick ill fever', '🤢': 'nauseous sick', '🥳': 'party birthday celebrate',
  '🤗': 'hug hugging', '🤫': 'quiet shh', '🤦': 'facepalm', '🤷': 'shrug',
};

function EmojiPickerModal({ c, onDismiss, onPick }) {
  const { width, height } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const query = search.trim().toLowerCase();
  const source = category === 'All' ? ALL_EMOJI : EMOJI_CATEGORIES.find(item => item.label === category)?.emojis || [];
  const categoryMatches = category === 'All' && query ? EMOJI_CATEGORIES
    .filter(item => item.label.toLowerCase().includes(query)).flatMap(item => item.emojis) : [];
  const filtered = query ? [...new Set([...source.filter(emoji => emoji.includes(query) ||
    (EMOJI_SEARCH_ALIASES[emoji] || '').includes(query)), ...categoryMatches])] : source;
  const columns = width >= 900 ? 10 : width >= 560 ? 9 : width >= 390 ? 8 : 7;
  const categories = [{ label: 'All', icon: '✨' }, ...EMOJI_CATEGORIES.map(item => ({ label: item.label, icon: item.emojis[0] || '•' }))];
  return <Modal transparent visible animationType="fade" onRequestClose={onDismiss}>
    <View style={{ flex: 1, justifyContent: Platform.OS === 'web' ? 'center' : 'flex-end', alignItems: 'center' }}>
      <Pressable accessibilityLabel="Close emoji picker" onPress={onDismiss} style={StyleSheet.absoluteFill}
        android_ripple={{ color: '#FFFFFF12' }} />
      <View style={{ width: Platform.OS === 'web' ? Math.min(width - 28, 430) : width - 16,
        height: Math.min(height * .76, 650), minHeight: Math.min(height * .6, 400), borderRadius: 22,
        overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line,
        marginBottom: Platform.OS === 'web' ? 0 : 8, elevation: 28, shadowColor: '#000', shadowOpacity: .28,
        shadowRadius: 22, shadowOffset: { width: 0, height: 10 } }}>
        <View style={{ paddingHorizontal: 15, paddingTop: 14, paddingBottom: 10, gap: 11 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T c={c} size={17} weight="bold">Choose a reaction</T>
            <Pressable accessibilityRole="button" accessibilityLabel="Close emoji picker" onPress={onDismiss}
              style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: c.soft }}>
              <Icon name="close" color={c.muted} size={19} />
            </Pressable>
          </View>
          <View style={{ minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12,
            borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg }}>
            <Icon name="search" color={c.muted} size={18} />
            <TextInput value={search} onChangeText={setSearch} placeholder="Search emoji" placeholderTextColor={c.muted}
              accessibilityLabel="Search emoji" style={{ flex: 1, paddingVertical: 9, color: c.text, fontSize: 14, outlineStyle: 'none' }} />
            {!!search && <Pressable accessibilityLabel="Clear emoji search" onPress={() => setSearch('')}>
              <Icon name="close-circle" color={c.muted} size={18} />
            </Pressable>}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 11, gap: 5,
          borderBottomWidth: 1, borderBottomColor: c.line }}>
          {categories.map(item => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label}
            onPress={() => setCategory(item.label)} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center',
              borderBottomWidth: category === item.label ? 2 : 0, borderBottomColor: c.primary }}>
            <T c={c} size={20}>{item.icon}</T>
          </Pressable>)}
        </ScrollView>
        <View style={{ flex: 1, paddingHorizontal: 10, paddingTop: 8 }}>
          <T c={c} size={12} weight="medium" color={c.muted} style={{ paddingHorizontal: 4, paddingBottom: 8 }}>
            {query ? `${filtered.length} matches` : category === 'All' ? 'All emoji' : category}
          </T>
          <FlatList key={columns} data={filtered} numColumns={columns} keyExtractor={(item, index) => `${item}-${index}`}
            keyboardShouldPersistTaps="handled" initialNumToRender={80} maxToRenderPerBatch={100}
            windowSize={7} contentContainerStyle={{ paddingBottom: 14 }}
            renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`React with ${item}`}
              onPress={() => onPick(item)} style={{ width: `${100 / columns}%`, height: 44, alignItems: 'center', justifyContent: 'center',
                borderRadius: 10 }}><T c={c} size={26}>{item}</T></Pressable>} />
          {!filtered.length && <T c={c} size={14} color={c.muted} style={{ textAlign: 'center', paddingTop: 20 }}>No emoji found</T>}
        </View>
      </View>
    </View>
  </Modal>;
}

function QuickReactionBar({ c, onPick, onMore }) {
  return <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 2, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 25, backgroundColor: c.bg,
    borderWidth: 1, borderColor: c.line }}>
    {QUICK_REACTIONS.map(emoji => <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={`React ${emoji}`}
      onPress={() => onPick(emoji)} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17 }}>
      <T c={c} size={20}>{emoji}</T>
    </Pressable>)}
    <Pressable accessibilityRole="button" accessibilityLabel="More emoji" onPress={onMore}
      style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: c.soft }}>
      <Icon name="add" color={c.text} size={21} />
    </Pressable>
  </View>;
}

function PhoneReactionRow({ c, onPick }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 4 }}>
    {QUICK_REACTIONS.map(emoji => <Pressable key={emoji} accessibilityRole="button" accessibilityLabel={`React ${emoji}`}
      onPress={() => onPick(emoji)} style={{ width: 42, height: 40, alignItems: 'center', justifyContent: 'center',
        borderRadius: 20, backgroundColor: c.soft }}><T c={c} size={20}>{emoji}</T></Pressable>)}
  </View>;
}

export function Create({ c, back, draft, setDraft, onPublish, position, onLocate }) {
  const [tag, setTag] = useState('');
  const [picking, setPicking] = useState(false);
  const [point, setPoint] = useState(draft.point);
  const [error, setError] = useState('');
  const pickerMap = useRef(null);
  const change = patch => setDraft(old => ({ ...old, ...patch }));
  const addTag = () => {
    const value = tag.trim().replace(/^#/, '').slice(0, 30);
    if (value && !draft.tags.some(t => t.toLowerCase() === value.toLowerCase())) change({ tags: [...draft.tags, value] });
    setTag('');
  };
  const rating = classify(draft.title, draft.tags);
  const recenterPicker = async () => {
    const current = await onLocate?.();
    const center = current || position;
    if (center) pickerMap.current?.animateToRegion({ ...center, latitudeDelta: .024, longitudeDelta: .024 }, 500);
  };
  if (picking) return <Page c={c} title="Pick a location" subtitle="UNILAG campus" back={() => setPicking(false)}>
    <View style={{ flex: 1, marginHorizontal: 24, borderRadius: 24, overflow: 'hidden' }}>
      <CampusMap ref={pickerMap} style={{ flex: 1 }} initialRegion={{ ...(position || point), latitudeDelta: .024, longitudeDelta: .024 }}
        position={position} radius={CREATE_RADIUS_METERS} marker={point} onMapPress={setPoint} dark={c.dark} />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 12, left: 12, right: 12, bottom: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Recenter to my current location" onPress={recenterPicker}
          style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: c.surface,
            borderRadius: 22, paddingHorizontal: 12, paddingVertical: 9 }}>
          <Icon name="locate" color={c.primary} size={18} /><T c={c} size={12} weight="medium">My location</T>
        </Pressable>
        <View style={{ position: 'absolute', left: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 6,
          backgroundColor: c.surface, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 7 }}>
          <Icon name="radio-button-on" color={c.primary} size={14} /><T c={c} size={11} weight="medium">Create radius · 1 km</T>
        </View>
      </View>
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
        <Section c={c}>Location</Section><Note c={c}>Within 1 km</Note></View>
      <Note c={c}>Choose a conversation location within 1 km of your current location.</Note>
      <Pressable onPress={() => { setPoint(draft.point); setPicking(true); }} style={{ height: 128, borderRadius: 20, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ flex: 1 }}>
          <CampusMap style={{ flex: 1 }} interactive={false} dark={c.dark} position={position} radius={CREATE_RADIUS_METERS} marker={draft.point}
            initialRegion={{ ...(position || draft.point), latitudeDelta: .024, longitudeDelta: .024 }} />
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

export function Created({ c, topic, onChat, onMap, back }) {
  return <Page c={c} title="Create conversation" back={back || onMap}><Content>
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

function messageLabel(message) {
  if (!message) return 'Message unavailable';
  if (message.uri) return 'Voice note';
  if (message.imageUri || message.imageId) return message.text ? `Photo · ${message.text}` : 'Photo';
  return message.text || 'Message';
}

function MentionText({ c, text = '', color }) {
  return <T c={c} size={14} color={color}>{String(text).split(/(@User\d+|@all)/gi).map((part, index) =>
    /^(@User\d+|@all)$/i.test(part) ? <T key={index} c={c} size={14} weight="bold" color={color}>
      {part.replace(/@User(\d+)/i, '@User $1')}</T> : part)}</T>;
}

function ReplyPreview({ c, members = [], message, personId, onCancel, onPress }) {
  const index = message ? members.indexOf(message.author) : -1;
  const author = !message ? 'Reply' : message.author === personId ? 'You' : index >= 0 ? `User ${index + 1}` : 'Former member';
  const Container = onPress ? Pressable : View;
  return <Container {...(onPress ? { accessibilityRole: 'button', accessibilityLabel: 'Go to replied message', onPress } : {})}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 9, backgroundColor: c.soft, overflow: 'hidden' }}>
    <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: c.primary }} />
    <View style={{ flex: 1, paddingVertical: 7, gap: 2 }}>
      <T c={c} size={12} weight="bold" color={c.primary}>{author}</T>
      <T c={c} size={12} color={c.muted} numberOfLines={2}>{messageLabel(message)}</T>
    </View>
    {onCancel && <Pressable accessibilityLabel="Cancel reply" onPress={onCancel} style={{ padding: 10 }}><Icon name="close" color={c.muted} size={19} /></Pressable>}
  </Container>;
}

const ConversationMessage = React.memo(function ConversationMessage({ c, members, m, personId, quoted,
  onMessageLayout, onMessageActions, onMessageContextMenu, onOpenProfile, onReply, onReplyPreviewPress, onReactMessage,
  blockedUsers = [], mobileLayout = Platform.OS !== 'web' }) {
  const index = members.indexOf(m.author);
  const n = index + 1;
  const isMine = m.author === personId;
  const reactionCounts = Object.entries(m.reactions || {}).reduce((counts, [, emoji]) => {
    counts[emoji] = (counts[emoji] || 0) + 1; return counts;
  }, {});
  const hidden = !isMine && blockedUsers.includes(m.author);
  const canOpenProfile = !hidden && !isMine && Boolean(onOpenProfile);
  const openActions = !hidden && onMessageActions ? () => onMessageActions(m) : undefined;
  const swipeX = React.useRef(new Animated.Value(0)).current;
  const messageRef = React.useRef(m);
  const replyRef = React.useRef(onReply);
  messageRef.current = m;
  replyRef.current = onReply;
  const swipeResponder = React.useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (_, gesture) => Boolean(replyRef.current) && gesture.dx > 18 &&
      Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.15,
    onPanResponderMove: (_, gesture) => swipeX.setValue(Math.max(0, Math.min(gesture.dx, 64))),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx >= 58 || (gesture.dx >= 34 && gesture.vx >= 0.75)) replyRef.current?.(messageRef.current);
      Animated.spring(swipeX, { toValue: 0, useNativeDriver: true, stiffness: 260, damping: 24, mass: 0.7 }).start();
    },
    onPanResponderTerminate: () => Animated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start(),
    onPanResponderTerminationRequest: () => false,
  }), [swipeX]);
  const bubbleColor = isMine ? c.button : c.surface;
  const bubbleTextColor = isMine ? '#FFFFFF' : c.text;
  const desktopWebLayout = Platform.OS === 'web' && !mobileLayout;
  const messageBody = hidden ? <T c={c} size={13} color={c.muted}>Message hidden</T> : m.uri ? <VoiceNote uri={m.uri} c={c} sent={isMine}
    style={{ backgroundColor: 'transparent', padding: 0 }}
    onLongPress={openActions} /> : m.imageUri ? <View style={{ gap: 6 }}>
    <MessageImage uri={m.imageUri} />
    {!!m.text && <MentionText c={c} text={m.text} color={bubbleTextColor} />}
  </View> : <MentionText c={c} text={m.text} color={bubbleTextColor} />;
  const messageContent = <View style={{ backgroundColor: bubbleColor, borderRadius: 17, paddingHorizontal: 13,
    paddingVertical: 9, ...(desktopWebLayout
      ? (m.uri ? { width: '76%' } : { width: 'auto', flexShrink: 1, maxWidth: '72%', minWidth: 56 })
      : { width: m.uri ? '76%' : '88%' }),
    alignSelf: isMine ? 'flex-end' : 'flex-start', gap: 5 }}>
    {!isMine && !hidden && <Pressable accessibilityRole={canOpenProfile ? 'button' : undefined}
      accessibilityLabel={`View profile for User ${n || 'former member'}`}
      disabled={!canOpenProfile} onPress={() => onOpenProfile?.(m.author)}>
      <T c={c} size={12} color={isMine ? '#FFFFFF' : c.primary} weight="medium">{n ? 'User ' + n : 'Former member'}</T>
    </Pressable>}
    <Pressable onLongPress={openActions} delayLongPress={450}
      onContextMenu={desktopWebLayout && onMessageContextMenu ? event => {
        event.preventDefault();
        const nativeEvent = event.nativeEvent || event;
        onMessageContextMenu(m, { x: nativeEvent.clientX ?? nativeEvent.pageX ?? 16,
          y: nativeEvent.clientY ?? nativeEvent.pageY ?? 16 });
      } : undefined}
      disabled={!openActions}
      accessibilityHint={openActions ? 'Long press for message actions' : undefined} style={{ gap: 5 }}>
      {!hidden && !!m.replyTo && <ReplyPreview c={c} members={members} message={quoted} personId={personId}
        onPress={() => onReplyPreviewPress?.(m.replyTo)} />}
      {messageBody}
      <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 3 }}>
        <T c={c} size={10} color={isMine ? '#E7DFFF' : c.muted}>{formatMessageTime(m.createdAt)}</T>
        {!!m.pending && <View accessible accessibilityLabel="Message pending delivery">
          <Icon name="time-outline" color={isMine ? '#FFFFFF' : c.muted} size={13} />
        </View>}
      </View>
    </Pressable>
    {!hidden && Object.keys(reactionCounts).length > 0 && <View style={{ alignSelf: isMine ? 'flex-end' : 'flex-start', flexDirection: 'row', gap: 4,
      flexWrap: 'wrap', marginTop: -2 }}>
      {Object.entries(reactionCounts).map(([emoji, count]) => <Pressable key={emoji} accessibilityRole="button"
        accessibilityLabel={`${emoji} reaction, ${count} ${count === 1 ? 'person' : 'people'}`}
        onPress={() => onReactMessage?.(m.id, emoji)}
        style={{ minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7,
          borderRadius: 12, borderWidth: 1, borderColor: m.reactions?.[personId] === emoji ? c.primary : c.line,
          backgroundColor: c.soft }}>
        <T c={c} size={13}>{emoji}</T>{count > 1 && <T c={c} size={11} color={c.muted}>{count}</T>}
      </Pressable>)}
    </View>}
  </View>;
  const replyHintOpacity = swipeX.interpolate({ inputRange: [0, 28, 58], outputRange: [0, 0.35, 1], extrapolate: 'clamp' });
  return <View {...swipeResponder.panHandlers}
    onLayout={event => onMessageLayout?.(m.id, event.nativeEvent.layout.y, event.nativeEvent.layout.height)}
    style={{ position: 'relative', flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
    {!!onReply && <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0,
      justifyContent: 'center', opacity: replyHintOpacity }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="return-up-back-outline" color={c.primary} size={17} />
      </View>
    </Animated.View>}
    <Animated.View style={{ flex: 1, flexDirection: 'row', gap: 10, alignItems: 'flex-start',
      transform: [{ translateX: swipeX }] }}>
      {!isMine && !hidden && <Pressable accessibilityRole="button" accessibilityLabel={`View profile for User ${n || 'former member'}`}
        onPress={() => onOpenProfile?.(m.author)}><Avatar c={c} number={n || 1} size={32} /></Pressable>}
      <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center',
        justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
        {messageContent}
      </View>
    </Animated.View>
  </View>;
});

export const ConversationMessages = React.memo(function ConversationMessages({ c, topic, personId,
  onMessageLayout, onMessageActions, onMessageContextMenu, onOpenProfile, onReply, onReplyPreviewPress, onReactMessage,
  blockedUsers = [], mobileLayout = Platform.OS !== 'web' }) {
  const messagesById = React.useMemo(() => new Map(topic.messages.map(message => [message.id, message])), [topic.messages]);
  return <View style={{ gap: 14 }}>
    {topic.messages.map(message => <ConversationMessage key={message.id} c={c} members={topic.members} m={message}
      personId={personId} quoted={message.replyTo ? messagesById.get(message.replyTo) : null}
      blockedUsers={blockedUsers}
      onMessageLayout={onMessageLayout} onMessageActions={onMessageActions} onOpenProfile={onOpenProfile}
      mobileLayout={mobileLayout}
      onMessageContextMenu={onMessageContextMenu} onReply={onReply} onReplyPreviewPress={onReplyPreviewPress}
      onReactMessage={onReactMessage} />)}
  </View>;
});

export function Chat({ c, topic, personId, now, back, onSend, onMembers, onVote, onLeave, onExtend, onDeleteConversation,
  onStartKeepOpenVote, onCastVote, syncStatus,
  readPosition, onReadPositionChange, onDeleteMessage, onReactMessage, onApproveJoin, onDenyJoin, onRequestDm, onRemoveMember,
  profiles = {}, acceptedDmPeerIds = [], profilePeople = PEOPLE, isDirectMessage = false,
  blockedUsers = [], rulesAccepted = false, accountRestricted = false, onNeedRules, onReport, onBlockUser,
  mobileLayout = Platform.OS !== 'web' }) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [draft, setDraft] = useState('');
  const inputRef = React.useRef(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [webContextMenu, setWebContextMenu] = useState(null);
  const [emojiPickerMessage, setEmojiPickerMessage] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('other');
  const [reportDetails, setReportDetails] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const desktopWebLayout = Platform.OS === 'web' && !mobileLayout;
  const mentionQuery = !isDirectMessage && draft.match(/(?:^|\s)@([a-z0-9]*)$/i);
  const mentionOptions = mentionQuery ? [
    ...(topic.admin === personId ? [{ token: '@all', label: 'Everyone', number: 0 }] : []),
    ...topic.members.filter(id => id !== personId).map(id => ({ token: `@User${topic.members.indexOf(id) + 1}`,
      label: `User ${topic.members.indexOf(id) + 1}`, number: topic.members.indexOf(id) + 1 })),
  ].filter(item => `${item.token} ${item.label}`.toLowerCase().includes(mentionQuery[1].toLowerCase())) : [];
  const selectMention = option => {
    setDraft(value => value.replace(/@([a-z0-9]*)$/i, option.token + ' '));
    inputRef.current?.focus();
  };
  const [attachment, setAttachment] = useState(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [editingImage, setEditingImage] = useState(false);
  const [recording, setRecording] = useState({ active: false, paused: false, durationMillis: 0, metering: -60 });
  const [sending, setSending] = useState(false);
  const [profileUserId, setProfileUserId] = useState(null);
  const viewedProfile = profileUserId ? profiles[profileUserId] : null;
  const viewedPerson = profileUserId ? profilePeople.find(person => person.id === profileUserId) : null;
  const guestProfile = profileUserId === 'guest' || String(profileUserId || '').startsWith('guest-');
  const profileRevealed = Boolean(profileUserId && !guestProfile &&
    (viewedProfile?.visibility === 'public' || acceptedDmPeerIds.includes(profileUserId)));
  const profileNumber = Math.max(1, topic.members.indexOf(profileUserId) + 1);
  const [dismissed, setDismissed] = useState(null);
  const [joinRequestId, setJoinRequestId] = useState(null);
  const [resolvingJoinRequest, setResolvingJoinRequest] = useState(false);
  const handledJoinRequests = React.useRef(new Set());
  const recorder = React.useRef(null);
  const openReport = target => {
    setSelectedMessage(null);
    setWebContextMenu(null);
    setProfileUserId(null);
    setReportTarget(target);
    setReportReason('other');
    setReportDetails('');
  };
  const submitReport = async () => {
    if (!reportTarget) return;
    const target = reportTarget;
    const ok = await onReport?.(target, reportReason, reportDetails);
    if (ok !== false) setReportTarget(null);
  };
  const toggleBlockProfile = () => {
    const target = profileUserId;
    const blocked = blockedUsers.includes(target);
    const number = Math.max(1, topic.members.indexOf(target) + 1);
    setProfileUserId(null);
    if (blocked) {
      showAppAlert('Unblock account?', `User ${number} can contact you privately again.`, [
        { text: 'Cancel', style: 'cancel' }, { text: 'Unblock', onPress: () => { void onBlockUser?.(target); } },
      ]);
    } else {
      showAppAlert(`Block User ${number}?`, 'They cannot send you private requests or messages. Their group posts will appear as “Message hidden” for you.', [
        { text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: () => { void onBlockUser?.(target); } },
      ]);
    }
  };
  const sendingRef = React.useRef(false);
  const scrollRef = React.useRef(null);
  const messageLayouts = React.useRef({});
  const scrollMetrics = React.useRef({ y: 0, height: 0, contentHeight: 0 });
  const initialPositionApplied = React.useRef(false);
  const followLatest = React.useRef(true);
  const pendingAutoScroll = React.useRef(false);
  const autoScrollTimer = React.useRef(null);
  const userScrolling = React.useRef(false);
  const dragEndTimer = React.useRef(null);
  const lastReadMessageId = React.useRef(null);
  const messageCount = React.useRef(topic.messages.length);
  const latestMessage = topic.messages[topic.messages.length - 1];
  const latestMessageKey = latestMessage
    ? [latestMessage.id, latestMessage.createdAt, latestMessage.text, latestMessage.uri,
      latestMessage.imageUri, latestMessage.imageId, latestMessage.pending].join('|')
    : '';
  const latestMessageKeyRef = React.useRef(latestMessageKey);
  const pendingJoinRequests = (topic.joinRequests || []).filter(request => request.status === 'pending');
  const activeJoinRequest = pendingJoinRequests.find(request => request.id === joinRequestId);
  React.useEffect(() => {
    if (topic.admin !== personId || joinRequestId) return;
    const next = pendingJoinRequests.find(request => !handledJoinRequests.current.has(request.id));
    if (next) setJoinRequestId(next.id);
  }, [topic.admin, topic.joinRequests, personId, joinRequestId]);
  const resolveRequest = async approved => {
    if (!joinRequestId || resolvingJoinRequest) return;
    const requestId = joinRequestId;
    handledJoinRequests.current.add(requestId);
    setResolvingJoinRequest(true);
    try {
      const saved = await (approved ? onApproveJoin : onDenyJoin)?.(requestId);
      if (saved) setJoinRequestId(null);
      else handledJoinRequests.current.delete(requestId);
    } finally { setResolvingJoinRequest(false); }
  };
  const readPositionRef = React.useRef(readPosition);
  readPositionRef.current = readPosition;
  const topicMessagesRef = React.useRef(topic.messages);
  topicMessagesRef.current = topic.messages;
  const scrollToLatest = animated => {
    followLatest.current = true;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated });
      if (autoScrollTimer.current) clearTimeout(autoScrollTimer.current);
      autoScrollTimer.current = setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: false });
        autoScrollTimer.current = null;
      }, 120);
    });
  };
  const scrollToMessage = React.useCallback(messageId => {
    const layout = messageLayouts.current[messageId];
    if (!layout) return;
    followLatest.current = false;
    scrollRef.current?.scrollTo({ y: Math.max(0, layout.y - 16), animated: true });
  }, []);
  React.useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      scrollToLatest(true);
    });
    return () => {
      subscription.remove();
      if (dragEndTimer.current) clearTimeout(dragEndTimer.current);
      if (autoScrollTimer.current) clearTimeout(autoScrollTimer.current);
    };
  }, []);
  React.useEffect(() => {
    const added = topic.messages.length > messageCount.current;
    const latestChanged = latestMessageKey !== latestMessageKeyRef.current;
    messageCount.current = topic.messages.length;
    latestMessageKeyRef.current = latestMessageKey;
    if ((added || latestChanged) && initialPositionApplied.current) {
      pendingAutoScroll.current = true;
      scrollToLatest(true);
    }
  }, [topic.messages.length, latestMessageKey]);
  const applyInitialReadPosition = React.useCallback(() => {
    if (initialPositionApplied.current || !scrollMetrics.current.contentHeight || !scrollMetrics.current.height) return;
    const messages = topicMessagesRef.current;
    const allMessagesLaidOut = messages.every(message => messageLayouts.current[message.id]);
    if (!allMessagesLaidOut) return;
    const saved = readPositionRef.current;
    if (saved?.messageId && messageLayouts.current[saved.messageId]) {
      scrollRef.current?.scrollTo({ y: Math.max(0, messageLayouts.current[saved.messageId].y), animated: false });
    } else {
      scrollRef.current?.scrollToEnd({ animated: false });
    }
    followLatest.current = true;
    initialPositionApplied.current = true;
  }, []);
  const onMessageLayout = React.useCallback((id, y, height) => {
    messageLayouts.current[id] = { y, height };
    applyInitialReadPosition();
  }, [applyInitialReadPosition]);
  const recordLastReadMessage = () => {
    if (!initialPositionApplied.current) return;
    const { y, height } = scrollMetrics.current;
    if (!height) return;
    const viewportBottom = y + height;
    let lastVisible = null;
    for (const message of topic.messages) {
      const layout = messageLayouts.current[message.id];
      if (layout && layout.y < viewportBottom && layout.y + layout.height > y) lastVisible = message.id;
    }
    if (lastVisible && lastVisible !== lastReadMessageId.current) {
      lastReadMessageId.current = lastVisible;
      onReadPositionChange?.({ messageId: lastVisible });
    }
  };
  const onScroll = event => {
    const y = event.nativeEvent.contentOffset.y;
    scrollMetrics.current.y = y;
    if (userScrolling.current) {
      const distanceFromBottom = scrollMetrics.current.contentHeight - y - scrollMetrics.current.height;
      followLatest.current = distanceFromBottom < 48;
    }
    recordLastReadMessage();
  };
  const onScrollBeginDrag = () => {
    if (dragEndTimer.current) clearTimeout(dragEndTimer.current);
    userScrolling.current = true;
  };
  const onScrollEndDrag = () => {
    if (dragEndTimer.current) clearTimeout(dragEndTimer.current);
    dragEndTimer.current = setTimeout(() => { userScrolling.current = false; }, 180);
  };
  const onMomentumScrollBegin = () => {
    if (dragEndTimer.current) clearTimeout(dragEndTimer.current);
  };
  const onMomentumScrollEnd = () => {
    const { y, height, contentHeight } = scrollMetrics.current;
    followLatest.current = contentHeight - y - height < 48;
    userScrolling.current = false;
  };
  const onMessagesContentSizeChange = (_, height) => {
    const wasInitialized = initialPositionApplied.current;
    scrollMetrics.current.contentHeight = height;
    applyInitialReadPosition();
    if (wasInitialized && pendingAutoScroll.current) {
      pendingAutoScroll.current = false;
      scrollToLatest(true);
    }
    requestAnimationFrame(recordLastReadMessage);
  };
  const onMessagesLayout = event => {
    const wasInitialized = initialPositionApplied.current;
    scrollMetrics.current.height = event.nativeEvent.layout.height;
    applyInitialReadPosition();
    if (wasInitialized && followLatest.current)
      requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
    requestAnimationFrame(recordLastReadMessage);
  };
  const pickImage = async () => {
    if (!rulesAccepted) { onNeedRules?.(); return; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return; }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: .85 });
      if (!result.canceled && result.assets?.[0]) {
        const image = result.assets[0];
        setAttachment({ uri: image.uri, mimeType: image.mimeType || null, width: image.width, height: image.height });
      }
    } catch { showAppAlert('Image attachment', 'Could not open your image library.'); }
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
    } catch { showAppAlert('Image edit', 'Could not rotate this image.'); }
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
    } catch { showAppAlert('Image edit', 'Could not crop this image.'); }
    finally { setEditingImage(false); setSending(false); }
  };
  const sendMessage = async () => {
    if (!rulesAccepted) { onNeedRules?.(); return; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return; }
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
        ...(replyTo ? { replyTo: replyTo.id } : {}),
      };
      if (await onSend(payload)) {
        setDraft(''); setAttachment(null); setCropOpen(false); setReplyTo(null);
        scrollToLatest(true);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };
  React.useEffect(() => {
    if (Platform.OS !== 'web' || !recording.active || typeof window === 'undefined') return;
    const onRecordingKeyDown = event => {
      if ((event.code !== 'Space' && event.key !== ' ') || event.repeat) return;
      const target = event.target;
      if (target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName) ||
        (target !== document.body && target !== document.documentElement)) return;
      event.preventDefault();
      void recorder.current?.toggleRecording?.();
    };
    window.addEventListener('keydown', onRecordingKeyDown);
    return () => window.removeEventListener('keydown', onRecordingKeyDown);
  }, [recording.active]);
  const elapsedSeconds = Math.floor(recording.durationMillis / 1000);
  const recordingTime = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  const meterLevel = Math.max(0, Math.min(1, (recording.metering + 60) / 60));
  return <Page c={c} back={back} header={<View style={{ minHeight: 68, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Pressable accessibilityLabel="Go back" onPress={back} style={{ paddingVertical: 8, paddingRight: 5 }}><Icon name="chevron-back" color={c.text} size={27} /></Pressable>
    <Pressable accessibilityRole={isDirectMessage ? undefined : 'button'} accessibilityLabel={isDirectMessage ? 'Private chat' : 'Conversation details'}
      disabled={isDirectMessage} onPress={onMembers} style={{ flex: 1 }}>
      <T c={c} size={21} weight="bold">{isDirectMessage ? 'Private message' : topic.title}</T>
      <T c={c} size={12} color={c.muted}>{topic.closed ? 'Closed · final vote' : isDirectMessage ? 'Private · just you two' : topic.members.length + ' members'}</T>
    </Pressable>
    {onReport && <Pressable accessibilityRole="button" accessibilityLabel="Report conversation" onPress={() => openReport({
      targetType: 'conversation', targetId: topic.id, topicId: topic.id,
    })} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}>
      <Icon name="flag-outline" color={c.primary} size={19} />
    </Pressable>}
  </View>}>
    {topic.deleteRequest && <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
      <Card c={c} tint>
        {topic.ballot?.purpose === 'keepConversation' ? <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <T c={c} weight="bold" style={{ flex: 1 }}>Vote to keep conversation open</T>
            <Badge c={c} label={formatCountdown(topic.deleteRequest.deleteAt - now)} tone="pink" />
          </View>
          <Note c={c}>Voting ends at the original deletion deadline. Keep-open majority continues the conversation for 24 hours.</Note>
          <T c={c} size={12}>Keep open {Object.values(topic.ballot.votes).filter(v => v === 'continue').length} · Delete {Object.values(topic.ballot.votes).filter(v => v === 'close').length}</T>
          {topic.ballot.votes[personId]
            ? <Note c={c}>Your vote: {topic.ballot.votes[personId] === 'continue' ? 'Keep open' : 'Delete'}</Note>
            : <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Action c={c} label="Keep open" onPress={() => onCastVote?.('continue')} /></View>
              <View style={{ flex: 1 }}><Action c={c} secondary label="Delete" onPress={() => onCastVote?.('close')} /></View>
            </View>}
        </> : <>
          <T c={c} weight="bold">Conversation scheduled for deletion</T>
          <Note c={c}>The admin scheduled deletion. It will be deleted in {formatCountdown(topic.deleteRequest.deleteAt - now)} unless a keep-open vote wins.</Note>
          <Action c={c} label="Start vote to keep open" onPress={onStartKeepOpenVote} />
        </>}
      </Card>
    </View>}
    <ScrollView ref={scrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 18, gap: 14 }}
      onLayout={onMessagesLayout}
      onScroll={onScroll} onScrollBeginDrag={onScrollBeginDrag} onScrollEndDrag={onScrollEndDrag}
      onMomentumScrollBegin={onMomentumScrollBegin} onMomentumScrollEnd={onMomentumScrollEnd}
      scrollEventThrottle={100}
      onContentSizeChange={onMessagesContentSizeChange}>
      <ConversationMessages c={c} topic={topic} personId={personId} onOpenProfile={setProfileUserId}
        onMessageActions={setSelectedMessage} onMessageLayout={onMessageLayout} onReply={setReplyTo}
        mobileLayout={mobileLayout}
        onMessageContextMenu={desktopWebLayout ? (message, point) => setWebContextMenu({ message, ...point }) : undefined}
        onReactMessage={onReactMessage} onReplyPreviewPress={scrollToMessage} blockedUsers={blockedUsers} />
      {topic.ballot && topic.ballot.purpose !== 'keepConversation' && <Card c={c}>
        <T c={c} size={19} weight="bold">{topic.ballot.purpose === 'keepConversation' ? 'Keep conversation or delete?' : 'Continue or close?'}</T>
        <Note c={c}>{topic.ballot.purpose === 'keepConversation'
          ? 'The vote ends at the scheduled deletion time. One vote per participant.'
          : 'Voting ends in 10 minutes. One vote per participant.'}</Note>
        <Action c={c} label={topic.ballot.purpose === 'keepConversation' ? 'Open keep-open vote' : 'Open community vote'} onPress={onVote} />
      </Card>}
      {topic.closed && <Card c={c}><T c={c} weight="bold">Conversation closed</T>
        <Note c={c}>Messaging is disabled for this conversation.</Note>
        <Action c={c} label="Back to map" onPress={back} /></Card>}
    </ScrollView>
    {syncStatus && syncStatus !== 'local' && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 4 }}>
      <T c={c} size={11} color={syncStatus === 'online' ? c.live : c.danger}>
        {syncStatus === 'online' ? 'Demo sync · online' : syncStatus === 'connecting' ? 'Demo sync · connecting' : 'Demo sync · offline'}
      </T>
    </View>}
    {!topic.closed && <View style={{ padding: 16, paddingHorizontal: 24, gap: 8 }}>
      {replyTo && <ReplyPreview c={c} members={topic.members} message={replyTo} personId={personId}
        onPress={() => scrollToMessage(replyTo.id)} onCancel={() => setReplyTo(null)} />}
      {!!mentionOptions.length && <View style={{ backgroundColor: c.surface, borderRadius: 16, overflow: 'hidden', maxHeight: 220 }}>
        <ScrollView keyboardShouldPersistTaps="handled">
          {mentionOptions.map(option => <Pressable key={option.token} accessibilityRole="button" onPress={() => selectMention(option)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8 }}>
            {option.number ? <Avatar c={c} number={option.number} size={30} /> : <Icon name="people" color={c.primary} />}
            <T c={c} weight="medium">{option.label}</T><T c={c} size={12} color={c.muted}>{option.token}</T>
          </Pressable>)}
        </ScrollView>
      </View>}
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
        </View> : <TextInput ref={inputRef} value={draft} onChangeText={setDraft} placeholder="Message anonymously" placeholderTextColor={c.muted} maxLength={1000}
          onSubmitEditing={Platform.OS === 'web' ? () => { void sendMessage(); } : undefined}
          returnKeyType={Platform.OS === 'web' ? 'send' : 'default'}
          style={{ flex: 1, minWidth: 0, backgroundColor: c.surface, color: c.text, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Poppins_400Regular' }} />}
        <Recorder ref={recorder} c={c} canStart={async () => {
          if (!rulesAccepted) { onNeedRules?.(); return false; }
          if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return false; }
          return true;
        }} onSend={async uri => {
          const sent = await onSend({ uri, ...(replyTo ? { replyTo: replyTo.id } : {}) });
          if (sent) { setReplyTo(null); scrollToLatest(true); }
          return sent;
        }} onStateChange={setRecording} />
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
            contentFit="contain" cachePolicy="memory-disk" style={{ width: '100%', height: '100%' }} />}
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
    {selectedMessage && (!desktopWebLayout) && <Sheet c={c} onDismiss={() => setSelectedMessage(null)}>
      <PhoneReactionRow c={c} onPick={emoji => {
        const id = selectedMessage.id; setSelectedMessage(null); onReactMessage?.(id, emoji);
      }} />
      <ReplyPreview c={c} members={topic.members} message={selectedMessage} personId={personId} />
      {!topic.closed && <Action c={c} secondary icon="return-up-back-outline" label="Reply" onPress={() => {
        setReplyTo(selectedMessage); setSelectedMessage(null);
      }} />}
      {selectedMessage.author !== personId && onReport && <Action c={c} secondary icon="flag-outline" label="Report message" onPress={() => openReport({
        targetType: 'message', targetId: selectedMessage.id, topicId: topic.id,
      })} />}
      {(selectedMessage.author === personId || (topic.kind !== 'dm' && topic.admin === personId)) &&
        <Action c={c} secondary icon="trash-outline" label="Delete" onPress={() => {
          const id = selectedMessage.id; setSelectedMessage(null); onDeleteMessage?.(id);
        }} />}
      <Action c={c} label="Cancel" secondary onPress={() => setSelectedMessage(null)} />
    </Sheet>}
    {reportTarget && <Sheet c={c} onDismiss={() => setReportTarget(null)}>
      <T c={c} size={20} weight="bold">Report {reportTarget.targetType === 'message' ? 'message' : reportTarget.targetType}</T>
      <Note c={c}>Choose the closest reason. Reports are sent to the pilot moderation queue.</Note>
      <Wrap>{[
        ['harassment', 'Harassment'], ['threats', 'Threats'], ['targeted-violence', 'Targeted violence'], ['sexual-content', 'Sexual content'],
        ['child-safety', 'Child safety'], ['personal-information', 'Private info'], ['spam', 'Spam'], ['other', 'Other'],
      ].map(([id, label]) => <Chip key={id} c={c} label={label} active={reportReason === id} onPress={() => setReportReason(id)} />)}</Wrap>
      <TextInput value={reportDetails} onChangeText={setReportDetails} maxLength={500} multiline
        placeholder="Add details (optional)" placeholderTextColor={c.muted}
        style={{ minHeight: 84, maxHeight: 150, color: c.text, backgroundColor: c.bg, borderRadius: 16, padding: 13,
          fontFamily: 'Poppins_400Regular', textAlignVertical: 'top' }} />
      <Action c={c} label="Submit report" onPress={() => { void submitReport(); }} />
      <Action c={c} secondary label="Cancel" onPress={() => setReportTarget(null)} />
    </Sheet>}
    {webContextMenu && Platform.OS === 'web' && <Modal transparent visible animationType="fade"
      onRequestClose={() => setWebContextMenu(null)}>
      <View style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Dismiss message options" onPress={() => setWebContextMenu(null)}
          style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', left: Math.min(Math.max(8, webContextMenu.x - 8), Math.max(8, windowWidth - 300)),
          top: Math.min(Math.max(8, webContextMenu.y - 10), Math.max(8, windowHeight - 440)), gap: 6 }}>
          <QuickReactionBar c={c} onPick={emoji => {
            onReactMessage?.(webContextMenu.message.id, emoji); setWebContextMenu(null);
          }} onMore={() => { setEmojiPickerMessage(webContextMenu.message); setWebContextMenu(null); }} />
          <View style={{ width: 236, borderRadius: 14, padding: 8, gap: 3, backgroundColor: c.surface,
            borderWidth: 1, borderColor: c.line, elevation: 24, shadowColor: '#000', shadowOpacity: .26,
            shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }}>
            <Pressable accessibilityRole="button" onPress={() => {
              setReplyTo(webContextMenu.message); setWebContextMenu(null);
            }} style={webMenuItemStyle}>
              <Icon name="return-up-back-outline" color={c.text} size={18} /><T c={c} size={14} weight="medium">Reply</T>
            </Pressable>
            {webContextMenu.message.author !== personId && onReport && <Pressable accessibilityRole="button" onPress={() => openReport({
              targetType: 'message', targetId: webContextMenu.message.id, topicId: topic.id,
            })} style={webMenuItemStyle}>
              <Icon name="flag-outline" color={c.danger} size={18} /><T c={c} size={14} weight="medium" color={c.danger}>Report message</T>
            </Pressable>}
            <Pressable accessibilityRole="button" onPress={async () => {
              const message = webContextMenu.message;
              setWebContextMenu(null);
              const value = message.text || (message.uri ? 'Voice note' : message.imageUri ? 'Image' : '');
              try { await Clipboard.setStringAsync(value); showAppAlert('Copied', 'Message copied to clipboard.'); }
              catch { showAppAlert('Copy unavailable', 'Could not copy this message.'); }
            }} style={webMenuItemStyle}>
              <Icon name="copy-outline" color={c.text} size={18} /><T c={c} size={14} weight="medium">Copy</T>
            </Pressable>
            {(webContextMenu.message.author === personId || (topic.kind !== 'dm' && topic.admin === personId)) &&
              <Pressable accessibilityRole="button" onPress={() => {
                const id = webContextMenu.message.id; setWebContextMenu(null); onDeleteMessage?.(id);
              }} style={[webMenuItemStyle, { borderTopWidth: 1, borderTopColor: c.line, marginTop: 3 }]}>
                <Icon name="trash-outline" color={c.danger} size={18} /><T c={c} size={14} weight="medium" color={c.danger}>Delete</T>
              </Pressable>}
          </View>
        </View>
      </View>
    </Modal>}
    {emojiPickerMessage && Platform.OS === 'web' && <EmojiPickerModal c={c} onDismiss={() => setEmojiPickerMessage(null)} onPick={emoji => {
      const id = emojiPickerMessage.id; setEmojiPickerMessage(null); onReactMessage?.(id, emoji);
    }} />}
    {activeJoinRequest && topic.admin === personId && <Sheet c={c} onDismiss={() => {
      handledJoinRequests.current.add(activeJoinRequest.id); setJoinRequestId(null);
    }}>
      <T c={c} size={21} weight="bold">Someone wants to join</T>
      <Note c={c}>The participant is outside the 1 km internet radius. Review their request.</Note>
      <Card c={c} tint>
        <T c={c} weight="medium">New participant</T>
        <Note c={c}>Age: {activeJoinRequest.age == null ? 'Not available' : `${activeJoinRequest.age} years`}</Note>
        {activeJoinRequest.location && <>
          <Note c={c}>Location: {activeJoinRequest.location.latitude.toFixed(5)}, {activeJoinRequest.location.longitude.toFixed(5)}</Note>
          <Note c={c}>About {Math.round(distance(activeJoinRequest.location, topic.point))} m from this conversation</Note>
        </>}
      </Card>
      <Action c={c} label="Allow to join" onPress={() => { void resolveRequest(true); }} disabled={resolvingJoinRequest} />
      <Action c={c} secondary label="Decline request" onPress={() => { void resolveRequest(false); }} disabled={resolvingJoinRequest} />
    </Sheet>}
    {profileUserId && <Modal transparent visible animationType="fade" onRequestClose={() => setProfileUserId(null)}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#100C2080' }}>
      <Pressable accessibilityLabel="Dismiss participant profile" onPress={() => setProfileUserId(null)} style={StyleSheet.absoluteFill} />
      <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {profileRevealed && viewedProfile?.photoUri
          ? <Image source={{ uri: viewedProfile.photoUri }} accessibilityLabel="Profile picture" contentFit="cover"
            style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.soft }} />
          : <Avatar c={c} number={profileNumber} size={72} />}
        <Pressable accessibilityRole="button" accessibilityLabel="Close participant profile" onPress={() => setProfileUserId(null)} style={{ padding: 8 }}>
          <Icon name="close" color={c.muted} size={23} />
        </Pressable>
      </View>
      <T c={c} size={21} weight="bold">{profileRevealed ? (viewedPerson?.label || `User ${profileNumber}`)
        : topic.members.includes(profileUserId) ? `User ${profileNumber}` : 'Former member'}</T>
      <Badge c={c} label={profileRevealed ? 'Profile shared' : guestProfile ? 'Guest account' : 'Conversation participant'}
        tone={profileRevealed ? 'aqua' : 'violet'} />
      {profileRevealed ? <Card c={c} tint>
        <T c={c} weight="medium">Profile details</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Note c={c}>Display name</Note><T c={c} size={12}>{viewedPerson?.label || `User ${profileNumber}`}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Note c={c}>Eligibility check</Note><T c={c} size={12} color={viewedPerson?.verified ? c.live : c.muted}>
            {viewedPerson?.verified ? 'Demo only' : 'Not checked'}</T>
        </View>
        <Note c={c}>Sign-in contact and private account details are never shared here.</Note>
      </Card> : guestProfile ? <Card c={c} tint>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Icon name="person-outline" color={c.primary} size={19} />
          <View style={{ flex: 1, gap: 2 }}><T c={c} weight="medium">Signed in as a guest</T>
            <Note c={c}>Guest accounts do not have a profile picture or profile details.</Note></View>
        </View>
      </Card> : <Card c={c} tint>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Icon name="lock-closed" color={c.muted} size={18} />
          <View style={{ flex: 1, gap: 2 }}><T c={c} weight="medium">Private profile</T>
            <Note c={c}>Profile picture and details are hidden. You can still send a message request.</Note></View>
        </View>
      </Card>}
      <Card c={c}>
        <Note c={c}>Conversation</Note>
        <T c={c} weight="medium">{topic.title}</T>
      </Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      {onRequestDm && profileUserId !== personId && <Pressable accessibilityRole="button"
        accessibilityLabel={guestProfile ? 'Message guest participant' : 'Message participant'} onPress={() => {
        setProfileUserId(null);
        if (guestProfile) {
          showAppAlert('Guest account', 'This user is signed in as a guest. Private messaging is unavailable for guest accounts.');
          return;
        }
        const recipient = profileUserId;
        onRequestDm(recipient);
      }} style={{ alignSelf: 'flex-start', alignItems: 'center', gap: 4 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chatbubble-ellipses-outline" color={c.primary} size={23} />
        </View><T c={c} size={12}>{guestProfile ? 'Guest account' : acceptedDmPeerIds.includes(profileUserId) ? 'Message' : 'Message request'}</T>
      </Pressable>}
      {profileUserId !== personId && onBlockUser && <Pressable accessibilityRole="button"
        accessibilityLabel={blockedUsers.includes(profileUserId) ? 'Unblock participant' : 'Block participant'}
        onPress={toggleBlockProfile} style={{ alignItems: 'center', gap: 4 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={blockedUsers.includes(profileUserId) ? 'checkmark-circle-outline' : 'ban-outline'}
            color={blockedUsers.includes(profileUserId) ? c.primary : c.danger} size={23} />
        </View><T c={c} size={12}>{blockedUsers.includes(profileUserId) ? 'Unblock' : 'Block'}</T>
      </Pressable>}
      {profileUserId !== personId && onReport && <Pressable accessibilityRole="button" accessibilityLabel="Report participant" onPress={() => openReport({
        targetType: 'user', targetId: profileUserId, topicId: topic.id,
      })} style={{ alignItems: 'center', gap: 4 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="flag-outline" color={c.danger} size={23} />
        </View><T c={c} size={12}>Report user</T>
      </Pressable>}
      {topic.admin === personId && profileUserId !== personId && topic.members.includes(profileUserId) && onRemoveMember &&
        <Pressable accessibilityRole="button" accessibilityLabel="Remove participant" onPress={() => {
          const member = profileUserId;
          const number = topic.members.indexOf(member) + 1;
          setProfileUserId(null);
          showAppAlert(`Remove User ${number}?`, 'This person will lose access to this conversation.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => { void onRemoveMember(member); } },
          ]);
        }} style={{ alignItems: 'center', gap: 4 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="person-remove-outline" color={c.danger} size={23} />
          </View><T c={c} size={12}>Remove</T>
        </Pressable>}
      </View>
      </View></View>
    </Modal>}
    {topic.ballot?.automatic && topic.admin === personId && dismissed !== topic.ballot.endsAt && !activeJoinRequest &&
      <Sheet c={c} onDismiss={() => setDismissed(topic.ballot.endsAt)}><T c={c} size={21} weight="bold" style={{ textAlign: 'center' }}>Your conversation expires soon</T>
        <Note c={c}>Continue this conversation for another 24 hours? Your choice extends the conversation immediately.</Note>
        <Action c={c} label="Continue for 24h" onPress={onExtend} />
        <Action c={c} secondary label="Let it expire" onPress={() => setDismissed(topic.ballot.endsAt)} /></Sheet>}
  </Page>;
}

export function Members({ c, topic, personId, people, back, onRemove, onAdd, onLeave, onRequestDm, onVote, onDeleteConversation,
  blockedUsers = [], onReportUser, onBlockUser,
  mobileLayout = Platform.OS !== 'web' }) {
  const [dialog, setDialog] = useState(null);
  const isWeb = Platform.OS === 'web' && !mobileLayout;
  const [tab, setTab] = useState(isWeb ? null : 'Members');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState(null);
  useEffect(() => setTab(isWeb ? null : 'Members'), [isWeb]);
  const admin = topic.admin === personId;
  const number = id => topic.members.indexOf(id) + 1;
  const media = topic.messages.filter(m => m.imageUri || m.uri);
  const matches = value => value.toLowerCase().includes(query.trim().toLowerCase());
  const changeTab = value => { setTab(value); setQuery(''); setSearchOpen(false); };
  const detailContent = <>
      {!isWeb && <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
        <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chatbubbles" color={c.primary} size={32} />
        </View>
        <T c={c} size={22} weight="bold">{topic.title}</T>
        <Note c={c}>{topic.members.length} members</Note>
      </View>}
      {!isWeb && <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line }}>
        {['Members', 'Media', 'Settings'].map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: tab === value }}
          onPress={() => changeTab(value)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderColor: tab === value ? c.primary : 'transparent' }}>
          <T c={c} weight={tab === value ? 'bold' : 'regular'} color={tab === value ? c.primary : c.muted}>{value}</T>
        </Pressable>)}
      </View>}
      {(tab === 'Members' || tab === 'Media') && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {searchOpen ? <><TextInput autoFocus value={query} onChangeText={setQuery} placeholder={tab === 'Members' ? 'Search members' : 'Search media'}
          placeholderTextColor={c.muted} style={{ flex: 1, color: c.text, backgroundColor: c.surface, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 }} />
          <Pressable accessibilityLabel="Close search" onPress={() => { setSearchOpen(false); setQuery(''); }}><Icon name="close" color={c.primary} /></Pressable></> : <>
          <Note c={c}>{tab === 'Members' ? `${topic.members.length} members` : `${media.length} media items`}</Note>
          <View style={{ flex: 1 }} /><Pressable accessibilityLabel={`Search ${tab.toLowerCase()}`} onPress={() => setSearchOpen(true)} style={{ padding: 8 }}>
            <Icon name="search" color={c.primary} /></Pressable></>}
      </View>}
      {tab === 'Members' && <>
      {admin && <Action c={c} label="+ Add member" onPress={() => setDialog('add')} />}
      {!admin && <Note c={c}>Only the admin can add or remove members. You can see who is here and who runs the chat.</Note>}
      <Card c={c} style={{ paddingVertical: 3 }}>
        {topic.members.filter(id => matches(`User ${number(id)}`)).map(id => <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderBottomWidth: 1, borderColor: c.line }}>
          <Pressable accessibilityRole={id === personId ? undefined : 'button'}
            accessibilityLabel={id === personId ? 'You' : `Send a DM request to User ${number(id)}`}
            disabled={id === personId || !onRequestDm} onPress={() => onRequestDm?.(id)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar c={c} number={number(id)} /><T c={c} weight="medium">User {number(id)}</T>
          </Pressable>
          {id !== personId && onReportUser && <Pressable accessibilityRole="button" accessibilityLabel={`Report User ${number(id)}`}
            onPress={() => onReportUser(id, topic.id)} style={{ padding: 7 }}><Icon name="flag-outline" color={c.danger} size={18} /></Pressable>}
          {id !== personId && onBlockUser && <Pressable accessibilityRole="button"
            accessibilityLabel={`${blockedUsers.includes(id) ? 'Unblock' : 'Block'} User ${number(id)}`}
            onPress={() => onBlockUser(id)} style={{ padding: 7 }}>
            <Icon name={blockedUsers.includes(id) ? 'checkmark-circle-outline' : 'ban-outline'}
              color={blockedUsers.includes(id) ? c.primary : c.danger} size={18} />
          </Pressable>}
          {id === topic.admin && <Badge c={c} label="Admin" tone="pink" />}
          {id === personId && <Badge c={c} label="You" tone="aqua" />}
          {admin && id !== personId && <Pressable onPress={() => setDialog(id)} style={{ padding: 8 }}><Icon name="ellipsis-horizontal" color={c.primary} /></Pressable>}
        </View>)}
      </Card>
      <Note c={c}>Numbers follow join order and update when a member leaves.</Note>
      </>}
      {tab === 'Media' && (media.filter(m => matches(m.text || (m.uri ? 'Voice note' : 'Image'))).length ?
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {media.filter(m => matches(m.text || (m.uri ? 'Voice note' : 'Image'))).map(m => <Pressable key={m.id} onPress={() => setPreview(m)}
            style={{ width: 94, height: 94, backgroundColor: c.soft, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {m.imageUri ? <Image source={{ uri: m.imageUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" /> : <Icon name="mic" color={c.primary} />}
          </Pressable>)}
        </View> : <Note c={c}>{query ? 'No matching media.' : 'No images or voice notes shared yet.'}</Note>)}
      {tab === 'Settings' && <Card c={c}>
        <Action c={c} secondary label={topic.ballot ? 'View voting' : 'Start closure vote'} onPress={onVote} disabled={topic.closed} />
        {admin && <Action c={c} secondary label={topic.deleteRequest ? 'Deletion scheduled' : 'Delete conversation'}
          onPress={() => setDialog('delete')} disabled={topic.closed || !!topic.deleteRequest || !!topic.ballot} />}
        <Action c={c} secondary label="Leave conversation" onPress={() => setDialog('leave')} disabled={topic.closed} />
      </Card>}
  </>;

  return <>
    {isWeb ? <View style={{ flex: 1, minHeight: 0, minWidth: 0, flexDirection: 'row', backgroundColor: c.bg }}>
      <View style={{ width: 330, maxWidth: '31%', minWidth: 270, borderRightWidth: 1, borderColor: c.line, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 20 }}>
        <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityLabel="Back to conversation" onPress={back} style={{ padding: 7 }}><Icon name="chevron-back" color={c.text} size={25} /></Pressable>
          <View style={{ flex: 1, minWidth: 0 }}><T c={c} size={20} weight="bold">{topic.title}</T><Note c={c}>Conversation details</Note></View>
        </View>
        <Card c={c} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="chatbubbles" color={c.primary} size={22} />
          </View>
          <View style={{ flex: 1 }}><T c={c} weight="bold" numberOfLines={1}>{topic.title}</T><Note c={c}>{topic.members.length} members</Note></View>
        </Card>
        <View style={{ marginTop: 22, gap: 6 }}>
          {[['Members', 'people-outline', `${topic.members.length} participants`],
            ['Media', 'images-outline', `${media.length} shared items`],
            ['Settings', 'settings-outline', 'Voting and conversation controls']].map(([value, icon, description]) => {
              const active = tab === value;
              return <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => changeTab(value)}
                style={{ minHeight: 62, borderRadius: 13, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
                  backgroundColor: active ? c.soft : 'transparent' }}>
                <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: active ? c.bg : c.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={icon} color={active ? c.primary : c.muted} size={18} />
                </View>
                <View style={{ flex: 1 }}><T c={c} weight={active ? 'bold' : 'medium'} color={active ? c.text : c.muted}>{value}</T>
                  <T c={c} size={11} color={c.muted} numberOfLines={1}>{description}</T></View>
                <Icon name="chevron-forward" color={c.muted} size={16} />
              </Pressable>;
            })}
        </View>
      </View>
      {tab ? <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <Page c={c} title={tab} subtitle={topic.title}><Content paddingHorizontal={28} paddingBottom={40}>{detailContent}</Content></Page>
      </View> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chatbubbles-outline" color={c.primary} size={30} />
        </View>
        <T c={c} size={22} weight="bold">Conversation details</T>
        <Note c={c}>Choose Members, Media, or Settings to view this conversation.</Note>
      </View>}
    </View> : <Page c={c} title={topic.title} subtitle="Conversation details" back={back}>
      <Content>{detailContent}</Content>
    </Page>}
    {preview && <Modal transparent visible animationType="fade" onRequestClose={() => setPreview(null)}>
      <View style={{ flex: 1, backgroundColor: '#100C20CC', justifyContent: 'center', padding: 24 }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPreview(null)} accessibilityLabel="Close media preview" />
        <View style={{ backgroundColor: c.surface, padding: 16, borderRadius: 18, gap: 10 }}>
          <Pressable accessibilityLabel="Close preview" onPress={() => setPreview(null)} style={{ alignSelf: 'flex-end' }}><Icon name="close" color={c.text} /></Pressable>
          {preview.imageUri ? <Image source={{ uri: preview.imageUri }} contentFit="contain" cachePolicy="memory-disk" style={{ width: '100%', height: 300 }} /> : <VoiceNote uri={preview.uri} c={c} />}
        </View>
      </View>
    </Modal>}
    {dialog && <Sheet c={c} onDismiss={() => setDialog(null)}>
      {dialog === 'add' ? <>
        <T c={c} size={20} weight="bold">Add member</T><Note c={c}>Eligible participants are shown anonymously.</Note>
        {people.filter(p => !topic.members.includes(p.id)).map(p => <Action key={p.id} c={c} secondary label={p.label} onPress={() => { onAdd(p.id); setDialog(null); }} />)}
        {!people.some(p => !topic.members.includes(p.id)) && <Note c={c}>No more demo members are available.</Note>}
      </> : dialog === 'delete' ? <>
        <T c={c} size={20} weight="bold">Schedule conversation deletion?</T>
        <Note c={c}>The conversation will be deleted in 10 minutes unless a keep-open vote wins.</Note>
        <Action c={c} label="Schedule deletion" onPress={async () => { if (await onDeleteConversation?.()) setDialog(null); }} />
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
  </>;
}

export function Result({ c, topic, back }) {
  const result = topic.lastResult;
  const closed = result?.outcome === 'closed' || topic.closed;
  const deletionKept = result?.source === 'Deletion vote' && result?.outcome === 'continued';
  return <Page c={c} title={closed ? 'Conversation closed' : deletionKept ? 'Conversation kept open' : 'Conversation continued'} back={back}>
    <Content>
      <View style={{ alignItems: 'center', paddingVertical: 26, gap: 12 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={closed ? 'close' : 'arrow-forward'} color="#fff" size={40} /></View>
        <T c={c} size={21} weight="bold">{closed ? 'Conversation closed' : deletionKept ? 'Conversation kept open' : 'Conversation continued'}</T>
        <Note c={c}>{closed ? 'The conversation is now closed.' : deletionKept
          ? 'The keep-open vote won. The deletion request was cancelled and the conversation continues for another 24 hours.'
          : 'The conversation will remain open for another 24 hours.'}</Note>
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
  const deletionVote = ballot?.purpose === 'keepConversation' || (topic.deleteRequest && !ballot);
  const votes = Object.values(ballot?.votes || {});
  const deadline = ballot?.endsAt || topic.deleteRequest?.deleteAt || now + 600000;
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const clock = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  return <Page c={c} title={topic.title} subtitle={topic.members.length + ' members'} back={back}>
    <Content>
      <ConversationMessages c={c} topic={{ ...topic, messages: topic.messages.slice(-2) }} personId={personId} />
      <Card c={c} style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T c={c} size={19} weight="bold">{deletionVote ? 'Keep conversation or delete?' : 'Continue or close?'}</T><Badge c={c} label={clock} tone="pink" /></View>
        <Note c={c}>{deletionVote
          ? 'The vote ends at the scheduled deletion time. A majority to keep cancels deletion; otherwise the conversation is deleted.'
          : ballot ? 'Voting ends in 10 minutes.' : 'One ballot is allowed per 24-hour cycle.'}</Note>
        {ballot ? <>
          {ballot.automatic && topic.admin === personId ? <Action c={c} label="Continue for 24h" onPress={onExtend} /> : <>
            <Action c={c} label={deletionVote ? 'Keep conversation open' : '→ Continue'} onPress={() => onVote('continue')} />
            <Action c={c} secondary label={deletionVote ? 'Delete conversation' : '× Close'} onPress={() => onVote('close')} />
            <T c={c} size={13}>{deletionVote ? 'Keep open' : 'Continue'} {votes.filter(v => v === 'continue').length} · {deletionVote ? 'Delete' : 'Close'} {votes.filter(v => v === 'close').length}</T>
            {!!ballot.votes[personId] && <Note c={c}>Your vote: {ballot.votes[personId]}</Note>}
          </>}
          <Note c={c}>One vote per participant. Results are confirmed at the deadline.</Note>
        </> : <Action c={c} label={deletionVote ? 'Start vote to keep conversation' : 'Start a closure vote'}
          disabled={(!deletionVote && topic.ballotUsed) || topic.closed} onPress={() => setConfirm(true)} />}
        {!ballot && <Action c={c} secondary label="Cancel" onPress={back} />}
      </Card>
      {topic.admin === personId && !topic.closed && !topic.deleteRequest && topic.expiresAt - now <= 600000 && !ballot?.automatic &&
        <Action c={c} secondary label="Admin: continue for 24 hours" onPress={onExtend} />}
      {topic.lastResult?.outcome === 'tie' && !ballot && <Note c={c}>The last vote tied or received no votes. The existing expiry remains in effect.</Note>}
    </Content>
    {confirm && <Sheet c={c} onDismiss={() => setConfirm(false)}><T c={c} size={20} weight="bold">{deletionVote ? 'Start a keep-open vote?' : 'Start a closure vote?'}</T>
      <Note c={c}>{deletionVote ? 'Everyone in this conversation can vote. The ballot ends at the deletion deadline.' : 'Participants have 10 minutes to vote Continue or Close. One ballot is allowed per 24-hour cycle.'}</Note>
      <Action c={c} label="Start vote" onPress={() => { onStart(); setConfirm(false); }} />
      <Action c={c} secondary label="Cancel" onPress={() => setConfirm(false)} /></Sheet>}
  </Page>;
}

const s = StyleSheet.create({
  editTool: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1C1D22', alignItems: 'center', justifyContent: 'center' },
  editingShade: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009',
    borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
});
