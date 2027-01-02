import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Action, Card, Chip, Icon, T } from './ui';
import { Content, Note, Page, Sheet, Wrap } from './layout';
import { PEOPLE } from './model';
import mentionTools from './mentions';
import unreadTools from './unreadMessages';

const { countUnreadMessages, hasUnreadMessages, countUnreadConversations } = unreadTools;

const labelFor = id => {
  const number = PEOPLE.findIndex(person => person.id === id);
  return number < 0 ? 'Anonymous participant' : `User ${number + 1}`;
};

export { countUnreadMessages, hasUnreadMessages };

function UnreadBadge({ c, count }) {
  const label = `${count} unread message${count === 1 ? '' : 's'}`;
  return <View accessibilityLabel={label} style={{ minWidth: 20, height: 20, paddingHorizontal: count > 9 ? 4 : 0,
    borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary }}>
    <T c={c} size={10} weight="bold" color="#fff">{count > 99 ? '99+' : count}</T>
  </View>;
}

export function HomeNavigation({ c, active, onSelect, layout = 'bottom', dmUnread = false, conversationUnread = false }) {
  const items = [
    ['map', 'home-outline', 'Home'],
    ['dms', 'chatbubble-ellipses-outline', 'DMs'],
    ['conversations', 'chatbubbles-outline', 'Conversations'],
    ['profile', 'person-circle-outline', 'Profile'],
  ];
  if (layout === 'rail') return <View style={{ width: 72, flexShrink: 0, paddingTop: 16, paddingBottom: 14,
    alignItems: 'center', gap: 12, backgroundColor: c.bg, borderRightWidth: 1, borderRightColor: c.line }}>
    {items.map(([id, icon, label]) => {
      const selected = active === id;
      const unreadCount = id === 'dms' ? dmUnread : id === 'conversations' ? conversationUnread : 0;
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
        onPress={() => onSelect(id)} style={{ width: 50, height: 50, borderRadius: 17,
          backgroundColor: selected ? c.soft : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={selected ? icon.replace('-outline', '') : icon} size={22} color={selected ? c.primary : c.muted} />
        {unreadCount > 0 && <View style={{ position: 'absolute', top: 3, right: 3 }}><UnreadBadge c={c} count={unreadCount} /></View>}
      </Pressable>;
    })}
  </View>;
  return <View style={{ position: 'absolute', left: 15, right: 15, bottom: 8, minHeight: 58, padding: 5,
    borderRadius: 32, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: c.line, elevation: 12 }}>
    {items.map(([id, icon, label]) => {
      const selected = active === id;
      const unreadCount = id === 'dms' ? dmUnread : id === 'conversations' ? conversationUnread : 0;
      return <Pressable key={id} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
        onPress={() => onSelect(id)} style={{ flex: selected ? 1.65 : 1, minWidth: 0, height: 48, borderRadius: 25,
          backgroundColor: selected ? c.soft : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
        <Icon name={selected ? icon.replace('-outline', '') : icon} size={selected ? 20 : 21} color={selected ? c.primary : c.muted} />
        {unreadCount > 0 && <View style={{ position: 'absolute', top: 1, right: 9 }}><UnreadBadge c={c} count={unreadCount} /></View>}
        {selected && <T c={c} size={11} weight="medium" numberOfLines={1}>{label}</T>}
      </Pressable>;
    })}
  </View>;
}

export function ConversationListScreen({ c, topics, actor, readPositions = {}, blockedUsers = [], onBack, onOpen, onCreate, compact = false, selectedId = null }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All topics');
  const back = () => {
    if (searchOpen) { Keyboard.dismiss(); setQuery(''); setSearchOpen(false); }
    else onBack();
  };
  const normalized = query.trim().toLowerCase();
  const categories = [...new Set(topics.map(topic => topic.category).filter(Boolean))].sort();
  const activeCategory = categories.includes(category) ? category : 'All topics';
  const categoryTopics = activeCategory === 'All topics' ? topics : topics.filter(topic => topic.category === activeCategory);
  const results = normalized ? categoryTopics.filter(topic => [topic.title, topic.category, ...(topic.tags || [])]
    .join(' ').toLowerCase().includes(normalized)) : categoryTopics;
  const suggestions = categoryTopics.slice().sort((a, b) => (b.members?.length || 0) - (a.members?.length || 0)
    || (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 5);
  const displayedTopics = searchOpen && !normalized ? suggestions : results;
  const actions = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Search topics"
      onPress={() => { setQuery(''); setSearchOpen(true); }}
      style={{ width: 42, height: 42, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="search" color={c.primary} size={20} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Create a conversation" onPress={onCreate}
      style={{ width: 42, height: 42, borderRadius: 22, backgroundColor: c.button, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="add" color="#fff" size={24} />
    </Pressable>
  </View>;
  const searchHeader = searchOpen ? <View style={{ minHeight: 68, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to conversations" onPress={() => {
      Keyboard.dismiss(); setQuery(''); setSearchOpen(false);
    }} style={{ paddingVertical: 8 }}>
      <Icon name="chevron-back" color={c.text} size={27} />
    </Pressable>
    <View style={{ flex: 1, height: 44, borderRadius: 12, paddingLeft: 12, paddingRight: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: c.soft }}>
      <Icon name="search" color={c.muted} size={19} />
      <TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Search topics"
        placeholderTextColor={c.muted} returnKeyType="search" accessibilityLabel="Search conversation topics"
        onSubmitEditing={() => Keyboard.dismiss()}
        style={{ flex: 1, height: 44, paddingHorizontal: 8, color: c.text, fontFamily: 'Poppins_400Regular' }} />
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Search conversations"
      onPress={() => Keyboard.dismiss()} style={{ paddingVertical: 10, paddingLeft: 2 }}>
      <T c={c} size={14} weight="medium" color={c.primary}>Search</T>
    </Pressable>
  </View> : null;
  return <Page c={c} title="Conversations" subtitle="Topics you can join" back={back} actions={actions} header={searchHeader}>
    <Content paddingBottom={compact ? 24 : 100} paddingHorizontal={compact ? 14 : 24}>
      {!searchOpen && categories.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
        contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
        {['All topics', ...categories].map(item => <Chip key={item} c={c} label={item}
          active={activeCategory === item} onPress={() => setCategory(item)} />)}
      </ScrollView>}
      {searchOpen && !normalized && <T c={c} size={15} weight="bold">Top conversations</T>}
      {displayedTopics.length ? displayedTopics.map(topic => <Pressable key={topic.id} accessibilityRole="button"
        accessibilityState={{ selected: selectedId === topic.id }} onPress={() => onOpen(topic.id)}>
        {(() => {
          const latestVisibleMessage = topic.messages.slice().reverse().find(message => !blockedUsers.includes(message.author));
          return <Card c={c} style={compact ? { padding: 12, backgroundColor: selectedId === topic.id ? c.soft : c.surface } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T c={c} size={16} weight="medium" style={{ flex: 1 }}>{topic.title}</T>
            {topic.members?.includes(actor) && countUnreadMessages(topic, actor, readPositions[`${actor}:${topic.id}`], blockedUsers) > 0 &&
              <UnreadBadge c={c} count={countUnreadMessages(topic, actor, readPositions[`${actor}:${topic.id}`], blockedUsers)} />}
            {mentionTools.hasUnreadMention(topic, actor, readPositions[`${actor}:${topic.id}`], blockedUsers) && <T c={c} size={12} color={c.primary} weight="bold" accessibilityLabel="You were mentioned">@ Mentioned</T>}
          </View>
          <Note c={c}>{topic.category} · {topic.rating} · {topic.members.length} members</Note>
          {latestVisibleMessage && <T c={c} size={13} color={c.muted} numberOfLines={2}>
            {latestVisibleMessage.uri ? 'Voice note' : latestVisibleMessage.text || 'Image'}
          </T>}
        </Card>;
        })()}
      </Pressable>) : <Card c={c}><T c={c} weight="medium">{normalized ? 'No matching topics' : 'No conversations to show'}</T>
        <Note c={c}>{normalized ? 'Try another search.' : 'Conversations near UNILAG will appear here.'}</Note></Card>}
    </Content>
  </Page>;
}

export function DmInboxScreen({ c, actor, dms, readPositions = {}, folder = 'inbox', onFolderChange, onMarkRequestsRead,
  selectedId, onBack, onResolve, onOpen, onReport, onBlock, blockedUsers = [], mobileLayout = Platform.OS !== 'web' }) {
  const [reportingRequest, setReportingRequest] = useState(null);
  const [reportReason, setReportReason] = useState('other');
  const [reportDetails, setReportDetails] = useState('');
  const incoming = dms.filter(dm => dm.dmStatus === 'pending' && dm.recipient === actor && !blockedUsers.includes(dm.requester));
  const outgoing = dms.filter(dm => dm.dmStatus === 'pending' && dm.requester === actor && !blockedUsers.includes(dm.recipient));
  const active = dms.filter(dm => dm.dmStatus === 'active' && dm.members.includes(actor) &&
    !blockedUsers.includes(dm.requester === actor ? dm.recipient : dm.requester));
  const inboxItems = [...active, ...outgoing].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const requestUnread = countUnreadConversations(incoming, actor, readPositions, blockedUsers);
  const inboxUnread = countUnreadConversations(inboxItems, actor, readPositions, blockedUsers);
  useEffect(() => {
    if (folder === 'requests' && incoming.length) onMarkRequestsRead?.(incoming);
  }, [folder, incoming.map(dm => `${dm.id}:${dm.messages?.at(-1)?.id || ''}`).join('|')]);
  const selected = id => selectedId === id;
  const selectFolder = id => onFolderChange?.(id);
  const wideWebLayout = Platform.OS === 'web' && !mobileLayout;
  const switcher = <View style={{ flexDirection: 'row', gap: 7, paddingHorizontal: wideWebLayout ? 14 : 0 }}>
    {[
      ['inbox', 'Inbox', inboxUnread],
      ['requests', 'Message requests', requestUnread],
    ].map(([id, label, unreadCount]) => <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: folder === id }}
      onPress={() => selectFolder(id)} style={{ minHeight: 38, paddingHorizontal: 13, borderRadius: 21,
        flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: folder === id ? c.soft : c.surface,
        borderWidth: 1, borderColor: folder === id ? c.primary : c.line }}>
      <T c={c} size={12} weight={folder === id ? 'bold' : 'medium'} color={folder === id ? c.primary : c.muted}>{label}</T>
      {unreadCount > 0 && <UnreadBadge c={c} count={unreadCount} />}
    </Pressable>)}
  </View>;
  const chatRow = (dm, pending = false) => {
    const name = labelFor(dm.requester === actor ? dm.recipient : dm.requester);
    const last = dm.messages?.at(-1);
    const unreadCount = countUnreadMessages(dm, actor, readPositions[`${actor}:${dm.id}`], blockedUsers);
    return <Pressable key={dm.id} accessibilityRole="button" accessibilityState={{ selected: selected(dm.id) }} onPress={() => onOpen(dm.id)}>
      <Card c={c} style={{ minHeight: 72, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 11,
        backgroundColor: selected(dm.id) ? c.soft : c.surface, borderRadius: 15 }}>
        <View style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="person" color={c.primary} size={21} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}><T c={c} weight="medium" numberOfLines={1}>{name}</T>
          <Note c={c} numberOfLines={1}>{pending ? 'Message request sent · Waiting for a reply' : last ? (last.uri ? 'Voice note' : last.text || 'Image') : 'Start a private conversation'}</Note></View>
        {unreadCount > 0 && <UnreadBadge c={c} count={unreadCount} />}
        <Icon name="chevron-forward" color={c.muted} size={16} />
      </Card>
    </Pressable>;
  };
  const requests = <>
    {incoming.length > 0 && <>
      <T c={c} size={14} weight="bold">Received</T>
      {incoming.map(dm => <Card key={dm.id} c={c} style={{ borderRadius: 15, padding: 13 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T c={c} weight="medium" style={{ flex: 1 }}>{labelFor(dm.requester)}</T>
          {countUnreadMessages(dm, actor, readPositions[`${actor}:${dm.id}`], blockedUsers) > 0 &&
            <UnreadBadge c={c} count={countUnreadMessages(dm, actor, readPositions[`${actor}:${dm.id}`], blockedUsers)} />}</View>
        <Note c={c} numberOfLines={2}>{dm.messages?.[0]?.text || 'Sent you a message request.'}</Note>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
          <View style={{ flex: 1 }}><Action c={c} label="Accept" onPress={() => onResolve(dm.id, true)} /></View>
          <View style={{ flex: 1 }}><Action c={c} secondary label="Decline" onPress={() => onResolve(dm.id, false)} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {onReport && <View style={{ flex: 1 }}><Action c={c} secondary icon="flag-outline" label="Report" onPress={() => {
            setReportingRequest(dm); setReportReason('other'); setReportDetails('');
          }} /></View>}
          {onBlock && <View style={{ flex: 1 }}><Action c={c} secondary icon="ban-outline" label="Block" onPress={() => onBlock(dm)} /></View>}
        </View>
      </Card>)}
    </>}
    {!incoming.length && <Card c={c}><T c={c} weight="medium">No message requests</T>
      <Note c={c}>Message requests you receive will appear here.</Note></Card>}
  </>;
  const inbox = inboxItems.length ? <>{inboxItems.map(dm => chatRow(dm, dm.dmStatus === 'pending'))}</> : <Card c={c}><T c={c} weight="medium">No private chats yet</T>
    <Note c={c}>Private conversations and sent message requests will appear in your inbox.</Note></Card>;
  const reportSheet = reportingRequest && <Sheet c={c} onDismiss={() => setReportingRequest(null)}>
    <T c={c} size={20} weight="bold">Report message request</T>
    <Note c={c}>Choose the closest reason. You can add context for the pilot moderation team.</Note>
    <Wrap>{[
      ['harassment', 'Harassment'], ['threats', 'Threats'], ['targeted-violence', 'Targeted violence'], ['sexual-content', 'Sexual content'],
      ['child-safety', 'Child safety'], ['personal-information', 'Private info'], ['spam', 'Spam'], ['other', 'Other'],
    ].map(([id, label]) => <Chip key={id} c={c} label={label} active={reportReason === id} onPress={() => setReportReason(id)} />)}</Wrap>
    <TextInput value={reportDetails} onChangeText={setReportDetails} maxLength={500} multiline
      placeholder="Add details (optional)" placeholderTextColor={c.muted} accessibilityLabel="Optional report details"
      style={{ minHeight: 84, maxHeight: 150, color: c.text, backgroundColor: c.bg, borderRadius: 16, padding: 13,
        fontFamily: 'Poppins_400Regular', textAlignVertical: 'top' }} />
    <Action c={c} label="Submit report" onPress={async () => {
      const submitted = await onReport?.(reportingRequest, reportReason, reportDetails);
      if (submitted !== false) setReportingRequest(null);
    }} />
    <Action c={c} secondary label="Cancel" onPress={() => setReportingRequest(null)} />
  </Sheet>;

  if (wideWebLayout) return <><View style={{ width: 370, maxWidth: '36%', minWidth: 305, minHeight: 0,
    backgroundColor: c.bg, borderRightWidth: 1, borderColor: c.line }}>
      <View style={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {onBack && <Pressable accessibilityLabel="Back to map" onPress={onBack} style={{ padding: 4 }}><Icon name="chevron-back" color={c.text} size={24} /></Pressable>}
          <View style={{ flex: 1 }}><T c={c} size={22} weight="bold">Inbox</T><Note c={c}>Direct messages</Note></View>
        </View>
        {switcher}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 13, paddingBottom: 24, gap: 7 }}>
        {folder === 'inbox' ? <>
          <T c={c} size={14} weight="bold" style={{ paddingHorizontal: 3, paddingTop: 3 }}>Private chats</T>
          {inbox}
        </> : requests}
      </ScrollView>
    </View>{reportSheet}</>;

  return <><Page c={c} title="Inbox" subtitle="Direct messages" back={onBack}>
      <Content paddingBottom={100}>
        {switcher}
        {folder === 'inbox' ? <>
          <T c={c} size={16} weight="bold">Private chats</T>{inbox}
        </> : requests}
      </Content>
    </Page>{reportSheet}</>;
}

export function DmPendingScreen({ c, topic, actor, onBack, syncStatus, mobileLayout = Platform.OS !== 'web' }) {
  const recipientId = topic?.requester === actor ? topic.recipient : topic?.requester;
  const messages = topic?.messages || [];
  return <Page c={c} title={labelFor(recipientId)} subtitle="Message request sent" back={onBack}>
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: mobileLayout ? 18 : 24 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingVertical: 18, gap: 10 }}>
        {messages.map(message => <View key={message.id} style={{ alignSelf: message.author === actor ? 'flex-end' : 'flex-start',
          maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18,
          backgroundColor: message.author === actor ? c.button : c.surface }}>
          <T c={c} size={15} color={message.author === actor ? '#fff' : c.text}>{message.text || (message.uri ? 'Voice note' : 'Image')}</T>
          <T c={c} size={10} color={message.author === actor ? '#eee' : c.muted} style={{ alignSelf: 'flex-end', marginTop: 5 }}>
            {new Date(message.createdAt || Date.now()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </T>
        </View>)}
      </ScrollView>
      <Card c={c} tint style={{ marginBottom: 16, alignItems: 'center', paddingVertical: 18 }}>
        <T c={c} weight="bold">Message request sent</T>
        <T c={c} size={13} color={c.muted} style={{ textAlign: 'center' }}>You can start chatting once this user has accepted your message request.</T>
        {!!syncStatus && <T c={c} size={13} color={c.muted} style={{ textAlign: 'center' }}>Demo sync · {syncStatus}</T>}
      </Card>
    </View>
  </Page>;
}

export function DmRequestComposeScreen({ c, recipientId, onBack, onSend, mobileLayout = Platform.OS !== 'web' }) {
  const [message, setMessage] = useState('');
  const recipient = labelFor(recipientId);
  return <Page c={c} title={recipient} subtitle="Message request" back={onBack}>
    <View style={{ flex: 1, minHeight: 0, paddingHorizontal: mobileLayout ? 18 : 28 }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 26, gap: 10 }}>
        <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="person" color={c.primary} size={46} />
        </View>
        <T c={c} size={22} weight="bold">{recipient}</T>
        <Note c={c}>Send one message. This person can accept your request to open a private chat.</Note>
      </View>
      <Card c={c} tint style={{ marginBottom: 16 }}>
        <T c={c} weight="medium">Send a message request</T>
        <Note c={c}>Your message will appear in their Message requests. You can chat normally after they accept.</Note>
        <TextInput value={message} onChangeText={setMessage} placeholder="Write a message…" placeholderTextColor={c.muted}
          multiline maxLength={1000} accessibilityLabel="First direct message"
          style={{ minHeight: 96, maxHeight: 180, color: c.text, backgroundColor: c.bg, borderRadius: 16,
            padding: 14, textAlignVertical: 'top', fontFamily: 'Poppins_400Regular' }} />
        <Action c={c} label="Send message request" icon="send" disabled={!message.trim()} onPress={() => onSend(message.trim())} />
      </Card>
    </View>
  </Page>;
}
