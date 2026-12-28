import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, StatusBar, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { NavigationBar } from 'expo-navigation-bar';
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import MapScreen from './src/MapScreen';
import { AuthFlow, Create, Created, Chat, Members, Profile, Result, SettingsDetail, VerificationFlow, Voting, emptyDraft } from './src/Screens';
import { colors } from './src/ui';
import { CAMPUS, DAY, VOTE_TIME, INTERNET_RADIUS_METERS, CREATE_RADIUS_METERS, PEOPLE, distance, eligible, seed, visibleTopics, join, requestJoin, createDmRequest, resolveDmRequest, resolveJoinRequest, removeMember, extend, startBallot, requestDeletion, startKeepOpenVote, castVote, tick } from './src/model';
import { syncEnabled, useOnlineSync } from './src/syncClient';
import { randomId } from './src/syncIds';
import outboxTools from './src/outbox';
import { loadChatReadPositions, saveChatReadPositions } from './src/chatReadStore';
import { loadAccountId, saveAccountId } from './src/accountStore';
import { HomeNavigation, ConversationListScreen, DmInboxScreen, DmRequestComposeScreen } from './src/PrimaryScreens';

export default function App() {
  const [loaded, fontError] = useFonts({ Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });
  const deviceDark = useColorScheme() === 'dark';
  const [theme, setTheme] = useState('device');
  const dark = theme === 'device' ? deviceDark : theme === 'dark';
  const c = colors(dark);
  const [settings, setSettings] = useState({ auto: true, muted: false, volume: .65, notifications: true });
  const [storedTopics, setTopics] = useState(() => syncEnabled ? [] : seed());
  const [screen, setScreen] = useState('map');
  const [personId, setPersonId] = useState(() => {
    const saved = loadAccountId();
    return PEOPLE.some(person => person.id === saved) ? saved : null;
  });
  const [verified, setVerified] = useState(['a', 'b']);
  const [authId, setAuthId] = useState('a');
  const [destination, setDestination] = useState('map');
  const [position, setPosition] = useState(CAMPUS);
  const [topicId, setTopicId] = useState(null);
  const [pendingDmRecipient, setPendingDmRecipient] = useState(null);
  const [chatReadPositions, setChatReadPositions] = useState(() => loadChatReadPositions());
  const [pendingJoinRequest, setPendingJoinRequest] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [pending, setPending] = useState(null);
  const [verifyOrigin, setVerifyOrigin] = useState('create');
  const [detail, setDetail] = useState('');
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const ballotRef = useRef(false);
  const seenDeletionRequests = useRef(new Set());
  const conversationReturn = useRef('map');
  const createOrigin = useRef('map');
  const sync = useOnlineSync(snapshot => {
    setTopics(snapshot.topics);
    setVerified(snapshot.verified);
  }, personId);
  const person = PEOPLE.find(p => p.id === personId);
  const current = person ? { ...person, verified: verified.includes(person.id) } : null;
  const people = PEOPLE.map(p => ({ ...p, verified: verified.includes(p.id) }));
  const actor = personId || (syncEnabled ? sync.guestId : 'guest');
  const topics = syncEnabled ? outboxTools.mergeOutbox(storedTopics, sync.outbox, actor) : storedTopics;
  const topic = topics.find(t => t.id === topicId);
  const rememberChatReadPosition = (id, position) => setChatReadPositions(previous =>
    previous[id]?.messageId === position?.messageId ? previous : { ...previous, [id]: position });
  const map = () => setScreen('map');
  const chat = () => setScreen('chat');
  const create = () => { if (personId) { createOrigin.current = screen; setDraft(emptyDraft()); setScreen('create'); } else signIn('create'); };
  const signIn = dest => { setDestination(dest); setScreen('signin'); };

  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now() + offset;
      setNow(time);
      if (!syncEnabled) setTopics(old => old.map(t => tick(t, time)).filter(Boolean));
    }, 1000);
    return () => clearInterval(timer);
  }, [offset]);
  useEffect(() => {
    try { saveChatReadPositions(chatReadPositions); } catch {}
  }, [chatReadPositions]);
  useEffect(() => {
    if (screen === 'vote' && ballotRef.current && topic && !topic.ballot && topic.lastResult?.outcome !== 'tie')
      setScreen('result');
    ballotRef.current = screen === 'vote' && Boolean(topic?.ballot);
  }, [screen, topic?.ballot, topic?.lastResult]);
  useEffect(() => {
    if (!pendingJoinRequest) return;
    const requestedTopic = storedTopics.find(item => item.id === pendingJoinRequest.topicId);
    const request = requestedTopic?.joinRequests?.find(item => item.id === pendingJoinRequest.id);
    if (request?.status === 'approved' && requestedTopic.members.includes(actor)) {
      setTopicId(requestedTopic.id);
      setPendingJoinRequest(null);
      setScreen('chat');
      Alert.alert('Join request approved', 'You can now join the conversation.');
    } else if (request?.status === 'denied') {
      setPendingJoinRequest(null);
      Alert.alert('Join request declined', 'The conversation admin declined your request.');
    }
  }, [pendingJoinRequest, storedTopics, actor]);
  useEffect(() => {
    for (const item of storedTopics) {
      if (!item.deleteRequest || item.admin === actor || !item.members.includes(actor)) continue;
      const key = item.id + ':' + item.deleteRequest.requestedAt;
      if (seenDeletionRequests.current.has(key)) continue;
      seenDeletionRequests.current.add(key);
      Alert.alert('Conversation scheduled for deletion', 'The admin scheduled deletion in 10 minutes. You can open the conversation and start a vote to keep it open.', [
        { text: 'Open conversation', onPress: () => {
          conversationReturn.current = screen === 'conversations' ? 'conversations' : 'map';
          setTopicId(item.id); setScreen('chat');
        } },
        { text: 'Later', style: 'cancel' },
      ]);
    }
  }, [storedTopics, actor]);
  useEffect(() => {
    if (!topicId || !['chat', 'vote', 'members'].includes(screen) || storedTopics.some(item => item.id === topicId)) return;
    setTopicId(null);
    setScreen('map');
    Alert.alert('Conversation deleted', 'The 10-minute deletion period ended without a majority vote to keep it open.');
  }, [topicId, storedTopics, screen]);

  const perform = async (action, local) => {
    if (!syncEnabled) { local(); return true; }
    const result = await sync.send({ ...action, actor, position });
    if (!result.ok) {
      const imageMissing = action.type === 'send' && action.data?.imageId && /image not found/i.test(result.error || '');
      const staleDeletionService = ['deleteConversation', 'startKeepOpenVote'].includes(action.type) && /unknown action/i.test(result.error || '');
      Alert.alert(imageMissing ? 'Image' : staleDeletionService ? 'Restart Komment sync' : 'Demo sync', imageMissing
        ? 'The demo service cannot find the uploaded image. Restart the Komment sync service and try again.'
        : staleDeletionService ? 'The sync service was started before conversation deletion was added. Press Ctrl+C in its terminal, run npm.cmd run dev:sync again, then reload Expo Go.'
        : result.error === 'Network request failed' ? 'Cannot reach the demo server.' : result.error);
      return false;
    }
    return true;
  };
  const update = (fn, action) => perform({ ...action, topicId }, () => setTopics(old => old.map(t => t.id === topicId ? fn(t) : t)));
  const open = async (id, returnTo = 'conversations') => {
    conversationReturn.current = returnTo;
    const t = visibleTopics(topics, current, position, now).find(x => x.id === id);
    if (!t) return;
    if (t.removed?.includes(actor)) { Alert.alert('Access unavailable', 'You can’t rejoin or request access to this conversation again.'); return; }
    if (!t.members.includes(actor) && (!position || distance(position, t.point) > INTERNET_RADIUS_METERS)) {
      const existing = (t.joinRequests || []).find(item => item.actor === actor && item.status === 'pending');
      if (existing) {
        setPendingJoinRequest({ topicId: id, id: existing.id });
        Alert.alert('Join request pending', 'The conversation admin has your request and can review your age and location.');
        return;
      }
      if (!position) { Alert.alert('Location needed', 'Turn on location so the admin can review where you are requesting from.'); return; }
      const requestId = 'join-' + randomId();
      const requested = await perform({ type: 'requestJoin', topicId: id, data: { id: requestId } }, () => {
        const requester = person || { id: actor, age: null };
        setTopics(old => old.map(x => x.id === id ? requestJoin(x, requester, position, requestId, Date.now() + offset) : x));
      });
      if (requested) {
        setPendingJoinRequest({ topicId: id, id: requestId });
        Alert.alert('Join request sent', 'The conversation admin can review your age and approximate location. You will enter the conversation if they approve.');
      }
      return;
    }
    const ok = t.members.includes(actor) || await perform({ type: 'join', topicId: id }, () => setTopics(old => old.map(x => x.id === id ? join(x, actor) : x)));
    if (ok) { setTopicId(id); chat(); }
  };
  const commit = async data => {
    if (!position || !data.point || distance(position, data.point) > CREATE_RADIUS_METERS) {
      Alert.alert('Outside your 1 km creation radius', 'Choose a conversation location within 1 km of your current location.'); return;
    }
    const id = 'topic-' + randomId();
    const time = Date.now() + offset;
    const place = topics.find(t => !t.closed && distance(t.point, data.point) <= 20 &&
      distance(position, t.point) <= CREATE_RADIUS_METERS);
    const created = { ...data, id, point: place ? place.point : data.point, placeId: place ? place.placeId : id,
      members: [actor], admin: actor, cycle: 0, expiresAt: time + DAY, ballot: null, ballotUsed: false, joinRequests: [],
      closed: false, updatedAt: time, messages: [] };
    const ok = await perform({ type: 'create', data: { ...data, id } }, () => setTopics(old => [...old, created]));
    if (ok) {
      setTopicId(id);
      conversationReturn.current = createOrigin.current === 'conversations' ? 'conversations' : 'map';
      setPending(null); setDraft(emptyDraft()); setScreen('created');
    }
  };
  const publish = data => {
    if (!current) { signIn('create'); return; }
    if (data.audience !== 'Everyone' && data.audience !== current.audience) {
      Alert.alert('Audience restriction', 'Choose an audience that matches your demo account.'); return;
    }
    if ((data.rating === 'Adult' || data.audience !== 'Everyone') && !current.verified) {
      setPending(data); setVerifyOrigin('create'); setScreen('verifyPrompt'); return;
    }
    commit(data);
  };
  const send = async payload => {
    const time = Date.now() + offset;
    const id = 'msg-' + randomId();
    let remote = payload;
    if (syncEnabled && payload.uri) {
      const upload = await sync.uploadVoice(payload.uri);
      if (!upload.ok) { Alert.alert('Voice note', upload.error); return false; }
      remote = { voiceId: upload.voiceId };
    } else if (syncEnabled && payload.imageUri) {
      const upload = await sync.uploadImage(payload.imageUri, payload.imageMimeType);
      if (!upload.ok) { Alert.alert('Image', upload.error); return false; }
      remote = { imageId: upload.imageId };
      if (payload.text?.trim()) remote.text = payload.text.trim();
    }
    return update(t => t.closed || !t.members.includes(actor) ? t : { ...t, updatedAt: time,
      messages: [...t.messages, { ...payload, id, author: actor, createdAt: time }] },
      { type: 'send', data: { ...remote, id } });
  };
  const removeMessage = async id => {
    const queued = syncEnabled && sync.outbox.some(item => item.action.actor === actor && item.action.data.id === id);
    if (queued) {
      if (!sync.removePendingMessage(id)) Alert.alert('Message', 'Could not remove this pending message.');
      return;
    }
    const timestamp = Date.now() + offset;
    await update(t => ({ ...t, updatedAt: timestamp, messages: t.messages.filter(message => message.id !== id) }),
      { type: 'deleteMessage', data: { id } });
  };
  const confirmDeleteMessage = id => Alert.alert('Delete message?', 'This message will be removed for everyone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { void removeMessage(id); } },
  ]);
  const beginDm = recipient => {
    if (!recipient || recipient === actor) return;
    const existing = topics.find(item => item.kind === 'dm' &&
      ((item.requester === actor && item.recipient === recipient) || (item.requester === recipient && item.recipient === actor)) &&
      ['active', 'pending'].includes(item.dmStatus));
    if (existing?.dmStatus === 'active') { openDm(existing.id); return; }
    if (existing?.requester === actor) {
      Alert.alert('Request pending', 'Your DM request is waiting in the recipient’s message requests.'); return;
    }
    if (existing?.recipient === actor) {
      Alert.alert('DM request received', 'Open DMs to review this person’s message request.'); setScreen('dms'); return;
    }
    setPendingDmRecipient(recipient);
    setScreen('dm-compose');
  };
  const startDm = async (recipient, text) => {
    const id = 'dm-' + randomId();
    const timestamp = Date.now() + offset;
    const created = createDmRequest(actor, recipient, id, text, timestamp);
    const ok = await perform({ type: 'dmRequest', data: { id, recipient, text } }, () => setTopics(old => [...old, created]));
    if (ok) { setPendingDmRecipient(null); setScreen('dms'); }
    return ok;
  };
  const resolveDm = async (id, accepted) => {
    const dm = topics.find(item => item.id === id && item.kind === 'dm');
    if (!dm) return false;
    const result = await perform({ type: 'resolveDmRequest', topicId: id, data: { accepted } }, () =>
      setTopics(old => old.map(item => item.id === id ? resolveDmRequest(item, actor, accepted, Date.now() + offset) : item)));
    if (result && accepted) { setTopicId(id); setScreen('chat'); }
    return result;
  };
  const openDm = id => { setTopicId(id); setScreen('chat'); };
  const leave = async () => { if (await update(t => removeMember(t, actor), { type: 'leave' })) map(); };
  const scheduleConversationDeletion = async () => {
    const requestedAt = Date.now() + offset;
    const scheduled = await update(t => requestDeletion(t, requestedAt), { type: 'deleteConversation' });
    if (scheduled) Alert.alert('Deletion scheduled', 'Participants have 10 minutes to start a vote to keep this conversation open.');
    return scheduled;
  };
  const adminExtend = async () => {
    if (!topic || topic.admin !== actor || topic.closed) return;
    if (topic.expiresAt - now > VOTE_TIME && !topic.ballot) return;
    if (await update(t => ({ ...extend(t, Date.now() + offset), lastResult: { outcome: 'continued', source: 'Admin continuation', continue: 0, close: 0 } }), { type: 'extend' }))
      setScreen('result');
  };
  const locate = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) { Alert.alert('Location permission needed', 'You can keep using the UNILAG demo location.'); return null; }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: result.coords.latitude, longitude: result.coords.longitude };
      setPosition(point); return point;
    } catch { Alert.alert('Location unavailable', 'Reset the demo location in settings.'); return null; }
  };
  const advance = kind => {
    if (syncEnabled) { Alert.alert('Demo clock', 'Clock controls are available in local preview mode.'); return; }
    const candidates = topics.filter(t => !t.closed && !t.ballotUsed && t.expiresAt - now > VOTE_TIME);
    if (kind === 'day' && !candidates.length) { Alert.alert('Demo clock', 'No upcoming voting window remains.'); return; }
    const delta = kind === 'day' ? Math.max(0, Math.min(...candidates.map(t => t.expiresAt - now - VOTE_TIME))) : VOTE_TIME;
    const time = Date.now() + offset + delta;
    setOffset(old => old + delta); setNow(time); setTopics(old => old.map(t => tick(t, time)).filter(Boolean));
  };
  const verifyBack = () => {
    if (screen === 'verifyCapture' || screen === 'verifyFailed') setScreen('verifyDocs');
    else if (screen === 'verifyDocs') setScreen('verifyIntro');
    else { setPending(null); setScreen(verifyOrigin); }
  };
  const handleHardwareBack = () => {
    if (screen === 'map' || screen === 'conversations') return false;
    if (screen === 'chat') {
      if (topic?.kind === 'dm') setScreen('dms');
      else setScreen(conversationReturn.current);
    } else if (screen === 'members' || screen === 'vote') setScreen('chat');
    else if (screen === 'result') setScreen(topic?.closed ? 'map' : 'chat');
    else if (screen === 'dm-compose') setScreen('chat');
    else if (screen === 'detail') setScreen('profile');
    else if (screen === 'signup' || screen === 'code') setScreen('signin');
    else if (screen.startsWith('verify')) verifyBack();
    else setScreen('map');
    return true;
  };
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => subscription.remove();
  }, [screen, topic?.kind, topic?.closed, verifyOrigin]);
  let content;
  if (screen === 'map') content = <MapScreen c={c} topics={visibleTopics(topics, current, position, now)} position={position}
    now={now} playback={settings} syncStatus={sync.status}
    onProfile={() => setScreen('profile')} onCreate={create} onOpen={id => open(id, 'map')} onLocate={locate} />;
  if (screen === 'dms') content = <DmInboxScreen c={c} actor={actor} dms={topics.filter(item => item.kind === 'dm')}
    onBack={map} onResolve={resolveDm} onOpen={openDm} />;
  if (screen === 'dm-compose' && pendingDmRecipient) content = <DmRequestComposeScreen c={c} recipientId={pendingDmRecipient}
    onBack={chat} onSend={text => startDm(pendingDmRecipient, text)} />;
  if (screen === 'conversations') content = <ConversationListScreen c={c}
    topics={visibleTopics(topics, current, position, now).slice().sort((a, b) => b.updatedAt - a.updatedAt)}
    onBack={map} onOpen={id => open(id, 'conversations')} onCreate={create} />;
  if (['signin', 'signup', 'code', 'signedIn'].includes(screen)) content = <AuthFlow c={c} mode={screen}
    back={() => screen === 'code' || screen === 'signup' ? setScreen('signin') : map()}
    onMode={setScreen} onBegin={id => { setAuthId(id); setScreen('code'); }}
    onComplete={() => { saveAccountId(authId); setPersonId(authId); setScreen('signedIn'); }}
    onContinue={() => setScreen(screen === 'signedIn' ? destination : 'map')} person={PEOPLE.find(p => p.id === authId)} />;
  if (screen === 'create' || screen === 'verifyPrompt') content = <Create c={c} back={map} draft={draft} setDraft={setDraft} onPublish={publish} position={position} onLocate={locate} />;
  if (screen === 'created' && topic) content = <Created c={c} topic={topic} onChat={chat} onMap={map} />;
  if (screen.startsWith('verify')) content = <>
    {screen === 'verifyPrompt' && <Create c={c} back={map} draft={draft} setDraft={setDraft} onPublish={publish} position={position} onLocate={locate} />}
    <VerificationFlow c={c} mode={screen} draft={pending} back={verifyBack} onMode={setScreen}
      onPromptCancel={verifyBack} onVerified={async () => {
        if (await perform({ type: 'verify' }, () => setVerified(old => [...new Set([...old, personId])]))) setScreen('verifySuccess');
      }}
      onReturn={() => { if (pending && verifyOrigin === 'create') commit(pending); else setScreen('profile'); }} />
  </>;
  if (screen === 'profile') content = <Profile c={c} back={map} person={current} theme={theme} settings={settings}
    onDetail={d => { setDetail(d); setScreen('detail'); }} onSignIn={() => signIn('map')}
    onSignOut={() => { saveAccountId(null); setPersonId(null); map(); }}
    onVerify={() => {
      if (current?.verified) { setDetail('Identity verification'); setScreen('detail'); }
      else { setPending(null); setVerifyOrigin('profile'); setScreen('verifyIntro'); }
    }} onAdvance={advance} />;
  if (screen === 'detail') content = <SettingsDetail c={c} detail={detail} back={() => setScreen('profile')} theme={theme} setTheme={setTheme}
    settings={settings} setSettings={setSettings} onReset={() => { setPosition(CAMPUS); map(); }} />;
  if (screen === 'chat' && topic) content = <Chat key={topic.id} c={c} topic={topic} personId={actor} now={now}
    isDirectMessage={topic.kind === 'dm'} onRequestDm={topic.kind === 'dm' ? undefined : beginDm}
    back={topic.kind === 'dm' ? () => setScreen('dms') : () => setScreen(conversationReturn.current)} onSend={send}
    syncStatus={sync.status}
    readPosition={chatReadPositions[topic.id]} onReadPositionChange={position => rememberChatReadPosition(topic.id, position)}
    onDeleteMessage={confirmDeleteMessage}
    onApproveJoin={requestId => update(t => resolveJoinRequest(t, requestId, true, Date.now() + offset), { type: 'approveJoin', data: { id: requestId } })}
    onDenyJoin={requestId => update(t => resolveJoinRequest(t, requestId, false, Date.now() + offset), { type: 'denyJoin', data: { id: requestId } })}
    onMembers={() => setScreen('members')} onVote={() => setScreen('vote')} onLeave={leave} onExtend={adminExtend}
    onDeleteConversation={scheduleConversationDeletion}
    onStartKeepOpenVote={() => update(t => startKeepOpenVote(t, Date.now() + offset), { type: 'startKeepOpenVote' })}
    onCastVote={choice => update(t => castVote(t, actor, choice, Date.now() + offset), { type: 'vote', data: { choice } })} />;
  if (screen === 'members' && topic) content = <Members c={c} topic={topic} personId={actor} back={chat} onLeave={leave}
    onRequestDm={topic.kind === 'dm' ? undefined : beginDm}
    people={people.filter(p => eligible(p, topic))}
    onRemove={id => update(t => t.admin === actor && id !== actor ? removeMember(t, id, true) : t, { type: 'remove', data: { id } })}
    onAdd={id => update(t => t.admin === actor && eligible(people.find(p => p.id === id), t) ? join(t, id, true) : t, { type: 'add', data: { id } })} />;
  if (screen === 'vote' && topic) content = <Voting c={c} topic={topic} personId={actor} now={now} back={chat}
    onStart={() => topic.deleteRequest
      ? update(t => startKeepOpenVote(t, Date.now() + offset), { type: 'startKeepOpenVote' })
      : update(t => startBallot(t, Date.now() + offset), { type: 'startBallot' })}
    onVote={choice => update(t => castVote(t, actor, choice, Date.now() + offset), { type: 'vote', data: { choice } })} onExtend={adminExtend} />;
  if (screen === 'result' && topic) content = <Result c={c} topic={topic} back={topic.closed ? map : chat} />;
  if (!loaded && !fontError) return null;
  const primary = ['map', 'dms', 'conversations', 'profile'].includes(screen);
  const activeTab = screen === 'map' ? 'map' : screen;
  const selectTab = id => {
    if (id === 'map') setScreen('map');
    else if (id === 'dms' || id === 'conversations' || id === 'profile') setScreen(id);
  };
  return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom', 'left', 'right']}>
    <StatusBar animated barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />
    <NavigationBar style={dark ? 'dark' : 'light'} />
    <View style={{ flex: 1 }}>{content}{primary && <HomeNavigation c={c} active={activeTab} onSelect={selectTab} />}</View>
  </SafeAreaView></SafeAreaProvider>;
}
