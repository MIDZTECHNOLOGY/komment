import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, ScrollView, StatusBar, TextInput, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationBar } from 'expo-navigation-bar';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { AppDialog, showAppAlert } from './src/AppDialog';
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import MapScreen from './src/MapScreen';
import { AuthFlow, AgeEligibilityScreen, WelcomeScreen, LoadingScreen, Create, Created, Chat, Members, Profile, WebProfilePane, Result, SettingsDetail, VerificationFlow, Voting, emptyDraft } from './src/Screens';
import { Action, Chip, colors, Icon, T } from './src/ui';
import { CAMPUS, DAY, VOTE_TIME, INTERNET_RADIUS_METERS, CREATE_RADIUS_METERS, PEOPLE, distance, eligible, seed, visibleTopics, join, requestJoin, createDmRequest, resolveDmRequest, reactToMessage, resolveJoinRequest, removeMember, extend, startBallot, requestDeletion, startKeepOpenVote, castVote, tick } from './src/model';
import { syncEnabled, useOnlineSync } from './src/syncClient';
import { randomId } from './src/syncIds';
import contentFilter from './src/contentFilter';
import moderationPolicy from './src/moderationPolicy';
import outboxTools from './src/outbox';
import mentionTools from './src/mentions';
import { loadChatReadPositions, saveChatReadPositions } from './src/chatReadStore';
import { loadAccountId, saveAccountId, loadAgeEligibility, saveAgeEligibility, clearAgeEligibility } from './src/accountStore';
import { loadProfiles, saveProfiles } from './src/profileStore';
import onlineStateTools from './src/onlineState';
import { HomeNavigation, ConversationListScreen, DmInboxScreen, DmRequestComposeScreen, DmPendingScreen } from './src/PrimaryScreens';
import { countUnreadConversations } from './src/unreadMessages';
import { BackNavigation, Note, Sheet, Wrap } from './src/layout';

const COMMUNITY_RULES_VERSION = '2027-01-02-v2';
const DEMO_SAFETY_CONTACT = 'support-demo@example.com';
const DEMO_CHILD_SAFETY_CONTACT = 'child-safety-demo@example.com';
const DEMO_ACCOUNT_DELETION_CONTACT = 'account-deletion-demo@example.com';
const DEMO_PRIVACY_CONTACT = 'privacy-demo@example.com';
const SAFETY_CONTACT = process.env.EXPO_PUBLIC_SAFETY_CONTACT?.trim() || DEMO_SAFETY_CONTACT;
const CHILD_SAFETY_CONTACT = process.env.EXPO_PUBLIC_CHILD_SAFETY_CONTACT?.trim() || DEMO_CHILD_SAFETY_CONTACT;
const ACCOUNT_DELETION_CONTACT = process.env.EXPO_PUBLIC_ACCOUNT_DELETION_CONTACT?.trim() || DEMO_ACCOUNT_DELETION_CONTACT;
const ACCOUNT_DELETION_URL = process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL?.trim() || '';
const PRIVACY_CONTACT = process.env.EXPO_PUBLIC_PRIVACY_CONTACT?.trim() || DEMO_PRIVACY_CONTACT;
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || '';
const SAFETY_CONTACT_IS_DEMO = !process.env.EXPO_PUBLIC_SAFETY_CONTACT?.trim();
const CHILD_SAFETY_CONTACT_IS_DEMO = !process.env.EXPO_PUBLIC_CHILD_SAFETY_CONTACT?.trim();
const ACCOUNT_DELETION_CONTACT_IS_DEMO = !process.env.EXPO_PUBLIC_ACCOUNT_DELETION_CONTACT?.trim() || ACCOUNT_DELETION_CONTACT === DEMO_ACCOUNT_DELETION_CONTACT;
const PRIVACY_CONTACT_IS_DEMO = !process.env.EXPO_PUBLIC_PRIVACY_CONTACT?.trim() || PRIVACY_CONTACT === DEMO_PRIVACY_CONTACT;
const { inspectTextContent } = contentFilter;

function publicAccountDeletionUrl() {
  if (ACCOUNT_DELETION_URL) return ACCOUNT_DELETION_URL;
  const origin = Platform.OS === 'web' ? globalThis.location?.origin : (() => {
    try { return new URL(process.env.EXPO_PUBLIC_KOMMENT_API_URL || '').origin; } catch { return ''; }
  })();
  if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return '';
  return new URL('/account-deletion', origin).toString();
}

function publicPrivacyUrl() {
  if (PRIVACY_URL) return PRIVACY_URL;
  const origin = Platform.OS === 'web' ? globalThis.location?.origin : (() => {
    try { return new URL(process.env.EXPO_PUBLIC_KOMMENT_API_URL || '').origin; } catch { return ''; }
  })();
  if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return '';
  return new URL('/privacy', origin).toString();
}

const WEB_SETTING_ITEMS = [
  ['Appearance', 'contrast', 'Theme for map and chats'],
  ['Voice playback', 'volume-medium', 'Voice note preferences'],
  ['Notifications', 'notifications', 'Message notifications'],
  ['Location & privacy', 'location', 'Nearby discovery and location'],
  ['Support', 'help-circle-outline', 'Help, reports and appeals'],
  ['Account deletion', 'trash-outline', 'Privacy and safety'],
  ['Account details', 'person', 'Private account information'],
  ['Blocked users', 'ban', 'Privacy and safety'],
  ['Report history', 'flag', 'Privacy and safety'],
  ['Community rules', 'document-text-outline', 'Privacy and safety'],
  ['Child safety standards', 'shield-checkmark', 'Privacy and safety'],
  ['Safety contact', 'mail', 'Privacy and safety'],
  ['Moderator access', 'shield-checkmark', 'Privacy and safety'],
  ['Appeal history', 'receipt', 'Privacy and safety'],
  ['Privacy information', 'lock-closed', 'Privacy and safety'],
];

function WebSettingsRail({ c, person, selected, onSelect, isModerator = false, accountRestricted = false }) {
  const [query, setQuery] = useState('');
  const items = [...WEB_SETTING_ITEMS,
    ...(accountRestricted ? [['Appeal posting restriction', 'document-text', 'Privacy and safety']] : []),
    ...(isModerator ? [['Moderation queue', 'shield-checkmark', 'Privacy and safety']] : [])];
  const filtered = items.filter(([label, , group]) => `${label} ${group}`.toLowerCase().includes(query.trim().toLowerCase()));
  const openProfile = selected === 'Profile';
  return <View style={{ width: 320, flexShrink: 0, minHeight: 0, backgroundColor: c.bg, borderRightWidth: 1, borderRightColor: c.line }}>
    <View style={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 14, gap: 14 }}>
      <T c={c} size={23} weight="bold">Settings</T>
      <View style={{ height: 44, borderRadius: 24, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14 }}>
        <Icon name="search" size={18} color={c.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search settings" placeholderTextColor={c.muted}
          style={{ flex: 1, color: c.text, padding: 0, fontFamily: 'Poppins_400Regular', fontSize: 13 }} />
      </View>
    </View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 22, gap: 5 }}>
      {!query.trim() && <>
        <Pressable onPress={() => onSelect('Profile')} style={{ minHeight: 82, borderRadius: 16, padding: 12, backgroundColor: openProfile ? c.soft : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="person" color="#fff" size={22} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T c={c} weight="medium">{person ? 'Komment Member' : 'Browsing as a guest'}</T>
            <T c={c} size={12} color={c.muted}>{person ? 'Profile and account' : 'Join nearby PG conversations'}</T>
          </View>
        </Pressable>
        <T c={c} size={12} weight="medium" color={c.muted} style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 5 }}>PREFERENCES</T>
      </>}
      {filtered.map(([label, icon, group]) => {
        const active = selected === label;
        return <Pressable key={label} onPress={() => onSelect(label)} style={{ minHeight: 56, borderRadius: 13, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: active ? c.soft : 'transparent' }}>
          <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={17} color={c.primary} /></View>
          <View style={{ flex: 1 }}><T c={c} size={13} weight="medium">{label}</T><T c={c} size={11} color={c.muted}>{group}</T></View>
          <Icon name="chevron-forward" size={16} color={c.muted} />
        </Pressable>;
      })}
      {!!query.trim() && filtered.length === 0 && <T c={c} size={13} color={c.muted} style={{ padding: 14 }}>No settings found</T>}
    </ScrollView>
  </View>;
}

