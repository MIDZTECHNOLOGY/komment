import React, { useEffect, useRef, useState } from 'react';
import { Alert, StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import MapScreen from './src/MapScreen';
import { AuthFlow, Create, Created, Chat, Members, Outbox, Profile, Result, SettingsDetail, VerificationFlow, Voting, emptyDraft } from './src/Screens';
import { colors } from './src/ui';
import { CAMPUS, DAY, VOTE_TIME, PEOPLE, distance, eligible, seed, visibleTopics, join, removeMember, extend, startBallot, castVote, tick } from './src/model';
import { syncEnabled, useOnlineSync } from './src/syncClient';
import { randomId } from './src/syncIds';
import outboxTools from './src/outbox';

export default function App() {
  const [loaded, fontError] = useFonts({ Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });
  const deviceDark = useColorScheme() === 'dark';
  const [theme, setTheme] = useState('device');
  const dark = theme === 'device' ? deviceDark : theme === 'dark';
  const c = colors(dark);
  const [settings, setSettings] = useState({ auto: true, muted: false, volume: .65, notifications: true });
  const [storedTopics, setTopics] = useState(() => syncEnabled ? [] : seed());
  const [screen, setScreen] = useState('map');
  const [personId, setPersonId] = useState(null);
  const [verified, setVerified] = useState(['a', 'b']);
  const [authId, setAuthId] = useState('a');
  const [destination, setDestination] = useState('map');
  const [position, setPosition] = useState(CAMPUS);
  const [topicId, setTopicId] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [pending, setPending] = useState(null);
  const [verifyOrigin, setVerifyOrigin] = useState('create');
  const [detail, setDetail] = useState('');
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const ballotRef = useRef(false);
  const sync = useOnlineSync(snapshot => {
    setTopics(snapshot.topics);
    setVerified(snapshot.verified);
  }, personId);
  const person = PEOPLE.find(p => p.id === personId);
  const current = person ? { ...person, verified: verified.includes(person.id) } : null;
  const people = PEOPLE.map(p => ({ ...p, verified: verified.includes(p.id) }));
  const actor = personId || (syncEnabled ? sync.guestId : 'guest');
  const topics = syncEnabled ? outboxTools.mergeOutbox(storedTopics, sync.outbox, actor) : storedTopics;
  const myOutbox = sync.outbox.filter(item => item.action.actor === actor);
  const topic = topics.find(t => t.id === topicId);
  const map = () => setScreen('map');
  const chat = () => setScreen('chat');
  const create = () => { if (personId) { setDraft(emptyDraft()); setScreen('create'); } else signIn('create'); };
  const signIn = dest => { setDestination(dest); setScreen('signin'); };

  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now() + offset;
      setNow(time);
      if (!syncEnabled) setTopics(old => old.map(t => tick(t, time)));
    }, 1000);
    return () => clearInterval(timer);
  }, [offset]);
  useEffect(() => {
    if (screen === 'vote' && ballotRef.current && topic && !topic.ballot && topic.lastResult?.outcome !== 'tie')
      setScreen('result');
    ballotRef.current = screen === 'vote' && Boolean(topic?.ballot);
  }, [screen, topic?.ballot, topic?.lastResult]);

  const perform = async (action, local) => {
    if (!syncEnabled) { local(); return true; }
    const result = await sync.send({ ...action, actor, position });
    if (!result.ok) {
      const imageMissing = action.type === 'send' && action.data?.imageId && /image not found/i.test(result.error || '');
      Alert.alert(imageMissing ? 'Image' : 'Demo sync', imageMissing
        ? 'The demo service cannot find the uploaded image. Restart the Komment sync service and try again.'
        : result.error === 'Network request failed' ? 'Cannot reach the demo server.' : result.error);
      return false;
    }
    return true;
  };
  const update = (fn, action) => perform({ ...action, topicId }, () => setTopics(old => old.map(t => t.id === topicId ? fn(t) : t)));
  const open = async id => {
    const t = visibleTopics(topics, current, position, now).find(x => x.id === id);
    if (!t) return;
    if (t.removed?.includes(actor)) { Alert.alert('Membership removed', 'The admin must add you again before you can join.'); return; }
    const ok = t.members.includes(actor) || await perform({ type: 'join', topicId: id }, () => setTopics(old => old.map(x => x.id === id ? join(x, actor) : x)));
    if (ok) { setTopicId(id); chat(); }
  };
  const commit = async data => {
    const id = 'topic-' + randomId();
    const time = Date.now() + offset;
    const place = topics.find(t => !t.closed && distance(t.point, data.point) <= 20);
    const created = { ...data, id, point: place ? place.point : data.point, placeId: place ? place.placeId : id,
      members: [actor], admin: actor, cycle: 0, expiresAt: time + DAY, ballot: null, ballotUsed: false,
      closed: false, updatedAt: time, messages: [] };
    const ok = await perform({ type: 'create', data: { ...data, id } }, () => setTopics(old => [...old, created]));
    if (ok) { setTopicId(id); setPending(null); setDraft(emptyDraft()); setScreen('created'); }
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
  const leave = async () => { if (await update(t => removeMember(t, actor), { type: 'leave' })) map(); };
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
    setOffset(old => old + delta); setNow(time); setTopics(old => old.map(t => tick(t, time)));
  };
  const verifyBack = () => {
    if (screen === 'verifyCapture' || screen === 'verifyFailed') setScreen('verifyDocs');
    else if (screen === 'verifyDocs') setScreen('verifyIntro');
    else { setPending(null); setScreen(verifyOrigin); }
  };
  let content;
  if (screen === 'map') content = <MapScreen c={c} topics={visibleTopics(topics, current, position, now)} position={position}
    now={now} playback={settings} syncStatus={sync.status} outboxCount={myOutbox.length}
    onOutbox={() => setScreen('outbox')} onProfile={() => setScreen('profile')} onCreate={create} onOpen={open} onLocate={locate} />;
  if (screen === 'outbox') content = <Outbox c={c} items={myOutbox} topics={storedTopics} back={map}
    onRetry={sync.retry} onDiscard={id => { if (!sync.discard(id)) Alert.alert('Outbox', 'Could not update the saved outbox.'); }} />;
  if (['signin', 'signup', 'code', 'signedIn'].includes(screen)) content = <AuthFlow c={c} mode={screen}
    back={() => screen === 'code' || screen === 'signup' ? setScreen('signin') : map()}
    onMode={setScreen} onBegin={id => { setAuthId(id); setScreen('code'); }}
    onComplete={() => { setPersonId(authId); setScreen('signedIn'); }}
    onContinue={() => setScreen(screen === 'signedIn' ? destination : 'map')} person={PEOPLE.find(p => p.id === authId)} />;
  if (screen === 'create' || screen === 'verifyPrompt') content = <Create c={c} back={map} draft={draft} setDraft={setDraft} onPublish={publish} />;
  if (screen === 'created' && topic) content = <Created c={c} topic={topic} onChat={chat} onMap={map} />;
  if (screen.startsWith('verify')) content = <>
    {screen === 'verifyPrompt' && <Create c={c} back={map} draft={draft} setDraft={setDraft} onPublish={publish} />}
    <VerificationFlow c={c} mode={screen} draft={pending} back={verifyBack} onMode={setScreen}
      onPromptCancel={verifyBack} onVerified={async () => {
        if (await perform({ type: 'verify' }, () => setVerified(old => [...new Set([...old, personId])]))) setScreen('verifySuccess');
      }}
      onReturn={() => { if (pending && verifyOrigin === 'create') commit(pending); else setScreen('profile'); }} />
  </>;
  if (screen === 'profile') content = <Profile c={c} back={map} person={current} theme={theme} settings={settings}
    onDetail={d => { setDetail(d); setScreen('detail'); }} onSignIn={() => signIn('map')}
    onSignOut={() => { setPersonId(null); map(); }}
    onVerify={() => {
      if (current?.verified) { setDetail('Identity verification'); setScreen('detail'); }
      else { setPending(null); setVerifyOrigin('profile'); setScreen('verifyIntro'); }
    }} onAdvance={advance} />;
  if (screen === 'detail') content = <SettingsDetail c={c} detail={detail} back={() => setScreen('profile')} theme={theme} setTheme={setTheme}
    settings={settings} setSettings={setSettings} onReset={() => { setPosition(CAMPUS); map(); }} />;
  if (screen === 'chat' && topic) content = <Chat key={topic.id} c={c} topic={topic} personId={actor} back={map} onSend={send}
    syncStatus={sync.status} outboxCount={myOutbox.length} onOutbox={() => setScreen('outbox')}
    onMembers={() => setScreen('members')} onVote={() => setScreen('vote')} onLeave={leave} onExtend={adminExtend} />;
  if (screen === 'members' && topic) content = <Members c={c} topic={topic} personId={actor} back={chat} onLeave={leave}
    people={people.filter(p => eligible(p, topic))}
    onRemove={id => update(t => t.admin === actor && id !== actor ? removeMember(t, id, true) : t, { type: 'remove', data: { id } })}
    onAdd={id => update(t => t.admin === actor && eligible(people.find(p => p.id === id), t) ? join(t, id, true) : t, { type: 'add', data: { id } })} />;
  if (screen === 'vote' && topic) content = <Voting c={c} topic={topic} personId={actor} now={now} back={chat}
    onStart={() => update(t => startBallot(t, Date.now() + offset), { type: 'startBallot' })}
    onVote={choice => update(t => castVote(t, actor, choice, Date.now() + offset), { type: 'vote', data: { choice } })} onExtend={adminExtend} />;
  if (screen === 'result' && topic) content = <Result c={c} topic={topic} back={topic.closed ? map : chat} />;
  if (!loaded && !fontError) return null;
  return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom', 'left', 'right']}>
    <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />{content}
  </SafeAreaView></SafeAreaProvider>;
}