function WebSettingsScrollbarStyles() {
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const style = document.createElement('style');
    document.body.classList.add('web-settings-mode');
    style.textContent = `body.web-settings-mode, body.web-settings-mode * { scrollbar-width: thin !important; scrollbar-color: #625a70 transparent !important; }
      body.web-settings-mode::-webkit-scrollbar, body.web-settings-mode *::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
      body.web-settings-mode::-webkit-scrollbar-track, body.web-settings-mode *::-webkit-scrollbar-track { background: transparent !important; }
      body.web-settings-mode::-webkit-scrollbar-thumb, body.web-settings-mode *::-webkit-scrollbar-thumb { background: #625a70 !important; border-radius: 8px !important; }
      body.web-settings-mode::-webkit-scrollbar-button, body.web-settings-mode *::-webkit-scrollbar-button,
      body.web-settings-mode::-webkit-scrollbar-button:single-button { display: none !important; width: 0 !important; height: 0 !important; }
      body.web-settings-mode::-webkit-scrollbar-corner { background: transparent !important; }`;
    document.head.appendChild(style);
    return () => { style.remove(); document.body.classList.remove('web-settings-mode'); };
  }, []);
  return null;
}

export default function App() {
  const { width: windowWidth } = useWindowDimensions();
  const [loaded, fontError] = useFonts({ Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });
  const deviceDark = useColorScheme() === 'dark';
  const [theme, setTheme] = useState('device');
  const dark = theme === 'device' ? deviceDark : theme === 'dark';
  const c = useMemo(() => colors(dark), [dark]);
  const [settings, setSettings] = useState({ auto: true, muted: false, volume: .65, notifications: true });
  const [storedTopics, setTopics] = useState(() => syncEnabled ? [] : seed());
  const [screen, setScreen] = useState(() => {
    const ageStatus = loadAgeEligibility();
    if (ageStatus === 'blocked') return 'ageBlocked';
    if (ageStatus !== 'eligible') return 'ageGate';
    return loadAccountId() ? 'map' : 'welcome';
  });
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
  const [dmFolder, setDmFolder] = useState('inbox');
  const [dmSelectedId, setDmSelectedId] = useState(null);
  const [chatReadPositions, setChatReadPositions] = useState(() => loadChatReadPositions());
  const [pendingJoinRequest, setPendingJoinRequest] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [pending, setPending] = useState(null);
  const [verifyOrigin, setVerifyOrigin] = useState('create');
  const [detail, setDetail] = useState('');
  const [webSelectedSetting, setWebSelectedSetting] = useState(null);
  const [profiles, setProfiles] = useState(() => loadProfiles());
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [rulesPromptOpen, setRulesPromptOpen] = useState(false);
  const [reportDraft, setReportDraft] = useState(null);
  const [reportReason, setReportReason] = useState('other');
  const [reportDetails, setReportDetails] = useState('');
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [reportHistory, setReportHistory] = useState([]);
  const [appealHistory, setAppealHistory] = useState([]);
  const [moderationQueue, setModerationQueue] = useState([]);
  const [localReports, setLocalReports] = useState([]);
  const [localAppeals, setLocalAppeals] = useState([]);
  const [localAcceptedActors, setLocalAcceptedActors] = useState([]);
  const [localRestrictedActors, setLocalRestrictedActors] = useState([]);
  const [localBlockMap, setLocalBlockMap] = useState({});
  const [isModerator, setIsModerator] = useState(false);
  const [moderatorId, setModeratorId] = useState(null);
  const [moderatorAuth, setModeratorAuth] = useState(null);
  const [accountRestricted, setAccountRestricted] = useState(false);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const ballotRef = useRef(false);
  const seenDeletionRequests = useRef(new Set());
  const conversationReturn = useRef('map');
  const createOrigin = useRef('map');
  const authOrigin = useRef('map');
  const voteOrigin = useRef('chat');
  const dmOrigin = useRef('chat');
  const dmChatReturn = useRef({ screen: 'dms', topicId: null });
  const pageBackHandlers = useRef(new Map());
  const backNavigation = React.useMemo(() => ({ register: callback => {
    const key = Symbol();
    pageBackHandlers.current.set(key, callback);
    return () => { pageBackHandlers.current.delete(key); };
  } }), []);
  const sync = useOnlineSync(snapshot => {
    setTopics(snapshot.topics);
    setVerified(snapshot.verified);
    if (snapshot.profiles) setProfiles(snapshot.profiles);
    if (snapshot.readPositions) setChatReadPositions(previous => ({ ...previous, ...snapshot.readPositions }));
    setRulesAccepted(snapshot.rulesAccepted === true);
    setBlockedUsers(Array.isArray(snapshot.blockedUsers) ? snapshot.blockedUsers : []);
    setReportHistory(Array.isArray(snapshot.reportHistory) ? snapshot.reportHistory : []);
    setAppealHistory(Array.isArray(snapshot.appealHistory) ? snapshot.appealHistory : []);
    setModerationQueue(Array.isArray(snapshot.moderationQueue) ? snapshot.moderationQueue : []);
    setIsModerator(snapshot.isModerator === true);
    setModeratorId(snapshot.moderatorId || null);
    setAccountRestricted(snapshot.accountRestricted === true);
  }, personId, moderatorAuth);
  const person = PEOPLE.find(p => p.id === personId);
  const current = useMemo(() => person ? { ...person, verified: verified.includes(person.id) } : null, [person, verified]);
  const people = useMemo(() => PEOPLE.map(p => ({ ...p, verified: verified.includes(p.id) })), [verified]);
  const actor = personId || sync.guestId;
  const ownProfile = profiles[actor] || { visibility: 'private' };
  const profilePhoto = ownProfile.photoUri || null;
  const topics = useMemo(() => {
    const source = syncEnabled ? outboxTools.mergeOutbox(storedTopics, sync.outbox, actor) : storedTopics;
    return source.filter(item => {
      if (item.kind !== 'dm') return true;
      const peer = item.requester === actor ? item.recipient : item.requester;
      return !blockedUsers.includes(peer) && !(localBlockMap[peer] || []).includes(actor);
    });
  }, [storedTopics, sync.outbox, actor, blockedUsers, localBlockMap]);
  const acceptedDmPeerIds = topics.filter(item => item.kind === 'dm' && item.dmStatus === 'active' && item.members.includes(actor))
    .map(item => item.requester === actor ? item.recipient : item.requester);
  const visible = useMemo(() => visibleTopics(topics, current, position, now), [topics, current, position, now]);
  const topic = topics.find(t => t.id === topicId);
  const unreadDms = countUnreadConversations(topics.filter(item => item.kind === 'dm' && (
    (item.dmStatus === 'active' && item.members.includes(actor)) ||
    (item.dmStatus === 'pending' && (item.requester === actor || item.recipient === actor)))), actor, chatReadPositions, blockedUsers);
  const unreadConversations = countUnreadConversations(
    visible.filter(item => item.kind !== 'dm' && item.members.includes(actor)), actor, chatReadPositions, blockedUsers);
  const rememberChatReadPosition = (id, position) => {
    const key = `${actor}:${id}`;
    if (!position?.messageId || chatReadPositions[key]?.messageId === position.messageId) return;
    setChatReadPositions(previous => previous[key]?.messageId === position.messageId
      ? previous : { ...previous, [key]: position });
    if (syncEnabled) void sync.send({ type: 'markRead', actor, topicId: id, data: { messageId: position.messageId } });
  };
  const markDmRequestsRead = requests => {
    for (const request of requests) {
      const latest = request.messages?.at(-1);
      if (latest) rememberChatReadPosition(request.id, { messageId: latest.id });
    }
  };
  const map = () => setScreen('map');
  const chat = () => setScreen('chat');
  const editProfilePhoto = async () => {
    if (!rulesAccepted) { requestRulesAcceptance(); return; }
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          showAppAlert('Photo access needed', 'Allow photo library access to choose a profile picture.');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: .85 });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const image = result.assets[0];
        let patch = {};
        if (syncEnabled) {
          const upload = await sync.uploadImage(image.uri, image.mimeType || null);
          if (!upload.ok) { showAppAlert('Profile picture', upload.error); return; }
          patch = { photoId: upload.imageId };
        }
        await saveOwnProfile(patch, { ...patch, photoUri: image.uri });
      }
    } catch {
      showAppAlert('Could not open photos', 'Please try choosing your profile picture again.');
    }
  };
  const create = () => { createOrigin.current = screen; if (personId) { setDraft(emptyDraft()); setScreen('create'); } else signIn('create'); };
  const signIn = dest => { authOrigin.current = screen; setDestination(dest); setScreen('signin'); };
  const requestRulesAcceptance = () => { setRulesPromptOpen(true); return false; };
  const acceptCommunityRules = async () => {
    const accepted = await perform({ type: 'acceptRules', data: { version: COMMUNITY_RULES_VERSION } }, () => {
      setLocalAcceptedActors(previous => previous.includes(actor) ? previous : [...previous, actor]);
      setRulesAccepted(true);
    });
    if (accepted) { setRulesAccepted(true); setRulesPromptOpen(false); }
    return accepted;
  };
  const reportContent = async (target, reason, details = '') => {
    const reportTopic = target.topicId ? topics.find(item => item.id === target.topicId) : null;
    const reportedMessage = target.targetType === 'message'
      ? reportTopic?.messages?.find(message => message.id === target.targetId) : null;
    const contextualMessage = target.targetType === 'user' && reportTopic?.kind === 'dm' ? reportTopic.messages?.[0] : null;
    const targetPreview = reportedMessage
      ? (reportedMessage.text?.trim() || (reportedMessage.voiceId || reportedMessage.uri ? 'Voice note' : reportedMessage.imageId || reportedMessage.imageUri ? 'Image attachment' : 'Message')).slice(0, 400)
      : target.targetType === 'conversation' ? reportTopic?.title
        : contextualMessage?.text?.trim()?.slice(0, 400);
    const childSafety = reason === 'child-safety';
    const report = { id: 'report-' + randomId(), ...target, reason, details: String(details || '').trim().slice(0, 500),
      priority: childSafety ? 'urgent' : 'standard', triageStatus: childSafety ? 'urgent-review' : 'new',
      ...(reportedMessage ? { targetAuthor: reportedMessage.author } : {}),
      ...(targetPreview ? { targetPreview } : {}), ...(reportTopic?.title ? { conversationTitle: reportTopic.title } : {}) };
    const ok = await perform({ type: 'report', data: report }, () => {
      const createdAt = Date.now() + offset;
      const saved = { ...report, ...moderationPolicy.reportSchedule(reason, createdAt), reporter: actor,
        createdAt, status: 'open', actions: [] };
      setLocalReports(previous => [...previous, saved]);
      setReportHistory(previous => [...previous, saved]);
      if (actor === 'a') setModerationQueue(previous => [...previous, saved]);
    });
    if (ok) showAppAlert(childSafety ? 'Child safety report received' : 'Report received', childSafety
      ? `This report is marked urgent. Demo target: review within ${moderationPolicy.DEMO_RESPONSE_TARGETS.childSafetyReportHours} hour. The pilot is not continuously staffed, so this is not a live response promise. If someone is in immediate danger, contact local emergency services.`
      : `Demo target: initial review within ${moderationPolicy.DEMO_RESPONSE_TARGETS.otherReportHours} hours. This is not a live response promise. You can see the report status in Report history.`);
    return ok;
  };
  const reportIncomingDm = (dm, reason, details = '') =>
    reportContent({ targetType: 'user', targetId: dm.requester, topicId: dm.id }, reason, details);
  const reportMemberUser = (userId, id = topicId) => {
    setReportDraft({ targetType: 'user', targetId: userId, topicId: id });
    setReportReason('other'); setReportDetails('');
  };
  const blockMemberUser = userId => showAppAlert('Block this participant?', 'They cannot send private requests or messages, and their group posts will appear as “Message hidden” for you.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Block', style: 'destructive', onPress: () => { void changeBlock(userId, true); } },
  ]);
  const blockIncomingDm = dm => showAppAlert('Block this account?', 'They will not be able to contact you privately, and their group posts will be hidden for you.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Block', style: 'destructive', onPress: () => { void changeBlock(dm.requester, true); } },
  ]);
  const changeBlock = async (userId, blocked) => {
    if (!userId || userId === actor) return false;
    return perform({ type: blocked ? 'blockUser' : 'unblockUser', data: { userId } }, () => {
      setLocalBlockMap(previous => {
        const current = previous[actor] || [];
        const next = blocked ? [...new Set([...current, userId])] : current.filter(id => id !== userId);
        return { ...previous, [actor]: next };
      });
      setBlockedUsers(previous => blocked ? [...new Set([...previous, userId])] : previous.filter(id => id !== userId));
    });
  };
  const reviewReport = async (reportId, outcome) => perform({ type: 'resolveReport', data: { reportId, outcome } }, () => {
    const report = localReports.find(item => item.id === reportId);
    const reviewerId = moderatorId || moderationPolicy.DEMO_REVIEWERS[0].id;
    if (outcome === 'remove-content' && report?.topicId) setTopics(previous => previous.flatMap(item => {
      if (report.targetType === 'conversation' && item.id === report.topicId) return [];
      if (report.targetType === 'message' && item.id === report.topicId)
        return [{ ...item, messages: item.messages.filter(message => message.id !== report.targetId) }];
      return [item];
    }));
    if (outcome === 'restrict-user' && report) {
      const targetId = report.targetType === 'user' ? report.targetId
        : storedTopics.find(item => item.id === report.topicId)?.messages?.find(message => message.id === report.targetId)?.author;
      if (targetId) setLocalRestrictedActors(previous => previous.includes(targetId) ? previous : [...previous, targetId]);
      if (targetId === actor) setAccountRestricted(true);
    }
    const updateReports = previous => previous.map(item => item.id === reportId ? { ...item,
      status: outcome === 'dismiss' ? 'dismissed' : 'actioned', reviewedAt: Date.now() + offset,
      triageStatus: 'resolved', reviewTargetMet: Date.now() + offset <= (item.reviewDueAt || (item.createdAt + (item.responseTargetHours || moderationPolicy.reportTargetHours(item.reason)) * moderationPolicy.HOUR_MS)),
      reviewedBy: reviewerId,
      actions: [...(item.actions || []), { outcome, reviewedBy: reviewerId, createdAt: Date.now() + offset }] } : item);
    setLocalReports(updateReports);
    setModerationQueue(updateReports);
    setReportHistory(updateReports);
  });
  const submitAppeal = async details => {
    const appeal = { id: 'appeal-' + randomId(), details: String(details || '').trim().slice(0, 500) };
    const ok = await perform({ type: 'appealRestriction', data: appeal }, () => {
      const createdAt = Date.now() + offset;
      const saved = { ...appeal, ...moderationPolicy.appealSchedule(createdAt), actor, createdAt, status: 'open', actions: [] };
      setLocalAppeals(previous => [...previous, saved]);
      setAppealHistory(previous => [...previous, saved]);
      if (actor === 'a') setModerationQueue(previous => [...previous, { ...saved, queueType: 'appeal' }]);
    });
    if (ok) showAppAlert('Appeal sent', `Demo target: initial appeal review within ${moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours} hours. This is not a live response promise. Your posting restriction remains active during review.`);
    return ok;
  };
  const reviewAppeal = async (appealId, outcome) => perform({ type: 'resolveAppeal', data: { appealId, outcome } }, () => {
    const reviewerId = moderatorId || moderationPolicy.DEMO_REVIEWERS[0].id;
    const updateAppeals = previous => previous.map(item => item.id === appealId ? { ...item,
      status: outcome === 'restore' ? 'restored' : 'upheld', triageStatus: 'resolved', reviewedAt: Date.now() + offset,
      reviewTargetMet: Date.now() + offset <= (item.reviewDueAt || (item.createdAt + (item.responseTargetHours || moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours) * moderationPolicy.HOUR_MS)),
      reviewedBy: reviewerId,
      actions: [...(item.actions || []), { outcome, reviewedBy: reviewerId, createdAt: Date.now() + offset }] } : item);
    const appeal = localAppeals.find(item => item.id === appealId);
    if (outcome === 'restore' && appeal) {
      setLocalRestrictedActors(previous => previous.filter(id => id !== appeal.actor));
      if (appeal.actor === actor) setAccountRestricted(false);
    }
    setLocalAppeals(updateAppeals);
    setModerationQueue(updateAppeals);
    setAppealHistory(updateAppeals);
  });
  const openPublicAccountDeletion = async () => {
    const url = publicAccountDeletionUrl();
    if (!url) {
      showAppAlert('Public request page unavailable', 'Set EXPO_PUBLIC_ACCOUNT_DELETION_URL to the public account-deletion page before using this link.');
      return;
    }
    try { await Linking.openURL(url); }
    catch { showAppAlert('Could not open the request page', 'Open the public account-deletion page in a web browser.'); }
  };
  const openPublicPrivacy = async () => {
    const url = publicPrivacyUrl();
    if (!url) {
      showAppAlert('Public privacy page unavailable', 'The /privacy page is served by the Netlify site. Deploy it before launch or set EXPO_PUBLIC_PRIVACY_URL for native builds.');
      return;
    }
    try { await Linking.openURL(url); }
    catch { showAppAlert('Could not open the privacy page', 'Open the public privacy page in a web browser.'); }
  };
  const deleteCurrentAccount = () => showAppAlert(personId ? 'Delete this account?' : 'Delete guest data?',
    personId
      ? 'This permanently removes this pilot account’s profile, messages, private chats, membership, and linked app records, including the local age-eligibility result. You will be signed out.'
      : 'This permanently removes this guest session’s messages, memberships, private chats, linked app records, and local age-eligibility result. The app will create a fresh guest session afterward.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Review deletion', onPress: () => showAppAlert('Confirm permanent deletion',
        'Active account or guest-session data will be removed. The pilot has no configured legal-retention exception, processing window for external requests, or backup-expiry schedule; these must be decided and published before launch.', [
          { text: 'Cancel', style: 'cancel' },
          { text: personId ? 'Delete account' : 'Delete guest data', style: 'destructive', onPress: async () => {
            const deletedActor = actor;
            const deleteLocalState = () => {
              const localState = {
                revision: 0, topics: storedTopics, verified, profiles, readPositions: chatReadPositions,
                ruleAcceptances: Object.fromEntries(localAcceptedActors.map(id => [id, { version: COMMUNITY_RULES_VERSION }])),
                blocks: localBlockMap, reports: localReports, appeals: localAppeals,
                restrictedUsers: Object.fromEntries(localRestrictedActors.map(id => [id, true])),
              };
              const next = onlineStateTools.applyAction(localState, { type: 'deleteAccount', actor: deletedActor }, Date.now() + offset);
              setTopics(next.topics);
              setVerified(next.verified);
              setProfiles(next.profiles);
              setChatReadPositions(next.readPositions);
              setLocalAcceptedActors(Object.keys(next.ruleAcceptances || {}));
              setLocalRestrictedActors(Object.keys(next.restrictedUsers || {}));
              setLocalBlockMap(next.blocks || {});
              setLocalReports(next.reports || []);
              setLocalAppeals(next.appeals || []);
            };
            const ok = await perform({ type: 'deleteAccount' }, deleteLocalState);
            if (!ok) return;
            const remainingProfiles = { ...profiles };
            delete remainingProfiles[deletedActor];
            const remainingReadPositions = Object.fromEntries(Object.entries(chatReadPositions)
              .filter(([key]) => !key.startsWith(deletedActor + ':')));
            const cacheCleared = sync.clearAccountData(deletedActor);
            const accountCleared = saveAccountId(null);
            const ageEligibilityCleared = clearAgeEligibility();
            saveProfiles(remainingProfiles);
            saveChatReadPositions(remainingReadPositions);
            setProfiles(remainingProfiles);
            setChatReadPositions(remainingReadPositions);
            setPersonId(null);
            setModeratorAuth(null); setModeratorId(null); setIsModerator(false);
            setRulesAccepted(false); setBlockedUsers([]); setReportHistory([]); setAppealHistory([]);
            setModerationQueue([]); setAccountRestricted(false); setTopicId(null); setDmSelectedId(null);
            setPendingDmRecipient(null); setPendingJoinRequest(null); setWebSelectedSetting(null);
            setScreen('ageGate');
            showAppAlert(accountCleared && cacheCleared && ageEligibilityCleared ? (personId ? 'Account deleted' : 'Guest data deleted') : 'Data deleted from the pilot service',
              accountCleared && cacheCleared && ageEligibilityCleared
                ? personId ? 'The active pilot account data was removed. This device was signed out and will ask for age eligibility again.' : 'The guest session data was removed. This device will ask for age eligibility again.'
                : 'The data was removed from the pilot service, but this device could not clear every saved item. Clear the app’s local storage before using it again.');
          } },
        ]) },
    ]);
  const submitReportForMessage = (target, reason, details) => reportContent({ ...target, topicId: target.topicId || topicId }, reason, details);

  useEffect(() => {
    const refreshInterval = !syncEnabled || ['chat', 'vote', 'result'].includes(screen) ? 1000 : 15000;
    const timer = setInterval(() => {
      const time = Date.now() + offset;
      setNow(time);
      if (!syncEnabled) setTopics(old => old.map(t => tick(t, time)).filter(Boolean));
    }, refreshInterval);
    return () => clearInterval(timer);
  }, [offset, screen]);
  useEffect(() => {
    if (screen !== 'dm-pending' || topic?.kind !== 'dm' || topic.dmStatus !== 'active' || topic.requester !== actor) return;
    setDmFolder('inbox');
    setDmSelectedId(topic.id);
    setScreen('chat');
  }, [screen, topic?.id, topic?.kind, topic?.dmStatus, topic?.requester, actor]);
  useEffect(() => {
    try { saveChatReadPositions(chatReadPositions); } catch {}
  }, [chatReadPositions]);
  useEffect(() => {
    if (!syncEnabled) return;
    setProfiles(previous => ({ [actor]: previous[actor] || loadProfiles()[actor] || { visibility: 'private' } }));
  }, [actor]);
  useEffect(() => { if (!syncEnabled) setIsModerator(personId === 'a'); }, [personId]);
  useEffect(() => {
    if (syncEnabled) return;
    setRulesAccepted(localAcceptedActors.includes(actor));
    setAccountRestricted(localRestrictedActors.includes(actor));
    setBlockedUsers(localBlockMap[actor] || []);
    setReportHistory(localReports.filter(report => report.reporter === actor));
    setAppealHistory(localAppeals.filter(appeal => appeal.actor === actor));
    setModerationQueue(actor === 'a' ? [
      ...localReports.map(report => ({ ...report, queueType: 'report' })),
      ...localAppeals.map(appeal => ({ ...appeal, queueType: 'appeal' })),
    ] : []);
  }, [actor, localAcceptedActors, localRestrictedActors, localBlockMap, localReports, localAppeals, isModerator]);
  useEffect(() => {
    saveProfiles(syncEnabled ? { [actor]: profiles[actor] || { visibility: 'private' } } : profiles);
  }, [profiles, actor]);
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
      const latest = requestedTopic.messages?.at(-1);
      if (latest) rememberChatReadPosition(requestedTopic.id, { messageId: latest.id });
      setTopicId(requestedTopic.id);
      setPendingJoinRequest(null);
      setScreen('chat');
      showAppAlert('Join request approved', 'You can now join the conversation.');
    } else if (request?.status === 'denied') {
      setPendingJoinRequest(null);
      showAppAlert('Join request declined', 'The conversation admin declined your request.');
    }
  }, [pendingJoinRequest, storedTopics, actor]);
  useEffect(() => {
    for (const item of storedTopics) {
      if (!item.deleteRequest || item.admin === actor || !item.members.includes(actor)) continue;
      const key = item.id + ':' + item.deleteRequest.requestedAt;
      if (seenDeletionRequests.current.has(key)) continue;
      seenDeletionRequests.current.add(key);
      showAppAlert('Conversation scheduled for deletion', 'The admin scheduled deletion in 10 minutes. You can open the conversation and start a vote to keep it open.', [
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
    showAppAlert('Conversation deleted', 'The 10-minute deletion period ended without a majority vote to keep it open.');
  }, [topicId, storedTopics, screen]);

  const perform = async (action, local) => {
    if (!syncEnabled) { local(); return true; }
    const needsLocation = ['create', 'requestJoin', 'join'].includes(action.type);
    const result = await sync.send({ ...action, actor, ...(needsLocation ? { position } : {}) });
    if (!result.ok) {
      const imageMissing = action.type === 'send' && action.data?.imageId && /image not found/i.test(result.error || '');
      const staleDeletionService = ['deleteConversation', 'startKeepOpenVote'].includes(action.type) && /unknown action/i.test(result.error || '');
      showAppAlert(imageMissing ? 'Image' : staleDeletionService ? 'Restart Komment sync' : 'Demo sync', imageMissing
        ? 'The demo service cannot find the uploaded image. Restart the Komment sync service and try again.'
        : staleDeletionService ? 'The sync service was started before conversation deletion was added. Press Ctrl+C in its terminal, run npm.cmd run dev:sync again, then reload Expo Go.'
        : result.error === 'Network request failed' ? 'Cannot reach the demo server.' : result.error);
      return false;
    }
    return true;
  };
  const saveOwnProfile = async (remotePatch, localPatch = remotePatch) => {
    const ok = await perform({ type: 'profileUpdate', data: remotePatch }, () => setProfiles(previous => ({
      ...previous, [actor]: { visibility: 'private', ...(previous[actor] || {}), ...localPatch },
    })));
    if (ok && syncEnabled) setProfiles(previous => ({
      ...previous, [actor]: { visibility: 'private', ...(previous[actor] || {}), ...localPatch },
    }));
    return ok;
  };
  const toggleProfileVisibility = () => saveOwnProfile({ visibility: ownProfile.visibility === 'public' ? 'private' : 'public' });
  const update = (fn, action) => perform({ ...action, topicId }, () => setTopics(old => old.map(t => t.id === topicId ? fn(t) : t)));
  const open = async (id, returnTo = 'conversations') => {
    conversationReturn.current = returnTo;
    const t = visible.find(x => x.id === id);
    if (!t) return;
    if (t.removed?.includes(actor)) { showAppAlert('Access unavailable', 'You can’t rejoin or request access to this conversation again.'); return; }
    if (!t.members.includes(actor) && (!position || distance(position, t.point) > INTERNET_RADIUS_METERS)) {
      const existing = (t.joinRequests || []).find(item => item.actor === actor && item.status === 'pending');
      if (existing) {
        setPendingJoinRequest({ topicId: id, id: existing.id });
        showAppAlert('Join request pending', 'The conversation admin has your request and can review your age and location.');
        return;
      }
      if (!position) { showAppAlert('Location needed', 'Turn on location so the admin can review where you are requesting from.'); return; }
      const requestId = 'join-' + randomId();
      const requested = await perform({ type: 'requestJoin', topicId: id, data: { id: requestId } }, () => {
        const requester = person || { id: actor, age: null };
        setTopics(old => old.map(x => x.id === id ? requestJoin(x, requester, position, requestId, Date.now() + offset) : x));
      });
      if (requested) {
        setPendingJoinRequest({ topicId: id, id: requestId });
        showAppAlert('Join request sent', 'The conversation admin can review your age and approximate location. You will enter the conversation if they approve.');
      }
      return;
    }
    const wasMember = t.members.includes(actor);
    const ok = wasMember || await perform({ type: 'join', topicId: id }, () => setTopics(old => old.map(x => x.id === id ? join(x, actor) : x)));
    if (ok) {
      if (!wasMember && t.messages?.length) rememberChatReadPosition(id, { messageId: t.messages.at(-1).id });
      setTopicId(id); chat();
    }
  };
  const commit = async data => {
    if (!rulesAccepted) { requestRulesAcceptance(); return; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return; }
    const contentCheck = inspectTextContent([data.title, ...(Array.isArray(data.tags) ? data.tags : [])].join(' '));
    if (!contentCheck.allowed) { showAppAlert('Content filter', contentCheck.message); return; }
    if (!position || !data.point || distance(position, data.point) > CREATE_RADIUS_METERS) {
      showAppAlert('Outside your 1 km creation radius', 'Choose a conversation location within 1 km of your current location.'); return;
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
    if (!rulesAccepted) { requestRulesAcceptance(); return; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return; }
    if (data.audience !== 'Everyone' && data.audience !== current.audience) {
      showAppAlert('Audience restriction', 'Choose an audience that matches your demo account.'); return;
    }
    if ((data.rating === 'Adult' || data.audience !== 'Everyone') && !current.verified) {
      setPending(data); setVerifyOrigin('create'); setScreen('verifyPrompt'); return;
    }
    commit(data);
  };
  const send = async payload => {
    if (!rulesAccepted) { requestRulesAcceptance(); return false; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return false; }
    const contentCheck = inspectTextContent(payload.text, { scope: topic?.kind === 'dm' ? 'private' : 'public' });
    if (!contentCheck.allowed) { showAppAlert('Content filter', contentCheck.message); return false; }
    if (topic?.kind !== 'dm' && topic?.admin !== actor && mentionTools.containsAllMention(payload.text)) {
      showAppAlert('Mention everyone', 'Only the conversation admin can use @all.'); return false;
    }
    const time = Date.now() + offset;
    const id = 'msg-' + randomId();
    let remote = payload;
    if (syncEnabled && payload.uri) {
      const upload = await sync.uploadVoice(payload.uri);
      if (!upload.ok) { showAppAlert('Voice note', upload.error); return false; }
      remote = { voiceId: upload.voiceId };
    } else if (syncEnabled && payload.imageUri) {
      const upload = await sync.uploadImage(payload.imageUri, payload.imageMimeType);
      if (!upload.ok) { showAppAlert('Image', upload.error); return false; }
      remote = { imageId: upload.imageId };
      if (payload.text?.trim()) remote.text = payload.text.trim();
    }
    if (payload.replyTo) remote = { ...remote, replyTo: payload.replyTo };
    if (topic) remote = { ...remote, mentionIds: mentionTools.mentionTargets(topic, payload.text, payload.replyTo, actor) };
    return update(t => t.closed || !t.members.includes(actor) ? t : { ...t, updatedAt: time,
      messages: [...t.messages, { ...payload, id, author: actor, createdAt: time,
        mentionIds: mentionTools.mentionTargets(t, payload.text, payload.replyTo, actor) }] },
      { type: 'send', data: { ...remote, id } });
  };
  const removeMessage = async id => {
    const queued = syncEnabled && sync.outbox.some(item => item.action.actor === actor && item.action.data.id === id);
    if (queued) {
      if (!sync.removePendingMessage(id)) showAppAlert('Message', 'Could not remove this pending message.');
      return;
    }
    const timestamp = Date.now() + offset;
    await update(t => ({ ...t, updatedAt: timestamp, messages: t.messages.filter(message => message.id !== id) }),
      { type: 'deleteMessage', data: { id } });
  };
  const confirmDeleteMessage = id => showAppAlert('Delete message?', 'This message will be removed for everyone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { void removeMessage(id); } },
  ]);
  const reactToChatMessage = (id, emoji) => {
    if (!rulesAccepted) { requestRulesAcceptance(); return false; }
    if (accountRestricted) { showAppAlert('Posting unavailable', 'This account cannot post while a moderation restriction is active.'); return false; }
    return update(t => t.closed || !t.members.includes(actor) ? t
      : reactToMessage(t, id, actor, emoji, Date.now() + offset), { type: 'react', data: { id, emoji } });
  };
  const beginDm = recipient => {
    if (!recipient || recipient === actor) return;
    if (!personId) {
      showAppAlert('Sign in to message', 'You’re signed in as a guest. Sign in or create an account to send a message request.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign in', onPress: () => signIn(screen) },
      ]);
      return;
    }
    if (blockedUsers.includes(recipient)) {
      showAppAlert('User blocked', 'Unblock this user in Settings before sending a message request.');
      return;
    }
    const existing = topics.find(item => item.kind === 'dm' &&
      ((item.requester === actor && item.recipient === recipient) || (item.requester === recipient && item.recipient === actor)) &&
      ['active', 'pending'].includes(item.dmStatus));
    if (existing?.dmStatus === 'active') { openDm(existing.id); return; }
    if (existing?.requester === actor) {
      dmChatReturn.current = { screen, topicId };
      setDmFolder('inbox'); setDmSelectedId(existing.id); setTopicId(existing.id); setScreen('dm-pending');
      return;
    }
    if (existing?.recipient === actor) {
      dmChatReturn.current = { screen: 'dms', topicId: null };
      setDmFolder('requests'); setDmSelectedId(existing.id); setScreen('dms');
      showAppAlert('Message request received', 'Review this person’s request in Message requests.'); return;
    }
    dmOrigin.current = screen;
    setPendingDmRecipient(recipient);
    setScreen('dm-compose');
  };
  const startDm = async (recipient, text) => {
    if (!rulesAccepted) { requestRulesAcceptance(); return false; }
    const contentCheck = inspectTextContent(text, { scope: 'private' });
    if (!contentCheck.allowed) { showAppAlert('Content filter', contentCheck.message); return false; }
    const id = 'dm-' + randomId();
    const timestamp = Date.now() + offset;
    const created = createDmRequest(actor, recipient, id, text, timestamp);
    const ok = await perform({ type: 'dmRequest', data: { id, recipient, text } }, () => setTopics(old => [...old, created]));
    if (ok) {
      dmChatReturn.current = { screen: dmOrigin.current, topicId };
      setPendingDmRecipient(null); setDmFolder('inbox'); setDmSelectedId(id); setTopicId(id); setScreen('dm-pending');
    }
    return ok;
  };
  const resolveDm = async (id, accepted) => {
    const dm = topics.find(item => item.id === id && item.kind === 'dm');
    if (!dm) return false;
    const result = await perform({ type: 'resolveDmRequest', topicId: id, data: { accepted } }, () =>
      setTopics(old => old.map(item => item.id === id ? resolveDmRequest(item, actor, accepted, Date.now() + offset) : item)));
    if (result && accepted) { dmChatReturn.current = { screen: 'dms', topicId: null }; setDmFolder('inbox'); setDmSelectedId(id); setTopicId(id); setScreen('chat'); }
    return result;
  };
  const openDm = id => {
    dmChatReturn.current = { screen, topicId };
    setDmSelectedId(id);
    const selectedDm = topics.find(item => item.id === id && item.kind === 'dm');
    setTopicId(id);
    setScreen(selectedDm?.dmStatus === 'pending' && selectedDm.requester === actor ? 'dm-pending' : 'chat');
  };
  const backFromDm = () => {
    const previous = dmChatReturn.current;
    if (previous.screen !== 'dms') setTopicId(previous.topicId);
    setScreen(previous.screen);
  };
  const leave = async () => { if (await update(t => removeMember(t, actor), { type: 'leave' })) map(); };
  const scheduleConversationDeletion = async () => {
    const requestedAt = Date.now() + offset;
    const scheduled = await update(t => requestDeletion(t, requestedAt), { type: 'deleteConversation' });
    if (scheduled) showAppAlert('Deletion scheduled', 'Participants have 10 minutes to start a vote to keep this conversation open.');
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
      if (!permission.granted) { showAppAlert('Location permission needed', 'You can keep using the UNILAG demo location.'); return null; }
      const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: result.coords.latitude, longitude: result.coords.longitude };
      setPosition(point); return point;
    } catch { showAppAlert('Location unavailable', 'Reset the demo location in settings.'); return null; }
  };
  const advance = kind => {
    if (syncEnabled) { showAppAlert('Demo clock', 'Clock controls are available in local preview mode.'); return; }
    const candidates = topics.filter(t => !t.closed && !t.ballotUsed && t.expiresAt - now > VOTE_TIME);
    if (kind === 'day' && !candidates.length) { showAppAlert('Demo clock', 'No upcoming voting window remains.'); return; }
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
    const handlers = [...pageBackHandlers.current.values()];
    if (handlers.length) { handlers[handlers.length - 1](); return true; }
    if (screen === 'ageGate' || screen === 'ageBlocked') return false;
    if (screen === 'map' || screen === 'conversations') return false;
    if (screen === 'chat') {
      if (topic?.kind === 'dm') setScreen('dms');
      else setScreen(conversationReturn.current);
    } else if (screen === 'members' || screen === 'vote') setScreen('chat');
    else if (screen === 'result') setScreen(topic?.closed ? 'map' : 'chat');
    else if (screen === 'dm-compose') setScreen(dmOrigin.current);
    else if (screen === 'dm-pending') backFromDm();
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
  const mobileLayout = Platform.OS !== 'web' || windowWidth <= 560;
  const desktopWeb = Platform.OS === 'web' && windowWidth >= 900;
  const showWebRail = desktopWeb && !['ageGate', 'ageBlocked', 'welcome', 'signin', 'signup', 'code', 'signedIn', 'verifyIntro', 'verifyDocs', 'verifyPrompt', 'verifySuccess'].includes(screen);
  let content;
  if (screen === 'ageGate' || screen === 'ageBlocked') content = <AgeEligibilityScreen c={c} initiallyBlocked={screen === 'ageBlocked'}
    onContinue={() => {
      if (!saveAgeEligibility('eligible')) {
        showAppAlert('Could not save age eligibility', 'Your eligibility result could not be saved on this device. Try again before continuing.'); return;
      }
      setScreen(personId ? 'map' : 'welcome');
    }} onBlocked={() => { saveAgeEligibility('blocked'); setScreen('ageBlocked'); }} />;
  if (screen === 'welcome') content = <WelcomeScreen c={c} onGuest={() => setScreen('map')}
    onSignIn={() => signIn('map')} onSignUp={() => { authOrigin.current = 'welcome'; setDestination('map'); setScreen('signup'); }} />;
  if (screen === 'map') content = <MapScreen c={c} topics={visible} position={position} mobileLayout={mobileLayout}
    actor={actor} readPositions={chatReadPositions} blockedUsers={blockedUsers}
    now={now} playback={settings} syncStatus={sync.status}
    onProfile={() => { setWebSelectedSetting(null); setScreen('profile'); }} onCreate={create}
    onOpen={id => open(id, 'map')} onLocate={locate} />;
  if (screen === 'dms') content = <DmInboxScreen c={c} actor={actor} dms={topics.filter(item => item.kind === 'dm')}
    mobileLayout={mobileLayout}
    readPositions={chatReadPositions} blockedUsers={blockedUsers} folder={dmFolder} onFolderChange={setDmFolder} onMarkRequestsRead={markDmRequestsRead} selectedId={dmSelectedId}
    onBack={map} onResolve={resolveDm} onOpen={openDm} onReport={reportIncomingDm} onBlock={blockIncomingDm} />;
  if (screen === 'dm-compose' && pendingDmRecipient) content = <DmRequestComposeScreen c={c} mobileLayout={mobileLayout} recipientId={pendingDmRecipient}
    onBack={() => setScreen(dmOrigin.current)} onSend={text => startDm(pendingDmRecipient, text)} />;
  if (screen === 'dm-pending' && topic?.kind === 'dm') content = <DmPendingScreen c={c} mobileLayout={mobileLayout} topic={topic} actor={actor}
    onBack={backFromDm} syncStatus={sync.status} />;
  if (screen === 'conversations') content = <ConversationListScreen c={c}
    actor={actor} readPositions={chatReadPositions} blockedUsers={blockedUsers}
    topics={visible.slice().sort((a, b) => b.updatedAt - a.updatedAt)}
    onBack={map} onOpen={id => open(id, 'conversations')} onCreate={create} />;
  if (['signin', 'signup', 'code', 'signedIn'].includes(screen)) content = <AuthFlow c={c} mode={screen}
    back={() => screen === 'code' || screen === 'signup' ? setScreen('signin') : setScreen(authOrigin.current)}
    onMode={setScreen} onBegin={id => { setAuthId(id); setScreen('code'); }}
    onComplete={() => { saveAccountId(authId); setPersonId(authId); setScreen('signedIn'); }}
    onContinue={() => setScreen(screen === 'signedIn' ? destination : 'map')} person={PEOPLE.find(p => p.id === authId)} />;
  if (screen === 'create' || screen === 'verifyPrompt') content = <Create c={c} back={() => setScreen(createOrigin.current)} draft={draft} setDraft={setDraft} onPublish={publish} position={position} onLocate={locate} />;
  if (screen === 'created' && topic) content = <Created c={c} topic={topic} onChat={chat} onMap={map} back={() => setScreen(createOrigin.current)} />;
  if (screen.startsWith('verify')) content = <>
    {screen === 'verifyPrompt' && <Create c={c} back={() => setScreen(createOrigin.current)} draft={draft} setDraft={setDraft} onPublish={publish} position={position} onLocate={locate} />}
    <VerificationFlow c={c} mode={screen} draft={pending} back={verifyBack} onMode={setScreen}
      onPromptCancel={verifyBack} onVerified={async () => {
        if (await perform({ type: 'verify' }, () => setVerified(old => [...new Set([...old, personId])]))) setScreen('verifySuccess');
      }}
      onReturn={() => { if (pending && verifyOrigin === 'create') commit(pending); else setScreen('profile'); }} />
  </>;
  if (screen === 'profile') content = <Profile c={c} back={map} person={current} theme={theme} settings={settings} photo={profilePhoto}
    profileVisibility={ownProfile.visibility} onToggleProfileVisibility={toggleProfileVisibility}
    blockedUsers={blockedUsers} reportHistory={reportHistory} appealHistory={appealHistory}
    accountRestricted={accountRestricted} isModerator={isModerator} moderatorId={moderatorId}
    onEditPhoto={current ? editProfilePhoto : () => signIn('profile')}
    onDetail={d => { if (!current && !['Support', 'Account deletion', 'Blocked users', 'Report history', 'Appeal history', 'Appeal posting restriction', 'Safety contact', 'Privacy information', 'Community rules', 'Child safety standards', 'Moderator access'].includes(d)) { signIn('profile'); return; }
      setDetail(d); setWebSelectedSetting(d); setScreen('detail'); }} onSignIn={() => signIn('profile')}
    onSignOut={() => { saveAccountId(null); setPersonId(null); map(); }}
    onVerify={() => {
      if (current?.verified) { setDetail('Restricted-topic check'); setWebSelectedSetting('Restricted-topic check'); setScreen('detail'); }
      else { setPending(null); setVerifyOrigin('profile'); setScreen('verifyIntro'); }
    }} onAdvance={advance} />;
  if (screen === 'detail') content = <SettingsDetail c={c} detail={detail} back={() => { if (desktopWeb) setWebSelectedSetting(null); setScreen('profile'); }} theme={theme} setTheme={setTheme}
    settings={settings} setSettings={setSettings} onReset={() => { setPosition(CAMPUS); map(); }}
    blockedUsers={blockedUsers} reportHistory={reportHistory} appealHistory={appealHistory} moderationQueue={moderationQueue}
    isModerator={isModerator} moderatorId={moderatorId} accountRestricted={accountRestricted} safetyContact={SAFETY_CONTACT}
    childSafetyContact={CHILD_SAFETY_CONTACT}
    safetyContactIsDemo={SAFETY_CONTACT_IS_DEMO} childSafetyContactIsDemo={CHILD_SAFETY_CONTACT_IS_DEMO}
    accountDeletionContact={ACCOUNT_DELETION_CONTACT} accountDeletionContactIsDemo={ACCOUNT_DELETION_CONTACT_IS_DEMO}
    privacyContact={PRIVACY_CONTACT} privacyContactIsDemo={PRIVACY_CONTACT_IS_DEMO} onOpenPrivacy={openPublicPrivacy}
    hasAccount={Boolean(current)} onOpenPublicDeletion={openPublicAccountDeletion} onDeleteAccount={deleteCurrentAccount}
    onModeratorSignIn={async (staffId, token) => {
      const result = await sync.authenticateModerator(staffId, token);
      if (result.ok) {
        setModeratorAuth({ staffId: result.moderatorId, token });
        setModeratorId(result.moderatorId);
        setIsModerator(true);
      }
      return result;
    }}
    onModeratorSignOut={() => {
      setModeratorAuth(null); setModeratorId(null); setIsModerator(false); setModerationQueue([]);
    }}
    onNavigate={value => { setDetail(value); setWebSelectedSetting(value); }}
    onUnblockUser={userId => changeBlock(userId, false)} onReviewReport={reviewReport} onReviewAppeal={reviewAppeal}
    onSubmitAppeal={submitAppeal} />;
  if (screen === 'chat' && topic) content = <Chat key={topic.id} c={c} mobileLayout={mobileLayout} topic={topic} personId={actor} now={now}
    profiles={profiles} acceptedDmPeerIds={acceptedDmPeerIds} profilePeople={people}
    blockedUsers={blockedUsers} rulesAccepted={rulesAccepted} accountRestricted={accountRestricted} onNeedRules={requestRulesAcceptance}
    onReport={submitReportForMessage} onBlockUser={userId => changeBlock(userId, !blockedUsers.includes(userId))}
    isDirectMessage={topic.kind === 'dm'} onRequestDm={topic.kind === 'dm' ? undefined : beginDm}
    onRemoveMember={topic.kind === 'dm' ? undefined : id => update(t => t.admin === actor && id !== actor ? removeMember(t, id, true) : t, { type: 'remove', data: { id } })}
    back={topic.kind === 'dm' ? backFromDm : () => setScreen(conversationReturn.current)} onSend={send}
    syncStatus={sync.status}
    readPosition={chatReadPositions[`${actor}:${topic.id}`]} onReadPositionChange={position => rememberChatReadPosition(topic.id, position)}
    onDeleteMessage={confirmDeleteMessage}
    onReactMessage={reactToChatMessage}
    onApproveJoin={requestId => update(t => resolveJoinRequest(t, requestId, true, Date.now() + offset), { type: 'approveJoin', data: { id: requestId } })}
    onDenyJoin={requestId => update(t => resolveJoinRequest(t, requestId, false, Date.now() + offset), { type: 'denyJoin', data: { id: requestId } })}
    onMembers={() => setScreen('members')} onVote={() => { voteOrigin.current = 'chat'; setScreen('vote'); }} onLeave={leave} onExtend={adminExtend}
    onDeleteConversation={scheduleConversationDeletion}
    onStartKeepOpenVote={() => update(t => startKeepOpenVote(t, Date.now() + offset), { type: 'startKeepOpenVote' })}
    onCastVote={choice => update(t => castVote(t, actor, choice, Date.now() + offset), { type: 'vote', data: { choice } })} />;
  if (screen === 'members' && topic) content = <Members c={c} mobileLayout={mobileLayout} topic={topic} personId={actor} back={chat} onLeave={leave}
    onVote={() => { voteOrigin.current = 'members'; setScreen('vote'); }} onDeleteConversation={scheduleConversationDeletion}
    onRequestDm={topic.kind === 'dm' ? undefined : beginDm}
    blockedUsers={blockedUsers} onReportUser={reportMemberUser}
    onBlockUser={userId => blockedUsers.includes(userId) ? changeBlock(userId, false) : blockMemberUser(userId)}
    people={people.filter(p => eligible(p, topic))}
    onRemove={id => update(t => t.admin === actor && id !== actor ? removeMember(t, id, true) : t, { type: 'remove', data: { id } })}
    onAdd={id => update(t => t.admin === actor && eligible(people.find(p => p.id === id), t) ? join(t, id, true) : t, { type: 'add', data: { id } })} />;
  if (screen === 'vote' && topic) content = <Voting c={c} topic={topic} personId={actor} now={now} back={() => setScreen(voteOrigin.current)}
    onStart={() => topic.deleteRequest
      ? update(t => startKeepOpenVote(t, Date.now() + offset), { type: 'startKeepOpenVote' })
      : update(t => startBallot(t, Date.now() + offset), { type: 'startBallot' })}
    onVote={choice => update(t => castVote(t, actor, choice, Date.now() + offset), { type: 'vote', data: { choice } })} onExtend={adminExtend} />;
  if (screen === 'result' && topic) content = <Result c={c} topic={topic} back={topic.closed ? map : chat} />;
  const desktopConversationSplit = showWebRail && (screen === 'conversations' ||
    (screen === 'chat' && topic?.kind !== 'dm' && conversationReturn.current === 'conversations'));
  if (desktopConversationSplit) {
    const rightPane = screen === 'chat' ? content : <View style={{ flex: 1, minWidth: 0, minHeight: 0,
      alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, padding: 32 }}>
      <T c={c} size={22} weight="bold">Select a conversation</T>
      <T c={c} size={14} color={c.muted} style={{ marginTop: 7, textAlign: 'center' }}>
        Choose a topic from the list to view its messages.
      </T>
    </View>;
    content = <View style={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: 'row', backgroundColor: c.bg }}>
      <View style={{ width: Math.min(390, Math.max(310, windowWidth * .29)), flexShrink: 0,
        minHeight: 0, borderRightWidth: 1, borderRightColor: c.line }}>
        <ConversationListScreen c={c} actor={actor} readPositions={chatReadPositions} blockedUsers={blockedUsers}
          topics={visible.slice().sort((a, b) => b.updatedAt - a.updatedAt)} onBack={map}
          onOpen={id => open(id, 'conversations')} onCreate={create} compact selectedId={screen === 'chat' ? topic?.id : null} />
      </View>
      <View style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative' }}>{rightPane}</View>
    </View>;
  }
  const desktopDmSplit = showWebRail && (screen === 'dms' || screen === 'dm-pending' || (screen === 'chat' && topic?.kind === 'dm'));
  if (desktopDmSplit) {
    const rightPane = screen === 'chat' || screen === 'dm-pending' ? content : <View style={{ flex: 1, minWidth: 0, minHeight: 0,
      alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, padding: 32 }}>
      <Icon name="chatbubble-ellipses-outline" size={48} color={c.muted} />
      <T c={c} size={22} weight="bold" style={{ marginTop: 12 }}>Your private messages</T>
      <T c={c} size={14} color={c.muted} style={{ marginTop: 7, textAlign: 'center' }}>
        Choose a private chat from the inbox to see messages here.
      </T>
    </View>;
    const leftPane = <DmInboxScreen c={c} mobileLayout={mobileLayout} actor={actor} dms={topics.filter(item => item.kind === 'dm')}
      readPositions={chatReadPositions} blockedUsers={blockedUsers} folder={dmFolder} onFolderChange={setDmFolder} onMarkRequestsRead={markDmRequestsRead}
      selectedId={screen === 'chat' || screen === 'dm-pending' ? topic?.id : dmSelectedId}
      onBack={map} onResolve={resolveDm} onOpen={openDm} onReport={reportIncomingDm} onBlock={blockIncomingDm} />;
    content = <View style={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: 'row', backgroundColor: c.bg }}>
      {leftPane}<View style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative' }}>{rightPane}</View>
    </View>;
  }
  const desktopProfileSplit = showWebRail && (screen === 'profile' || screen === 'detail');
  if (desktopProfileSplit) {
    const selectedSetting = webSelectedSetting;
    const selectSetting = value => {
      if (!current && value !== 'Profile' && !['Support', 'Account deletion', 'Blocked users', 'Report history', 'Appeal history', 'Appeal posting restriction', 'Safety contact', 'Privacy information', 'Community rules', 'Child safety standards', 'Moderator access'].includes(value)) {
        setWebSelectedSetting(null);
        signIn('profile');
        return;
      }
      setWebSelectedSetting(value);
      if (value === 'Profile') setScreen('profile');
      else { setDetail(value); setScreen('detail'); }
    };
    const rightPane = selectedSetting === 'Profile' ? <View style={{ flex: 1, width: '100%', maxWidth: 1080, minWidth: 0, minHeight: 0 }}>
      <WebProfilePane c={c} person={current} photo={profilePhoto} profileVisibility={ownProfile.visibility}
        onToggleProfileVisibility={toggleProfileVisibility}
        onEditPhoto={current ? editProfilePhoto : () => signIn('profile')} onBack={() => { setWebSelectedSetting(null); setScreen('profile'); }}
        onSignIn={() => signIn('profile')} onVerify={() => { setPending(null); setVerifyOrigin('profile'); setScreen('verifyIntro'); }}
        onSignOut={() => { saveAccountId(null); setPersonId(null); map(); }} />
    </View> : !selectedSetting ? <View style={{ flex: 1, minWidth: 0, minHeight: 0, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.bg }}>
      <Icon name="settings" size={54} color={c.muted} />
      <T c={c} size={24} weight="medium">Settings</T>
    </View> : <View style={{ flex: 1, width: '100%', maxWidth: 1080, minWidth: 0, minHeight: 0 }}>{content}</View>;
    content = <View className="web-settings-layout" style={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: 'row', backgroundColor: c.bg }}>
      <WebSettingsScrollbarStyles />
      <WebSettingsRail c={c} person={current} selected={selectedSetting} onSelect={selectSetting} isModerator={isModerator}
        accountRestricted={accountRestricted} />
      <View style={{ flex: 1, minWidth: 0, minHeight: 0, alignItems: 'center' }}>{rightPane}</View>
    </View>;
  }
  if (!loaded && !fontError) return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom', 'left', 'right']}>
    <StatusBar animated barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />
    <LoadingScreen c={c} />
  </SafeAreaView></SafeAreaProvider>;
  const primary = ['map', 'dms', 'conversations', 'profile'].includes(screen);
  const activeTab = screen === 'map' ? 'map' : screen === 'detail' ? 'profile'
    : ['dm-pending', 'dm-compose'].includes(screen) || (screen === 'chat' && topic?.kind === 'dm') ? 'dms' : screen;
  const selectTab = id => {
    if (id === 'map') setScreen('map');
    else if (id === 'dms' || id === 'conversations' || id === 'profile') setScreen(id);
    if (id === 'profile') setWebSelectedSetting(null);
  };
  return <BackNavigation.Provider value={backNavigation}><SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom', 'left', 'right']}>
    <StatusBar animated barStyle={dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />
    <NavigationBar style={dark ? 'dark' : 'light'} />
    <View style={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: desktopWeb ? 'row' : 'column' }}>
      {showWebRail && <HomeNavigation c={c} active={activeTab} onSelect={selectTab} layout="rail"
        dmUnread={unreadDms} conversationUnread={unreadConversations} />}
      <View style={{ flex: 1, minWidth: 0, minHeight: 0, position: 'relative' }}>
        {content}{primary && !desktopWeb && <HomeNavigation c={c} active={activeTab} onSelect={selectTab}
          dmUnread={unreadDms} conversationUnread={unreadConversations} />}
      </View>
    </View>
    <AppDialog c={c} />
    {reportDraft && <Sheet c={c} onDismiss={() => setReportDraft(null)}>
      <T c={c} size={20} weight="bold">Report participant</T>
      <Note c={c}>Choose the closest reason. You can add context for the pilot moderation team.</Note>
      <Wrap>{[
        ['harassment', 'Harassment'], ['threats', 'Threats'], ['targeted-violence', 'Targeted violence'], ['sexual-content', 'Sexual content'],
        ['child-safety', 'Child safety'], ['personal-information', 'Private info'], ['spam', 'Spam'], ['other', 'Other'],
      ].map(([id, label]) => <Chip key={id} c={c} label={label} active={reportReason === id} onPress={() => setReportReason(id)} />)}</Wrap>
      <TextInput value={reportDetails} onChangeText={setReportDetails} maxLength={500} multiline
        placeholder="Add details (optional)" placeholderTextColor={c.muted} accessibilityLabel="Optional report details"
        style={{ minHeight: 84, maxHeight: 150, color: c.text, backgroundColor: c.bg, borderRadius: 16, padding: 13,
          fontFamily: 'Poppins_400Regular', textAlignVertical: 'top' }} />
      {reportReason === 'child-safety' && <Note c={c}>Do not download, copy, or forward suspected abuse material. Describe where you encountered it and include only the account, message, or conversation context needed for review. For immediate danger, contact local emergency services.</Note>}
      <Action c={c} label="Submit report" onPress={async () => {
        const submitted = await reportContent(reportDraft, reportReason, reportDetails);
        if (submitted) setReportDraft(null);
      }} />
      <Action c={c} secondary label="Cancel" onPress={() => setReportDraft(null)} />
    </Sheet>}
    {rulesPromptOpen && <Sheet c={c} onDismiss={() => setRulesPromptOpen(false)}>
      <T c={c} size={20} weight="bold">Community rules</T>
      <Note c={c}>Before posting, uploading a profile photo, or sending a message request, agree to keep komment safe for everyone.</Note>
      <Note c={c}>No harassment, threats, targeted calls for violence, sexual exploitation, non-consensual intimate content, child endangerment, sharing someone’s private information, impersonation, or spam. Child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM), is prohibited.</Note>
      <Note c={c}>Use Report for harmful content and Block to stop private contact. Reports may be reviewed by the pilot moderation team.</Note>
      <Note c={c}>Rules version {COMMUNITY_RULES_VERSION}. You can review the rules again from Privacy & safety.</Note>
      <Action c={c} label="Accept and continue" onPress={() => { void acceptCommunityRules(); }} />
      <Action c={c} secondary label="Not now" onPress={() => setRulesPromptOpen(false)} />
    </Sheet>}
  </SafeAreaView></SafeAreaProvider></BackNavigation.Provider>;
}
